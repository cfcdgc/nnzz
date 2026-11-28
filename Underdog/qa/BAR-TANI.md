# AW17 Underdog — "Poor bet UI bar" tanısı (27 Kasım 2026)

Soru: aynı AW v3 "Mühür" kit barı Bonelegs'te (AW18, yayında) geçti, Underdog'da "Poor bet UI bar" aldı. Bar kitte ve iki oyunda piksel
düzeyinde aynı (aynı DOM kutusu: 1280×720'de x 222–1058, y 603–716; 720×1280'de 100–620 / 1065–1270; 390×844'te 6–384 / 683–836).
Fark sahnede olmalı. Ölçüldü.

## Yöntem (yeniden üretilebilir)
- `node tools/bar-olc.js --etiket once|sonra`: oyunu adımlı saatle 1280×720, 720×1280, 390×844'te boşta açar; kare + barın DOM kutuları +
  çerçeve kutusu (`SahneOyun.kutu`) + sahne nesnelerinin ekran kutuları → `qa/bar/<etiket>.json`, `qa/bar/<etiket>-<boyut>.jpg`.
- Bonelegs aynı araçla **yalnız okunarak** çekildi (`--kok ../YagaHut/game --motor ../YagaHut/engine.js`; kendi sunucumuz, Bonelegs'in
  hiçbir betiği koşulmadı, klasörüne yazılmadı) → `qa/bar/bonelegs-*.jpg`. Bonelegs çerçeve kutusu `orkestra/kanit/AW18-ozet.md`'den (328,57–949,598).
- `python tools/bar-tani.py ...` → `qa/bar/once-olcum.json`, `qa/bar/sonra-olcum.json`. "Bar çevresi zemin" = barın solu + sağı + barın 60 px
  üstündeki şerit, çerçevenin içi hariç. Parlaklık Rec.709 luma (0–255); "koyu pay" luma < 50; "parlak pay" luma > 140; kontrast oranı WCAG
  formülü (zemin ↔ bar levhası).

## Sayılar
| Ölçü | Underdog 26 Kas (v0.1.0) | Bonelegs (geçti) | Underdog v0.2.0 |
|---|---|---|---|
| **1280×720** çerçeve yüksekliği | %67,4 (485 px) | %75,1 | **%74,1** (533,7 px) |
| çerçeve eşiği ↔ bar üstü | **−9 px** (eşik barın altına giriyor, spin düğmesi çerçevenin sağ alt köşesine biniyor) | +5 px | **+8 px** (eşik barın üstünde biter, aradaki kaide görünür) |
| bar çevresi zemin parlaklığı | 97,6 | 91,0 | 55,7 |
| bar çevresi **koyu pay** (luma < 50) | **%3,2** | %17,2 | %64,3 |
| bar çevresi doygunluk | 43,2 | 56,5 | 29,7 |
| zemin ↔ levha kontrast oranı | 3,04 | 2,74 | 1,58 |
| bara değen/yakın sahne nesnesi | köpek kâsesi **0 px** (BUY BONUS kalkanına değiyor), taş direk 45 px (spin) | — | kaide 0 px (bilerek: barın arkası); direk yatayda > 60 px, dikeyde 21–38 px (kayaların arkasında, değmiyor) |
| **720×1280** çerçeve ↔ bar | **106 px** boşluk (açık sis, parlak pay %46) | (ayaklar boşluğu dolduruyor) | 15 px (kaide), koyu pay %94 |
| **390×844** çerçeve ↔ bar | **110 px** boşluk (parlak pay %75) | — | 8 px, koyu pay %65 |
| dikey tahta genişliği (720×1280) | %84 | — | %94 |

## Karar (sonuç)
Bar çevresinin **parlaklığı** tek başına neden değil: Bonelegs'in barının çevresi Underdog'unki kadar aydınlık (91 ↔ 98), dikeyde daha da
aydınlık (162–207 ↔ 136–169). Ölçülen farklar şunlar: (1) Underdog'da çerçevenin eşiği barın **9 px altına** giriyordu, bar tahtanın alt
kenarına "yapışık" ve spin düğmesi çerçevenin köşesine biniyordu; Bonelegs'te 5 px boşluk var. (2) Barın çevresinde koyu biçim yoktu
(%3,2 koyu; Bonelegs %17,2): siyah levha süt gibi turkuaz sisin içinde tek koyu kütleydi, "yapıştırılmış levha" okuması bu. (3) Köpek kâsesi
BUY BONUS kalkanına değiyor, taş direk spin düğmesinin 45 px yanındaydı: bar sahne nesneleriyle çarpışıyordu. (4) Dikeyde tahta ile bar
arasında 106–110 px boş, aydınlık sis vardı: bar hiçbir şeye basmıyordu. (5) Tahta küçüktü (%67,4), bar oransal olarak baskındı.
Sorun **kitte değil, sahnede**: kit barına dokunulmadı, `orkestra/istekler-kit.md`'ye satır yazılmadı.

## Yapılan (hepsi sahnede, `game/sahne-oyun.js` + yeni boyalı parça)
- Yeni boyalı parça (1 görsel, 0,181 $, `art/gen/raw/base.png`, kesim `art/build_ground.py`): **bazalt kaide** (`props/dais.webp`, çerçeve onun
  üstünde durur, barın arkasında devam eder) ve iki **koyu ön plan kaya yığını** (`props/rocksL`, `rocksR`, sol/sağ alt köşe, barın iki
  ucunun arkası). Bar artık koyu taşın önünde duruyor.
- Yerleşim: çerçevenin eşiği bütün boyutlarda barın üstünde biter (yatayda +8 px; `checks boyut` yeni kontrol: "the frame ends above the bar");
  tahta + çerçeve %74,1 (`checks boyut`: ≥ %74 kontrolü). Dikeyde kapı bloğu bara oturur.
- Kâse BUY BONUS'un yanından sol kayaların üstüne taşındı; taş direk x 1118 → 1222 (spinden uzak); dikeyde direğin ayağı barın 40 px üstünde.
- Kontrast oranı 1,58'e düştü (zemin koyu): bar levhası artık koyu zeminin parçası gibi okunuyor, ayrımı kitin kendi altın kenarı ve
  beyaz yazısı yapıyor (kit ölçüsü değişmedi: `ui-olcum aw` 820/820). karar: ajan (3★ referanslarda bar koyu sahne zemininde duruyor;
  okunurluk levhanın içindeki beyaz/levha kontrastından geliyor, dış kontrasttan değil).

## Doğrulanmayan
- Hakemin "Poor bet UI bar" etiketinin gerçek nedeni bilinmiyor (geri bildirim yok); yukarıdakiler ölçülen farklar, nedensellik kanıtlanmadı.
- Bonelegs dikey çerçeve kutusu ölçülmedi (yalnız zemin ölçüleri).
- Kanıt: `orkestra/kanit27/AW17-bar-once-sonra.jpg`, `AW17-dikey.jpg`.
