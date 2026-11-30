# AW18 BONELEGS — K2 stil karesi brifi (25 Kasım 2026)

Bu oyuna özel, sıfırdan yazılmış istemler. Ortak şablon ve `studio-kit/docs/yontem-denemesi/` kullanılmadı (o klasör açılmadı).
Model `openai/gpt-5.4-image-2`, `quality=high`, `aspect=16:9` (çıktı 1536×864), betik `art/gen/gen.mjs` (`CAP=0.45`).
Kare: tahta + gerçek boyda semboller + logo + maskot (kulübe) + arka plan; **bahis barı yok**, alt %13'te sahne devam eder.
İzin verilen yazı: `BONELEGS`, `WILD`, `BONUS` ve sembol harfleri (10 J Q K A). Çarpan rakamı bilerek yok (oyunda kodla boyanmış rakam gelir).

## Üretimler
| Ad | İstem dosyası | Referans | Maliyet | Sonuç |
|---|---|---|---:|---|
| `k2_v1` | `art/gen/prompts/k2_v1.txt` | yok | 0,141 $ | atıldı (aşağıdaki denetimde 3 maddede kaldı) |
| `k2_v2` | `art/gen/prompts/k2_v2.txt` | `raw/k2_v1.png` (düzen kılavuzu) | 0,150 $ | **seçildi** → `K2-stil-karesi.jpg` (1280×720) |
| Toplam | | | **0,291 $** | tavan 0,45 $; üçüncü üretim yapılmadı (kural: en çok bir düzeltme) |

Ham dosyalar `art/gen/raw/k2_v1.png`, `k2_v2.png`; günlük `art/gen/spend.jsonl`.
Karşılaştırma sayfası: `orkestra/k2/AW18-karsilastirma.jpg` (üstte K2, altta King Coin ve Vampire 1000).

## 9 maddelik öz denetim (yönetmenin gözü; ölçüler 1280×720'de gözle, ±%1; parlaklık ölçümü betikle)
| # | Madde | v1 | v2 (seçilen) |
|---|---|---|---|
| 1 | Tahta payı | iç ızgara ~%46 G × %68 Y; eşik alt kenarı ~%90 | aynı düzen: iç ızgara ~%46 G × %68 Y (hedef %40 × %71,5), çatı ~%17 kalın (hedef %9,5), eşik ~%90'da (hedef %84), kütüklerle çerçeve ~%54 G (hedef ≤ %48). **Kısmen**: tahta büyük ve odakta ama ~%5 aşağıda ve hücre ~118×98 px (kare değil) |
| 2 | Sembol doluluğu ve netliği | net; WILD kazan gibi çıktı, `H4` kazanla **karışıyor** → kaldı | 12 sembol de tek bakışta ayrı; WILD artık kızgın kadeh havan. Dikeyde ~%90 dolu, **yatayda ~%75** (komşular arasında 25–30 px boşluk; referansta neredeyse değiyor) |
| 3 | Maskot bütünleşikliği ve karikatür | kulübe = tahta, bacaklar taşıyor; bacak/kafatası yarı gerçekçi → zayıf | kulübe = tahta; bacaklar ve kafalar daha dolgun-karikatür. Geçti; bacak pullarında hâlâ fazla ince doku |
| 4 | Fotoğraf gerçekçiliği yok | yok ama ayrıntılı yarı gerçekçi boyama | yok; stilize boyama |
| 5 | Logo okunur | evet | evet (`BONELEGS`, kemik harf + ateş); genişliği ~%24 (hedef %15–18), sol çitin üstünü örtüyor |
| 6 | Alt şerit boş/siyah değil | dolu | dolu (ayaklar, yosun, kök, mantar, sis); alt %13 parlaklığı 59/255 |
| 7 | AI kusuru yok | 6 yerine **4 fener** → kaldı | yazım doğru, ızgara istenen 25 hücreyle birebir, uzuv/pençe sayısı doğru; **yine 4 fener** (istem açıkça 3+3 dedi). Tasarım kararı açık (aşağıda) |
| 8 | Marka diline uygun | arka plan tahta kadar koyu (yan arka plan 57, tahta 52) → kaldı | arka plan tahtadan parlak (yan arka plan 107, tahta 66) ve daha soluk (doygunluk oranı 0,79; Uppercut ölçüsü ~0,79; iç ızgara x 350–940, y 125–615 ile yan şeritler x<230, x>1050 karşılaştırıldı). Geçti |
| 9 | Eski karelerimize benzemiyor | benzemiyor | benzemiyor: sağda duran adam yok, küçük tahta yok, boş şerit yok |

