#!/usr/bin/env node
/**
 * YTÜ Blockchain Haftalık Bülten — Official Brand-Locked Instagram Carousel Renderer
 * Built directly on YTU-BLOCKCHAIN/ytu-blockchain-slides-generator brand spec:
 *   - Surfaces: Void (#0A0A0C) default, Signal (#0E6CFF) cover/outro only
 *   - Ink: #FFFFFF only (opacity hierarchy: 100% / 58% / 34% / 18%; on Signal: 100% / 76% / 38%)
 *   - Fonts: EAS VHS TR (club-patched Turkish pixel display) + Clash Grotesk (body) — embedded base64
 *   - Geometry: 0px radius, 0 gradients, 0 shadows, 0 emojis, 1-bit Floyd-Steinberg dither, film grain
 *   - Canvas: 1080x1350 (4:5 portrait) with strict overflow check
 * Usage: node scripts/render_carousel.mjs editions/2026-12-15-sayi-00
 */

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const puppeteer = require("/home/samet/AI/motion-studio/node_modules/puppeteer-core");

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const BRAND_DIR = path.join(ROOT, "assets", "ytu-brand");

const CHROME_CANDIDATES = [
  "/home/samet/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome",
  "/usr/bin/chromium",
  "/usr/bin/google-chrome",
];

function findChrome() {
  for (const p of CHROME_CANDIDATES) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error("No local Chromium binary found.");
}

function fileB64(absPath) {
  return fs.readFileSync(absPath).toString("base64");
}

function loadSvg(name, color = "#FFFFFF") {
  const raw = fs.readFileSync(path.join(BRAND_DIR, "art", name), "utf8");
  return raw
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/fill="(#fff|#ffffff|white)"/gi, `fill="${color}"`)
    .replace(/stroke="(#fff|#ffffff|white)"/gi, `stroke="${color}"`)
    .trim();
}

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Official YTÜ Blockchain Turkish uppercase rule (design.md):
 * Turkish words map i -> İ, ı -> I; English/brand terms keep dotless I (BLOCKCHAIN, BITCOIN, DEFI, etc.).
 */
const BRAND_TERMS = [
  "BLOCKCHAIN", "BITCOIN", "ETHEREUM", "SOLANA", "STABLECOIN", "DEFI", "ON-CHAIN",
  "VITALIK", "160-BIT", "BITMINE", "COINGECKO", "DEFILLAMA", "COINTELEGRAPH",
  "THE BLOCK", "WALTERBLOOMBERG", "ARBITRUM", "STARKNET", "ZKSYNC", "LAYERZERO",
  "LISTA DAO", "GENIUS ACT", "STRATEGY", "KRAKEN", "TETHER", "CERTIK", "HYLO",
  "YTUBLOCKCHAIN.COM", "@BLOCKCHAINYTU", "@YTU_BLOCKCHAIN", "PMI", "CPI", "PCE",
  "ECB", "BOE", "BOJ", "FED", "SEC", "ETF", "OCC", "USDC", "USDT", "BTC", "ETH",
  "SOL", "ARB", "STRK", "ZRO", "ZK", "MSTR", "STRC", "AI", "TRADE", "UNLOCK"
];

function brandUpper(input) {
  let out = String(input ?? "").toLocaleUpperCase("tr-TR");
  for (const term of BRAND_TERMS) {
    const trBroken = term.toLocaleLowerCase("en-US").toLocaleUpperCase("tr-TR");
    if (trBroken !== term) {
      out = out.split(trBroken).join(term);
    }
  }
  return out;
}

