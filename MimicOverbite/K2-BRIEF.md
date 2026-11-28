# AW21 MIMIC OVERBITE — K2 stil karesi brifi (27 Kasım 2026 koşusu)

Bu oyuna özel, oyunun tek cümlelik fikrinden sıfırdan yazılmış istemler (ortak şablon yok; Bonelegs brifi yalnızca yöntem için okundu,
cümleleri alınmadı). Model `openai/gpt-5.4-image-2`, `quality=high`, `aspect=16:9` (çıktı 1536×864), betik `art/gen/gen.mjs`
(Buns oyun7'den kopya, `CAP=0.60`, defter `art/gen/spend.jsonl`; anahtar yalnızca `~/.asteraworks/openrouter.env`, istekte başlık/ad yok).
Kare: tahta + gerçek boyda 42 sembol + logo + maskot (sandık) + arka plan; **bahis barı yok** (kit v3 "Mühür" barı kodla gelir), alt %12'de sahne sürer.
İzin verilen yazı: `MIMIC OVERBITE`, `WILD`, `BONUS`, diş etiketleri `x2` `x5`, sembol harfleri (10 J Q K A).

**Tek cümle:** Tahta, zindanda ağzını açmış bir hazine sandığı canavarının ağzıdır; üst çenesindeki her azı dişi altındaki sütunun
çarpanıdır ve sandık o sütunda kazanan kümeyi ısırdıkça dişi altın kaplanıp büyür.

## Üretimler
| Ad | İstem | Referans | Maliyet | Sonuç |
|---|---|---|---:|---|
| `k2_v1` | `art/gen/prompts/k2_v1.txt` | yok | 0.142 $ | atıldı: tahta %74 G, hücre yatık; arka plan altın yığını + ikinci sandık + taç ile kalabalık (ayrıntı oranı 0,93), sıcak ton %44 |
| `k2_v2` | `art/gen/prompts/k2_v2.txt` | yok | 0.144 $ | yedek: arka plan sadeleşti (0,50), sıcak ton %27; tahta hâlâ %66 G, hücre 101×78 |
| `k2_v3` | `art/gen/prompts/k2_v3.txt` | `raw/k2_v2_ref.jpg` (yalnız düzen kılavuzu) | 0.146 $ | **seçildi** → `K2-stil-karesi.jpg`: %51 G × %90 Y, kare hücre 75×74 |
| Toplam | | | **0.432 $** | tavan 0,60 $ (oyun toplamı 2,30 $); 3 deneme hakkı doldu |

Ham dosyalar `art/gen/raw/k2_v1.png`, `k2_v2.png`, `k2_v3.png`; 1280'lik kopyalar `qa/k2/`. Denetim `K2-DENETIM.md`, kıyas `K2-kiyas.jpg`.

## Sonraki sayfalar için istem notları (K2'den çıkan dersler)
- Model referanssız istemde sandığı ekranın ~%70'ine yayıyor ve hücreleri yatık çiziyor; "yüzde + 1280×720'de piksel + kare hücre"
  yazmak yetmedi, **bir önceki kareyi referans verip "%25 daralt"** demek tuttu (v3).
- "Background: no other chests, no crowns" yazılmazsa model hazine odasına ikinci sandık koyuyor (maskotla karışır).
- Kadeh için "ruby glass, red, not gold" yazılmazsa altın çiziyor (sıcak ton payı şişer).
- Arka plan doygunluğu yüksek kaldı (canlı piksellerin %67'si camgöbeği): arka plan sayfasında "pale, desaturated, misty" ve ay ışığı
  mavi-mor yönü istenmeli.
- Sandık kesme parçaları (K3/F): kapak (menteşe dönüşü), 7 diş ayrı (kemik / altın taç kareleri), iki göz (göz bebeği + kapak),
  dil (zincir parçalar), gövde/çerçeve, alt dudak + alt dişler. Isırık hareketi kapakla yapılır; gövde bükülmez.

## İstem 1 — `k2_v1` (referanssız, sıfırdan)
```text
A finished main-screen screenshot of a premium online slot game called "MIMIC OVERBITE", 16:9 landscape, full screen, with NO betting bar, NO buttons, NO HUD and NO interface panels of any kind.

THE ONE IDEA: the whole reel board is the gaping mouth of a greedy treasure-chest monster (a mimic) sitting in a dungeon vault. Its open lid is the upper jaw, and along the front edge of the lid hang seven huge square molars, one tooth exactly above each of the seven reel columns. Each molar is that column's multiplier: when the mimic bites a winning cluster, the teeth above it get gold-plated and grow. Two of the seven molars are already shiny gold crowns with a small engraved multiplier on them ("x2" on the third tooth from the left, "x5" on the fourth), the other five are worn, chunky ivory teeth. The chest is the mascot; there is no separate character beside the board.

ART STYLE: chunky, full-volume stylized cartoon painting in the manner of a top-tier cartoon slot studio: exaggerated toy-like proportions, fat rounded forms, big simple shapes, saturated colour, soft but crisp shading with clear highlights and bounce light, rich painted materials (lacquered wood, oxidised copper, polished gold, enamel, gemstones), a thin dark contour on every object. Funny-menacing, never gory. Absolutely not photorealistic, no real people, no 3D plastic render look, no flat vector look, far fewer tiny details than a realistic painting. One consistent painting hand over the whole image.

COMPOSITION (percent of the image; x from the left, y from the top):
- The chest-mouth board is horizontally centred and is the largest, sharpest and darkest thing on screen. Its outer frame spans x 26% to 74% and y 1% to 88%.
- Upper jaw (top header, y 1% to 17%): the underside of the raised lid, deep plum-violet lacquered planks with teal-green oxidised copper bands and fat brass rivets, curving up and off the top of the image. The seven molars hang down from its front edge in one even row, each as wide as one column, their tips ending at y 17%. Sitting on top of the lid edge like a frog's eyes are two big round cartoon eyeballs, lemon-yellow with small slit pupils, both peering down hungrily at the symbols.
- Side walls (left and right of the board, each about 3% of image width): the chest's thick plum-violet planks with copper corner guards and a few stubby lower teeth poking inward.
- Lower jaw (bottom rim, y 83% to 88%): a fat copper-banded lip with a row of small ivory teeth. Over the middle of this rim a long glossy hot-pink tongue lolls out, drapes over the edge and curls on the stone floor below the board, with a few gold coins stuck to it.
- Inside the mouth, the board floor (x 29% to 71%, y 17% to 83%) is one flat, very dark plum-maroon colour (dark, but not pure black) with only six faint vertical seams separating the seven columns. No tiles, no boxes, no frames behind the symbols.
- The painted game logo "MIMIC OVERBITE" sits in the top-left corner (x 2% to 22%, y 3% to 22%), stacked on two lines: fat polished-gold letters with a dark plum outline, a sparkle glint on one letter, and a cheeky bite mark chomped out of the edge of the last word. It slightly overlaps the corner of the lid.
- The bottom 12% of the image is NOT empty and NOT black: the dungeon floor continues there (big flagstones, scattered gold coins, the curled tongue tip, a few loose gems).

THE 42 SYMBOLS: the board is exactly 7 columns by 6 rows. Every cell holds exactly one big, bold, instantly readable symbol that fills about 88% of its square cell, so neighbouring symbols almost touch; all symbols are the same scale, sit directly on the dark floor, and are painted as glossy volumetric objects with a soft drop shadow. Fill the grid exactly like this, row by row from the top, left to right:
Row 1: A, POTION, 10, SKULL, K, GEM, J
Row 2: GEM, Q, WILD, J, POTION, 10, A
Row 3: K, SKULL, GOBLET, GOBLET, Q, GEM, 10
Row 4: J, 10, GOBLET, GOBLET, A, POTION, Q
Row 5: POTION, BONUS, GOBLET, K, 10, J, SKULL
Row 6: Q, A, GEM, 10, BONUS, K, POTION
The five connected GOBLETS in columns 3 and 4 form a winning cluster: they glow with a warm golden rim light and tiny sparkles, and the two gold molars directly above columns 3 and 4 glint.
Symbol designs (each one single object, its own main colour and silhouette):
- "10", "J", "Q", "K", "A": fat, chunky letterforms of glossy enamel with a riveted dark-iron rim, each in ONE strong saturated colour: 10 = sky blue, J = lime green, Q = magenta, K = orange-red, A = sunny yellow-gold.
- GOBLET: a squat crimson-ruby goblet studded with gold, brimming with red wine.
- POTION: a fat round glass flask with a cork, full of bright emerald-green bubbling liquid.
- GEM: one huge faceted sapphire, brilliant royal blue, with a white sparkle.
- SKULL: a funny chubby amethyst-purple crystal skull with big round eye holes and a toothy grin.
- WILD: a pair of chattering wind-up false teeth made of gold, with a little brass key on the side, and a dark ribbon across it with the word "WILD" in bold cream letters.
- BONUS: a big round iron-and-gold padlock with a glowing turquoise keyhole, golden light rays behind it and a red ribbon with the word "BONUS".

BACKGROUND: a vast treasure vault in a dungeon, painted softer, lighter in value, hazier and with much less detail than the board, like a softly blurred painted backdrop: cool misty teal-blue stone arches, a pale shaft of moonlight falling from a high barred window at the upper right, big soft heaps of gold coins at the left and right edges fading into the haze, a couple of hanging chains. It must be clearly BRIGHTER than the dark board interior but must not compete with it. Colour script: cool teal-blue vault everywhere, plum-violet chest with teal copper bands, hot-pink tongue, yellow eyes; warm gold only on the coins, the two gold molars, the WILD teeth and the logo.

TEXT RULES: the only words or numbers anywhere in the image are the logo "MIMIC OVERBITE", "WILD", "BONUS", the tooth labels "x2" and "x5", and the symbol glyphs 10, J, Q, K, A. No other letters, numbers, labels, watermarks, signatures or UI.
```

## İstem 2 — `k2_v2` (referanssız, v1 denetiminden düzeltilmiş)
```text
A finished main-screen screenshot of a premium online slot game called "MIMIC OVERBITE", 16:9 landscape, full screen, with NO betting bar, NO buttons, NO HUD and NO interface panels of any kind.

THE ONE IDEA: the whole reel board is the gaping mouth of a greedy treasure-chest monster (a mimic) sitting in a dungeon vault. Its open lid is the upper jaw, and along the front edge of the lid hang seven huge square molars, one tooth exactly above each of the seven reel columns. Each molar is that column's multiplier: when the mimic bites a winning cluster, the teeth above it get gold-plated and grow. Two of the seven molars are already shiny gold crowns with a small engraved multiplier on them ("x2" on the third tooth from the left, "x5" on the fourth), the other five are worn, chunky ivory teeth. The chest is the mascot; there is no separate character beside the board.

ART STYLE: chunky, full-volume stylized cartoon painting in the manner of a top-tier cartoon slot studio: exaggerated toy-like proportions, fat rounded forms, big simple shapes, saturated colour, soft but crisp shading with clear highlights and bounce light, rich painted materials (lacquered wood, oxidised copper, polished gold, enamel, gemstones), a thin dark contour on every object. Funny-menacing, never gory. Absolutely not photorealistic, no real people, no 3D plastic render look, no flat vector look, far fewer tiny details than a realistic painting. One consistent painting hand over the whole image.

COMPOSITION (percent of the image; x from the left, y from the top):
- The chest-mouth board is horizontally centred and is the largest, sharpest and darkest thing on screen. It is a NARROW, TALL chest seen straight from the front: its outer frame spans only x 27% to 73% of the image width and y 1% to 88% of the height, so that it is clearly taller than it is wide (outer frame about 590 by 630 pixels in a 1280 by 720 image). A wide band of the vault background, about a quarter of the image width, stays visible on BOTH the left and the right of the chest.
- Upper jaw (top header, y 1% to 17%): the underside of the raised lid, deep plum-violet lacquered planks with teal-green oxidised copper bands and fat brass rivets, curving up and off the top of the image. The seven molars hang down from its front edge in one even row, each exactly as wide as one column and centred exactly above its own column (no tooth sits between two columns), their tips ending at y 17%. Sitting on top of the lid edge like a frog's eyes are two big round cartoon eyeballs, lemon-yellow with small slit pupils, both peering down hungrily at the symbols.
- Side walls (left and right of the board, each about 3% of image width): the chest's thick plum-violet planks with copper corner guards and a few stubby lower teeth poking inward.
- Lower jaw (bottom rim, y 83% to 88%): a fat copper-banded lip with a row of small ivory teeth. Over the middle of this rim a long glossy hot-pink tongue lolls out, drapes over the edge and curls on the stone floor below the board, with a few gold coins stuck to it.
- Inside the mouth, the board floor (x 30% to 70%, y 17% to 83%) holds a grid of SQUARE cells (each cell about 79 by 79 pixels in a 1280 by 720 image; the grid is 7 cells wide and 6 cells tall, so it is only slightly wider than it is tall). The floor is one flat, very dark plum-maroon colour (dark, but not pure black) with only six faint vertical seams separating the seven columns. No tiles, no boxes, no frames behind the symbols.
- The painted game logo "MIMIC OVERBITE" sits in the top-left corner (x 2% to 22%, y 3% to 22%), stacked on two lines: fat polished-gold letters with a dark plum outline, a sparkle glint on one letter, and a cheeky bite mark chomped out of the edge of the last word. It slightly overlaps the corner of the lid.
- The bottom 12% of the image is NOT empty and NOT black: the dungeon floor continues there (big flagstones, scattered gold coins, the curled tongue tip, a few loose gems).

THE 42 SYMBOLS: the board is exactly 7 columns by 6 rows. Every cell holds exactly one big, bold, instantly readable symbol that fills about 90% of its square cell, so neighbouring symbols almost touch, with no empty gaps between them; all symbols are the same scale, sit directly on the dark floor, and are painted as glossy volumetric objects with a soft drop shadow. Fill the grid exactly like this, row by row from the top, left to right:
Row 1: A, POTION, 10, SKULL, K, GEM, J
Row 2: GEM, Q, WILD, J, POTION, 10, A
Row 3: K, SKULL, GOBLET, GOBLET, Q, GEM, 10
Row 4: J, 10, GOBLET, GOBLET, A, POTION, Q
Row 5: POTION, BONUS, GOBLET, K, 10, J, SKULL
Row 6: Q, A, GEM, 10, BONUS, K, POTION
The five connected GOBLETS in columns 3 and 4 form a winning cluster: they glow with a warm golden rim light and tiny sparkles, and the two gold molars directly above columns 3 and 4 glint.
Symbol designs (each one single object, its own main colour and silhouette):
- "10", "J", "Q", "K", "A": fat, chunky letterforms of glossy enamel with a riveted dark-iron rim, each in ONE strong saturated colour: 10 = sky blue, J = lime green, Q = magenta, K = orange-red, A = sunny yellow-gold.
- GOBLET: a squat goblet carved from deep crimson-red ruby glass (red, not gold), brimming with dark red wine, with only a thin gold rim.
- POTION: a fat round glass flask with a cork, full of bright emerald-green bubbling liquid.
- GEM: one huge faceted sapphire, brilliant royal blue, with a white sparkle.
- SKULL: a funny chubby amethyst-purple crystal skull with big round eye holes and a toothy grin.
- WILD: a pair of chattering wind-up false teeth made of gold, with a little brass key on the side, and a dark ribbon across it with the word "WILD" in bold cream letters.
- BONUS: a big round iron-and-gold padlock with a glowing turquoise keyhole, golden light rays behind it and a red ribbon with the word "BONUS".

BACKGROUND: a vast dungeon vault painted as a softly out-of-focus backdrop: clearly LIGHTER in value, hazier, paler and much simpler than the board, big soft shapes and almost no small detail, like a blurred painted stage set. Luminous misty teal-blue stone arches and pillars, a broad pale shaft of moonlight from a high barred window at the upper right, a few low, blurred, softly lit mounds of coins on the floor at the far left and far right (small, hazy and desaturated, not glittering, not piled high), a couple of faint hanging chains. NO other chests, no crowns, no extra treasure objects in the background. The background must be clearly BRIGHTER than the dark board interior and must never compete with it. Colour script: cool misty teal-blue vault everywhere (the dominant colour of the picture), plum-violet chest with teal copper bands, hot-pink tongue, yellow eyes; warm gold is a small accent only: the two gold molars, the WILD teeth, the logo and a few coins on the tongue and floor.

TEXT RULES: the only words or numbers anywhere in the image are the logo "MIMIC OVERBITE", "WILD", "BONUS", the tooth labels "x2" and "x5", and the symbol glyphs 10, J, Q, K, A. No other letters, numbers, labels, watermarks, signatures or UI.
```

## İstem 3 — `k2_v3` (düzeltme; `k2_v2` yalnızca düzen kılavuzu olarak verildi)
```text
The attached image is the previous draft of the main screen of the slot game "MIMIC OVERBITE". Keep its art style, its colours, its logo, its mimic chest with the two yellow eyes, the seven molars (two gold ones marked "x2" and "x5" above the third and fourth columns), the pink tongue, the background, and the exact contents and order of all 42 symbols. Repaint it as one new finished 16:9 image with ONE main correction. No betting bar, no buttons, no HUD, no interface panels.

THE CORRECTION - A NARROWER, TALLER CHEST WITH SQUARE CELLS. In the draft the chest is far too wide and the cells are flat rectangles. Make the whole chest about 25% narrower while keeping its full height:
- The chest's outer frame now spans only x 27% to 73% of the image width (about 590 pixels of a 1280-pixel-wide image) and still runs from the very top of the image down to y 88%. It is clearly taller than it is wide.
- The 7-column by 6-row symbol grid inside the mouth uses SQUARE cells, about 79 by 79 pixels each (in a 1280 by 720 image), so the grid is only slightly wider than it is tall. Each molar stays exactly as wide as one column and exactly centred above it.
- Every symbol is enlarged to fill about 90% of its square cell, so neighbouring symbols almost touch.
- Because the chest is narrower, much wider bands of the soft, bright, misty teal-blue vault are visible on the left and on the right (each about a quarter of the image width). Fill them only with the same blurred arches, moonlight shaft, faint chains and a few low hazy mounds of coins on the floor; no new objects, no other chests.
- The logo "MIMIC OVERBITE" moves fully into the upper-left background band (x 2% to 24%, y 3% to 22%), touching the corner of the lid at most slightly.

STYLE REMINDER: chunky, full-volume stylized cartoon painting, fat rounded toy-like forms, saturated colour, soft but crisp shading, thin dark contour, big simple shapes. Not photorealistic. The board interior stays a flat, very dark plum-maroon (dark but not pure black) with only faint column seams; the background stays clearly brighter, hazier and simpler than the board.

Grid, row by row from the top, left to right (unchanged):
Row 1: A, POTION, 10, SKULL, K, GEM, J
Row 2: GEM, Q, WILD, J, POTION, 10, A
Row 3: K, SKULL, GOBLET, GOBLET, Q, GEM, 10
Row 4: J, 10, GOBLET, GOBLET, A, POTION, Q
Row 5: POTION, BONUS, GOBLET, K, 10, J, SKULL
Row 6: Q, A, GEM, 10, BONUS, K, POTION

TEXT RULES: the only words or numbers in the image are the logo "MIMIC OVERBITE", "WILD", "BONUS", the tooth labels "x2" and "x5", and the symbol glyphs 10, J, Q, K, A. No other letters, numbers, labels, watermarks or UI.
```
