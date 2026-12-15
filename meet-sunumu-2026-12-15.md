# YTÜ Blockchain · İçerik ve Araştırma Meet Sunum Paketi
**Tarih:** 15 Aralık 2026 (Akşam Meet) · **Sunan:** Samet · **Katılımcılar:** Yunus, Doğu, Burak

---

## 1. 15 Dakikalık Toplantı Akışı (Ekran Paylaşımı Sırası)

1. **Özet & Hedef (2 dk):** Vizelerde kopmayan, öğrenci kulübüne yakışan **tek motorlu, sıfır maliyetli** içerik düzeni.
2. **Canlı Demo — Pazar Bülteni Motoru (5 dk):**
   - Önce klasörü göster: `/home/samet/AI/ytu-blockchain/`
   - `sources.json` → 2 katmanlı kaynak listesi (Makro/Trade Telegram + Saf Blockchain RSS/API + X listesi)
   - `research_brief.md` → Tek komutla son 7 günden çekilen **422 tekil doğrulanmış kayıt** + canlı CoinGecko/DeFiLlama verisi + oto-çeviri bozulması filtresi
   - Üretilen 3 hazır çıktı:
     1. **`whatsapp.txt`** → Pazar WhatsApp duyuru grubuna doğrudan kopyala-yapıştır
     2. **`x-thread.txt`** → 7 tweet, hepsi ≤280 karakter doğrulamalı
     3. **`instagram/slide-01..06.png`** → Kulübün resmi marka kılavuzuna (`ytu-blockchain.notion.site/brand`) ve `@ytu_blockchain` Instagram diline birebir kilitli 6 slayt (`1080×1350`, 0 taşma, ~3 sn render)
3. **Resmi Marka Kiti Avantajı (2 dk):**
   - `YTU-BLOCKCHAIN/ytu-blockchain-slides-generator` reposundaki yamalanmış **`EAS VHS TR`** + **`Clash Grotesk`** fontları, **Void (`#0A0A0C`) / Signal (`#0E6CFF`) / Ink (`#FFFFFF`)** paleti ve **1-bit dither** görseller doğrudan koda gömüldü.
   - Tasarımcı beklemeden her hafta kulübün kendi görsel diliyle %100 uyumlu karusel çıkıyor.
4. **Diğer 3 Kalem (60 sn Video, Sözlük, Makale) Nasıl Oturuyor? (3 dk):**
   - **60 sn video serisi (2. faz):** AI video araçları (Runway/Kling/Sora) hem ücretli hem Türkçe yazı + teknik diyagramda bozuluyor. Burak'ın attığı 3 örnek de zaten vektör/kod animasyonu; aynı resmi marka kitiyle (`EAS VHS TR` + `Clash Grotesk` + 1-bit dither + diyagram) kodla üretmek çok daha temiz ve \$0.
   - **Bilinmeyen terimler (tek post):** Ekstra iş yok — her haftaki bülten veya 60 sn videodaki 1 teknik terim (ör. MEV, Restaking, Finality, GENIUS Act) aynı şablondan tek karelik kart olarak çıkar.
   - **Makaleler:** Haftalık baskı yok; ayda 1–2 derin araştırma (protokol / regülasyon / ekosistem).
5. **İş Bölümü & Pazar Takvimi Onayı (3 dk):** Aşağıdaki net görev paylaşımı + **20 Aralık Pazar `Sayı #01`** çıkışı.

---

## 2. Pazar Bülteni — Ne Çalışıyor, Neden Bu Mimari?

### İki Katmanlı Kaynak Havuzu (`sources.json`)
- **Makro, Piyasa & Trade Katmanı:**
  - Telegram: `@WalterBloomberg` (TeleHarvest MTProto), `@apewirenewsTR`, `@MonitoringSituation`, `@eknews_0`
  - X (Twitter): `@yagizgoksugur` (ve takip ettiği yüksek sinyalli makro/piyasa hesapları — Grok tarama notu aşağıda), `@DeItaone`, `@KobeissiLetter`
- **Saf Blockchain, On-Chain & Takvim Katmanı:**
  - Telegram: `@mlmonchain`
  - RSS: The Block, Wu Blockchain, Decrypt, Cointelegraph
  - X: `@WuBlockchain`, `@TheBlock__`, `@DefiLlama`, `@EricBalchunas`, `@JSeyff`
  - Canlı API: CoinGecko (BTC/ETH/SOL, piyasa değeri, dominans) + DeFiLlama (DeFi TVL, zincir kırılımı, stablecoin arzı)
  - Haftaya Takvim: Merkez bankaları / makro veriler + büyük Token Unlock tarihleri

### Pazar Rutini (Toplam ~10–15 Dakika)
1. **Cumartesi akşamı / Pazar sabahı:** Tek komutla `collect.py --days 7 --mtproto` (+ X özeti) çalışır → `research_brief.md` hazır.
2. **5 dk editör filtresi:** Ekip 4–5 blockchain maddesi + piyasa nabzı + haftaya takvimi onaylar → `edition.json`.
3. **5 saniye üretim:** `build_outputs.py` + `render_carousel.mjs` → `whatsapp.txt`, `x-thread.txt`, 6 PNG slayt.
4. **Elle paylaşım:** WhatsApp duyuru grubuna + X'e + IG'ye gönderilir.

