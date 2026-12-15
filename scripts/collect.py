#!/usr/bin/env python3
"""
YTÜ Blockchain Haftalık Bülten — Multi-Source Collector
Collects last N days of signals from:
  1. Public Telegram channels (t.me/s/<username>) with backward pagination
  2. Optional MTProto Telegram channels via TeleHarvest (tgscrape + SQLite)
  3. Blockchain RSS feeds (The Block, Blockworks, Cointelegraph)
  4. Live market & DeFi snapshots (CoinGecko + DeFiLlama)
Filters bot translation glitches / spam, deduplicates overlapping items,
and outputs raw_sources.json + research_brief.md.
"""

from __future__ import annotations

import argparse
import email.utils
import html
import json
import re
import sqlite3
import subprocess
import sys
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
SOURCES_PATH = ROOT / "sources.json"
TELEHARVEST_DIR = Path("/home/samet/Projeler/telegram-scraper")
TELEHARVEST_BIN = TELEHARVEST_DIR / ".venv/bin/tgscrape"
TELEHARVEST_DB = TELEHARVEST_DIR / "data/tgscrape.db"

UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"

CRYPTO_KEYWORDS = {
    "bitcoin", "btc", "ethereum", "eth", "solana", "sol", "crypto", "kripto",
    "blockchain", "blokzincir", "defi", "etf", "stablecoin", "usdc", "usdt",
    "mstr", "microstrategy", "strategy", "coinbase", "binance", "sec", "cftc",
    "token", "unlock", "airdrop", "rollup", "layer2", "l2", "zk", "zksync",
    "arbitrum", "optimism", "starknet", "layerzero", "aave", "uniswap", "maker",
    "hyperliquid", "onchain", "on-chain", "tvl", "exploit", "hack", "flash loan",
    "staking", "restaking", "validator", "mainnet", "testnet", "whale", "balina",
    "wallet", "cüzdan", "fed", "fomc", "cpi", "ppi", "tüfe", "üfe", "faiz",
    "boj", "ecb", "boe", "nasdaq", "sp500", "s&p", "nvidia", "openai", "ipo",
}


def http_get(url: str, timeout: int = 15) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", "replace")


def http_get_json(url: str, timeout: int = 15) -> Any:
    return json.loads(http_get(url, timeout=timeout))


def clean_text(raw_html: str) -> str:
    text = re.sub(r"<br\s*/?>", "\n", raw_html, flags=re.I)
    text = re.sub(r"<[^>]+>", " ", text)
    text = html.unescape(text)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def is_glitched_or_spam(text: str) -> tuple[bool, str]:
    """Detect bot-translation glitch loops (e.g. 'DEVLET DEVLET DEVLET...') or low-signal spam."""
    if len(text) < 25:
        return True, "too_short"
    words = re.findall(r"[^\W\d_]+", text.lower(), flags=re.UNICODE)
    if len(words) < 4:
        return True, "too_few_words"
    # Consecutive identical word repetition >= 4 times
    run = 1
    for i in range(1, len(words)):
        if words[i] == words[i - 1] and len(words[i]) >= 3:
            run += 1
            if run >= 4:
                return True, f"repeat_glitch:{words[i]}"
        else:
            run = 1
    # Extreme low lexical diversity on long strings
    if len(words) >= 20 and (len(set(words)) / len(words)) < 0.30:
        return True, "low_diversity"
    return False, ""


def parse_tg_public_page(page_html: str, username: str) -> list[dict[str, Any]]:
    """Extract messages with id, datetime, text, permalink from t.me/s/<username>."""
    items: list[dict[str, Any]] = []
    # Split by message wrap blocks
    blocks = re.split(r'(?=<div class="tgme_widget_message_wrap)', page_html)
    for blk in blocks:
        post_m = re.search(r'data-post="([^"]+)"', blk)
        if not post_m:
            continue
        data_post = post_m.group(1)
        try:
            msg_id = int(data_post.split("/")[-1])
        except ValueError:
            continue
        time_m = re.search(r'<time datetime="([^"]+)"', blk)
        if not time_m:
            continue
        dt_str = time_m.group(1)
        try:
            dt = datetime.fromisoformat(dt_str.replace("Z", "+00:00"))
        except ValueError:
            continue
        text_m = re.search(
            r'<div class="tgme_widget_message_text[^"]*"[^>]*>(.*?)</div>',
            blk,
            flags=re.S,
        )
        if not text_m:
            continue
        text = clean_text(text_m.group(1))
        views_m = re.search(r'<span class="tgme_widget_message_views">([^<]+)</span>', blk)
        views = views_m.group(1).strip() if views_m else None
        items.append(
            {
                "source_type": "telegram_public",
                "source": f"@{username}",
                "msg_id": msg_id,
                "published_at": dt.astimezone(timezone.utc).isoformat(),
                "text": text,
                "url": f"https://t.me/{data_post}",
                "views": views,
            }
        )
    return items


