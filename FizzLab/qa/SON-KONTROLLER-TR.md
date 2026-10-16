# Fizz Lab v0.7.0 — Son kontroller (16 Ekim 2026)

Engine'in resmi öz-denetim talimatına ([prompt.md](https://studio.engine.io/docs-content/prompt.md)) göre yapıldı. Kod okundu; oyun headless Edge'de preview istemcisi ve `tools/mock-rgs.js` ile çalıştırıldı.

**Özet:** 0 FAIL · 0 AT RISK · 4 madde insan kontrolü istiyor (217, 253, gerçek cihaz/Safari, Studio RGS).

## Bu sürümde düzeltilenler

| Sorun | Düzeltme |
|---|---|
| Bakiye yetmese de pahalı spin/alım atılabiliyordu | Preview, bakiyeyi sessizce `fiyat×10` kadar dolduruyordu. Kaldırıldı; yetmeyen bakiyede hiçbir yol play göndermiyor (#222) |
| Kazanç ekranı yalnızca COLLECT ile geçiliyordu | Overlay ekranı kaplamıyordu. Artık sayfanın her yerine dokunmak ya da Space/Enter ile geçiliyor |
| Üst kutu orb toplamını ve kazanç tahtasını örtüyordu | Codex'in `railHUD` kutusu kaldırıldı; odacıklı Fizz Rail'e madalyonlarla dönüldü, ×-rozeti rail'in altından çıkarıldı |
| Stage'ler çok kolay geçiliyordu | Eşikler 50/60/70/80, ödüller +2/+3/+3/+4 FS. Lab'lerin %61'i stage geçmeden bitiyor |
| Hidden Lab'de ×2 hilesi, FS orb'ları ×10 | Kaldırıldı. Hidden'da kalıcı Lab çarpanı var: ortalama 1.505×, Super'ın 3,4 katı |
| Stage oranları ağırlıkla zorla sabitleniyordu, doğal RTP %72–513 | Motor doğal olarak dengelendi: doğal RTP %90–113, eğme |λ| ≤ 0,19 |
| Bonus giriş başlığı "LAB BONUS" renksizdi | Sınıf düzeltildi |
| Kapak görselleri AI ile üretilmişti | Kodla çizilmiş kapaklar geri kondu; Codex dosyaları `%LOCALAPPDATA%\Temp\fizzlab-art-codex-ai-20261016` klasörüne taşındı |
| Catalyst metni "4× daha sık" diyordu | Yeni oranlarla "5×" (1/493 → 1/99) |

## Engine kontrol listesi

| # | Madde | Sonuç | Kanıt |
|---|---|---|---|
| 181 | Açılışta authenticate | PASS | `rgs/launch.js` host'u yalnızca `rgs_url`'den alıyor, `https://` ekliyor; mock ile 200 |
| 274 | Geçersiz `rgs_url` | PASS | `rgs_url=example.com` → "Connection problem" + Reload; oyun devam etmiyor |
| 183 | Spin play gönderir | PASS | Ağ kaydı: `/wallet/play` |
| 275 | Stake Engine yükleyicisi yok | PASS | Arama: oyuncuya görünen eşleşme yok |
| 213 | Başlık | PASS | "Fizz Lab"; yasaklı terim yok |
| 217 | Uygunsuz içerik | İNSAN | Semboller: jelibon, şişe, yıldız, kalp, mantar, göz. Çocuk ve şiddet yok |
| 253 | Mevcut oyunlardan ayrışma | İNSAN | Mekanik ilhamı Nuclear tarzı, ama tema, çizim ve mekanik birleşimi özgün |
| 242 | Bahis parametreleri authenticate'den | PASS | `money.levels(config)`; açılış `defaultBetLevel` |
| 187 | Aktif turda bahis geri yüklenir | PASS | `index.html` boot: `state.betIdx=levels.indexOf(round.amount)` |
| 219 | Para birimleri | PASS | `money.js` tablosu; JPY 0 ondalık, XSC/XGC "SC/GC" |
| 273 | Cent altı ödemeler | PASS | `format()` gerektiğinde 6 ondalığa kadar gösteriyor |
| 221 | 0× turda end-round yok | PASS | Ağ kaydı: kayıpta yalnızca play; kazançta play + end-round (`r.active`) |
| 222 | Yetersiz bakiyede play yok | PASS | `canAfford(cost())` Spin, Space, otomatik oyun ve satın almada; test: 1.500/4.500'lük alımlar kapalı, zorlanan onay reddedildi |
| 228 | Space bahis yapar | PASS | `window` keydown, `preventDefault`, menü/overlay açıkken çalışmıyor |
| 227 | Kaydırma yok | PASS | 4 boyutta `scrollWidth/Height` = viewport |
| 104 | Otomatik oyun onay paneli | PASS | Otomatik oyun düğmesi önce sayım panelini açıyor |
| 31 | >2× modlar onaylı | PASS | Catalyst, Storm ve Mystery fiyatlı onayla açılıyor; Lab ve Super fiyatlı onayla alınıyor |
| 107 | Ses kapatılabilir | PASS | Müzik ve Oyun sesleri ayrı kanal; Sessiz ana kanalı (masterGain) kapatır; kod sesleri `tone()` sessizde hiç çalmıyor |
| 25 | Mod başına RTP ve max win | PASS | Kurallar: 6 mod %96,50, max 25.000×; `report.json` ile eşleşiyor |
| 24 | Sembol ödemeleri | PASS | 10 sembol × 3 küme boyutu, bahse göre |
| 26 | Kazanç oluşumu | PASS | Küme, tumble, orb, 2 tumble kuralı, Golden Orb |
| 27 | Mod açıklama ve maliyetleri | PASS | 5 özellik + base; maliyetler `index.json` ile aynı |
| 29 | Free spins ve retrigger | PASS | 3/4/5 Bonus, spin sayıları, +3 retrigger, stage ödülleri |
| 235 | Kontrol rehberi | PASS | Kurallarda "Controls" bölümü |
| 185 | Genel feragat | PASS | Kurallarda tam metin |
| 266 | Mystery olasılıkları | PASS | Gösterilen %10/20/35/35, yayınlanan ağırlıklarla birebir (`report.outcomes`) |
| 193/195/194 | 1024×576 · 400×225 · 800×450 · 425×812 | PASS (yerel) | Ekran görüntüleriyle; son görünüm insan kontrolü |
| 223 | Çift dokunuş zoom kapalı | PASS | viewport `maximum-scale=1,user-scalable=no` + `touch-action:manipulation` |
| 239/240 | İngilizce ve bilinmeyen dil | PASS | `lang=zz` → İngilizce, anahtar sızıntısı yok |
| 77/225/188 | Social metinler | PASS | `findRestricted` sayfada 0 sonuç; testler 16/16 |
| 78 | SC/GC, `$` yok | PASS | XSC'de görünen metinde `$` yok ("100.00 SC") |
| 171–174, 243 | Replay | PASS | 400×225'te bahis €1.00, ×750, gerçek maliyet €750.00, PLAY; cüzdan çağrısı yok |
| — | Harici kaynak | PASS | Build'de harici URL yok |

## İnsan kontrolüne kalanlar

- Studio'nun gerçek RGS oturumuyla bir tur (yerel mock, gerçek sunucunun yerine geçmez).
- iOS Safari ve gerçek telefon.
- 217 ve 253 (içerik ve ayrışma) görsel incelemesi.