---

## 3. Toplantıda Gelecek Sorulara Net Cevaplar

- **"WhatsApp'a otomatik bot niye bağlamıyoruz?"**
  Gayriresmî WhatsApp botları hem sürekli kopuyor hem numara ban riski var. Veriyi toplama, ayıklama, özetleme ve görsel basma zaten otomatik; Pazar günü 1 kişinin metni 2 dk gözden geçirip WP'ye yapıştırması hem sıfır ban riski hem kalite filtresi sağlar.
- **"Bunun aylık maliyeti ne?"**
  **\$0.** Tüm veri kaynakları, yerel Chromium PNG üretimi ve resmi marka fontları tamamen ücretsiz/yerel.
- **"60 sn videolarda neden AI video (Kling/Sora/Runway) önermiyoruz?"**
  Ücretli, Türkçe teknik metin/diyagramda harfler bozuluyor ve her videoda stil kayıyor. Kodla animasyon (HyperFrames + bizim resmi marka kiti) sıfır maliyetli, %100 YTÜ Blockchain marka kilitli ve jilet gibi Türkçe çıkar.
- **"Burak'ın attığı 3 örnek niye 90–280 izlenmede kalmış?"**
  Tarzları kötü olduğu için değil — hepsi *"Blockchain nedir?"* gibi yüzlerce kez anlatılmış 101 konusu olduğu için. Biz aynı temiz diyagram dilini güncel ve keskin sorularla (MEV, stablecoin vs SWIFT, kuantum/160-bit güvenlik, ETF akışı, likidasyon mekaniği) kullanacağız.
- **"Yatırım tavsiyesi riski var mı?"**
  Yok. Trade/piyasa bölümü kesinlikle al-sat sinyali veya fiyat hedefi içermez; yalnızca doğrulanmış fiyat, TVL, ETF akışı, SEC 8-K ve makro takvim verisidir + her çıktıda açık yasal uyarı yer alır.

---

## 4. Önerilen Net İş Bölümü (Sürdürülebilirlik İçin)

| Sorumluluk | Önerilen Sahip | Sıklık |
|---|---|---|
| Bülten otomasyonu, marka şablonu, PNG/grafik motoru, X/TG veri altyapısı | **Samet** | Altyapı hazır; haftalık ~10 dk bakım/üretim |
| Haftalık kaynak/haber tarama desteği + 60 sn video konu/kanca & terim araştırması | **Burak** | Haftalık (ilk aşamada araştırma + konu havuzu) |
| Pazar bülteni son metin kontrolü, WhatsApp duyuru & X/IG paylaşım + etkileşim takibi | **Yunus / Doğu** (dönüşümlü) | Her Pazar 10 dk |
| Aylık 1–2 derin makale | Ekip ortak (yazar ekipten, diyagramlar Samet'in şablonundan) | Ayda 1–2 |

---

## 5. Toplantıdan Çıkması Gereken 4 Karar
1. `Sayı #00` formatına (WP metni + X thread + 6 slayt IG karuseli) onay — düzeltme notları varsa alma.
2. **İlk gerçek sayı (`Sayı #01`) için tarih onayı:** 20 Aralık Pazar (saat kaçta çıkacak? Örn. Pazar 18:00–20:00).
3. Haftalık paylaşım ve son onay sorumlusu kim olacak? (Yunus / Doğu / Burak dağılımı)
4. 2. faz (60 sn animasyonlu seri + sözlük kartı) için Burak'ın çıkaracağı ilk 8–10 konu + global referans araştırmasının tarihi.

---

## 6. Grok X Taraması Özeti (`@yagizgoksugur` ve Çevresi)
Tam rapor: `editions/2026-12-15-sayi-00/x_grok_yagiz.md`

- **Profil & odak:** Yağız Göksügür (`@yagizgoksugur`, ~4,5K takipçi) Türkçe makro, Fed/TÜFE/10 yıllık tahvil, ABD teknoloji hisseleri (NVDA, ORCL, AVGO, Anthropic) ve nakit akışı/capex/lockup analizi yapıyor — doğrudan kripto hesabı değil, bültenin **makro ve küresel likidite** tarafını çok temiz besliyor.
- **Alıntı/yanıt grafiğinden doğrulanan hesaplar** *(X takip listesi ~108 hesap, dışarıdan kapalı olduğu için yalnız gerçek alıntı/yanıtlar alındı)*:
  - **Bülten makro/piyasa katmanına eklenenler:** `@KobeissiLetter`, `@Hedgeye`, `@DeItaone`, `@brewmarkets`, `@Gencelli_Eng` (TR makro/enerji/CDS)
  - **ABD teknoloji/yarı iletken notları (ikincil / bireysel radar):** `@firstadopter`, `@jukan05`, `@FY30Turbo`, `@AurelionRsch`, (`@SemiAnalysis_` isimle referanslı)
- **Saf Blockchain bacağını tamamlayan 5 aktif birincil X hesabı (`sources.json`'a eklendi):**
  - `@glassnode` (ETF akışı + on-chain) · `@lookonchain` (cüzdan/balina) · `@DefiLlama` (protokol/TVL) · `@Tokenomist_ai` (haftalık Token Unlock) · `@WuBlockchain` (protokol/güvenlik/Asya)