def fetch_telegram_public(username: str, layer: str, since: datetime, max_pages: int = 8) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    collected: list[dict[str, Any]] = []
    filtered: list[dict[str, Any]] = []
    seen_ids: set[int] = set()
    before_id: int | None = None

    for page in range(max_pages):
        url = f"https://t.me/s/{username}" if before_id is None else f"https://t.me/s/{username}?before={before_id}"
        try:
            body = http_get(url, timeout=15)
        except Exception as exc:
            filtered.append({"source": f"@{username}", "reason": f"http_error:{exc}"})
            break
        batch = parse_tg_public_page(body, username)
        if not batch:
            break
        oldest_in_batch: int | None = None
        reached_cutoff = False
        for item in batch:
            mid = item["msg_id"]
            if oldest_in_batch is None or mid < oldest_in_batch:
                oldest_in_batch = mid
            if mid in seen_ids:
                continue
            seen_ids.add(mid)
            dt = datetime.fromisoformat(item["published_at"])
            if dt < since:
                reached_cutoff = True
                continue
            bad, reason = is_glitched_or_spam(item["text"])
            if bad:
                filtered.append({"source": f"@{username}", "msg_id": mid, "reason": reason, "sample": item["text"][:100]})
                continue
            item["layer"] = layer
            collected.append(item)
        if reached_cutoff or oldest_in_batch is None or oldest_in_batch == before_id:
            break
        before_id = oldest_in_batch
        time.sleep(0.35)

    collected.sort(key=lambda x: x["published_at"], reverse=True)
    return collected, filtered


def fetch_telegram_mtproto(username: str, layer: str, since: datetime, limit: int = 250) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    collected: list[dict[str, Any]] = []
    filtered: list[dict[str, Any]] = []
    if not TELEHARVEST_BIN.exists() or not TELEHARVEST_DB.exists():
        filtered.append({"source": f"@{username}", "reason": "teleharvest_missing"})
        return collected, filtered

    since_date = since.strftime("%Y-%m-%d")
    cmd = [
        str(TELEHARVEST_BIN),
        "scrape",
        f"@{username}",
        "--from",
        since_date,
        "--limit",
        str(limit),
        "--no-harvest-senders",
    ]
    try:
        res = subprocess.run(cmd, cwd=str(TELEHARVEST_DIR), capture_output=True, text=True, timeout=90)
        if res.returncode != 0:
            filtered.append({"source": f"@{username}", "reason": f"tgscrape_rc_{res.returncode}", "stderr": res.stderr[-250:]})
    except Exception as exc:
        filtered.append({"source": f"@{username}", "reason": f"tgscrape_exc:{exc}"})

    try:
        conn = sqlite3.connect(str(TELEHARVEST_DB))
        cur = conn.cursor()
        row = cur.execute(
            "SELECT id FROM chats WHERE lower(username) = lower(?)",
            (username,),
        ).fetchone()
        if not row:
            filtered.append({"source": f"@{username}", "reason": "chat_not_in_db"})
            conn.close()
            return collected, filtered
        chat_id = row[0]
        rows = cur.execute(
            """
            SELECT msg_id, date, text, views, permalink
            FROM messages
            WHERE chat_id = ? AND text IS NOT NULL AND date >= ?
            ORDER BY date DESC
            LIMIT ?
            """,
            (chat_id, since.isoformat(), limit),
        ).fetchall()
        conn.close()
        for msg_id, dt_str, text, views, permalink in rows:
            txt = re.sub(r"\s+", " ", (text or "")).strip()
            bad, reason = is_glitched_or_spam(txt)
            if bad:
                filtered.append({"source": f"@{username}", "msg_id": msg_id, "reason": reason, "sample": txt[:100]})
                continue
            collected.append(
                {
                    "source_type": "telegram_mtproto",
                    "source": f"@{username}",
                    "layer": layer,
                    "msg_id": msg_id,
                    "published_at": dt_str,
                    "text": txt,
                    "url": permalink or f"https://t.me/{username}/{msg_id}",
                    "views": str(views) if views is not None else None,
                }
            )
    except Exception as exc:
        filtered.append({"source": f"@{username}", "reason": f"sqlite_exc:{exc}"})
    return collected, filtered


