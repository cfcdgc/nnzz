# Fizz Lab v0.7.0 — Yayına verme rehberi

Bu sürümde matematik de önyüz de değişti. İkisini **aynı sürümde birlikte** yükle; eski Codex paketi `release/v0.6.0` (Hidden ×2, ×10 orb'lar, AI kapak) Geri Dönüşüm Kutusu'na gönderildi.

Yerel kontrollerin hepsi geçti. Kalan iş Studio'daki gerçek RGS oturumu ve resmi inceleme.

## 1. Hazır dosyalar

`npm run release` çalıştırınca `release/v0.7.0/` altında şunlar oluşur:

| Dosya | İçerik | Studio'da nereye |
|---|---|---|
| `FizzLab-v0.7.0-frontend.zip` | `index.html` (ZIP kökünde), motor, RGS betikleri, yerel fontlar | Önyüz (frontend) dosyaları |
| `FizzLab-v0.7.0-math.zip` | 13 dosya: `index.json`, 6 lookup CSV, 6 `books_*.jsonl.zst` | Matematik dosyaları |
| `FizzLab-v0.7.0-store-art.zip` | Kodla çizilmiş kapaklar ve katmanlar | Medya / kutucuk |
| `manifest.json` | Her dosyanın boyutu ve SHA-256 özeti | Paket bütünlüğü |

ZIP'ler kendi içerikleriyle başlar. Studio tek tek dosya isterse ZIP'i açıp içindekileri yükle; üstüne `game/` veya `publish/` klasörü ekleme.

## 2. Bu sürümdeki davranış

**Bakiye:** Bakiye bir spinin gerçek maliyetini (bahis × mod çarpanı) karşılamıyorsa Spin, Space, otomatik oyun ve satın alma **hiç play göndermez**, "bakiye yetersiz" uyarısı çıkar. Demo modu artık bakiyeyi sessizce doldurmaz; yalnızca en düşük bahsi bile karşılayamayacak kadar biterse 1.000'e sıfırlanır.

**Orb'lar:** Kazanan spinde ekrandaki her orb, değeri ne olursa olsun çarpar (fitil yok). Kazanmayan spinde orb'lar söner; 100×+ olanlar "SO CLOSE! 1000×" ile sönerken gösterilir. Base'de 1000× ~6.800, 500× ~2.000, 100× ~190 spinde bir görünür (doğal sıklık; kaybeden spinlere yapay yerleştirme yok).

**MAX orb:** Üzerinde MAX yazan altın orb. Tahtadayken herhangi bir kazanç patlarsa 25.000× max win. Kazanç yoksa söner. Base'de çok nadir; Hidden Lab'de belirgin şekilde daha sık (Mystery turlarının ~1/1.900'ünde görünür).

**Ses:** Hoparlör panelinde ayrı Müzik ve Oyun sesleri kaydırıcıları; Sessiz ikisini birden kapatır.

**Mystery:** İlk alım fiyat onayıyla başlar. Tur bitince seçili kalır ve sonraki her Spin Mystery oynar. Sol alttaki özellik düğmesiyle kapatılır.

**Kazanç ekranları:** Büyük kazanç, bonus toplamı ve stage ekranları COLLECT dışında ekranın herhangi bir yerine dokunarak ya da Space/Enter ile geçilir. Sayım sırasında ilk dokunuş toplamı gösterir, ikincisi kapatır.

**Fizz Rail (yalnızca free spins'te):** Rail dört bölmeden oluşur. Her bölmenin sonundaki pirinç madalyon, o stage geçilince kazanılan bedava spini gösterir. Kazanılan madalyon yeşile döner, sıradaki altın renkte parlar.

| Geçiş | Gereken patlama | Ödül | Yeni orb aralığı | Ek etki |
|---|---:|---:|---|---|
| 0 → 1 | 50 | +2 FS | 5–20× | En düşük sembol çıkar |
| 1 → 2 | 60 | +3 FS | 10–50× | En düşük kalan sembol çıkar |
| 2 → 3 | 70 | +3 FS | 25–100× | En düşük kalan sembol çıkar |
| 3 → 4 | 80 | +4 FS | 50–1000× | En yüksek orb seviyesi |

Stage 0 orb'ları 2–10×'dir.

**Bonuslar:**
- **Lab:** 10 FS, stage 0'dan başlar.
- **Super:** 7 FS, stage 1'den başlar.
- **Hidden Lab:** 6 FS, stage 1'den başlar. Yalnızca 5 Bonus ile ya da Mystery'den gelir, satın alınamaz.

**Hidden Lab:** Ray 2,2 kat hızlı dolar; Hidden'ların ~%66'sı son aşamaya (4) ulaşır. Orb'lar 2–10× arasıdır ve kazanan spindeki her orb **Lab çarpanında birikir** (sağ kapakta "LAB ×N · AT STAGE 4"). 4. aşamaya kadar spin yalnızca kendi orb'larıyla çarpılır; 4. aşamada "LAB ×N UNLOCKED!" ile çarpan açılır ve o andan sonra her kazanç birikmiş çarpanın tamamıyla çarpılır. Böylece Hidden'ın ödemesinin büyük kısmı son aşamada gelir.

**Orb Storm:** 5 spinlik storm 1 orb ile başlar; düşen her orb yapışır. **Final Surge:** son spinden önce 3 büyük orb (25–250×) yapışık olarak düşer; son spin kazanırsa çarpar. Önceki sürüme göre daha oynak: medyan dönüş 120×'ten 89×'e indi, maliyetini geri veren storm oranı %39'dan %31'e düştü, maliyetin 5 katını aşan storm'lar %1,65.

**Stage ulaşma oranları (yayınlanan ağırlıklarla):**
- Satın alınan Lab'lerin %39'u en az bir stage geçer, %2,4'ü stage 2'ye ulaşır.
- Super'ların %14'ü stage 2'ye çıkar.
- Lab ve Super'da stage geçmek çoğu zaman olmaz; Hidden ise bilerek çoğunlukla sona kadar tırmanır.

## 3. RTP ve matematik sonucu (100.000 tur/mod)

| Mod | Maliyet | RTP | İsabet | Max win (25.000×) olasılığı |
|---|---:|---:|---:|---:|
| Base | 1× | %96,15 | 1/2,35 | 1/4.499.793 |
| Catalyst | 3× | %96,15 | 1/2,39 | 1/2.999.950 |
| Mystery Bonus | 500× | %96,15 | 1/1,67 | 1/6.036 |
| Orb Storm | 125× | %96,15 | 1/1,01 | 1/90.811 |
| Lab Bonus | 100× | %96,15 | 1/1,00 | 1/41.828 |
| Super Lab Bonus | 500× | %96,15 | 1/1,00 | 1/15.592 |

**Bonus ortalamaları (temel bahsin katı):**
- Lab 96,15×.
- Super 480,75×.
- Mystery içinde Lab 99,1×, Super 518,4×, **Hidden 3.688,1×**. Hidden, Super'ın ~7,1 katı ödüyor.

Mystery sonuçları tam olarak yayınlandığı gibi: %10 boş, %20 Lab, %35 Super, %35 Hidden.

**Doğal RTP'ler ve eğme:**
- Doğal (ağırlıksız) RTP'ler %88,4–110,2 arasında.
- Ağırlık eğmesi küçük, |λ| ≤ 0,05. Codex sürümünde bu sapma %72–513 idi.

**Risk göstergeleri:**
- Base std sapması 19,6 (≥0,6).
- Catalyst ETL>40× 0,769 (<0,8).
- Max ödeme 25.000× (≤1.000.000×).
- En yüksek maliyet 500× (≤50.000×).

Kaynaklar: [math/report.json](math/report.json) ve bağımsız doğrulama [math/validation.json](math/validation.json). Doğrulama 600.036 book/CSV satırını tek tek okudu; RTP CSV'den %96,149927–96,150008 çıktı. Book/CSV/motor eşleşmesi bütün modlarda tamam. Sonuç: **Some checks failed**: base oyunda tetiklenen Super bonusların %55,4'ü stage geçiyor (kural: %50'nin altı, `stagesMostlyNotCleared`).

## 4. Studio'ya yükleme sırası

1. [Engine Studio](https://studio.engine.io/) → AsteraWorks ekibi → Fizz Lab. Yoksa oyunu oluştur ve adın katalogda benzersiz olduğunu kontrol et.
2. Yeni sürümün **matematik** alanına matematik ZIP'indeki 13 dosyanın hepsini yükle. Studio'nun otomatik matematik kontrollerini çalıştır; hata çıkarsa o çıktıya göre ilerle.
3. **Aynı sürümün** önyüz alanına önyüz ZIP'inin içeriğini yükle. Giriş dosyası `index.html` olmalı.
4. Medya alanında `preview-tile-3x4.png` (dikey kutucuk) ve `preview-cover-16x9.png` (yatay kapak) dosyalarını kullan. İkisinde de başlık zaten var.
5. Studio'nun verdiği gerçek oyun bağlantısıyla aşağıdaki kısa kontrolü yap. `sessionID` ve `rgs_url` Studio'dan gelmeli.
6. Ekip, dağıtım ve ödeme bilgilerini hesabından kontrol et. Bu paket onları değiştirmez.
7. Gönderim formunu tamamlayıp incelemeye gönder.

## 5. Gerçek oturumda son kısa kontrol

- Bakiyeden pahalı bir özellik seç: Spin/Space/otomatik oyun play göndermemeli, uyarı çıkmalı.
- Mystery'yi onayla: tur bitince seçili kalmalı, kapatınca Base'e dönmeli.
- Bonus toplamında COLLECT dışında bir yere dokun: ekran kapanmalı, ödeme bir kez eklenmeli.
- Free spins'te madalyonlar (+2/+3/+3/+4) okunmalı. Hidden'da sağda LAB MULT görünmeli.
- `lang=tr`, `lang=zz`, `social=true` (SC/GC) ve JPY dene.
- 1024×576, 800×450, 400×225 ve gerçek bir telefonda oyunu, kuralları ve replay'i aç; iOS Safari'yi ayrıca dene.

Yerelde headless Edge ve mobil emülasyon kullanıldı. Gerçek cihaz ve Safari denemesi sana kalıyor.

## 6. İnceleyiciye verilecek replay'ler

```text
?replay=true&game=<oyun-id>&version=<matematik-sürümü>&mode=<mod>&event=<id>&rgs_url=<gerçek-rgs>&amount=1000000
```

| Ne gösterir | mod / event |
|---|---|
| Base kayıp / kazanç / büyük / max | base / 1, 14, 13057, 10000005 |
| Base bonus tetikleme | base / 185 |
| Catalyst kayıp / bonus / büyük / max | catalyst / 1, 652, 12115, 10000005 |
| Lab stage geçmeden | lab / 1 |
| Lab stage 2 / stage 3+ | lab / 46, 104 |
| Super stage 3+ | super / 207 |
| Mystery boş / Lab / Super | mystery / 12, 7, 2 |
| Mystery → Hidden Lab, 4. aşamada çarpan açılır | mystery / 1 |
| Mystery max win | mystery / 2300 |
| Catalyst'ten organik Hidden | catalyst / 8707 |
| Orb Storm kayıp / kazanç / Final Surge büyük / max | storm / 28, 2, 4, 84913 |

Tam liste: [math/replay-ids.json](math/replay-ids.json). Replay aynı turu baştan oynatmalı ve cüzdanı çağırmamalı.

## 7. Paketleri yeniden üretmek

`FizzLab` klasöründe (Node 22.15+, Python 3):

```powershell
npm test
npm run verify
npm run release
```

Kural ya da parametre değişirse önce `npm run math`, sonra `npm run replays` çalıştır, ardından test, doğrulama ve tarayıcı kontrollerini yenile. `package-release.py`, tarayıcı kontrolünden sonra değişmiş dosyaları kabul etmez (`qa/browser-validation.json` hash'leri).

Resmi kaynaklar: [Engine inceleme talimatı](https://studio.engine.io/docs-content/prompt.md) · [onay yönergeleri](https://studio.engine.io/docs/approval-guidelines).
