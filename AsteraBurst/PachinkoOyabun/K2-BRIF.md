# AB2 PACHINKO OYABUN — K2 stil karesi brifi (1 Aralık 2026, orkestra K2 ajanı)

Bu oyuna özel, tek cümleden sıfırdan yazılmış istemler. `k2-brifler/` yalnız yöntem için okundu (yüzdeyle yerleşim, satır satır
nesne listesi, izin verilen yazı, "bahis barı çizme"); cümle, karakter ve kompozisyon alınmadı. Model `gpt-image-2.6-sunburst`
(OpenAI doğrudan, `art/gen/gen.mjs`, `CAP=0.60`), kapakta ayrıca `gpt-image-2.6-flare`. Defter `art/gen/spend.jsonl`.
İzin verilen tek yazı: logo `PACHINKO OYABUN`. Rakam, Japonca karakter, kanji, tabela yazısı çizdirilmedi (cepler ve makara kutuları boş).

**Tek cümle:** Tahta, yakuza salonundaki dev pachinko makinesinin camlı önüdür; oyabun camı yumruğuyla dürtüp kolu çevirdikçe
1/5/10 gümüş top pirinç çivilerden sekip alttaki çarpan ceplerine düşer, ortadaki Start lalesine giren top makinenin dijital üç
makarasını döndürür, üç aynı ışık Fever'ı açar.

## Çıktılar
| Dosya | Ne |
|---|---|
| `K2-stil-karesi.jpg` | seçilen kare `k2_v2`, 1280×720 |
| `art/gen/raw/nesne_v1.png` | nesne sayfası, şeffaf zemin (1536×1024, %51 saydam) |
| `art/parca/*.png` | sayfadan kesilen 17 parça (top, altın top, lale ×2, çivi, cep ×3, makara kutusu ×5, baş ×2, dürtme pozu) |
| `qa/k2/nesne-tahtada.jpg` | parçalar oyun boyutunda K2 tahtasının üstünde + 60 px şeridi (koyu ve açık zemin) |
| `store/kapak-taslak.png` | 3:4 kapak taslağı (flare, seçilen); yedek `store/kapak-taslak-sunburst-yedek.png` |
| `qa/k2/kapak-izgara.jpg` | 4×4 lobi ızgarası (anahtar `.anahtar.txt` açılmadı, sahibe gösterilecek) |
| `qa/k2/kiyas.jpg` | K2 + kapak, `kiyas-eski-yeni.jpg` yanında (1600×600) |
| `art/gen/tahta-kontrol.py`, `art/gen/olc-hsv.py` | kesim + tahta kontrol sayfası; HSV ölçümü (yeniden üretmek için) |

## Üretim tablosu
| Ad | Model | Kalite | Referans | Maliyet (tahmini) | Sonuç |
|---|---|---|---|---:|---|
| `k2_v1` | sunburst | medium | yok | 0,0357 $ | yedek: yerleşim tuttu; oni maskesi alında değil başın yanında, sol arka plan biraz ayrıntılı |
| `k2_v2` | sunburst | high | `raw/k2_v1.png` (düzen korunarak cilalama) | 0,0473 $ | **seçildi** → `K2-stil-karesi.jpg` |
| `nesne_v1` | sunburst | high, şeffaf | `raw/k2_v2.png` | 0,0577 $ | kabul; 17 parça kesildi |
| `kapak_flare` | flare | high | `raw/k2_v2.png` | 0,0808 $ | **seçildi** → `store/kapak-taslak.png` |
| `kapak_sunburst` | sunburst | high | `raw/k2_v2.png` | 0,0645 $ | yedek |
| **Toplam** | | | | **0,286 $** | tavan 0,60 $; K2 üretimi 2/3 |

