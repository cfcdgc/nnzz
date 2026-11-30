# BG6 Eye Owe You — K2 stil karesi brifi

Amaç: matematikten önce sahibe gösterilecek **tek** tam ekran kare (1280×720): tahta + gerçek boyda semboller + logo + maskot +
arka plan. Bahis barı yok; alt %13'te sahne (tezgâhın ön yüzü) devam eder. İstem bu oyun için sıfırdan yazıldı; ortak şablon ve
`studio-kit/docs/yontem-denemesi/` istemlerinden cümle alınmadı. Referans görsel verilmedi (karakter sızması dersi).

- Model `openai/gpt-5.4-image-2`, `quality=high`, `aspect=16:9` (çıktı 1536×864, LANCZOS ile 1280×720 JPEG).
- Betik `art/gen/gen.mjs` (oyun5'ten kopya), `CAP=0.45`. İstemler `art/gen/prompts/k2_v1.txt`, `k2_v2.txt`; ham çıktılar `art/gen/raw/`.
- Seçilen kare: **v1** → `K2-stil-karesi.jpg`. Karşılaştırma: `orkestra/k2/BG6-karsilastirma.jpg` (`tools/k2_compare.py`).

## İstem (v1, seçilen karenin istemi; İngilizce)

```text
A single finished main-game screen of an original slot game called "EYE OWE YOU", 16:9 landscape, viewed perfectly straight-on (flat, orthographic, no camera tilt). It is a hand-inked comic-book cel painting: thick black ink outlines with lively varying line weight, flat saturated colour fills, exactly one hard-edged shadow tone and one hard-edged highlight shape per form, a few halftone-dot patches. No gradients, no airbrush, no soft glow haze, no 3D render look, no photorealism.

THE IDEA IN ONE LOOK: a giant one-eyed monster pawnbroker hides behind his own display case and peeks over its top edge, appraising one single item on the board through a jeweller's loupe.

THE BOARD (the hero, biggest thing on screen): a pawn-shop security display case seen from the front. Its chunky gunmetal frame with brass corner plates and fat rivets spans from 26% to 74% of the image width and from 16% to 84% of the image height. Inside the frame is one flat, very dark plum-navy velvet panel (#16112A), with no tiles, no boxes and no borders behind the items; only four thin vertical brass security bars divide it into 5 columns. The panel holds a strict grid of 5 columns by 4 rows of equal square cells. Every cell contains exactly one big item that fills about 90% of its cell, so neighbouring items almost touch; all items are drawn at the same scale, bold, simple and readable at thumbnail size, each with its own colour and its own silhouette.
Row 1, left to right: red letter A; roll of green banknotes; teal number 10; gold tooth; violet letter Q.
Row 2: blue letter K; WILD sign; diamond ring; pink letter J; glass eyeball.
Row 3: gold tooth; violet letter Q; red letter A; BONUS ticket; blue letter K.
Row 4: pink letter J; glass eyeball; roll of green banknotes; teal number 10; diamond ring.
Item designs:
- Letters A, K, Q, J and the number 10 are fat "bling" pendant letters: thick polished gold rim, glossy flat enamel fill (A cherry red #F0353F, K royal blue #2F7BFF, Q violet #9B5CFF, J hot pink #FF4FA3, 10 teal #16C2B0), a small gold chain loop on top, one hard white glint.
- Roll of banknotes: a fat upright cylinder of green bills (#46B83D) held by a red rubber band, one loose bill corner curling off.
- Glass eyeball: a big cream-white sphere with a huge amber iris and black pupil, one crisp window highlight.
- Gold tooth: a chunky shining gold molar (#FFC21A) with two short roots and a four-point sparkle.
- Diamond ring: a short gold band carrying an oversized ice-blue cut diamond (#7FE9FF) with crisp flat facets.
- WILD sign: a matt black rounded sign plate with the word WILD in thick lime-green neon tube letters (#C8FF2E), three small gold balls hanging under it.
- BONUS ticket: a bright orange pawn ticket (#FF7A1A) with a perforated stub and a zig-zag edge, the word BONUS stamped across it in bold black letters, short cream rays fanning out behind it.

THE MONSTER (fused with the board, never standing beside it): he is behind the display case and far too big for the screen. Only the top slice of his face shows above the case, from the very top edge of the image down to the top rail of the frame, centred, about 30% of the image width and cropped by the top of the image: wrinkled teal skin (#2BB8A8, shadow #14857F), ONE enormous round eye in the middle of the forehead (about 11% of the image width) with a cream eyeball, a blazing yellow iris and a big black pupil looking down and to his left at the loupe, one heavy black eyebrow, big pointed ears with a gold earring, and a fat bulbous nose that droops over the top rail without covering any item. His mouth and chin are hidden behind the case. His hulking shoulders in a cream shirt and dark plum waistcoat rise behind the two top corners of the case. Four thick teal fingers with gold rings and chipped nails curl over the top rail near the left corner. His other huge hand reaches around the right side of the frame at the height of row 2, cuff with a red sleeve garter, gripping a thin brass telescopic rod that runs horizontally left across the board and ends in a large brass-rimmed jeweller's loupe exactly over the diamond ring in row 2, column 3. Through the lens the ring looks slightly magnified, with one hard curved glass highlight. A cream paper price tag on a short string hangs from the loupe rim with "x25" hand-painted on it in black. He is a goofy, greedy cartoon caricature, not a human, not realistic.

LOGO: in the top-left corner, from 3% to 20% of the width and 4% to 27% of the height, a hanging shop sign on two short chains with the three gold balls of a pawnbroker on top; on it the title in three stacked lines of chunky hand-painted comic lettering, "EYE" / "OWE" / "YOU", sunny yellow letters with black ink outline and a hard orange drop shadow; the O of OWE is drawn as a staring eyeball.

BACKGROUND (brighter, flatter and much less detailed than the board, so the dark board pops): the inside of a shabby present-day pawn shop at night, painted as large flat colour blocks in two or three tones. Warm mustard-yellow back wall (#E8B04A) with coral blocks (#F26B4E); tone-on-tone silhouettes of a shelf with a guitar and a trumpet, kept quiet. On the far left, below the logo, an old brass cash register and a bill spike with a few paper slips stand on the counter. On the far right a squat steel-blue safe with its door ajar and a gold glint inside, a pile of cash on top; above it a pink neon outline of three balls (a pawn sign without any letters) and a hanging pendant lamp throwing a hard-edged cone of light. A small barred window with deep blue night behind the monster's left shoulder.
The display case stands on a long dark red-brown wooden shop counter. The bottom 13% of the image is simply the front of that counter continuing to the very bottom edge: painted planks, a brass foot rail, a few stickers of worn paint. It is fully painted scenery.

TEXT RULES: the only words in the whole image are the title "EYE OWE YOU", the word "WILD" (once), the word "BONUS" (once) and the tag "x25". No other letters or numbers anywhere, apart from the A, K, Q, J and 10 items in the grid.

NOT IN THE IMAGE: no bet bar, no spin button, no buttons or icons, no balance or win numbers, no menu, no user interface of any kind; no black or empty strip at the bottom; no extra characters; no man standing at the side with crossed arms; no watermark or signature.
```

## v2'de değişenler (tek düzeltme turu)
v1'de semboller hücrenin enine ~%70'ini dolduruyordu ve vitrin istenenden genişti (hücreler kare değil). v2 isteminde yalnızca şunlar
değişti: çerçeve %27–%73 × %17–%84 ve "yaklaşık 5:4"; "PERFECTLY SQUARE cells", sembol hücrenin eninin ve boyunun ~%90'ı, "packed and
chunky, not sparse"; lup 2. satır 4. sütuna alındı (çubuk tek hücreyi geçsin); etiket küçültülüp mercek kenarına bağlandı; WILD levhası
"hücre kadar geniş". Tam metin `art/gen/prompts/k2_v2.txt`.

## 9 maddelik denetim (yönetmenin kendi gözü + `tools/k2_measure.py` kaba ölçümü)

| # | Madde | v1 (seçilen) | v2 |
|---|---|---|---|
| 1 | Tahta payı | çerçeve ≈ %64 g × %68 y (x %19–%83, y %21–%89). Küçük değil; kuralın (%43–48) **üstünde** geniş, hücreler ~145×112 px (kare değil) | ≈ %60 g × %70 y, alt kenar %91'e iniyor |
| 2 | Sembol doluluğu ve netliği | net, 12 sembolün silueti ve rengi ayrı; doluluk enine ~%70, boyuna ~%87 (**hedefin altında**); panelde nesne payı %56 | daha dolu (enine ~%77, boyuna ~%95; nesne payı %72) |
| 3 | Maskot bütünleşikliği, karikatür | geçti: vitrinin arkasından bakan dev, parmaklar üst rayda, sağ el çerçeveyi sarıp lupu tutuyor; tek dev göz lupa bakıyor | **kaldı**: göze tutulan ikinci küçük lup ve onu tutan **üçüncü el** var |
| 4 | Fotoğraf gerçekçiliği yok | geçti (mürekkep kontur, düz renk, sert gölge) | geçti |
| 5 | Logo okunur | geçti ("EYE OWE YOU", O harfi göz, asılı tabela + üç top) | geçti |
| 6 | Alt şerit boş/siyah değil | geçti: tezgâh önü + pirinç ray; ama koyu (ortalama parlaklık 42/255) | aynı |
| 7 | AI kusuru yok | küçük: fiyat etiketi BONUS fişinin köşesini örtüyor, çubuk ucu anahtar gibi; yazar kasada okunmaz küçük plaka | **üçüncü el** (açık kusur) |
| 8 | Marka diline uygun | geçti (Buns: kalın kontur, cel, kara mizah) | geçti |
| 9 | Eski karelerimize benzemiyor | geçti (yan duran adam yok, tahta büyük, tema yeni) | geçti |

**Karar (yönetmen):** v1 kaydedildi. v2 sembolleri daha dolu gösterse de maskotta üç el var; kusurlu karakter karesi sahibe
gösterilmez. v2 yalnızca "semboller bu boyda da okunuyor" kanıtı olarak `qa/k2_v2_1280.jpg`'de duruyor.

**K2 ile oyun arasındaki bilinen fark:** oyunda tahta kodla kurulur: **kare 114 px hücre**, çerçeve %48 × %68 (`TASARIM.md` §3).
K2'deki semboller ~100 px; aynı semboller 114 px hücrede ~%88–90 doluluk verir (yani aralar kapanır, tahta daralır, iki yanda
sahneye yer açılır). Baş dilimi K2'de ekranın üst %20'si, tasarımda %17,5.

## Harcama (`art/gen/spend.jsonl`)
| Çağrı | $ |
|---|---:|
| k2_v1 | 0,141976 |
| k2_v2 | 0,143056 |
| **Toplam** | **0,285032** (tavan 0,45) |
