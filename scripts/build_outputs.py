#!/usr/bin/env python3
"""
YTÜ Blockchain Haftalık Bülten — Output Builder & Validator
Reads <edition_dir>/edition.json and generates:
  - whatsapp.txt  (ready to paste into WhatsApp announcement groups)
  - x-thread.txt  (ready to post on X, strictly validated <= 280 chars per tweet)
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path
from typing import Any

BANNED_SLOP = [
    "merhaba arkadaşlar",
    "kanalıma hoş geldiniz",
    "hızla değişen",
    "heyecan verici gelişmeler",
    "devrim niteliğinde",
    "oyun değiştirici",
    "şüphesiz ki",
    "sonuç olarak özetlemek gerekirse",
]


def check_slop(text: str, where: str) -> list[str]:
    errs: list[str] = []
    low = text.lower()
    for phrase in BANNED_SLOP:
        if phrase in low:
            errs.append(f"AI-slop phrase '{phrase}' found in {where}")
    return errs


def build_whatsapp(ed: dict[str, Any]) -> str:
    meta = ed["meta"]
    lines: list[str] = [
        f"*YTÜ BLOCKCHAIN · HAFTALIK BÜLTEN | SAYI #{meta['issue']}*",
        f"_{meta['date_range']} · {meta['tagline']}_",
        "",
        "⛓️ *BU HAFTA BLOCKCHAIN & EKOSİSTEM*",
    ]
    for item in ed["blockchain_news"]:
        lines.append(f"• *{item['headline']}:* {item['summary']} _({item['source']})_")

    lines.extend(["", "📊 *PİYASA & TRADE NABZI*"])
    m = ed["market_pulse"]
    ticker_parts = [f"{c['symbol']} {c['price']} ({c['delta']})" for c in m["tickers"]]
    lines.append(f"• *Anlık tablo:* {' | '.join(ticker_parts)}")
    if m.get("onchain_line"):
        lines.append(f"• *Zincir & likidite:* {m['onchain_line']}")
    for note in m["notes"]:
        lines.append(f"• *{note['headline']}:* {note['summary']}")

    lines.extend(["", f"📅 *HAFTAYA TAKVİMDE NELER VAR? ({meta['next_week_range']})*"])
    for ev in ed["next_week"]:
        lines.append(f"• *{ev['date']} [{ev['tag']}]:* {ev['title']} — {ev['detail']}")

    lines.extend(
        [
            "",
            "—",
            "_Yatırım tavsiyesi değildir; yalnızca veri ve haber özetidir._",
            f"Her Pazar yeni sayı · X: {meta['x_handle']} · IG: {meta['ig_handle']}",
        ]
    )
    return "\n".join(lines).strip() + "\n"


def build_x_thread(ed: dict[str, Any]) -> tuple[list[str], list[str]]:
    tweets: list[str] = ed["x_thread"]
    errors: list[str] = []
    total = len(tweets)
    if total < 4:
        errors.append(f"X thread too short ({total} tweets; expected >= 4)")
    for idx, tw in enumerate(tweets, 1):
        # X counts URLs as 23 chars; approximate clean length check
        adjusted = re.sub(r"https?://\S+", "x" * 23, tw)
        length = len(adjusted)
        if length > 280:
            errors.append(f"Tweet {idx}/{total} exceeds 280 chars ({length} chars): {tw[:60]}...")
        errors.extend(check_slop(tw, f"tweet_{idx}"))
    return tweets, errors


def main() -> int:
    if len(sys.argv) < 2:
        print("Usage: build_outputs.py <edition_dir>", file=sys.stderr)
        return 2

    ed_dir = Path(sys.argv[1])
    ed_path = ed_dir / "edition.json"
    if not ed_path.exists():
        print(f"Missing {ed_path}", file=sys.stderr)
        return 1

    ed = json.loads(ed_path.read_text(encoding="utf-8"))
    errors: list[str] = []

    wa_text = build_whatsapp(ed)
    errors.extend(check_slop(wa_text, "whatsapp"))
    (ed_dir / "whatsapp.txt").write_text(wa_text, encoding="utf-8")

    tweets, tw_errs = build_x_thread(ed)
    errors.extend(tw_errs)

    formatted_thread = []
    for idx, tw in enumerate(tweets, 1):
        formatted_thread.append(f"=== TWEET {idx}/{len(tweets)} ({len(tw)} karakter) ===\n{tw}")
    (ed_dir / "x-thread.txt").write_text("\n\n".join(formatted_thread) + "\n", encoding="utf-8")

    print(f"Generated: {ed_dir / 'whatsapp.txt'} ({len(wa_text)} chars)")
    print(f"Generated: {ed_dir / 'x-thread.txt'} ({len(tweets)} tweets)")
    for idx, tw in enumerate(tweets, 1):
        print(f"  Tweet {idx}: {len(tw)}/280 chars")

    if errors:
        print("\nVALIDATION ERRORS:", file=sys.stderr)
        for e in errors:
            print(f"  - {e}", file=sys.stderr)
        return 1

    print("VALIDATION: PASS (0 errors)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