function buildBaseCss() {
  const fontVhsB64 = fileB64(path.join(BRAND_DIR, "fonts", "eas-vhs-tr.woff2"));
  const fontClashB64 = fileB64(path.join(BRAND_DIR, "fonts", "clash-grotesk-variable.woff2"));

  return `
    @font-face {
      font-family: 'EAS VHS TR';
      src: url(data:font/woff2;base64,${fontVhsB64}) format('woff2');
      font-weight: 400;
      font-display: block;
    }
    @font-face {
      font-family: 'Clash Grotesk';
      src: url(data:font/woff2;base64,${fontClashB64}) format('woff2-variations');
      font-weight: 200 700;
      font-display: block;
    }

    :root {
      --void: #0A0A0C;
      --signal: #0E6CFF;
      --deep: #000560;
      --ink: #FFFFFF;
      --ink-dim: rgba(255, 255, 255, 0.58);
      --ink-faint: rgba(255, 255, 255, 0.34);
      --rule: rgba(255, 255, 255, 0.18);
      --rule-soft: rgba(255, 255, 255, 0.09);

      --on-signal-dim: rgba(255, 255, 255, 0.78);
      --on-signal-faint: rgba(255, 255, 255, 0.52);
      --on-signal-rule: rgba(255, 255, 255, 0.38);

      --b: 24px;
      --u: 8px;
      --margin: 72px;

      --font-display: 'EAS VHS TR', 'Courier New', monospace;
      --font-body: 'Clash Grotesk', 'Helvetica Neue', Arial, sans-serif;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; border-radius: 0 !important; box-shadow: none !important; }
    html, body {
      width: 1080px;
      height: 1350px;
      overflow: hidden;
      background: var(--void);
      color: var(--ink);
      font-family: var(--font-body);
      -webkit-font-smoothing: antialiased;
      font-variant-numeric: tabular-nums;
    }

    .stage {
      position: relative;
      width: 1080px;
      height: 1350px;
      overflow: hidden;
      background: var(--void);
      color: var(--ink);
      display: flex;
      flex-direction: column;
    }
    .stage--signal {
      background: var(--signal);
      --ink-dim: var(--on-signal-dim);
      --ink-faint: var(--on-signal-faint);
      --rule: var(--on-signal-rule);
      --rule-soft: rgba(255, 255, 255, 0.22);
    }

    /* Official YTÜ Blockchain SVG Film Grain (normal blend, desaturated) */
    .stage::after {
      content: '';
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: 40;
      opacity: 0.09;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)'/%3E%3C/svg%3E");
    }
    .stage--signal::after { opacity: 0.07; }

    /* Display & Chrome Typography (EAS VHS TR) */
    .d-hero, .d-title, .d-headline, .d-subhead, .chrome {
      font-family: var(--font-display);
      font-weight: 400;
      margin: 0;
    }
    .d-hero     { font-size: 96px; line-height: 1.12; }
    .d-title    { font-size: 96px; line-height: 1.12; white-space: pre-line; }
    .d-headline { font-size: 56px; line-height: 1.16; }
    .d-subhead  { font-size: 32px; line-height: 1.22; }
    .chrome     { font-size: 18px; line-height: 1.00; letter-spacing: 0.14em; }

    .lead  { font-size: 30px; line-height: 1.38; font-weight: 500; }
    .body  { font-size: 24px; line-height: 1.48; font-weight: 400; color: var(--ink-dim); }
    .small { font-size: 20px; line-height: 1.44; font-weight: 400; color: var(--ink-dim); }

    /* 4-Element Official Chrome */
    .top-bar {
      position: relative;
      z-index: 20;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: var(--margin) var(--margin) 0 var(--margin);
    }
    .brand-lockup {
      display: flex;
      align-items: center;
      gap: 18px;
    }
    .mark-box {
      width: 56px;
      height: 56px;
      flex-shrink: 0;
    }
    .mark-box svg { width: 100%; height: 100%; display: block; }
    .wm-stack {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .wm-ytu svg { height: 22px; width: auto; display: block; }
    .wm-bc  svg { height: 22px; width: auto; display: block; }

    .meta-txt { color: var(--ink-dim); }

    .bottom-bar {
      position: relative;
      z-index: 20;
      margin-top: auto;
      padding: 0 var(--margin) var(--margin) var(--margin);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    /* Segmented Block Progress Bar (.prog) */
    .prog {
      display: flex;
      gap: 6px;
      align-items: center;
    }
    .prog i {
      display: block;
      width: 24px;
      height: 8px;
      background: var(--rule);
    }
    .prog i.on  { background: var(--ink); }
    .prog i.now { background: var(--signal); width: 48px; }
    .stage--signal .prog i.now { background: var(--ink); }
    .stage--signal .prog i.on  { background: var(--on-signal-dim); }

    .page-num b { font-weight: 400; color: var(--ink); }
    .page-num span { color: var(--ink-faint); }

    /* Official Tags (0px sharp corners) */
    .tag {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 9px 16px 8px;
      border: 2px solid var(--ink);
      font-family: var(--font-display);
      font-size: 18px;
      letter-spacing: 0.12em;
      line-height: 1;
      color: var(--ink);
      align-self: flex-start;
    }
    .tag--signal { background: var(--signal); border-color: var(--signal); color: var(--ink); }
    .tag--solid  { background: var(--ink); border-color: var(--ink); color: var(--void); }
    .tag--quiet  { border-color: var(--rule); color: var(--ink-dim); }
    .stage--signal .tag--solid { background: var(--ink); border-color: var(--ink); color: var(--signal); }

    /* Official Highlight Band (.hl) — max 1 per slide */
    .hl {
      background: var(--signal);
      color: var(--ink);
      padding: 2px 14px 0;
      box-decoration-break: clone;
      -webkit-box-decoration-break: clone;
    }
    .stage--signal .hl { background: var(--ink); color: var(--signal); }

    /* Official Stepped Divider (.rule-block) */
    .rule-block {
      display: flex;
      align-items: flex-end;
      gap: 6px;
      height: 36px;
    }
    .rule-block i { display: block; width: 24px; background: var(--ink); opacity: 0.28; }
    .rule-block i:nth-child(1) { height: 8px; }
    .rule-block i:nth-child(2) { height: 18px; }
    .rule-block i:nth-child(3) { height: 36px; }
    .rule-block i:nth-child(4) { height: 18px; }
    .rule-block i:nth-child(5) { height: 8px; }
    .stage--signal .rule-block i { background: var(--ink); opacity: 1; }

    /* Main Content Area */
    .body-area {
      position: relative;
      z-index: 20;
      flex: 1;
      padding: 48px var(--margin) 36px var(--margin);
      display: flex;
      flex-direction: column;
      gap: 32px;
    }

    /* Cover (Matches @ytu_blockchain Signal Blue + White Footer Band IG Posts!) */
    .cover-main {
      position: relative;
      z-index: 20;
      flex: 1;
      padding: 54px var(--margin) 40px var(--margin);
      display: flex;
      flex-direction: column;
      gap: 28px;
    }
    .cover-dither {
      position: absolute;
      right: 24px;
      bottom: 0;
      width: 440px;
      opacity: 0.34;
      pointer-events: none;
      z-index: 5;
      image-rendering: pixelated;
    }
    .ig-arrow-list {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 22px;
      max-width: 780px;
      margin-top: 8px;
    }
    .ig-arrow-list li {
      display: grid;
      grid-template-columns: 32px 1fr;
      gap: 12px;
      align-items: baseline;
    }
    .ig-arrow-list .arr {
      font-family: var(--font-body);
      font-size: 28px;
      font-weight: 600;
      color: var(--ink);
    }
    .ig-arrow-list .item-title {
      font-size: 28px;
      font-weight: 600;
      line-height: 1.25;
      color: var(--ink);
      margin-bottom: 4px;
    }
    .ig-arrow-list .item-sub {
      font-size: 21px;
      line-height: 1.4;
      color: var(--on-signal-dim);
    }
    .cover-white-band {
      position: relative;
      z-index: 25;
      background: var(--ink);
      color: var(--signal);
      padding: 42px var(--margin) 46px var(--margin);
      display: flex;
      flex-direction: column;
      gap: 24px;
    }
    .band-date {
      font-family: var(--font-display);
      font-size: 46px;
      line-height: 1.12;
      color: var(--signal);
    }
    .band-bottom {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-top: 2px solid rgba(14, 108, 255, 0.22);
      padding-top: 20px;
    }
    .band-note {
      font-size: 22px;
      font-weight: 600;
      color: var(--signal);
    }
    .band-cta {
      display: inline-flex;
      align-items: center;
      background: var(--signal);
      color: var(--ink);
      font-family: var(--font-display);
      font-size: 22px;
      letter-spacing: 0.1em;
      padding: 12px 22px 10px;
    }

    /* Official .term editorial blocks for News slides */
    .term-stack {
      display: flex;
      flex-direction: column;
      gap: 44px;
      margin-top: 10px;
    }
    .term {
      border-left: 4px solid var(--ink);
      padding-left: 32px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .term.on { border-left-color: var(--signal); }
    .term-kicker {
      font-family: var(--font-display);
      font-size: 18px;
      letter-spacing: 0.14em;
      color: var(--ink-dim);
    }
    .term.on .term-kicker { color: var(--signal); }
    .term dt {
      font-family: var(--font-display);
      font-size: 36px;
      line-height: 1.18;
      color: var(--ink);
    }
    .term.on dt { color: var(--ink); }
    .term dd {
      font-size: 24px;
      line-height: 1.5;
      color: var(--ink-dim);
    }
    .term-src {
      font-family: var(--font-display);
      font-size: 16px;
      letter-spacing: 0.12em;
      color: var(--ink-faint);
      margin-top: 4px;
    }

    /* Official .tbl (No boxes, no vertical lines — only crisp horizontal rules!) */
    .tbl {
      width: 100%;
      border-collapse: collapse;
      font-variant-numeric: tabular-nums;
    }
    .tbl th {
      font-family: var(--font-display);
      font-size: 18px;
      letter-spacing: 0.12em;
      font-weight: 400;
      text-align: left;
      color: var(--ink-dim);
      padding: 0 16px 14px 0;
      border-bottom: 2px solid var(--ink);
    }
    .tbl td {
      padding: 20px 16px 20px 0;
      border-bottom: 1px solid var(--rule-soft);
      font-size: 26px;
      font-weight: 500;
      color: var(--ink);
    }
    .tbl th.num, .tbl td.num {
      text-align: right;
      font-family: var(--font-display);
      padding-right: 0;
    }
    .tbl td.num { font-size: 28px; }
    .tbl tr.hi td { color: var(--signal); }

    /* Horizontal 4-stat strip (flat, hairline divider only) */
    .stat-row {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      border-top: 2px solid var(--rule);
      border-bottom: 2px solid var(--rule);
      padding: 24px 0;
      gap: 16px;
    }
    .mini-stat b {
      display: block;
      font-family: var(--font-display);
      font-size: 36px;
      line-height: 1.05;
      font-weight: 400;
      color: var(--ink);
      margin-bottom: 8px;
    }
    .mini-stat span {
      display: block;
      font-family: var(--font-display);
      font-size: 15px;
      letter-spacing: 0.1em;
      color: var(--ink-faint);
    }

    /* Official .note blocks (flat dark surface, 4px left rule, zero colors) */
    .note-stack {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .note {
      padding: 22px 26px;
      background: rgba(255, 255, 255, 0.045);
      border-left: 4px solid var(--ink);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .note--signal { border-left-color: var(--signal); }
    .note-title {
      font-family: var(--font-display);
      font-size: 24px;
      line-height: 1.2;
      color: var(--ink);
    }
    .note-body {
      font-size: 21px;
      line-height: 1.44;
      color: var(--ink-dim);
    }

    /* Official .agenda rows for Next Week Calendar */
    .agenda {
      list-style: none;
      display: flex;
      flex-direction: column;
    }
    .agenda li {
      display: grid;
      grid-template-columns: 200px 1fr;
      gap: 28px;
      align-items: start;
      padding: 24px 0;
      border-bottom: 1px solid var(--rule-soft);
    }
    .agenda li:first-child { border-top: 2px solid var(--ink); }
    .agenda li.hi {
      background: rgba(14, 108, 255, 0.14);
      border-left: 4px solid var(--signal);
      margin-left: -24px;
      margin-right: -24px;
      padding-left: 20px;
      padding-right: 24px;
    }
    .agenda-left {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .agenda-date {
      font-family: var(--font-display);
      font-size: 24px;
      line-height: 1.1;
      color: var(--ink);
    }
    .agenda li.hi .agenda-date { color: var(--signal); }
    .agenda-tag {
      font-family: var(--font-display);
      font-size: 14px;
      letter-spacing: 0.12em;
      color: var(--ink-faint);
    }
    .agenda li.hi .agenda-tag { color: var(--ink); }
    .agenda-title {
      font-size: 25px;
      font-weight: 600;
      line-height: 1.24;
      color: var(--ink);
      margin-bottom: 6px;
    }
    .agenda-detail {
      font-size: 20px;
      line-height: 1.42;
      color: var(--ink-dim);
    }

    /* Closing Slide (.stage--signal, Archetype #5) */
    .outro-main {
      position: relative;
      z-index: 20;
      flex: 1;
      padding: 64px var(--margin) 48px var(--margin);
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 36px;
    }
    .outro-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      margin-top: 8px;
    }
    .outro-dither {
      position: absolute;
      right: 36px;
      bottom: 84px;
      width: 390px;
      opacity: 0.32;
      pointer-events: none;
      z-index: 5;
      image-rendering: pixelated;
    }
  `;
}