**Açık kalan:** fener sayısı. Model iki denemede de yan başına 2 fener çizdi (yan boşluk %23, kafa ~%8 genişlik; 3 kafa logo ve
dizlerle çakışıyor). Tasarım 6 fener diyor; **4 fener (2+2) kurallarla aynen çalışır** (toplam en çok ×2000) ve K2'deki
okunurluğu korur. Üretimde fenerler ayrı sprite olduğu için sayı yerleşim kararıdır; şefe bırakıldı.

## İstem 1 — `k2_v1` (referanssız, sıfırdan)
```text
A finished main-screen screenshot of a premium online slot game called "BONELEGS", 16:9 landscape, shown full screen with NO betting bar, NO buttons, NO HUD and NO interface panels of any kind.

THE ONE IDEA: the reel board IS Baba Yaga's crooked wooden hut standing on two giant chicken legs. The player looks straight at the front wall of the hut; the wall is cut open and the 5x5 symbol board sits inside it like a dark room. The hut is the game's mascot: there is no separate character standing beside the board.

ART STYLE: chunky, full-volume stylized digital painting in the manner of a top-tier cartoon slot studio: exaggerated toy-like proportions, fat rounded forms, saturated colour, soft but crisp shading with clear highlights and bounce light, rich painted materials (weathered wood, bone, iron, gold, glossy lacquer). No ink outlines or only a very thin dark edge. Absolutely not photorealistic, no photographic textures, no real people, no 3D-render plastic look, no flat vector look. One consistent painting hand over the whole image.

COMPOSITION (percent of the image, x from the left, y from the top):
- The hut's front wall with its frame spans x 27% to 73% and y 6% to 84%; it is horizontally centred and is the largest, sharpest, darkest thing on screen.
- The frame is thin (about 3% of image width each side): stacked round log ends at the left and right corners, a sagging plank sill at the bottom, and at the top a heavy crooked eave of mossy shingles and straw that overhangs a little wider than the walls (x 24% to 76%) and runs off the top of the image. In the middle of the eave sits ONE small round dormer window like a single eye, with two tiny glowing orange eyes peering out of the darkness inside. A bent stone chimney stub leans at the top right corner with a curl of pale smoke.
- Inside the frame the board floor is one flat, very dark soot-plum colour (almost black, #15101a) with only four faint vertical plank seams separating the five columns. No tiles, no boxes, no individual frames behind the symbols.
- Under the hut two thick, scaly, orange-yellow chicken legs are bent in a deep squat like a brooding hen: the knees jut out sideways just beside the lower corners of the frame (around x 22% and x 78%, y 78%), and the huge three-toed feet with chunky black claws are planted wide on the ground at the bottom-left and bottom-right (around x 9% to 24% and x 76% to 91%, y 86% to 99%). The legs clearly carry the hut; a few fluffy feathers show where they meet the floor beams.
- On each side of the hut stands a short crooked fence of three tall sharpened stakes, and on top of each stake sits a big cartoon skull lantern (each skull about 8% of image width). Left fence skulls at about x 7% to 19%, y 28%, 46%, 64%; right fence skulls at about x 81% to 93%, y 20%, 40%, 60%. The top skull of the left fence is LIT: its eye sockets and jaw blaze with bright fire-orange flame that throws warm light onto the stake and the hut wall. The other five skulls are dark with only a faint ember deep in the sockets.
- The painted game logo "BONELEGS" sits in the top-left corner (x 2% to 19%, y 3% to 18%): fat letters carved from pale bone with orange fire glow behind them and a small chicken footprint as an ornament, slightly overlapping the eave corner.
- The bottom 13% of the image is NOT empty and NOT black: the scene simply continues there with mossy forest ground, gnarled roots, a few red toadstools, fallen birch leaves, low drifting mist and the two big chicken feet.

THE 25 SYMBOLS: every cell holds exactly one big, bold, instantly readable symbol that fills about 90% of its cell so that neighbouring symbols almost touch; all symbols are the same scale, sit directly on the dark floor, and are lit as glossy, volumetric painted objects with a soft dark drop shadow. Fill the grid exactly like this, row by row from the top, left to right:
Row 1: A, CAT, 10, DOLL, K
Row 2: GOOSE, Q, WILD, J, EGG
Row 3: K, CAULDRON, A, BONUS, 10
Row 4: DOLL, J, EGG, Q, CAT
Row 5: 10, BONUS, K, GOOSE, CAULDRON
Symbol designs:
- "10", "J", "Q", "K", "A": fat, chunky letterforms cut from thick slabs of lacquered wood with a bevelled bone-white rim and a few carved folk notches, each in ONE strong saturated colour: 10 = teal, J = azure blue, Q = magenta, K = lime green, A = amber orange.
- CAT: the head of a fat black witch's cat, indigo-violet fur with a cool rim light, enormous round yellow eyes, tiny fangs in a smug grin.
- DOLL: a glossy crimson-red wooden nesting doll with a gold kerchief and a sly painted smile.
- EGG: a large gleaming golden egg with one jagged glowing crack.
- CAULDRON: a squat black iron cauldron brimming over with bubbling toxic-green brew.
- GOOSE: the white head and curved neck of a mean swan-goose with an orange beak and one angry eye.
- WILD: a heavy iron mortar with a bone pestle sticking out, fire glowing through cracks in the iron, and a ribbon across it with the word "WILD" in flaming orange letters.
- BONUS: a round bone-framed porthole window, pitch dark inside with two large glowing acid-green eyes, golden rays behind it and a red ribbon across the bottom with the word "BONUS".

BACKGROUND: a moonlit Slavic birch forest at night, painted softer, brighter, hazier and with much less detail than the hut: pale birch trunks fading into blue-green mist, a large low full moon behind thin clouds at the upper right, a few distant fireflies. It must not compete with the board. Colour script: cool misty blue-green night everywhere, weathered grey-brown wood with teal moss on the hut, and fire-orange only on the lit skull, the dormer eyes, the WILD symbol and the logo glow.

TEXT RULES: the only words anywhere in the image are the logo "BONELEGS", the word "WILD", the word "BONUS", and the symbol glyphs 10, J, Q, K, A. No other letters, numbers, labels, watermarks, signatures or UI.
```