Kapak seçimi (karar: ajan): flare daha ayrıntılı ve kontrastlı (408×546'da kontrast std 56,2 / 52,4; kenar yoğunluğu %17,1 / %14,4;
`kapak-tiklanma.md` §2'de ayıran iki ölçü bunlar), dokulu yarı gerçekçi boyama. Sunburst yüzü daha büyük ve tam ortada; ızgara testinde
flare ilk üçe girmezse önce sunburst yedeği denenmeli.

## Öz denetim (`gorsel-kurallar.md` §6)
| # | Madde | Sonuç | Kanıt |
|---|---|---|---|
| 0 | `HEDEF-TARZ.md` §3 eski tarz belirtileri | yok: maskot tahtaya değiyor ve iş yapıyor (sağ yumruk camın sağ üst köşesinde, ışık halkaları; sol el atış kolunda), karikatür dolgun boyama, altın-kahve yok, serifli harf yok, tahta süs değil makinenin kendisi. Kıyasta alt iki sıraya ait (doygun, tombul, nesne tahta) | `qa/k2/kiyas.jpg` |
| 1 | Tek cümle kareden okunuyor | evet: makine camı, çivi ormanı, ortada 3 ışıklı ekran + kırmızı lale, altta 9 boş cep, düşen toplar, yumruk + kol | `K2-stil-karesi.jpg` |
| 2 | Tahta + çerçeve ≥ %80 Y, siyah şerit %0 | makine gövdesi y %0–100 (alttan taşıyor), yatay merkez %49,6, genişlik ~%45 (+ yakuza x %70–100); boş siyah tahta dışı %0,2, alt %16 boş siyah %1,1 | `bizim-fark-olcum.py` (kutu 345,0–925,720 göz ölçümü) |
| 3 | Nesneler 60 px'te okunuyor (Burst'te sembol yerine) | evet: gümüş/altın top, lale açık/kapalı, üç cep (çelik/camgöbeği/magenta neon) renk ve malzemeyle ayrı; `x0.2`/`x10`/`x1000` 60 px cepte okunuyor. Oyun boyutunda (top 22 px, cep 46×46) `x3`/`x10` rahat, 4 karakterli `x250`/`x0.5` küçük (~14 px yazı) | `qa/k2/nesne-tahtada.jpg` |
| 4 | Koyu ≤ %15, canlı ≥ %12, tek ton ≤ %40, sıcak ≤ %40 | koyu %5,4 · canlı %25,8 · en büyük ton kutusu (270–300°, mor) renkli piksellerin %29,4'ü · sıcak (10–50°, S>0,25) tüm piksellerin %7,0'ı (renklilerin %8,2'si) | `art/gen/olc-hsv.py K2-stil-karesi.jpg` |
| 5 | Arka plan tahtadan parlak, az ayrıntılı | zemin V 67 / tahta V 49; zemin ayrıntı oranı 0,62; sol arka plan v2'de soluklaştırıldı | `bizim-fark-olcum.py` |
| 6 | Karikatür; AI kusuru yok | tam boy parça parça bakıldı: eller 5 parmak (yumruk, kol tutan el), dövmeler yalnız koi/dalga/bulut resmi, yazı yok; arka plan makinelerinde ve neon tabelalarda kanji benzeri işaret yok (ok, yıldız, boynuz biçimleri); logo yazımı doğru `PACHINKO OYABUN` | `art/gen/raw/k2_v2.png` |
| 7 | Başka oyunlara benzemiyor | `OYUNLAR.md`'de neon/pachinko/yakuza/Japon teması yok; dalgadaki AB1 (zümrüt-krem çadır) ve AB3 (buz mavisi) paletlerinden ayrı; maskot türü insan yakuza (ilk) | `grep` OYUNLAR.md |
| 8 | Yerleşim yüzdeleri | model yerleşime sadık kaldı; oyunda katmanlar ayrı sayfalardan kodla dizilecek (aşağıda) | — |

Kapak (taslak) denetimi: yüz üst %45'te (çene ~%45), izleyiciye bakıyor, tehditkâr sırıtış, parmaklarında gümüş top (el 5 parmak,
doğal), alt %35'te yalnız göğüs/dövme sönümlü mor pus, yazı/rakam/kanji yok, arka planda oyun tahtası yok. Bu bir **taslak**: Studio
katmanları (`fg-3x4.png` şeffaf ön plan 1224×1632, `fg-16x9.png`, arka plan) ızgara testinden sonra ayrı üretilir.

