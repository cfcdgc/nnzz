# BG32 Rat Knotwork — tasarım (BunsGame oyun 11, slug `rat-knotwork`, port 8870–8879)

> 2 Aralık 2026: K2 → matematik + sanat → birleştirme (kit ui-core 0.3.0 + buns 3.2.2). Kurallar §2, sahne `game/sahne-oyun.js`,
> oyun nesnesi `game/oyun.js`, yükleme notu `YUKLEME-TR.md`, çalışma notu `NOTLAR.md`.

## 0. Kararlar tablosu
| Tarih | Kim | Karar | Gerekçe |
|---|---|---|---|
| 2 Ara 2026 | şef (K1) | Rat Knotwork; Küme+tumble 7×6, 5+ komşu; düğümdeki fare sayısı çarpan | `orkestra/k1-2aralik/K1.md` §1, §7 BG32-A, şef kararı (6'lı set kabul) |
| 2 Ara 2026 | şef (K1) | Bonus adları: ante Gutter Run · tek spinlik Big Squeak · 3-scatter Rat Race · 4-scatter Sewer Court · Mystery Mystery Grate · gizli 5-scatter King of the Drains | K1 §7 (matematik aşamasında ölçülür; K2 yalnız görsel) |
| 2 Ara 2026 | ajan | Tahta = dik duran dökme demir kanalizasyon ızgarası; sütunlar arasında ızgara çubukları | "Tahta bir nesne" (HEDEF-TARZ §2.1); hücre kutusu yerine ızgara aralıkları |
| 2 Ara 2026 | ajan | Fare Kral ızgaranın **sağ direğinin arkasında**, sol pençesi sağ üst köşeye kanca gibi takılı; kuyruğu direkten aşağı iner, sağ altta 4 çete faresiyle düğüm + pirinç künye "x4" | Maskot tahtaya değer ve iş yapar; çarpan göstergesi düğümün kendisi (K1 fikri) |
| 2 Ara 2026 | ajan | Palet: arka plan soğuk turkuaz-arduvaz tünel + sarı sodyum lamba havuzları; çerçeve is siyahı demir + pas turuncusu; zehir yeşili yalnız tek damla | İlk kare (tamamen turuncu tuğla) tek ton %57 ölçtü; soğuk tünelle %39'a indi (gorsel-kurallar §6.4 ≤ %40) |
| 2 Ara 2026 | ajan | Tahta zemini düz #262a33 (V 0,20), siyah değil | İlk karede koyu piksel %24,7 (sınır %15); bu renkle %6,7 |
| 2 Ara 2026 | ajan | Semboller: 4 yüksek (yakut yüzük kırmızı, kumbara pembe, peynir sarı, ganimet çuvalı lacivert) + 10 J Q K A (turkuaz, limon yeşili, mor, mandalina, kırmızı; perçinli emaye dökme demir) + WILD (kralın kaşık-gazoz kapağı tacı, mor kadife rozet) + BONUS (sarı gözlerin baktığı aralık logar kapağı) | Net semboller kuralı: tek nesne, ayrı renk + siluet; BONUS = K1'in "sarı gözlü logar kapağı" Mystery heyecanı |
| 2 Ara 2026 | ajan | K2 ölçümü kodla dizilen `k2-dizilim.png` üzerinde; `k2-kare.png` stil hedefi | Model ızgara çerçevesini %11 kalın çizdi (hücre 69 px); 9 dilimle inceltildi, hücre 88 px (gorsel-kurallar §6.8) |

## 1. Tek cümlelik fikir
Tahta, şehir kanalizasyonunun dik duran dökme demir ızgarasıdır; taçlı, altın dişli Fare Kral ızgaranın sağ direğine tutunup
pençesini köşeden içeri sokar ve kazanan kümeleri ızgaradan aşağı sürükletir; her tumble'da kuyruk düğümüne bir çete faresi daha
bağlanır ve düğümün künyesindeki sayı (düğümdeki fare sayısı) çarpandır.

## 2. Kurallar (güncel: `engine.js` T bloğu, `math/OLAYLAR.md`, `math/report.json`; birleştirme 2 Ara 2026)
- Küme + tumble, 7 sütun × 6 satır; **5+** yatay/dikey komşu aynı sembol öder (küme boyu sütunları 5 · 6 · 7 · 8-9 · 10-12 · 13-16 · 17+).
  WILD (kralın tacı) küme içinde her sembolün yerine geçer, tek başına ödemez. BONUS (logar kapağı) yalnız açılış düşüşünde,
  sütun başına en çok bir; tumble'larla düşer.
- **Fare Düğümü:** kuyruğa bağlı fare sayısı çarpandır, künye gerçek değeri yazar: 1→×1, 2→×2, 3→×3, 5, 8, 12, 20, 30, 45, 65, 100,
  150, 250, 350, 500, 750, 17+ fare →×1000 (`E.LADDER`). Her kazanan adım o adımdaki düğümle çarpılır, adımdan sonra +1 fare.
  Tabanda her spin ×1 ile başlar ve spin sonunda düğüm çözülür; bedava spinlerde düğüm hiç çözülmez.
- Bonuslar: **Rat Race** 3 BONUS / 100× alım, 8 spin (+3), 8 fareden (×30). **Sewer Court** 4 BONUS / 300× alım, 10 spin (+3),
  4 fareden (×5), her bedava spinden önce +1 fare. **King of the Drains** (gizli, satılmaz) 5+ BONUS ya da Mystery, 6 spin (+2),
  8 fareden, her tumble +2 fare, her spin açılışında en az bir küme, en az 300× öder (`floor` olayı). Bedava spinde 3+ BONUS
  ek spin verir (en çok 30 spin).
- **Big Squeak** (tek spin, 100×, aç/kapa): düğüm gizli 8–17 fareyle başlar (×30 … ×1000), açılışta küme garanti.
  **Gutter Run** (ante 2×, aç/kapa): BONUS sıklaşır (Rat Race ~14 kat sık). **Mystery Grate** (300×, aç/kapa, kartsız):
  satın alma spininde düşen BONUS sayısı sonuçtur, 3/4/5 = Rat Race %68,4 / Sewer Court %26,8 / King of the Drains %4,8, boş yok.
- RTP her modda %96,69; maks. 5.000× (her modda doğal turla); taban std 6,520 (≤ 7,5). Ayrıntı `math/DURUM.md`.
- Sahne: tahta + çerçeve 1280×720'de ekran yüksekliğinin ~%82'si; Fare Kral sağ direğe pençesiyle tutunur (yatayda),
  dikeyde ızgaranın üst kirişinde durur; düğümde en çok 6 fare görünür, gerisi künyedeki sayıda (şef notu).

## 3. Görsel tanım (K2)
- Marka dili Buns: kalın mürekkep konturlu cel, düz doygun renk, tek sert gölge, tek sert parlama. Kara mizah + para.
- Dosyalar `art/k2/` (teslim), istemler `art/gen/istem/`, ham çıktılar `art/gen/raw/`, harcama `art/gen/spend.jsonl`.
- Dizilim betiği `art/k2/dizilim.py` (yerleşim ölçüleri `art/k2/dizilim.json`): tahta dış 296–984 × 8–626 px
  (%53,8 G, %85,8 Y, alt kenar %86,9), iç alan 7×6, hücre 88 px, logo sol üst ~262 px (%20 G).
- Denetim `art/k2/K2-DENETIM.md`; maskot montaj planı `art/k2/maskot-plan.md`.