def parse_rss_date(raw: str | None) -> datetime | None:
    if not raw:
        return None
    raw = raw.strip()
    try:
        dt = email.utils.parsedate_to_datetime(raw)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc)
    except Exception:
        pass
    try:
        dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc)
    except Exception:
        return None


def fetch_rss(name: str, url: str, layer: str, since: datetime) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    items: list[dict[str, Any]] = []
    errors: list[dict[str, Any]] = []
    try:
        xml_text = http_get(url, timeout=15)
        root = ET.fromstring(xml_text)
    except Exception as exc:
        errors.append({"source": name, "reason": f"rss_error:{exc}"})
        return items, errors

    # RSS 2.0 <item> or Atom <entry>
    entries = root.findall(".//item")
    is_atom = False
    if not entries:
        entries = root.findall(".//{http://www.w3.org/2005/Atom}entry")
        is_atom = True

    for ent in entries:
        if not is_atom:
            title = (ent.findtext("title") or "").strip()
            link = (ent.findtext("link") or "").strip()
            pub = ent.findtext("pubDate") or ent.findtext("{http://purl.org/dc/elements/1.1/}date")
            desc = ent.findtext("description") or ""
        else:
            ns = "{http://www.w3.org/2005/Atom}"
            title = (ent.findtext(f"{ns}title") or "").strip()
            link_el = ent.find(f"{ns}link")
            link = (link_el.attrib.get("href", "") if link_el is not None else "").strip()
            pub = ent.findtext(f"{ns}updated") or ent.findtext(f"{ns}published")
            desc = ent.findtext(f"{ns}summary") or ent.findtext(f"{ns}content") or ""

        dt = parse_rss_date(pub)
        if dt and dt < since:
            continue
        summary = clean_text(desc)[:300]
        full_text = f"{title} — {summary}" if summary and summary.lower() not in title.lower() else title
        items.append(
            {
                "source_type": "rss",
                "source": name,
                "layer": layer,
                "published_at": dt.isoformat() if dt else datetime.now(timezone.utc).isoformat(),
                "title": html.unescape(title),
                "text": full_text,
                "url": link,
            }
        )
    items.sort(key=lambda x: x["published_at"], reverse=True)
    return items, errors


def fetch_market_snapshot(apis: dict[str, str]) -> dict[str, Any]:
    snap: dict[str, Any] = {"fetched_at": datetime.now(timezone.utc).isoformat()}
    try:
        coins = http_get_json(apis["coingecko_markets"], timeout=15)
        snap["coins"] = [
            {
                "symbol": c["symbol"].upper(),
                "name": c["name"],
                "price_usd": c["current_price"],
                "change_24h_pct": round(c.get("price_change_percentage_24h") or 0.0, 2),
                "change_7d_pct": round(c.get("price_change_percentage_7d_in_currency") or 0.0, 2),
                "market_cap_usd": c.get("market_cap"),
                "volume_24h_usd": c.get("total_volume"),
            }
            for c in coins
        ]
    except Exception as exc:
        snap["coins_error"] = str(exc)

    try:
        glob = http_get_json(apis["coingecko_global"], timeout=15).get("data", {})
        snap["global"] = {
            "total_market_cap_usd": glob.get("total_market_cap", {}).get("usd"),
            "btc_dominance_pct": round(glob.get("market_cap_percentage", {}).get("btc", 0.0), 2),
            "eth_dominance_pct": round(glob.get("market_cap_percentage", {}).get("eth", 0.0), 2),
            "mcap_change_24h_pct": round(glob.get("market_cap_change_percentage_24h_usd", 0.0), 2),
        }
    except Exception as exc:
        snap["global_error"] = str(exc)

    try:
        chains = http_get_json(apis["defillama_chains"], timeout=15)
        chains_sorted = sorted(chains, key=lambda c: c.get("tvl") or 0, reverse=True)
        total_tvl = sum(c.get("tvl") or 0 for c in chains)
        snap["defi_tvl_total_usd"] = round(total_tvl, 2)
        snap["top_chains_tvl"] = [
            {"name": c.get("name"), "tvl_usd": round(c.get("tvl") or 0, 2)}
            for c in chains_sorted[:8]
        ]
    except Exception as exc:
        snap["defi_error"] = str(exc)

    try:
        stables = http_get_json(apis["defillama_stablecoins"], timeout=15).get("peggedAssets", [])
        total_stable = 0.0
        top_stables = []
        for s in stables:
            circ = (s.get("circulating") or {}).get("peggedUSD") or 0.0
            total_stable += circ
            top_stables.append((circ, s.get("symbol"), s.get("name")))
        top_stables.sort(reverse=True)
        snap["stablecoin_total_usd"] = round(total_stable, 2)
        snap["top_stablecoins"] = [
            {"symbol": sym, "name": nm, "mcap_usd": round(val, 2)}
            for val, sym, nm in top_stables[:5]
        ]
    except Exception as exc:
        snap["stablecoin_error"] = str(exc)

    return snap