function renderProg(now, total) {
  let out = '<div class="prog">';
  for (let i = 1; i <= total; i++) {
    const cls = i === now ? "now" : i < now ? "on" : "";
    out += `<i${cls ? ` class="${cls}"` : ""}></i>`;
  }
  out += "</div>";
  return out;
}

function wrapHtml(css, body) {
  return `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8" />
<style>${css}</style>
</head>
<body>${body}</body>
</html>`;
}

function buildSlides(ed) {
  const css = buildBaseCss();
  const markWhite = loadSvg("mark.svg", "#FFFFFF");
  const ytuWhite = loadSvg("wordmark-ytu.svg", "#FFFFFF");
  const bcWhite = loadSvg("wordmark-blockchain.svg", "#FFFFFF");
  const satoshiB64 = fileB64(path.join(BRAND_DIR, "art", "satoshi-1bit.png"));

  const meta = ed.meta;
  const news = ed.blockchain_news;
  const m = ed.market_pulse;
  const totalSlides = 6;

  const fullLockup = `
    <div class="brand-lockup">
      <div class="mark-box">${markWhite}</div>
      <div class="wm-stack">
        <div class="wm-ytu">${ytuWhite}</div>
        <div class="wm-bc">${bcWhite}</div>
      </div>
    </div>`;

  const innerTop = (sectionLabel) => `
    <div class="top-bar">
      <div class="mark-box">${markWhite}</div>
      <div class="chrome meta-txt">${esc(brandUpper(`SAYI ${meta.issue} · ${sectionLabel}`))}</div>
    </div>`;

  const innerBottom = (slideNum) => `
    <div class="bottom-bar">
      ${renderProg(slideNum, totalSlides)}
      <div class="chrome page-num"><b>0${slideNum}</b> <span>/ 0${totalSlides}</span></div>
    </div>`;

  // Slide 1: Cover (Signal Electric Blue + 1-bit Dither Satoshi + Official White Bottom Band)
  const s1 = wrapHtml(
    css,
    `<div class="stage stage--signal">
      <div class="top-bar">
        ${fullLockup}
        <div class="tag tag--solid">${esc(brandUpper(`PAZAR BÜLTENİ / ${meta.issue}`))}</div>
      </div>

      <div class="cover-main">
        <h1 class="d-hero">${esc(brandUpper("HAFTALIK\nBÜLTEN"))}</h1>
        <div class="rule-block"><i></i><i></i><i></i><i></i><i></i></div>

        <ul class="ig-arrow-list">
          ${(meta.cover_bullets || news.slice(0, 3).map((n) => ({ title: n.headline, sub: n.summary })))
            .slice(0, 3)
            .map(
              (b) => `
          <li>
            <span class="arr">→</span>
            <div>
              <div class="item-title">${esc(b.title)}</div>
              <div class="item-sub">${esc(b.sub)}</div>
            </div>
          </li>`
            )
            .join("")}
        </ul>

        <img class="cover-dither" src="data:image/png;base64,${satoshiB64}" alt="" />
      </div>

      <div class="cover-white-band">
        <div class="band-date">${esc(brandUpper(`${meta.date_range} / SAYI ${meta.issue}`))}</div>
        <div class="band-bottom">
          <div class="band-note">Blockchain, on-chain ve piyasa özeti.</div>
          <div class="band-cta">${esc(brandUpper("KAYDIR ›"))}</div>
        </div>
      </div>
    </div>`
  );

  // Slide 2 & 3: Blockchain & Ekosistem (Void #0A0A0C, max 1 Signal highlight per slide!)
  const makeNewsSlide = (items, highlightIdx, slideNum, tagLabel, heading) =>
    wrapHtml(
      css,
      `<div class="stage">
        ${innerTop("BLOCKCHAIN VE EKOSİSTEM")}
        <div class="body-area">
          <div class="tag">${esc(brandUpper(tagLabel))}</div>
          <h2 class="d-headline">${esc(brandUpper(heading))}</h2>
          <div class="rule-block"><i></i><i></i><i></i><i></i><i></i></div>
          <div class="term-stack">
            ${items
              .map(
                (it, idx) => `
              <dl class="term${idx === highlightIdx ? " on" : ""}">
                <div class="term-kicker">${esc(brandUpper(it.tag))}</div>
                <dt>${esc(brandUpper(it.headline))}</dt>
                <dd>${esc(it.summary)}</dd>
                <div class="term-src">${esc(brandUpper(`KAYNAK · ${it.source}`))}</div>
              </dl>`
              )
              .join("")}
          </div>
        </div>
        ${innerBottom(slideNum)}
      </div>`
    );

  const s2 = makeNewsSlide(news.slice(0, 2), 0, 2, "BU HAFTA · 01 / 02", "ZİNCİRDE ÖNE ÇIKANLAR");
  const s3 = makeNewsSlide(news.slice(2, 4), 1, 3, "BU HAFTA · 02 / 02", "ALTYAPI, DEFI VE GÜVENLİK");

  // Slide 4: Piyasa & Trade Nabzı (Void #0A0A0C, Official .tbl + .stat-row + .note — ZERO red/green!)
  const s4 = wrapHtml(
    css,
    `<div class="stage">
      ${innerTop("PİYASA VE TRADE NABZI")}
      <div class="body-area" style="gap: 26px;">
        <div class="tag tag--quiet">${esc(brandUpper(m.as_of))}</div>
        <h2 class="d-headline">${esc(brandUpper("FİYAT, LİKİDİTE VE AKIŞ"))}</h2>

        <table class="tbl">
          <thead>
            <tr>
              <th>${esc(brandUpper("VARLIK"))}</th>
              <th class="num">${esc(brandUpper("FİYAT"))}</th>
              <th class="num">${esc(brandUpper("7G DEĞİŞİM"))}</th>
            </tr>
          </thead>
          <tbody>
            ${m.tickers
              .map(
                (t, idx) => `
              <tr${idx === 0 ? ' class="hi"' : ""}>
                <td>${esc(brandUpper(t.symbol))}</td>
                <td class="num">${esc(t.price)}</td>
                <td class="num">${esc(brandUpper(t.delta))}</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>

        <div class="stat-row">
          ${m.stats_bar
            .map(
              (st) => `
            <div class="mini-stat">
              <b>${esc(st.value)}</b>
              <span>${esc(brandUpper(st.label))}</span>
            </div>`
            )
            .join("")}
        </div>

        <div class="note-stack">
          ${m.notes
            .map(
              (n) => `
            <div class="note">
              <div class="note-title">${esc(brandUpper(n.headline))}</div>
              <div class="note-body">${esc(n.summary)}</div>
            </div>`
            )
            .join("")}
        </div>

        <div class="small" style="margin-top: auto; color: var(--ink-faint);">
          Yatırım tavsiyesi değildir; yalnızca doğrulanmış piyasa ve zincir üstü veri özetidir.
        </div>
      </div>
      ${innerBottom(4)}
    </div>`
  );

  // Slide 5: Haftaya Takvim (Void #0A0A0C, Official .agenda — 1 Signal-highlighted critical row!)
  const s5 = wrapHtml(
    css,
    `<div class="stage">
      ${innerTop("HAFTAYA TAKVİM")}
      <div class="body-area" style="gap: 26px;">
        <div class="tag">${esc(brandUpper(meta.next_week_range))}</div>
        <h2 class="d-headline">${esc(brandUpper("HAFTAYA TAKVİMDE NE VAR?"))}</h2>

        <ul class="agenda">
          ${ed.next_week
            .map((ev) => {
              const isHi = ev.tag.includes("KRİTİK");
              return `
              <li${isHi ? ' class="hi"' : ""}>
                <div class="agenda-left">
                  <div class="agenda-date">${esc(brandUpper(ev.date))}</div>
                  <div class="agenda-tag">${esc(brandUpper(ev.tag))}</div>
                </div>
                <div>
                  <div class="agenda-title">${esc(ev.title)}</div>
                  <div class="agenda-detail">${esc(ev.detail)}</div>
                </div>
              </li>`;
            })
            .join("")}
        </ul>
      </div>
      ${innerBottom(5)}
    </div>`
  );

  // Slide 6: Kapanış (Signal Electric Blue, Official Archetype #5 — NO .prog bar, keep 06 / 06!)
  const s6 = wrapHtml(
    css,
    `<div class="stage stage--signal">
      <div class="top-bar">
        ${fullLockup}
        <div class="chrome meta-txt">${esc(brandUpper("İÇERİK VE ARAŞTIRMA"))}</div>
      </div>

      <div class="outro-main">
        <h2 class="d-title">${esc(brandUpper("HER PAZAR\nYENİ SAYI."))}</h2>
        <div class="rule-block"><i></i><i></i><i></i><i></i><i></i></div>
        <p class="lead" style="max-width: 28ch;">
          Gürültüsüz, kaynaklı blockchain ve piyasa özetini kaçırmamak için kaydet, kulüp arkadaşlarınla paylaş.
        </p>

        <div class="outro-tags">
          <div class="tag tag--solid">${esc(brandUpper(`X · ${meta.x_handle}`))}</div>
          <div class="tag">${esc(brandUpper(`IG · ${meta.ig_handle}`))}</div>
          <div class="tag">${esc(brandUpper(meta.website))}</div>
        </div>
      </div>

      <img class="outro-dither" src="data:image/png;base64,${satoshiB64}" alt="" />

      <div class="bottom-bar">
        <div class="chrome meta-txt">${esc(brandUpper(`SAYI ${meta.issue} · ${meta.date_range}`))}</div>
        <div class="chrome page-num"><b>06</b> <span>/ 06</span></div>
      </div>
    </div>`
  );

  return [s1, s2, s3, s4, s5, s6];
}

async function main() {
  const edDir = process.argv[2];
  if (!edDir) {
    console.error("Usage: node scripts/render_carousel.mjs <edition_dir>");
    process.exit(2);
  }
  const absEd = path.resolve(edDir);
  const ed = JSON.parse(fs.readFileSync(path.join(absEd, "edition.json"), "utf8"));
  const outDir = path.join(absEd, "instagram");
  fs.mkdirSync(outDir, { recursive: true });

  const slides = buildSlides(ed);
  const chromePath = findChrome();
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--font-render-hinting=none"],
  });

  let overflowFailures = 0;
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1080, height: 1350, deviceScaleFactor: 1 });

    for (let i = 0; i < slides.length; i++) {
      const idx = String(i + 1).padStart(2, "0");
      await page.setContent(slides[i], { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);

      const metrics = await page.evaluate(() => {
        const stage = document.querySelector(".stage");
        const bodyArea = document.querySelector(".body-area");
        const overflow =
          (stage && (stage.scrollHeight > 1352 || stage.scrollWidth > 1082)) ||
          (bodyArea && bodyArea.scrollHeight > bodyArea.clientHeight + 2);
        return {
          scrollW: stage?.scrollWidth ?? 0,
          scrollH: stage?.scrollHeight ?? 0,
          bodyH: bodyArea ? `${bodyArea.scrollHeight}/${bodyArea.clientHeight}` : "n/a",
          overflow: Boolean(overflow),
        };
      });

      const outPath = path.join(outDir, `slide-${idx}.png`);
      await page.screenshot({ path: outPath, type: "png" });
      const status = metrics.overflow ? "OVERFLOW!" : "OK";
      if (metrics.overflow) overflowFailures++;
      console.log(`Rendered slide-${idx}.png (${metrics.scrollW}x${metrics.scrollH}, body=${metrics.bodyH}) [${status}]`);
    }
  } finally {
    await browser.close();
  }

  if (overflowFailures > 0) {
    console.error(`FAILED: ${overflowFailures} slide(s) overflowed!`);
    process.exit(1);
  }
  console.log(`ALL ${slides.length} BRAND-LOCKED SLIDES PASSED (1080x1350, 0 overflow).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
