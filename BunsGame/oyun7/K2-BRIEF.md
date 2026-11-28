# BG7 Roll Model — K2 stil karesi brifi

Yazan: BG7 oyun yönetmeni ajanı, 25 Kasım 2026. Bu istem **yalnızca bu oyun için, sıfırdan** yazıldı; ortak şablon kullanılmadı,
`studio-kit/docs/yontem-denemesi/` içindeki eski istemler açılmadı ve onlardan cümle alınmadı.

## Ne üretilir
Tek tam ekran kare, 16:9 (model 1536×864 verir; 1280×720 JPEG'e küçültülür): tahta + gerçek boyda semboller + logo + maskot + arka plan.
**Bahis barı yok**; alt %13'te sahne devam eder (kit barı oraya sonradan gelir).

## Nasıl üretilir
```
cd asteraworks/BunsGame/oyun7/art/gen
CAP=0.45 node gen.mjs k2_v2 openai/gpt-5.4-image-2 prompts/k2_v2.txt quality=high aspect=16:9
```
`gen.mjs` `oyun5/art/gen.mjs` kopyasıdır (değiştirilmedi); anahtarı çalışırken depo dışındaki özel dosyadan okur, yazdırmaz; her çağrıyı `spend.jsonl`'e yazar.
Referans görsel verilmedi (istem tek başına).

## Bu kareye özel kararlar (istemde karşılığı var)
- **Tek fikir:** böcek tahtanın **üstünde**, üst kiriş = çöl otoyolu; altın-jeton topu iter. Tahtanın yanında karakter yok.
- **Kompozisyon yüzdeleri:** tahta x %27–73, y %22–87; ızgara 6×5 kare hücre; böcek x %31–43, y %3–22; top x %43,5–51,5 (×8);
  boş kazanç tabelası x %59–71, y %7–22; logo x %2–20, y %3–22; alt şerit y %87–100 sahne; ay x %82–92; ufuk y %62.
- **Stil dili (Buns):** kalın mürekkep kontur, düz doygun renk, tek sert gölge, tek sert parlama; fotoğraf gerçekçiliği, 3B render, airbrush, bulanık parlama, cam panel yok.
- **Palet:** mor-turuncu gece çölü; vurgu: sikke altını, neon turkuaz, neon pembe; tahta içi ekranın en koyu yeri (#140b2a).
- **Semboller:** 12 sembolün hepsi tek nesne, hücrenin ~%90'ı, satır satır yerleşim verildi (dikeyde 4'lü kırmızı A kümesi görünür).
- **Yazı:** yalnızca ROLL MODEL (logo), WILD, BONUS, kart harfleri 10 J Q K A ve topun üstünde ×8 (mekanik göstergesi). Başka yazı, sayı, arayüz yok.

## Deneme geçmişi
| Deneme | Dosya | Maliyet | Sonuç |
|---|---|---|---|
| v1 | `art/gen/raw/k2_v1.png`, istem `art/gen/prompts/k2_v1.txt` | 0,1447 $ | stil ve semboller iyi; **logo "ROOL MODEL"** (istemde "ROLL'un iki O'su" hatası), tahta 6×6 dikdörtgen hücreli, alt kenarı ~%94'te (bar bölgesinde) → kaldı |
| v2 | `art/gen/raw/k2_v2.png`, istem `art/gen/prompts/k2_v2.txt` | 0,1463 $ | logo doğru, 6×5, semboller daha büyük; tahta hâlâ istenenden geniş (~%61) ve alt kenarı ~%92'de → **seçilen kare** (`K2-stil-karesi.jpg`) |

Toplam 0,291 $ (tavan 0,45 $). v1 → v2 farkı: logo harf harf yazıldı (R-O-L-L, tek O sikke; M-O-D-E-L, O jeton); ızgara 6×6 → 6×5 ve "her hücre tam kare";
"tahta ekran genişliğinin yarısından dar, iki yanında çeyrek ekran boş çöl, altında sekizde bir ekran boş zemin" vurgusu; maskot bölgesi %17,5 → %22.
Model yüzdelere tam uymuyor: düzen oyunda `TASARIM.md` §3'e göre **kodla** kurulur; kare stil, sembol ve fikir hedefidir. Denetim tablosu `TASARIM.md` §10.

## İstem (v2, İngilizce, birebir `art/gen/prompts/k2_v2.txt`)

```text
A single finished in-game screenshot of an original cartoon slot game called "ROLL MODEL", 16:9 landscape, drawn entirely as bold comic-book cel art. No bet bar, no buttons, no HUD of any kind: this is the bare game scene.

THE ONE IDEA OF THE SCREEN: a swaggering cartoon dung beetle "high roller" stands ON TOP of the slot board and rolls a ball made of gold coins and casino chips along the board's top edge, which is a strip of desert highway. Nobody stands beside the board; the only character is up on that top edge.

ART STYLE (one language for everything): thick black ink outlines with lively varying line weight, flat saturated colour fills, exactly one hard-edged shadow tone and one crisp hard highlight shape per object, like a modern 2D animated comedy series or a printed comic. Absolutely no photorealism, no 3D render look, no soft airbrush shading, no blurry glow blooms, no glassy panels. Neon light is drawn as a flat lighter halo shape with a hard edge. Clean, confident, professional game art.

PALETTE: purple-and-orange desert night. Sky from deep indigo at the top through violet and magenta down to a hot orange afterglow band on the horizon. Dunes in dusty violet with thin orange rim light. Accents: coin gold, neon turquoise, neon pink. The board interior is the darkest thing on screen.

LAYOUT. Follow these proportions closely (x from the left edge, y from the top edge, as percentages of the frame):
- IMPORTANT, overall proportions: the board is COMPACT and centred. With its frame it is less than half of the image width (x 27% to 73%) and its bottom edge stops at y 87%. On the left of the board and on the right of the board there is a wide open area of desert background, each about a quarter of the image width. Below the board there is a full-width strip of open desert ground about one eighth of the image height.
- THE BOARD, including its frame, spans x 27% to 73% and y 22% to 87%. It looks like a roadside billboard gantry: two chunky steel posts as the left and right frame with a column of small round marquee bulbs and one thin tube of neon each (pink on the left post, turquoise on the right post). The frame is thin, about 3% of the image width per side.
- THE TOP BEAM of the frame (y 22% to 25%) is a slab of desert highway seen from the side: dark asphalt with a yellow dashed centre line painted along its front face and a low metal guard rail behind it. It overhangs the posts slightly at both ends. This beam is the beetle's road.
- THE BOARD INTERIOR (x 29.5% to 70.5%, y 25% to 85.5%) is one flat, very dark indigo-black panel (#140b2a) holding a strict grid of 6 columns by 5 rows. Every cell is a PERFECT SQUARE, as tall as it is wide. Only hair-thin vertical dividers between columns. No tiles, no boxes, no plates behind individual symbols: the symbols sit directly on the dark panel.
- THE BEETLE stands on the top beam between x 31% and x 43%, his feet on the asphalt at y 22%, his head and horns reaching up to about y 3%. He is a stocky, big-headed cartoon dung beetle with a glossy teal-green wing shell, a black head and limbs, two short stubby horns, oversized white-framed black sunglasses with an orange reflection, a wide cocky grin with one gold tooth, and a heavy gold chain necklace with a plain round gold medallion. He is mid-push: both front hands flat on the ball, body leaning into it, one foot braced behind him, while he turns his head to grin out at the viewer over the top of his sunglasses, one eyebrow up. Strong, instantly readable silhouette. Funny, not gross.
- THE BALL sits on the same beam directly to his right, x 43.5% to 51.5%, a sphere about 14% of the image height tall, touching his hands. It is packed from shiny gold coins and red, blue, green and black poker chips, with a few small slot symbols (a red letter A, a green cash roll, an ivory die) stuck flat onto its surface like stickers. On its front is a round black plate with a gold rim showing the multiplier in fat painted cream numerals: x8. A couple of loose coins trail behind it on the road.
- At the right end of the top beam, x 59% to 71%, y 7% to 22%, stands a retro roadside marquee sign with a pink neon outline, a border of warm bulbs and a neon arrow pointing down toward the board. Its face is an empty dark panel (no text, no numbers).
- THE LOGO is in the top-left corner, x 2% to 20%, y 3% to 22%, two stacked words in fat, bouncy, hand-painted letters with black ink outline and a hard drop shadow. Top word, spelled exactly R-O-L-L (four letters: R, O, L, L): "ROLL" in coin gold, where the single letter O is drawn as a gold coin and the two L letters are normal gold letters. Bottom word, spelled exactly M-O-D-E-L: "MODEL" in neon pink with a thin turquoise inner line, where the letter O is drawn as a red-and-white poker chip. The logo must read ROLL MODEL. No other words near it.
- THE BOTTOM STRIP (y 87% to 100%, full width) is NOT a bar and NOT black, and no part of the board or its symbols reaches into it: the desert scene simply continues there, with a foreground ridge of violet sand, a few low desert shrubs, small rocks, a roadside reflector post and two or three dropped gold coins. Keep this strip calm and uncluttered, mid-dark, fully painted edge to edge.

THE 12 SYMBOLS. Every cell of the 6 by 5 grid contains exactly one symbol, and each symbol is big: it fills about 90% of its square cell in both width and height, so neighbouring symbols almost touch on all four sides. Each symbol is ONE chunky object with its own colour and its own silhouette, readable at thumbnail size, drawn with the same thick outline, flat fill, one hard shadow, one hard highlight:
1. "10": fat block numerals, lime green (#c8f030), with a thin gold bevel edge.
2. "J": fat block letter, sky blue (#38a6ff), gold bevel edge.
3. "Q": fat block letter, violet (#a35cff), gold bevel edge.
4. "K": fat block letter, hot pink (#ff4f9e), gold bevel edge.
5. "A": fat block letter, red (#f0303c), gold bevel edge.
6. A single big DIE: ivory white rounded cube in three-quarter view with black pips.
7. A COCKTAIL: a wide martini glass full of amber-orange drink with one cherry on a pick.
8. A CASH ROLL: a fat rolled wad of green banknotes held by a cream paper band (no writing on it).
9. A DIAMOND: one large brilliant-cut gem, icy cyan-white with crisp flat facets.
10. WILD: a round teal poker chip with white edge notches; on it the beetle's grinning black head with gold sunglasses; a gold ribbon across the bottom with the painted word WILD.
11. BONUS: a spiky retro starburst roadside sign, royal blue face, a ring of warm yellow bulbs around it, a red ribbon across the middle with the painted word BONUS in white.
12. A GOLD NUGGET: one lumpy, faceted chunk of gold with a hard white glint.
Grid contents, row by row from the top (left to right), 5 rows of 6:
Row 1: K, 10, DIAMOND, J, A, DIE
Row 2: Q, CASH ROLL, A, A, 10, BONUS
Row 3: J, WILD, A, K, COCKTAIL, Q
Row 4: DIE, 10, A, GOLD NUGGET, DIAMOND, CASH ROLL
Row 5: BONUS, K, Q, COCKTAIL, J, 10
The four high symbols (die, cocktail, cash roll, diamond) look clearly richer and more solid than the five letter symbols.

BACKGROUND (everything outside the board): a wide night desert, painted in the same comic style but with flatter colour blocks, thinner outlines, lower contrast and less detail than the board, and brighter than the board interior so the board stays the focus. Horizon at about y 62%. Left side (x 0% to 26%): on the horizon a small distant casino city as simple flat silhouettes of towers with tiny dots of pink, turquoise and yellow neon and a soft flat halo of light above it; one tall saguaro cactus silhouette nearer the viewer. Right side (x 74% to 100%): a two-lane desert highway curving away from the lower right corner toward the horizon with a dashed centre line and two tiny pairs of red tail-lights far away; a flat-topped mesa; a big pale full moon at x 82% to 92%, y 5% to 22%; another cactus. A few stars as small four-point sparkles in the indigo sky. No people, no extra animals, no extra signs with writing.

TEXT RULES: the only writing in the whole image is the logo ROLL MODEL, the word WILD, the word BONUS, the card symbols 10 J Q K A, and the multiplier x8 on the ball. No other letters, numbers, watermarks, captions or UI anywhere.

```
