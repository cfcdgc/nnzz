# Medusa Statuary — tasarım (AW31, AsteraWorks, 2 Aralık 2026 dalgası)

Durum (2 Aralık 2026, birleştirme ajanı): **oyun uçtan uca çalışıyor, paket `release/v0.1.0/`.** Matematik `math/DURUM.md` (bitti), sanat
`art/SANAT-DURUM.md` (bitti), sahne `game/sahne-oyun.js`, ses `ses/kaynak/istem.json` → `game/assets/ses/`. Ayrıntılı çalışma notu `NOTLAR.md`.
Slug `medusa-statuary`, port P=8860 (`tools/ayar.json`), marka `aw`, kit ui-core 0.3.4 (`kit-kur.js aw --tam --ikinci yok`; 2 Ara gecesi 0.3.0 → 0.3.1 → 0.3.2 → 0.3.3 → 0.3.4: oyunun kendi bonus giriş sahneleri, kart sayarken barda ikinci tutar yok, bonus toplamı oyunun kendi sahnesi).

## 0. Kararlar tablosu
| Tarih | Kim | Karar | Gerekçe |
|---|---|---|---|
| 2 Ara 2026 | şef (K1) | Oyun AW31 Medusa Statuary, mekanik ailesi **Özel** (son-3 kuralı: Mimic Küme · AW27 Hat · AW29 Yol) | `orkestra/k1-2aralik/K1.md` §0, §4 |
| 2 Ara 2026 | şef | **Tahta yuvarlak halka değil, dikdörtgen ≥ 6×5**; kazanan semboller Medusa'nın bakışıyla çarpanlı taş heykele döner, yerinde kalır (yapışkan, yeniden dönüş); çarpan heykelin kaidesinde yazar; Medusa tahtanın üstünden/arkasından uzanır, yılan saçları tahtaya değer | K1.md "Şef kararı": en riskli motor işi kaldırıldı, Mystery'nin sütun sütun inişi makarayla çalışır |
| 2 Ara 2026 | ajan | Tahta nesnesi = **heykel bahçesindeki dev mermer kaidenin ön yüzü** (tunç kalkan değil) | karar: ajan (kaide "heykel" fikrini doğrudan taşır, heykel çarpanlarının küçük kaideleri büyük kaidenin minyatürü olur; dikdörtgen kalkan Uppercut "Gaze of Medusa"nın tunç kalkan çağrışımına yakın) |
| 2 Ara 2026 | ajan | Izgara **6×5** (30 hücre), oyunda kare hücre ~88 px (1280×720) | karar: ajan (şef tabanı; kaide çerçevesi + bar bölgesiyle 88 px sığıyor; 6×6 hücreyi ~75 px'e düşürür) |
| 2 Ara 2026 | ajan | Medusa **yılan gövdeli gorgon**: üst gövde tahtanın sağ üst köşesinin arkasından yükselir, sağ kolu tahtanın üst pervazına uzanıp tırnağıyla heykele dokunur; yılan kuyruğu tahtanın arkasından geçip sol kenarı ve tabanı sarar (canlı çerçeve) | karar: ajan (maskot tahtaya fiziksel değer ve iş yapar; kesik bel kenarı yok, gövde kuyruğa dönüşüp tahtanın arkasına girer; "sağda yarım boy maskot" kalıbı değil) |
| 2 Ara 2026 | ajan | Palet: güneşli Ege bahçesi (krem gök, turkuaz deniz, beyaz mermer) + koyu **pas-yeşili (verdigris)** tahta zemini + zümrüt/zehir moru Medusa + tunç | karar: ajan (dalgadaki diğer beş oyunun gece mavisi / obsidyen / turkuaz-macenta / bordo / sodyum sarısı paletlerinden ayrı; Mimic'in mor tahtasına benzemesin diye tahta zemini mor değil) |
| 2 Ara 2026 | ajan | Kapak: yarı gerçekçi, baştan çıkaran ama ölümcül bakan Medusa, elinde çığlık atan minik taş savaşçı heykeli ("sıradaki sensin"), omzunda taşlaşma çatlağı | karar: ajan (kapak-tiklanma §2: yetişkin cazibe + tehdit + tavır; Uppercut'ın göz/ışın kompozisyonuna benzemesin diye kanca bakış ışını değil eldeki heykel) |

## 1. Tek cümlelik fikir
Tahta, Medusa'nın heykel bahçesindeki dev mermer kaidenin ön yüzüdür; Medusa kaidenin arkasından uzanıp yılan kuyruğuyla onu sarar,
baktığı kazanan sembolü gri taş heykele çevirir, heykel kaidesinde çarpanıyla yerinde kalır ve bir sonraki dönüşte de çarpar.

## 2. Kurallar (güncel; kaynak `math/DURUM.md`, `engine.js`)
- 6×5 makara, **11 hat** (5 satır + 6 sütun); her hat en iyi tek 3–6'lı yan yana dizisini öder (WILD yerine geçer). Dizide en az bir yeni
  sembol olmalı; kazanç = ödeme × dizideki kaide çarpanlarının toplamı (heykel yoksa ×1).
- Her ödeyen dizinin bir yeni sembolü **taş heykel** olur (kaide ×2, ×3, ×5, ×10, ×25, ×50, ×100, ×250, ×500, ×1000); ödeyen dizideki eski
  heykeller bir basamak çıkar. Yeni heykel oldukça respin; bitince heykeller ufalanır, tur biter.
- 3 / 4 / 5–6 BONUS madalyonu (yalnız açılış spininde, sütun başına en çok bir) → Stone Garden / Gorgon Glare / Unveiled (gizli, satılmaz).
  Bonuslar tut-ve-respin: sayaç 3 (Unveiled 4), her yeni heykel sayacı başa alır; Unveiled en az 300× öder.
- Modlar: base 1× · Hiss 3× (aç/kapa) · One Glance 100× (aç/kapa, bir satır WILD) · Stone Garden 100× · Gorgon Glare 300× ·
  Mystery Stare 300× (aç/kapa; kart yok, sonuç ücretli spindeki BONUS sayısı: %25 boş / %33 / %34 / %8). RTP her modda %96,22, maks. 10.000×.
- Semboller (K2 sayfası `art/k2/semboller.png`): düşükler 10 (gök mavisi) · J (limon yeşili) · Q (macenta) · K (turuncu) · A (güneş sarısı),
  sırlı taş + tunç kenar; yüksekler HELMET (tunç miğfer, kırmızı sorguç) · GRAPES (mor üzüm) · MIRROR (gümüş el aynası, camgöbeği cam:
  Perseus esprisi) · LYRE (altın lir); WILD (taçlı zümrüt yılan, rozetli), BONUS (yılan gözlü altın madalyon, rozetli);
  STATUE = taşlaşmış sembol + kaide çarpanı (örnek: taş miğfer "x5").
- Bonus adları K1'den (Hiss, One Glance, Stone Garden, Gorgon Glare, gizli Unveiled, Mystery Stare); **hiçbir adda "Gaze" yok.**
  AW mod seti ve RTP %96,15–96,30, maks. 10.000×: ORTAK-2aralik §3.

## 3. Görsel (K2)
Teslimler `art/k2/`: `k2-kare.png` (model karesi, stil hedefi), `k2-dizilim.png` (ayrı parçalardan kodla: `art/gen/k2_dizilim.py`),
`semboller.png`, `semboller-tahta.png`, `maskot-tam.png` (+ ikinci poz `maskot-poz-yanak.png`), `maskot-plan.md`, `kapak-taslak.png`,
`kapak-izgara.jpg`, `K2-DENETIM.md`, `olcum.json`. Ham dosyalar ve istemler `art/gen/raw/`, `art/gen/istem/`; defter `art/gen/spend.jsonl`.
