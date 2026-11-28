# UNDERDOG — K2 stil karesi brifi (AW17)

Bu dosya K2 karesinin **bu oyuna özel, sıfırdan yazılmış** istemidir. Ortak şablon kullanılmadı;
`studio-kit/docs/yontem-denemesi/` içindeki eski istemler açılmadı, onlardan cümle alınmadı.

- Çıktı: tek tam ekran kare, 16:9 (model 1536×864 verdi; 1280×720'ye küçültülür). Tahta + gerçek boyda semboller + logo + maskot +
  arka plan. **Bahis barı yok**; alt %13'te sahne devam eder.
- Model: `openai/gpt-5.4-image-2`, `quality=high`, `aspect=16:9`, referans görselsiz.
- Komut: `CAP=0.45 node art/gen/gen.mjs k2b openai/gpt-5.4-image-2 art/gen/prompts/k2b.txt aspect=16:9 quality=high`
- Yazı: yalnız oyun adı (UNDERDOG), WILD ve BONUS. Buna ek olarak sembolün kendisi olan 10 J Q K A ve mekanik göstergesi olan üç
  künye rakamı (x3, x10, x2) var (karar: yönetmen; künye rakamı olmadan mekanik ekrandan okunmuyor).

## İstemin dayandığı kararlar

| Konu | İstemde ne var |
|---|---|
| Tek fikir | Tahta yeraltı kapısıdır; üç başlı köpek kapının **arkasından** üst kirişe abanır (bahçe çitinden bakan köpek), patiler 1. ve 5. makaranın, başlar 2-3-4. makaranın üstünde, gözler makaralarda |
| Kompozisyon yüzdeleri | tahta x %27–73, y %18–84 (alt kenar %84'te biter, altında tam genişlikte zemin bandı); lento ~%5; köpek üst %21; künyeler 2-3-4. makaranın üstünde; logo x %2–19, y %4–22; alt %13 sahne |
| Tahta | düz, neredeyse siyah patlıcan moru zemin (#14101A), 5 sütun × 4 satır kare hücre, yalnız ince ayırıcı; sembolün altında karo/çerçeve yok |
| Semboller | 20 hücrenin içeriği satır satır yazıldı (12 sembolün hepsi en az bir kez); her biri tek nesne, hücrenin ~%90'ı, ayrı renk ve siluet |
| Maskot | karikatür (animasyon filmi karakteri), tek gövde üç kişilik: huysuz (kırmızı tasma), obur (altın tasma, dil dışarıda), uykucu (mavi tasma, esniyor) |
| Stil dili (AW) | dolgun hacimli stilize dijital boyama, abartılı oran, doygun renk, yumuşak ama net hacim, zengin parlak malzeme, kontur yok; fotoğraf gerçekçiliği, gerçek hayvan anatomisi, plastik 3B ve düz vektör yasak |
| Palet | köpek: çivit-kömür kürk, lavanta-gri burun çevresi, turuncu kenar ışığı · tahta: #14101A + siyah bazalt/dövme demir + kıl inceliğinde lav dikişi · arka plan: turuncu-mercan-altın lav ışığı, tozlu mor kaya, sıcak sis · semboller: bakır 10, limon J, pembe Q, lila K, turkuaz A, kızıl sorguçlu çelik miğfer, mor kese, yeşim lir, kobalt fener, fildişi kemik, lav turuncusu WILD, altın BONUS |
| Arka plan | tahtadan parlak, puslu, az ayrıntılı, alan derinliğiyle bulanık; sol altta kemik dolu bronz kap, sağda zincir ve direk |

## Son istem (`art/gen/prompts/k2b.txt`, İngilizce)

```
One finished main-game screen of a premium online slot game named UNDERDOG, painted as a single cohesive 16:9 illustration. It shows only the game world and the reel board. There is no user interface anywhere: no buttons, no bet bar, no balance, no menu icons, no panels.

THE ONE IDEA: the reel board is the gate of the underworld, and its guard, a colossal, loveable three-headed hound, stands BEHIND the board and leans over its top edge the way a big dog looks over a garden fence. His two front paws are hooked over the top beam above the first and fifth reels. His three heads hang over the beam above the second, third and fourth reels and stare straight down into those reels, waiting for bones to drop. Only heads, thick necks, a mountain of dark shoulders and the two paws are visible; the rest of the dog is hidden behind the board.

LAYOUT (percent of the picture, measured from the top-left corner):
- Reel board: a dark rectangle, horizontally centred, left edge at 27%, right edge at 73%, top edge at 18%, bottom edge at 84%. It is the dominant object of the picture. IMPORTANT: the board must END at 84% of the picture height. Below it, a full-width band of cavern floor (the lowest 14% of the picture) stays completely visible and uncovered; the board never reaches the bottom of the picture.
- Board frame: a thin doorframe of black basalt and forged iron with hair-thin glowing lava seams, about 2% of the picture width on the sides and bottom. The top beam is a heavier stone lintel, about 5% of the picture height.
- Inside the frame: a flat, plain, almost black aubergine surface (#14101A) divided by four very thin dim vertical lines into exactly 5 columns and 4 rows: 20 cells that are perfect squares (each cell exactly as wide as it is tall, about 8.5% of the picture width). No tile, plate, box or border behind any symbol; symbols sit directly on the flat dark surface.
- Hound: occupies the strip from the very top of the picture down to 21%, spanning from 27% to 73% horizontally. The three heads are wide, low and squashed (wider than tall), packed shoulder to shoulder, chins and jowls resting on the lintel. Nothing of the dog covers any symbol.
- Three round collar tags hang from the collars and lie flat against the front of the lintel, one centred above reel 2, reel 3 and reel 4. Each is a thick polished brass disc with a raised numeral: "x3" on the left tag, "x10" on the middle tag (slightly bigger and glowing hot), "x2" on the right tag.
- Game logo: top-left corner, from 2% to 19% horizontally and 4% to 22% vertically. The word UNDERDOG in two stacked lines, UNDER above a larger DOG: fat, bevelled, hand-painted letters of molten gold cooling to orange at the base, on a small slab of black iron, with a spiked red dog collar looped around the letter O. The logo may touch the board's top-left corner.
- Bottom 13% of the picture: the painted scene simply continues there (cracked cavern floor lit by lava, drifting embers). It must not be empty, black or a flat band. Leave it free of important objects.

THE HOUND (an animated-feature cartoon character, never a realistic bulldog): simplified, smooth, rounded, toy-like forms with very few wrinkles, huge squashed heads with heavy jowls, tiny pointed ears, big wet noses, oversized expressive eyes, short necks, chunky toes with blunt claws. Fur is deep indigo-charcoal with lavender-grey muzzles and a hot orange rim light from the lava behind. One body, three clearly different personalities:
- Left head, the grump: scowling brows, torn ear, underbite with one crooked fang, ember-red eyes, RED spiked collar.
- Middle head, the glutton: slightly bigger and nearer, eyes wide and shining gold, long pink tongue hanging out, a string of drool, GOLD collar.
- Right head, the sleepyhead: drooping half-closed turquoise eyes, mid-yawn, one ear folded, BLUE collar.

THE 20 SYMBOLS. Every symbol is one single big object that fills about 90% of its square cell in both width and height, so neighbouring symbols almost touch on every side with only a sliver of dark board between them; all symbols are the same visual size, lit from the upper left, crisp and readable even when tiny, each with its own colour and outline shape. Row by row, left to right:
Row 1: lilac K | purple coin purse | turquoise A | blue soul lantern | copper 10
Row 2: red-crested helmet | BONE | hot pink Q | WILD badge | lime J
Row 3: copper 10 | turquoise A | BONUS bowl | green lyre | red-crested helmet
Row 4: green lyre | lime J | purple coin purse | lilac K | hot pink Q
Symbol designs:
- Card ranks 10, J, Q, K, A: fat, chunky, inflated block characters with a glossy enamel face and a dark forged-iron rim with tiny rivets. 10 is warm copper, J is lime green, Q is hot pink, K is pale lilac, A is bright turquoise.
- Helmet: a polished steel ancient hero's helmet with a tall crimson horsehair crest and comic bite marks chewed out of the cheek guard.
- Coin purse: a plump deep-purple velvet pouch tied with cord, gold coins bulging out of the top.
- Lyre: a jade-green lyre with curled horn arms and bright strings.
- Soul lantern: a black iron cage lantern with a big cobalt-blue flame inside.
- BONE: one fat ivory-white cartoon bone with knobbly ends, standing diagonally, clean and bright.
- WILD: a black iron shield badge with a glowing lava-orange paw print and the word WILD in bold orange letters across it.
- BONUS: a shiny gold dog bowl heaped with a juicy steak, with a ribbon across the front reading BONUS.

BACKGROUND: a vast underworld cavern rendered as a soft, out-of-focus, low-contrast backdrop (strong depth-of-field blur, misty, pastel-warm), clearly brighter, hazier and far less detailed than the sharp board and hound in front of it: a wide curtain of lava falling far behind the hound and back-lighting him in orange, coral and gold; dusty violet rock walls dissolving into warm mist; a few floating embers. On the lower left, small and soft, a giant dented bronze dog bowl overflowing with gnawed bones. On the right, a heavy iron chain runs from the collars to a ring on a blurred stone pillar. Nothing in the background competes with the board.

STYLE: chunky, plump, volumetric stylized digital painting as in a top-tier modern slot game: exaggerated caricature proportions, saturated colour, soft but clearly defined forms, rich glossy materials (enamel, brass, polished steel, velvet, wet nose), strong clean silhouettes, almost no outlines. Dark-epic mood played for laughs. Absolutely no photorealism, no realistic animal anatomy, no fur photo texture, no 3D-render plastic look, no flat vector look.

TEXT: the only words in the whole picture are UNDERDOG (logo), WILD and BONUS, plus the rank characters 10 J Q K A and the three tag numerals. No other letters, numbers, watermarks or signatures.
```

## Üretim kaydı

| Deneme | Dosya | $ | Sonuç |
|---|---|---:|---|
| 1 | `art/gen/raw/k2a.png` (istem `prompts/k2a.txt`) | 0,141 | Fikir, semboller, logo ve künyeler doğru. Kaldı: tahta alt kenarı ekranın %96'sında (bar bölgesi dolu), köpek yarı gerçekçi bulldog, arka plan tahta kadar keskin ve kontrastlı |
| 2 | `art/gen/raw/k2b.png` (istem `prompts/k2b.txt`) | 0,142 | Köpek daha karikatür ve pürüzsüz, arka plan daha yumuşak, semboller biraz daha dolu. Tahta yine %95'e iniyor ve hücreler yatık (model yerleşim yüzdelerini iki denemede de tutmadı) |
| | **Toplam** | **0,284** | tavan 0,45; üçüncü üretim yapılmadı (kural: en çok bir düzeltme) |

1. denemeden 2. denemeye istemde değişenler: tahtanın %84'te **bitmesi** ve altında zemin bandı kalması vurgulandı; hücreler "tam
kare" diye yazıldı; başlar "geniş, alçak, omuz omuza" tarif edildi; köpek "animasyon filmi karakteri, gerçekçi bulldog değil,
az kırışık, oyuncak gibi" yapıldı; arka plan "odak dışı, düşük kontrast, puslu" yapıldı.

**Teslim edilen kare** `K2-stil-karesi.jpg` (1280×720): 2. denemenin, yeni piksel üretilmeden yeniden yerleştirilmiş hali
(`art/gen/relayout.py`: kenar aynasıyla genişletme + 0,885 ölçek; tahta %84'te biter, alt %13 boş kalır).
Değiştirilmemiş üretim `art/gen/k2b-ham-1280.jpg`. 9 maddelik denetim ve referansla karşılaştırma: `TASARIM.md` §10.
Karşılaştırma sayfası: `orkestra/k2/AW17-karsilastirma.jpg`.

## Sonraki üretimler için bu kareden çıkan dersler
- Bu model yerleşim yüzdesini tutmuyor: tam ekran kompozisyon bir daha istemle zorlanmasın; tahta, köpek ve arka plan ayrı
  sayfalardan kodla dizilsin (TASARIM.md §8 zaten böyle).
- Köpeği "animated-feature cartoon, toy-like, few wrinkles" diye tarif etmek gerçekçiliği belirgin azalttı; köpek sayfalarında
  aynı dil kullanılsın, sol baş (huysuz) için ayrıca "smooth" vurgusu eklensin.
- Arka plan levhası istenirken doygunluk açıkça kısılmalı (kare ölçümünde arka plan doygunluğu sembollerle aynı çıktı).
- Semboller ayrı sayfada kare hücreye göre çizdirilsin; K2'deki yatay boşluk oyuna taşınmasın.