def normalize_tokens(text: str) -> set[str]:
    toks = re.findall(r"[a-z0-9çğıöşü]{3,}", text.lower())
    stop = {"the", "and", "for", "with", "that", "this", "from", "are", "was", "bir", "ile", "için", "olan", "veya"}
    return {t for t in toks if t not in stop}


def deduplicate(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    kept: list[dict[str, Any]] = []
    kept_tokens: list[set[str]] = []
    for item in items:
        toks = normalize_tokens(item.get("title") or item["text"][:220])
        if not toks:
            continue
        matched_idx: int | None = None
        for idx, prev in enumerate(kept_tokens):
            inter = len(toks & prev)
            union = len(toks | prev)
            if union > 0 and (inter / union) >= 0.62:
                matched_idx = idx
                break
        if matched_idx is not None:
            kept[matched_idx].setdefault("corroborated_by", []).append(item["source"])
        else:
            item_copy = dict(item)
            item_copy["corroborated_by"] = [item["source"]]
            item_copy["relevance_hits"] = len(toks & CRYPTO_KEYWORDS)
            kept.append(item_copy)
            kept_tokens.append(toks)
    return kept


def fmt_usd_compact(val: float | None) -> str:
    if val is None:
        return "N/A"
    if val >= 1e12:
        return f"${val / 1e12:.2f}T"
    if val >= 1e9:
        return f"${val / 1e9:.2f}B"
    if val >= 1e6:
        return f"${val / 1e6:.1f}M"
    return f"${val:,.0f}"


def write_brief(out_dir: Path, payload: dict[str, Any]) -> None:
    snap = payload["market_snapshot"]
    lines = [
        f"# YTÜ Blockchain Bülten — Ham Araştırma Özeti",
        f"- Toplama zamanı (UTC): `{payload['collected_at']}`",
        f"- Pencere: son `{payload['days']}` gün (`{payload['since']}` → şimdi)",
        f"- Toplam ham kayıt: `{payload['stats']['raw_count']}` → tekil: `{payload['stats']['dedup_count']}` (elenen bozuk/spam: `{payload['stats']['filtered_count']}`)",
        "",
        "## 1. Canlı Piyasa & On-Chain Verileri (Doğrulanmış)",
    ]
    for c in snap.get("coins", []):
        lines.append(
            f"- **{c['symbol']}**: `${c['price_usd']:,.2f}` (24s: `{c['change_24h_pct']:+.2f}%`, 7g: `{c['change_7d_pct']:+.2f}%`, Piyasa Değeri: `{fmt_usd_compact(c['market_cap_usd'])}`)"
        )
    if "global" in snap:
        g = snap["global"]
        lines.append(
            f"- **Toplam Kripto Piyasa Değeri**: `{fmt_usd_compact(g.get('total_market_cap_usd'))}` | **BTC Dominans**: `{g.get('btc_dominance_pct')}%` | **ETH Dominans**: `{g.get('eth_dominance_pct')}%`"
        )
    if "defi_tvl_total_usd" in snap:
        top3 = ", ".join(f"{c['name']} {fmt_usd_compact(c['tvl_usd'])}" for c in snap.get("top_chains_tvl", [])[:4])
        lines.append(f"- **Toplam DeFi TVL**: `{fmt_usd_compact(snap['defi_tvl_total_usd'])}` (Liderler: {top3})")
    if "stablecoin_total_usd" in snap:
        top2 = ", ".join(f"{s['symbol']} {fmt_usd_compact(s['mcap_usd'])}" for s in snap.get("top_stablecoins", [])[:3])
        lines.append(f"- **Toplam Stablecoin Arzı**: `{fmt_usd_compact(snap['stablecoin_total_usd'])}` ({top2})")

    for layer_key, heading in [
        ("blockchain_onchain", "## 2. Blockchain, Protokol & On-Chain Akışı"),
        ("macro_market", "## 3. Makro, Piyasa & Trade Akışı (Telegram)"),
    ]:
        lines.extend(["", heading])
        subset = [x for x in payload["items"] if x.get("layer") == layer_key]
        # Prefer multi-source corroborated or higher keyword hits, then recency
        subset.sort(key=lambda x: (len(set(x["corroborated_by"])), x.get("relevance_hits", 0), x["published_at"]), reverse=True)
        for item in subset[:35]:
            dt_short = item["published_at"][:16].replace("T", " ")
            srcs = ", ".join(dict.fromkeys(item["corroborated_by"]))
            body = (item.get("title") or item["text"]).replace("\n", " ")[:220]
            lines.append(f"- `[{dt_short}]` **({srcs})** {body} — {item['url']}")

    (out_dir / "research_brief.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="Collect weekly YTÜ Blockchain bulletin sources.")
    parser.add_argument("--days", type=int, default=7, help="Lookback window in days (default: 7)")
    parser.add_argument("--out", required=True, help="Output edition directory")
    parser.add_argument("--mtproto", action="store_true", help="Also scrape MTProto-only channels via TeleHarvest")
    parser.add_argument("--max-pages", type=int, default=6, help="Max pagination pages per public Telegram channel")
    args = parser.parse_args()

    cfg = json.loads(SOURCES_PATH.read_text(encoding="utf-8"))
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    now = datetime.now(timezone.utc)
    since = now - timedelta(days=args.days)

    raw_items: list[dict[str, Any]] = []
    filtered_log: list[dict[str, Any]] = []

    print(f"[1/4] Scraping {len(cfg['telegram_public'])} public Telegram channels (since {since.date()})...")
    for ch in cfg["telegram_public"]:
        items, flt = fetch_telegram_public(ch["username"], ch["layer"], since, max_pages=args.max_pages)
        print(f"      @{ch['username']}: {len(items)} kept, {len(flt)} filtered")
        raw_items.extend(items)
        filtered_log.extend(flt)

    if args.mtproto:
        print(f"[2/4] Scraping {len(cfg['telegram_mtproto'])} MTProto channel(s) via TeleHarvest...")
        for ch in cfg["telegram_mtproto"]:
            items, flt = fetch_telegram_mtproto(ch["username"], ch["layer"], since)
            print(f"      @{ch['username']}: {len(items)} kept, {len(flt)} notes/filtered")
            raw_items.extend(items)
            filtered_log.extend(flt)
    else:
        print("[2/4] Skipping MTProto channels (pass --mtproto to include @WalterBloomberg via TeleHarvest)")

    print(f"[3/4] Fetching {len(cfg['rss_feeds'])} blockchain RSS feeds...")
    for feed in cfg["rss_feeds"]:
        items, errs = fetch_rss(feed["name"], feed["url"], feed["layer"], since)
        print(f"      {feed['name']}: {len(items)} items" + (f" (errors: {len(errs)})" if errs else ""))
        raw_items.extend(items)
        filtered_log.extend(errs)

    print("[4/4] Fetching live CoinGecko & DeFiLlama market snapshot...")
    snapshot = fetch_market_snapshot(cfg["apis"])

    deduped = deduplicate(raw_items)
    payload = {
        "collected_at": now.isoformat(),
        "days": args.days,
        "since": since.isoformat(),
        "stats": {
            "raw_count": len(raw_items),
            "dedup_count": len(deduped),
            "filtered_count": len(filtered_log),
        },
        "market_snapshot": snapshot,
        "items": deduped,
        "filtered": filtered_log,
    }

    (out_dir / "raw_sources.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    write_brief(out_dir, payload)
    print(f"DONE -> {out_dir / 'raw_sources.json'} ({len(deduped)} unique items) & research_brief.md")
    return 0


if __name__ == "__main__":
    sys.exit(main())