## Açık kalanlar
- **Kapak ızgara testi sahibin cevabını bekliyor** (`qa/k2/kapak-izgara.jpg`; "ilk hangi üçüne tıklardın?"). İlk üçte değilse önce sunburst yedeği, sonra kapak yeniden.
- **Cep sayısı ve rakam boyu:** 9 cep tahtada 46 px; `x250`, `x1000` gibi 4–5 karakterli çarpan oyun boyutunda küçük kalıyor. Matematik dalgasında 7 cep ya da cepleri ~%20 büyütmek (cam genişliği izin veriyor) ya da büyük değerleri iki satır (`x` küçük üstte) yazmak gerekiyor. Karar matematikle birlikte.
- **Altın top çivi rengine yakın:** 22 px'te altın top pirinç çivi başıyla karışabilir; oyunda halo + iz + hafif büyüklük (26 px) ya da çivileri daha soğuk pirince boyamak.
- Çivi grubu sayfada düz bir sıra olarak geldi (çapraz kafes değil): oyunda tek çivi sprite'ı kodla dizilir, sorun değil.
- Nesne sayfası dürtme pozu belden kesik (bel altı kadrajda yok); kukla için gövde/kol/yumruk ayrı parçalar K3'te ayrı sayfada üretilmeli (aşağıda).
- Kapakta oni maskesinin dişleri ve dövme ayrıntısı 150 px'te gürültü yapabilir; ızgarada bakılacak.

