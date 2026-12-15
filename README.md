# YTÜ Blockchain · İçerik & Araştırma Bülten Motoru

Her Pazar yayımlanan **"Bu Hafta Neler Oldu / Haftaya Neler Olacak?"** bülteni için veri toplama, doğrulama ve 3 kanallı (WhatsApp + X + Instagram) üretim hattı.

## Klasör Yapısı
- `sources.json`: Telegram (açık + TeleHarvest MTProto), X izleme listesi (`@yagizgoksugur` + kripto birincil kaynaklar), RSS ve API uç noktaları.
- `assets/ytu-brand/`: `YTU-BLOCKCHAIN/ytu-blockchain-slides-generator` reposundan alınan resmi marka kiti (`design.md`, `brand.src.css`, yamalanmış `eas-vhs-tr.woff2`, `clash-grotesk-variable.woff2`, `mark.svg`, `wordmark-ytu.svg`, `wordmark-blockchain.svg`, `satoshi-1bit.png`, `evolution-1bit.png`, `tools/dither.py`).
- `scripts/collect.py`: Son 7 günün verisini çeker, bozuk oto-çeviri/spam kayıtları eler, tekilleştirir ve `raw_sources.json` + `research_brief.md` yazar.
- `scripts/collect_x_grok.sh`: İsteğe bağlı Grok 4.7 canlı X özeti (`@yagizgoksugur` ve izleme listesi, ücretli X API gerektirmez).
- `scripts/build_outputs.py`: `edition.json` dosyasını doğrular (tweet ≤ 280 karakter, AI-slop kontrolü) ve `whatsapp.txt` + `x-thread.txt` üretir.
- `scripts/render_carousel.mjs`: Kulübün resmi marka kurallarına (Void `#0A0A0C`, Signal `#0E6CFF`, Ink `#FFFFFF`, `EAS VHS TR` + `Clash Grotesk` base64 gömülü, 0px köşe, gölge/gradyan/emoji yok, 1-bit dither + film grain) kilitli `1080×1350` Instagram Carousel PNG'leri basar ve taşma kontrolü yapar.
- `editions/YYYY-MM-DD-sayi-NN/`: Her haftanın arşivi.

## Pazar Rutini (10 Dakika)

```bash
cd /home/samet/AI/ytu-blockchain
ED="editions/2026-12-20-sayi-01"

# 1) Son 7 günün canlı verisini çek (TeleHarvest ile @WalterBloomberg dahil)
python3 scripts/collect.py --days 7 --mtproto --out "$ED"

# (İsteğe bağlı) Grok 4.7 ile X (@yagizgoksugur + kripto hesapları) özeti ekle
./scripts/collect_x_grok.sh "$ED"

# 2) $ED/research_brief.md üzerinden $ED/edition.json oluştur / düzenle

# 3) WhatsApp + X Thread üret ve doğrula
python3 scripts/build_outputs.py "$ED"

# 4) Instagram 1080x1350 Carousel PNG'lerini bas ve taşma kontrolünden geçir
node scripts/render_carousel.mjs "$ED"
```
