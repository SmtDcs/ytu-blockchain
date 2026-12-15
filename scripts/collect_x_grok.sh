#!/usr/bin/env bash
# Optional live-X weekly scanner using Grok 4.7 (zero paid X API).
# Usage: ./scripts/collect_x_grok.sh editions/2026-12-20-sayi-01
set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <edition-dir>" >&2
  exit 2
fi

OUT_DIR="$1"
mkdir -p "$OUT_DIR"

PROMPT=$(cat <<'EOF'
You are gathering primary-source X (Twitter) intelligence for the weekly Sunday crypto, blockchain, and macro bulletin of YTU Blockchain Club (Turkey).

Check the last 7 days of posts from these priority X accounts:
1. @yagizgoksugur — summarize his top 3-5 macro / US market / tech / crypto-relevant posts or threads AND list 5-8 high-signal finance/macro/crypto X accounts he frequently interacts with, quotes, or follows that would strengthen a weekly market/blockchain bulletin.
2. Blockchain & ETF primary accounts: @WuBlockchain, @TheBlock__, @DefiLlama, @EricBalchunas, @JSeyff.
3. Fast macro wire: @DeItaone, @KobeissiLetter.

Requirements:
- Return concise Markdown with exact dates, numbers, and direct post/source URLs for every claim.
- Separate: (A) @yagizgoksugur highlights + curated accounts from his network, (B) Top Blockchain/Protocol/ETF stories from X this week, (C) Upcoming next-week catalysts (macro dates, token unlocks, ETF deadlines, protocol upgrades).
- Do NOT fabricate tweets or dates. If a handle has no major recent post or cannot be verified, state it explicitly.
EOF
)

echo "Running Grok 4.7 live-X digest into ${OUT_DIR}/x_grok_digest.md ..."
ask-model grok "$PROMPT" > "${OUT_DIR}/x_grok_digest.md"
echo "Saved: ${OUT_DIR}/x_grok_digest.md"