## Oyunda kodla dizilecek katmanlar (K3 sayfa listesi)
1. **Arka plan:** salonun sıra makineleri + yağmurlu sokak, soluk, tahtadan parlak; ayrı katmanlar: yağmur çizgileri, bokeh ışıkları, sallanan fenerler (zincirli asılı nesne sallanır), yanıp sönen boş neon şekiller. Barın altında da sürer.
2. **Makine gövdesi:** krom kasa + üst taç (yıldız/boynuz neon şekilleri yazısız), neon tüpler ayrı katman (ışık akışı, Fever'da renk dalgası).
3. **Cam:** yarı saydam parlama şeridi + yumruk anındaki ışık halkaları (efekt), cam titremesi.
4. **Çivi katmanı:** tek çivi sprite'ı, koordinat tablosundan dizilir; top değince çivi parlar.
5. **Lale:** kapalı/açık iki kare + ara pozlar kodla (yaprak döndürme), içine top girince ışık patlaması.
6. **Dijital makara:** krom çerçeve + 3 pencere; kutular (kapalı, camgöbeği, magenta, yeşil, altın) şerit olarak kayar; üç aynı = altın Fever.
7. **Cepler:** üç malzeme basamağı (çelik / camgöbeği emaye / magenta neon + altın kenar), rakamlar kodla/atlasla boyanır (parlak, 60 px okunur); top düşünce cep parlar.
8. **Toplar:** gümüş ve altın top sprite'ı + iz; **top fiziği önceden hesaplanmış yollarla** (kitaptaki sonuç cebe giden yol tablodan seçilir, sahne yalnız oynatır; durumsuz Burst kuralı).
9. **Yakuza:** kukla yöntemi `studio-kit/kits/sahne/API-kukla.md` (katı, ayrı boyanmış parçalar, ağ bükme yok): gövde+ceket, baş (2+ ifade: sırıtış, kükreme; kodla göz kırpma), oni maskesi (yaylı, `durt`), sağ kol üst/alt + yumruk, sol kol + kolu tutan el. **Uzuvlar kostüm kenarının altına girer** (kol kök eklemi ceket kolunun içinde, yumruk bilek manşetinin altında), katman sırası hiç değişmez. Dürtme: yumruk camı vurur → cam halkası + top fırlar; büyük kazançta kükreme, Fever'da maskeyi yüzüne indirir.
10. **Logo** sol üst (kit), bahis barı kitten.

---
## İstemlerin tam metni

### `art/gen/prompts/k2_v1.txt` — k2_v1 (referanssız)
```text
A finished main-screen screenshot of a premium online "burst" game called "PACHINKO OYABUN", 16:9 landscape, full screen, with NO betting bar, NO buttons, NO HUD, NO menus and NO interface panels of any kind.

THE ONE IDEA: the whole game board IS the glass front of one gigantic upright pachinko machine standing in a yakuza-run pachinko parlour in a back alley of Tokyo at night. The boss of the parlour, a grinning yakuza oyabun, leans his whole weight on the machine and thumps the glass with his fist, and that thump launches the silver balls: they rattle down through a forest of brass pins and land in a row of empty multiplier pockets along the bottom. In the centre of the glass a red "start" tulip catches balls, and a ball that drops into it spins a tiny digital three-reel display mounted just above the tulip.

ART STYLE: chunky, full-volume stylized cartoon painting with theatrical lighting, like a top-tier cartoon slot studio: exaggerated caricature proportions, fat rounded forms, big simple readable shapes, saturated colour, soft but crisp volume shading with clear highlights and coloured bounce light, rich painted materials (polished chrome, neon glass tubes, lacquer, brass, enamel), a thin dark contour on every object. Strong light sources: magenta and cyan neon, a hard spotlight on the machine. Funny-menacing adult attitude, never cute. Absolutely not photorealistic, not a 3D plastic render, not flat vector, far fewer tiny details than a realistic painting. One consistent painting hand over the whole image.

COMPOSITION (percent of the image; x from the left, y from the top):
- The pachinko machine is horizontally centred, seen straight from the front, and is the largest, sharpest and darkest-framed thing on screen. Its outer chrome cabinet spans x 31% to 69% and y 1% to 100% (it runs off the bottom edge). It is a tall portrait-shaped cabinet, clearly taller than wide.
- Cabinet body: thick polished chrome rails with rounded corners, inlaid with glowing hot-magenta and cyan neon tubes running down both sides and arching over the top like a crown; fat chrome bolts. The top crest of the cabinet is a glowing arch of neon light shapes (stars, ripples, a stylised oni-horn silhouette), with NO writing on it.
- The glass window (the actual board) spans x 35% to 65% and y 6% to 86%: a sheet of slightly reflective glass with a soft diagonal glare streak, over a deep indigo-violet printed backboard with faint lighter purple swirls. It is the darkest area of the image but not pure black.
- Pin forest: hundreds of small shiny brass pins in neat staggered diagonal rows fill the glass, catching cyan and magenta highlights. Pins form gentle funnels that steer balls toward the centre.
- Centre of the glass (around x 50%, y 50%): a small rectangular digital display with a chrome bezel, showing three vertical reel windows side by side; each window shows a stack of glowing coloured light blocks (one cyan, one magenta, one lime green), plain glowing rectangles with NO numbers, NO letters, NO symbols. Directly below it (around y 60%) a fat glossy red start tulip, a plastic flower-shaped catcher with its two petals open like a mouth, with a silver ball dropping into it and a little burst of light.
- Bottom of the glass (y 78% to 86%): one even row of 9 empty pocket plaques side by side, separated by little chrome dividers, each plaque a blank rounded tablet with NO numbers on it. The two outermost on each side are hot-magenta neon glass with a thin gold rim, the next two on each side are glowing cyan enamel, the middle three are brushed silver steel. Several silver balls sit in the pockets.
- Balls: about twelve shiny mirror-silver balls are falling through the pins at different heights, each with a tiny motion trail and a sparkle where it hits a pin. Balls are big enough to read clearly (about the size of a fingertip relative to the machine).
- Below the glass (y 86% to 100%): the machine's chrome ball tray, heaped with silver balls, and the round chrome launch handle on the lower right of the cabinet.
- THE OYABUN (the mascot, a big caricature human yakuza boss): he stands on the RIGHT side, overlapping the right edge of the cabinet, spanning about x 60% to 92% and y 10% to 100%. He leans his chest and shoulder against the machine; his right fist is pressed against the upper right corner of the glass, thumping it, with little impact rings in the glass around the knuckles and balls jumping out of the top rail. His other hand grips the round chrome launch handle at the lower right. He has a huge square jaw, a wide menacing grin with one gold tooth, slicked-back black pompadour, thick eyebrows, narrowed eyes looking down at the balls, a red oni demon mask with horns pushed up onto his forehead, an open purple shirt with a loose dark suit jacket hanging off his shoulders, sleeves rolled up showing bulky forearms covered in colourful irezumi tattoos of koi fish, waves and clouds (pictures only, no writing). Big cartoon hands with exactly five fingers each. Adult, cocky and threatening but comic.
- The painted game logo "PACHINKO OYABUN" sits in the top-left corner (x 2% to 24%, y 3% to 24%), stacked on two lines: fat chunky cartoon letters in hot magenta with a chrome edge and a cyan neon outline glow, a small pair of red oni horns sprouting from the top of the first letter, and a silver pachinko ball sparkling as the dot-like highlight on the last word.
- The bottom 12% of the image is NOT empty and NOT black: the parlour floor and the machine's ball tray continue there, with a few spilled silver balls on the wet tiled floor.

BACKGROUND: the inside of the pachinko parlour, open to a rainy back alley at night, painted softer, lighter in value, hazy and with much less detail than the machine, like a softly blurred painted backdrop: on both sides long rows of other pachinko machines recede into pale pink-violet and teal haze as soft out-of-focus glowing shapes, beyond them through an open front the rainy alley with streaks of rain, soft bokeh light blobs and blank glowing neon sign shapes (plain rectangles, arrows, circles, NO lettering), a few hanging paper lanterns as plain glowing ovals. It must be clearly BRIGHTER and paler than the dark glass board but must not compete with it. Fill the left side behind the logo with this hazy row of machines, no empty wall.

COLOUR SCRIPT: dominant neon magenta-purple and cyan everywhere (cabinet neon, background haze, pockets, reflections on the brass); cool violet shadows. Warm colours only in small accents: the red tulip, the red oni mask, the gold tooth, the yakuza's skin, and the brass pins tinted by cyan light. No orange or golden overall cast.

TEXT RULES: the only writing anywhere in the image is the logo "PACHINKO OYABUN" in Latin letters. Absolutely no Japanese characters, no kanji, no katakana, no pseudo-Asian glyphs, no numbers, no labels, no watermarks, no signatures and no UI. All signs are blank light shapes.
```

### `art/gen/prompts/k2_v2.txt` — k2_v2 (düzenleme, referans raw/k2_v1.png)
```text
Repaint this exact game screen at final quality. Keep the composition, camera, framing, colours, logo, machine, pins, balls, digital display, tulip, pockets, background and the yakuza's pose exactly as they are; this is a polish pass, not a new design.

Change only these things:
1. The red oni demon mask must be pushed UP onto the yakuza's FOREHEAD, centred above his eyebrows on top of his hairline, its face tilted up toward the ceiling and its two horns pointing up, held by a thin cord around his head. It is no longer on the side of his head.
2. His face is a little more menacing and cocky: one eyebrow raised higher, heavy-lidded eyes looking down at the falling balls, the gold-tooth grin kept. He stays a chunky cartoon caricature, adult, not cute.
3. The impact under his fist on the glass reads clearly: a small starburst of cracks-free light rings in the glass and two silver balls bouncing up off the top rail.
4. Make the background on the left a touch paler, hazier and softer (less detail on the far pachinko machines and stools), so the central machine pops even more. The far machines' screens show only soft blurred colour, no symbols.
5. Every pin, ball, pocket and edge crisp with a thin dark contour; the brass pins catch cyan and magenta highlights.

Keep: the only text in the image is the logo "PACHINKO OYABUN". No Japanese characters, no kanji, no katakana, no pseudo-Asian glyphs, no numbers anywhere (pockets and reel boxes stay blank), no watermark, no UI or betting bar. Tattoos are pictures only (koi, waves, clouds), no lettering. Each hand has exactly five fingers.
```

### `art/gen/prompts/nesne_v1.txt` — nesne_v1 (şeffaf, referans raw/k2_v2.png)
```text
A game-asset sprite sheet for the pachinko game shown in the reference image, painted in exactly the same chunky full-volume stylized cartoon style, same lighting (magenta and cyan neon rim light, soft volume shading, crisp highlights), same thin dark contour on every object. Fully TRANSPARENT background. Every item is a separate, complete, unclipped object with a wide empty transparent gap around it; nothing touches or overlaps anything else; no shadows on the ground, no backdrop, no frames, no labels, no grid lines, no text, no numbers.

Lay the items out in four loose rows, left to right:

ROW 1 (top) — balls and tulip:
- one big mirror-polished SILVER pachinko ball, a perfect sphere with a bright white highlight, a cyan reflection on one side and a magenta reflection on the other;
- the same silver ball with a short white motion streak trailing up behind it;
- one GOLD pachinko ball (the secret bonus ball): glossy deep gold with a warm white glint and a faint glowing halo, clearly different from the silver;
- the red START TULIP catcher CLOSED: a fat glossy red plastic flower-shaped pocket with its two petals pressed shut, on a short chrome stem;
- the same red start tulip OPEN: both petals spread wide like a mouth, a soft glow inside.

ROW 2 — pins and pockets:
- a small group of seven brass pachinko pins in a staggered diagonal pattern, seen from the front: each pin a thin shiny brass nail with a round head, cyan and magenta highlights;
- three EMPTY pocket plaques side by side with gaps between them, each a blank rounded tablet with a chrome lip on top and nothing written on it: (a) brushed silver steel, (b) glowing cyan enamel, (c) hot-magenta neon glass with a thin gold rim and an inner glow. The three must be instantly distinct by colour and material.

ROW 3 — digital reel boxes (each a small rounded glowing rectangle like a light inside a slot-machine reel, blank, no symbols):
- unlit dark violet box (off);
- glowing cyan box;
- glowing hot-magenta box;
- glowing lime-green box;
- glowing gold box with tiny sparkles (the matching "fever" state).

ROW 4 (bottom) — the yakuza oyabun from the reference image, the same man with the same face, slicked black pompadour, red oni mask pushed up on his forehead, gold tooth, purple shirt, dark jacket, koi and wave tattoos (pictures only, no lettering):
- his HEAD only, expression 1: cocky menacing grin, one eyebrow raised, looking down;
- his HEAD only, expression 2: furious-delighted roar, mouth wide open, eyes wide, eyebrows shooting up (reaction to a big win);
- his upper body from the waist up, side three-quarter view, in the THUMP pose: leaning forward, his tattooed right arm thrust forward with the fist out as if punching a glass pane, the other hand clenched at his side. Each hand has exactly five fingers.

All items share the same light direction and scale family; balls are drawn large (about one tenth of the image height) so their shading is clear. Absolutely no writing, no Japanese characters, no kanji, no numbers anywhere.
```

### `art/gen/prompts/kapak_v1.txt` — kapak_flare ve kapak_sunburst (aynı istem, 3:4, referans raw/k2_v2.png)
```text
Portrait 3:4 key art for a casino game tile, painted semi-realistic: rich textured digital painting with dramatic cinematic neon lighting, detailed skin, fabric and metal, high contrast, like the cover of a gritty crime graphic novel. NO text, NO letters, NO numbers, NO logo, NO Japanese characters, NO kanji anywhere.

THE CHARACTER is the same man as in the reference image (the pachinko parlour boss), repainted semi-realistic but clearly the same person: a heavy-set yakuza oyabun in his forties with a huge square jaw, slicked-back black pompadour, thick black eyebrows, a gold front tooth, a red oni demon mask with two horns pushed up onto his forehead, an open purple silk shirt under a black suit jacket draped over his shoulders, chest and forearms covered in colourful irezumi tattoos of koi and waves (pictures only, no lettering).

POSE AND FRAMING: chest-up, head and shoulders filling the full width of the tile. His face is BIG and sits in the upper part of the tile (eyes at about 25% from the top, chin at about 45%), the top of his hair/mask horns 3 to 8% below the top edge. He leans slightly toward the viewer and stares straight INTO the camera with a slow, menacing, knowing grin, eyes narrowed, one eyebrow raised: you owe him money and he knows it. He raises one tattooed hand beside his cheek, holding a single shiny mirror-silver pachinko ball between his thumb and index finger toward the viewer; the ball catches a bright cyan glint. The hand has exactly five fingers, natural anatomy.

LIGHT AND COLOUR: hot magenta neon rim light from one side, cyan neon from the other, a warm key light on his face; background in neon magenta-purple and cyan. The background is a bright, glowing, softly blurred pachinko parlour at night: rows of glowing machines melting into bokeh light circles, rain streaks on a window, blank glowing neon shapes (no writing). No game board, no grid, no pachinko glass front in the background.

BOTTOM 35% of the tile: only his broad shoulders, open collar and tattooed chest, softly fading and darkening into purple haze, with no hands, no faces, no objects and no important detail there, so that a title can be placed over it later. Nothing important crosses the outer 5% of the left and right edges.
```