## İstem 2 — `k2_v2` (düzeltme; `k2_v1.png` yalnızca düzen kılavuzu olarak verildi)
```text
The attached image is the previous draft of the main screen of the slot game "BONELEGS". Keep its overall layout, its 16:9 framing, its logo, and the exact contents and order of the 25 symbols, and repaint the whole picture as one new finished image with the corrections below. No betting bar, no buttons, no HUD, no interface panels.

THE ONE IDEA (unchanged): the reel board IS Baba Yaga's crooked wooden hut standing on two giant chicken legs. The hut is the mascot; no separate character stands beside the board.

CORRECTION 1 - PUSH THE CARTOON STYLIZATION. Repaint everything as chunky, full-volume stylized cartoon painting, like a top-tier cartoon slot studio: fat rounded toy-like forms, exaggerated proportions, big simple shapes, saturated colour, soft but crisp shading, far fewer tiny details and no fine realistic texture anywhere. Nothing may look semi-realistic or anatomical.
- The skull lanterns become funny-scary CARTOON skulls: oversized round cranium, huge round eye sockets, tiny nose hole, a small jaw with a few big square teeth. Toy-like, not anatomical.
- The chicken legs become chunky cartoon legs: a few large rounded scale plates, fat toes, big glossy black claws, fluffy feather tufts at the top. Keep them bent in the same wide squat, clearly carrying the hut, with both feet planted at the bottom-left and bottom-right corners of the image.
- The logs, shingles and straw of the hut become bigger, simpler, rounder shapes.

CORRECTION 2 - SIX LANTERNS. There must be exactly THREE skull lanterns on the left fence and exactly THREE on the right fence, six in total, each on its own tall crooked sharpened stake, each skull about 7% of the image width, arranged at three clearly different heights on each side so that no skull hides another and none overlaps the logo or the board. Only ONE of the six is lit: the top skull on the left blazes with bright fire-orange flames from its eye sockets and jaw. The other five are dark with a faint ember glow deep in the sockets.

CORRECTION 3 - NEW WILD SYMBOL. The WILD symbol in row 2, column 3 must no longer look like a pot or cauldron. Paint it as Baba Yaga's flying MORTAR: a tall goblet-shaped mortar of red-hot glowing iron (narrow waist, flared rim, small round foot), glowing orange like molten metal, with a thick white bone pestle sticking out of it diagonally and a short comet tail of sparks, and a dark ribbon across it carrying the word "WILD" in bold pale letters. Its tall glowing silhouette must be unmistakably different from the squat black CAULDRON symbol with green brew.

CORRECTION 4 - BRIGHTER, SOFTER BACKGROUND. The birch forest behind the hut must be clearly LIGHTER in value, hazier and simpler than the board: luminous blue-green moon mist, big soft shapes, pale birch trunks dissolving into fog, a large glowing full moon at the upper right, almost no small detail, like a softly blurred painted backdrop. The hut and the board stay the darkest and sharpest things in the picture.

CORRECTION 5 - PROPORTIONS. The hut's front wall with its thin frame spans x 27% to 73% of the image width and y 6% to 84% of the image height (the bottom sill ends at 84%, not lower). The 5x5 grid has SQUARE cells. Every symbol fills about 90% of its cell so that neighbours almost touch, all at the same scale, sitting directly on one flat, almost black soot-plum floor with only four faint vertical plank seams; no tiles or boxes behind symbols. The bottom 13% of the image continues the scene (mossy ground, roots, red toadstools, fallen leaves, low mist, the two big feet) and is never empty or black.

UNCHANGED CONTENT. Top eave of mossy shingles and straw running off the top of the image, one small round dormer window in the middle of the eave with two glowing orange eyes inside, a bent chimney stub with pale smoke at the top right, stacked round log ends at both sides of the board. Painted logo "BONELEGS" in fat bone letters with fire glow in the top-left corner (about 17% of image width).
Grid, row by row from the top, left to right:
Row 1: A, CAT, 10, DOLL, K
Row 2: GOOSE, Q, WILD, J, EGG
Row 3: K, CAULDRON, A, BONUS, 10
Row 4: DOLL, J, EGG, Q, CAT
Row 5: 10, BONUS, K, GOOSE, CAULDRON
Symbols: fat lacquered-wood letters with a bone-white bevelled rim (10 = teal, J = azure blue, Q = magenta, K = lime green, A = amber orange); CAT = fat black witch's cat head with indigo-violet fur and huge yellow eyes; DOLL = glossy crimson nesting doll with gold kerchief; EGG = gleaming golden egg with one glowing crack; CAULDRON = squat black iron cauldron brimming with toxic-green brew; GOOSE = white head and neck of a mean swan-goose with an orange beak; BONUS = round bone-framed porthole with two glowing acid-green eyes in the dark, golden rays behind and a red ribbon with the word "BONUS".

TEXT RULES: the only words in the image are the logo "BONELEGS", "WILD", "BONUS", and the glyphs 10, J, Q, K, A. No other letters, numbers, labels, watermarks or UI.
```

## Sonraki sayfalar için istem notları (K2'den çıkan dersler)
- "3 fener" gibi sayılar tam kare istemde tutmuyor; sayıya bağlı öğeler ayrı sprite sayfasında (F1) üretilir.
- "Square cells" tutmadı (hücre 118×98); oyunda ızgara kodla 103×103 kurulur, semboller sayfadan kesilip %90 doldurulur.
- Karikatür itmesi işe yaradı: "big simple shapes, far fewer tiny details, toy-like, not anatomical" her sayfada yinelenecek.
- Arka plan için "clearly lighter in value, hazier and simpler than the board" ölçümle doğrulandı (57 → 107).
- Stil referansı olarak tam kare verilebilir (karakter çoğalması olmadı), ama sembol sayfalarında yalnızca harf kırpması verilecek.
