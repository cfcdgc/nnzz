# AB1 KNIFE ASSISTANT — K2 stil karesi brifi (1 Aralık 2026)

**Tek cümle:** Tahta, gösterişli asistanın bağlı olduğu dev dönen ahşap bıçak çarkıdır; maskeli atıcı çarkı jantındaki kolundan
tutup çevirir ve her oyunda 1/5/10 bıçak fırlatır, bıçak asistanın silüetine ne kadar yakın saplanırsa o kadar büyük öder.

Model `gpt-image-2.6-sunburst` (OpenAI doğrudan, `art/gen/gen.mjs`, `CAP=0.60`); kapakta bir deneme `gpt-image-2.6-flare`.
Kare: tahta (çark + ayak) + atıcı + logo + arka plan; **bahis barı yok**, alt %12'de sahne sürer.
İzin verilen yazı yalnız `KNIFE ASSISTANT`. Dilimlerde ve levhada rakam bilerek yok (oyunda kodla/atlasla gelir).
Şefin kör test istemi kullanılmadı; istem tek cümleden ve kör testin dört notundan (çark ortada ve büyük; sıcak pay %46 > %40;
asistan zarif ve tehlikeli olsun, cinsel değil; atıcı tahtaya değsin) sıfırdan yazıldı. Yöntem `hedef-tarz/k2-brifler/` (yüzdeyle
yerleşim, izin verilen yazı, düzeltme isteminde önceki taslağı düzen kılavuzu olarak verme).

Kör testten farklar (bilinçli):
- Palet soğuğa çekildi: zümrüt/teal/safir/mor + fildişi; yakut **soğuk kırmızı** (ton ~345–355°, 10–50° bandının dışında);
  ampuller soğuk beyaz, ahşap zümrüt-siyah lake, talaş ve kahve sıra yok. Sıcak pay %47 → **%2,9**.
- Asistan boyundan bileğe kapalı yakut payetli tulum, opera eldiveni, bacaklar bitişik (X değil Y duruşu), kaş kaldırmış femme fatale.
- Atıcı jantın krom koluna yapışık eliyle çarkı çevirir, gövdesi sağ direğe ve jant kenarına biner (tahtaya değer, iş yapar).
- "Kıl Payı" halkası silüeti sabit aralıkla izleyen, krom çentiklerle bölünmüş parlayan yakut bant (v1'de çok inceydi, v2'de düzeltildi).
- Çarkın ayağı iki kalın zümrüt direk: tahta "odadaki küçük makine" gibi değil, ekranın ana kütlesi.

## Üretimler

| Ad | Model | Kalite | Referans | Maliyet (tahmin) | Sonuç |
|---|---|---|---|---:|---|
| `k2_v1` | sunburst | medium | yok | 0,034 $ | atıldı: çark x %56'da (ortada değil), Kıl Payı bandı çok ince, bıçaklar çarka yatık "yapışık" |
| `k2_v2` | sunburst | high | `raw/k2_v1.png` (düzen kılavuzu) | 0,049 $ | **seçildi** → `K2-stil-karesi.jpg` (1280×720) |
| `nesne_v1` | sunburst | high, şeffaf zemin | `raw/k2_v2.png` | 0,049 $ | **kullanıldı** → `art/nesne-sayfasi.png`, kesilmiş 9 parça `art/nesne/*.png` |
| `kapak_flare` | flare | medium | `raw/k2_v2.png` | 0,070 $ | yedek: daha keskin, ama yüz küçük, kelepçeli kollar görünmüyor, göğüs vurgulu |
| `kapak_sunburst` | sunburst | medium | `raw/k2_v2.png` | 0,056 $ | **seçildi** → `store/kapak-taslak.png` (1152×1536, 3:4) |
| **Toplam** | | | | **0,258 $** | tavan 0,60 $; K2 üretimi 2 (sınır 3) |

Maliyetler `art/gen/spend.jsonl`'daki token tahminidir (`costEst`), OpenAI faturasıyla düzeltilmedi.

## Öz denetim (`gorsel-kurallar.md` §6; ölçüm 1280×720, HSV: canlı S>0,5 ve V>0,5; koyu V<0,1; sıcak 10–50° ve S>0,25)

| # | Madde | Sonuç | Durum |
|---|---|---|---|
| 0 | `HEDEF-TARZ.md` §3 eski tarz belirtileri | atıcı tahtanın yanında durmuyor, jantı tutup çeviriyor; yarı gerçekçi değil (stilize, ince kontur); altın-kahve tek ton yok; serifli altın harf yok. Yerleşim "logo + ortada tahta + sağda yarım boy karakter"e benziyor ama fikir tahtanın kendisinde (asistan çarkın içinde, atıcı çarka değiyor). `qa/k2/kiyas.jpg`: alt iki sıraya (hedef) ait görünüyor | geçti |
| 1 | Tek cümle kareden okunuyor | asistan çarka bağlı, bıçaklar halkalara saplı, ikisi aynı fildişi dilimde (katlama), altın bıçak sağ altta, atıcının eli jant kolunda, öbür elinde 4 bıçak | geçti |
| 2 | Tahta + çerçeve ≥ %80 Y, siyah şerit %0 | çark y %1–89, ayak/direk zemine ~%92 → **~%90 Y**; atıcıyla **~%99 Y**; çark merkezi x **%50**. Alt %12 sahne sürüyor (ort. V 0,36, V<0,1 payı %13,6, siyah şerit yok) | geçti (gözle ±%1) |
| 3 | Okunurluk (Burst: sembol yerine nesne, 60 px) | `qa/k2/nesne-tahtada.jpg`: çelik bıçak, altın bıçak, ×25 levhası beş dilim renginde 60 px'te okunuyor. Kontrast (ΔL>60 piksel payı): bıçak %39–74, altın bıçak %58–80, levha fildişinde %91 ama **zümrüt %18 / safir %21 / mor %16** | geçti, 3 not açık kalanlarda |
| 4 | Koyu ≤ %15, canlı ≥ %12, tek sıcak ton ≤ %40 | koyu **%8,2**, canlı **%12,8**, sıcak **%2,9** (renkli piksellerin %4,8'i); en büyük 30° ton kutusu renkli piksellerin %23,5'i (kör test D: sıcak %47) | geçti (canlı sınıra yakın) |
| 5 | Arka plan tahtadan parlak, az ayrıntılı | V arka plan 0,85 / çark 0,54; S 0,23 / 0,71; kenar yoğunluğu 0,0066 / 0,0525 (çark dairesi r=300 ile sol ve sağ üst arka plan şeritleri) | geçti |
| 6 | Karikatür; AI kusuru yok | tam boy parça parça bakıldı: logo yazımı doğru (`KNIFE ASSISTANT`); asistanın elleri eldivenli yumruk, bilek kelepçeleri çarka cıvatalı, ayak bilekleri tek kelepçede; atıcının iki eli eldivenli, 4 bıçağı ağzından tutuyor (bıçakçı tutuşu), jant kolunu kavrıyor; fazladan uzuv yok. Küçük kusur: logodaki "I"nin üstünde beyaz bir çizik (logo zaten kitten gelecek) | geçti |
| 7 | Tekrar yok | `OYUNLAR.md`'de sirk/bıçak yok; en yakın Wheelie Hamster (çark süs, hamster dükkânı). AB2 neon magenta-camgöbeği, AB3 buz mavisi-kırmızı lake: palet çakışmıyor | geçti |
| 8 | Model yerleşim yüzdelerini tutmaz | K2 stil hedefidir; oyunda çark, halkalar, bıçaklar, karakter parçaları ve arka plan ayrı sayfalardan kodla dizilir (aşağıda) | not |

Kapak (`store/kapak-taslak.png`): yüz y ~%20–46 (çene 45 çizgisinin hemen altında), izleyiciye bakıyor, kaşı kalkık; iki bıçak kulağın
ve sorgucun dibinde saplı; kelepçeli kollar yukarıda; alt %35'te yalnız yakut payet ve koyu teal çark yüzeyi; yazı/rakam yok.
Izgara testi `qa/k2/kapak-izgara.jpg` (anahtara bakılmadı; sahibe gösterilecek).

## Açık kalanlar
1. **Çarpan levhası rengi:** zümrüt emaye levha zümrüt/safir/mor dilimlerde kaybolur (kontrast %16–21). Oyunda levha fildişi ya da
   yakut yüzle boyanmalı ya da yalnız çark dışında (direk tepesi, jant) durmalı. Karar: ajan (ölçüme göre), sanat dalgasında.
2. **×1000 levhası 60 px'te sıkışık:** dört haneli değerler için levha ~72–80 px ya da hane başına daha dar atlas.
3. **İfade farkı küçük boyutta zayıf:** 60 px'te "kıl payı" yüzü yalnız kulaktaki bıçak ve açık ağızla ayrılıyor. Oyunda yüz kodla
   abartılmalı (göz akı büyür, kaşlar fırlar, sorguç titrer) ve kısa bir beyaz flaş/kıymık eşlik etmeli.
4. **Canlı piksel %12,8** sınıra yakın; oyunda arka plan ışıkları ve dilim renkleri biraz doygunlaştırılabilir.
5. **Kapak, Stake teknik kuralı:** taslak tek parça. Studio için asistan şeffaf ön plan (`fg-3x4.png`, `fg-16x9.png`) olarak kesilmeli,
   arka planda çark yüzeyi "oyun tahtası" sayılabilir: arka plan katmanı yalnız bulanık sahne ışığı + çadır olmalı. 16:9 kapak yapılmadı.
   Kapak `medium` kalitede; ızgara testinden geçerse son hali `high` üretilmeli.
6. Maliyetler tahmin (`costEst`); bıçak boyu: K2'de saplı bıçaklar ~75–85 px, oyunda ~70–80 px önerilir (60 px alt sınır).

## Oyunda kodla dizilecek katmanlar (kukla yöntemi `studio-kit/kits/sahne/API-kukla.md` §5: uzuv kostüm kenarının altına, ≥ %25 saklama payı)
- **Arka plan:** çadır levhası (bar altına süren, tahtadan parlak), iki mor spot huzmesi (ayrı sprite, yavaş salınır), soğuk beyaz ampul
  zincirleri (kodla yanıp söner), silik seyirci sıraları katmanı, sis/toz katmanı (paralaks), parlak teal sahne zemini + yansıma,
  sol önde kadife ip ve yedek bıçak çantası.
- **Çark (tahta):** sabit ayak + iki zümrüt direk (tepede krom topuz ve spot lamba); **dönen grup:** dış halka (16 dilim, fildişi/zümrüt),
  orta halka (12 dilim, safir/mor), koyu teal iç alan, jant + ampul halkası (ampul ışığı kodla); **Kıl Payı bandı** (asistan silüetinden
  kodla türetilen bant, segmentleri kodla parlar); dilim rakamları atlas/kodla (her değer basamağı ayrı renk/malzeme); saplanan bıçak
  sprite'ları dönen grubun çocuğu (`art/nesne/knife.png`, `knife_gold.png`), saplanma kıymığı/toz/flaş efekti, aynı dilime ikinci bıçakta
  dilim katlama parlaması, çarpan levhası (`plate.png`, renk notu yukarıda), atıcının tuttuğu jant kolu.
- **Asistan kesme parçaları (~10):** gövde (tulum, tek parça), baş (boyun yakanın altına), tüy sorgucu (başın arkasına, sallanır),
  sol/sağ üst kol ve ön kol (omuz kostüm kenarının altında başlar), eldivenli yumruklar (kelepçenin altına), bilek ve ayak kelepçeleri
  (çarka sabit, dönen grupla döner), yüz: kaşlar, göz kapakları, göz bebekleri, ağız (ifadeler: sakin/kaş kaldıran, korkulu "kıl payı";
  kodla ya da ifade sprite takası; referans `assistant_calm.png`, `assistant_closeshave.png`).
- **Atıcı kesme parçaları (~10):** gövde + frak (tek parça), baş (yaka altından) + maske/bıyık ifade parçaları, jant kolunu tutan sağ el
  (kola sabit, çark dönerken kolla birlikte), atış kolu (omuz frak kenarının altında; atış pozu referansı `thrower_throw.png`), bıçak
  yelpazesi eli + ayrı bıçak sprite'ları (fırlatılan bıçak elden ayrılır), frak eteği (salınır), yakut astar.
- **Logo:** AsteraBurst kitinden (`KNIFE ASSISTANT`), K2'deki boyalı logo yalnız stil örneği.

## Dosyalar
`K2-stil-karesi.jpg` · `art/gen/raw/k2_v1.png`, `k2_v2.png`, `nesne_v1.png`, `kapak_flare.png`, `kapak_sunburst.png` · `art/gen/prompts/*.txt` ·
`art/gen/spend.jsonl` · `art/nesne-sayfasi.png`, `art/nesne/*.png` · `store/kapak-taslak.png` · `qa/k2/nesne-tahtada.jpg`, `kapak-izgara.jpg`
(+ `.anahtar.txt`, açılmadı), `kiyas.jpg`.

## İstemlerin tam metni

### İstem — `k2_v1` (`art/gen/prompts/k2_v1.txt`)
```text
The finished main screen of a premium online burst casino game named "KNIFE ASSISTANT", 16:9 landscape, full frame. Show the game scene only: NO betting bar, NO buttons, NO HUD, NO panels, NO numbers anywhere.

THE ONE IDEA: the game board IS a giant spinning wooden knife-throwing wheel in a night circus. The thrower's glamorous assistant is cuffed to the centre of the wheel. A masked knife thrower stands right against the wheel, one hand on its rim to spin it, the other hand holding his next knives. Knives that land closer to her outline win more; the narrow glowing band hugging her silhouette is the "hair's breadth" zone.

ART STYLE: chunky, full-volume stylized digital painting from a top-tier cartoon game studio. Exaggerated caricature proportions, big simple rounded forms, saturated colour, crisp soft shading with clear highlights, rich painted materials (lacquered wood, polished steel, chrome studs, ruby sequins, velvet), thin dark contour lines. Theatrical stage lighting from strong sources: a cool white top spotlight and violet side spots. Characters are cartoon caricatures with an adult, confident attitude, not cute mascots. Not photorealistic, no photographic texture, no 3D plastic render, no flat vector. One painting hand over the whole image.

COLOUR SCRIPT (important): the picture is dominated by COOL colours: emerald green, deep teal, sapphire blue and violet, with clean ivory-white. Ruby red (a cool crimson-magenta red, never orange) is the accent: the assistant's costume and the glowing hair's-breadth band. Warm orange, gold, brown and tan are rare small touches only (the golden knife, a few studs). No warm yellow light bulbs, no orange sawdust, no brown wooden benches: the bulbs are cool white, the wood is lacquered deep emerald and black.

COMPOSITION (percent of the image; x from the left, y from the top):
- The WHEEL is a perfect circle centred at x 50%, y 46%, diameter 86% of the image height (from y 3% to y 89%). It is the largest, sharpest and darkest-framed object on screen and it is horizontally centred.
- The wheel sits in a tall lacquered emerald-and-black wooden stand: two thick posts rise just outside the wheel on the left and right (about x 23% and x 77%) from the floor up to y 6%, each topped with a chrome finial and a small round spotlight lamp. A thick black rim with chrome studs and a ring of small cool-white bulbs frames the wheel.
- The wheel face, from the rim inward: OUTER RING: 16 wedges alternating ivory and deep emerald green lacquer. MIDDLE RING: 12 wedges alternating sapphire blue and violet. INNER FIELD behind the assistant: dark glossy teal-black lacquer, plain. Right around her body, following her exact outline at a constant small distance like a neon halo, a NARROW BAND (about 2.5% of the image wide) glowing ruby red, cut into short segments by thin silver ticks. All wedges are plain colour: no numbers, no letters, no symbols.
- The ASSISTANT fills the inner field, front-facing, at the centre of the wheel: a poised, statuesque woman with an elegant and dangerous air, like a femme fatale magician's partner. Long-sleeved, high-collared ruby sequinned catsuit that covers her from neck to ankles, long black opera gloves, black ankle boots, a sleek black bob with a tall black-and-ruby feather plume, dark red lips. Her arms are raised in a wide V with each wrist in a chrome cuff bolted to the wheel; her legs are straight and together, both ankles in one chrome cuff. Head held high, one eyebrow arched, a cool knowing half-smile straight at the viewer; she is completely unafraid. Cartoon caricature with a big expressive face. Not sexualised: no cleavage, no bare legs, no pin-up pose.
- KNIVES already stuck in the wheel (each with a polished steel blade and a black handle wrapped in ruby cord): two side by side in the same ivory outer wedge at the upper left; one in a violet middle wedge at the right; one in a sapphire middle wedge at the lower left; one in the glowing ruby band right beside her ear. One extra knife in an emerald outer wedge at the lower right is solid GOLD and glows softly. Every blade points into the wheel, handles stick out toward the viewer.
- The KNIFE THROWER stands at the right, in front of the right post, overlapping the wheel's rim: he is visible from the hips up (x 70% to 99%, y 26% to 100%). A broad-chested showman in a black domino mask, a sharp black waxed moustache, slicked black hair, a dark emerald tailcoat with ruby lining and a white shirt. His near hand, in a black leather glove, grips a chrome handle on the wheel rim, pushing the wheel to spin it. His other hand is raised beside his head and fans out exactly four throwing knives like playing cards. Sly, confident grin, eyes on the viewer. Cartoon caricature, adult attitude.
- The game logo "KNIFE ASSISTANT" is painted in the top-left corner (x 2% to 21%, y 3% to 19%): two lines, fat rounded circus-poster letters in ivory with a ruby outline and a deep emerald shadow, one small steel knife piercing the letter A. This logo is the only text in the whole image.
- BACKGROUND: the inside of a big-top circus tent at night, painted softer, lighter in value, hazier and much less detailed than the wheel: tall canvas stripes of pale mint-cream and soft emerald, two violet spotlight beams crossing behind the wheel, garlands of tiny cool-white bulbs, a blurred ring of empty teal audience benches in soft shadow, a little drifting haze. It never competes with the wheel.
- The bottom 12% of the image is NOT empty and NOT black: the scene continues with a glossy stage floor of dark teal painted planks reflecting the lights, the wheel stand's chrome feet, a ruby velvet rope on chrome posts at the left, and a small black knife case with spare knives at the lower left.
```

### İstem — `k2_v2` (`art/gen/prompts/k2_v2.txt`)
```text
The attached image is the previous draft of the main screen of the burst casino game "KNIFE ASSISTANT". Keep its characters, costumes, faces, colour script, art style, logo and overall layout, and repaint the whole picture as one new finished 16:9 image with the corrections below. Still NO betting bar, NO buttons, NO HUD, NO panels and NO numbers anywhere; the logo "KNIFE ASSISTANT" stays the only text.

THE ONE IDEA (unchanged): the game board IS a giant spinning wooden knife-throwing wheel in a night circus; the glamorous assistant is cuffed to its centre; the masked thrower stands against the wheel, gripping its rim to spin it, with his next knives fanned in the other hand. Knives that land closer to her outline win more.

CORRECTION 1 - CENTRE THE WHEEL. Move the wheel and its stand to the left so the wheel is exactly horizontally centred: its centre at x 50%, y 46%, diameter 86% of the image height (y 3% to y 89%). The two emerald stand posts sit at about x 22% and x 78%. The thrower keeps the same pose at the right (x 72% to 99%, y 24% to 100%), his near gloved hand still gripping the chrome handle on the wheel rim, his body overlapping the right post and the rim edge.

CORRECTION 2 - THE "HAIR'S BREADTH" BAND MUST READ AS A TARGET ZONE. Around the assistant, following her exact silhouette at a constant distance (around her raised arms, head and plume, body and legs), paint a clearly visible band about 3.5% of the image wide, glowing bright ruby red with a white-hot inner edge, divided into short segments by thin chrome ticks. It must be obvious at small size, like a third ring of the target shaped like her outline. Between this band and the violet/sapphire middle ring, the inner field stays dark glossy teal-black.

CORRECTION 3 - KNIVES ARE STUCK INTO THE WHEEL, not lying on it. Each stuck knife enters the wood at a slight angle with the front third of the blade buried, the rest of the blade and the ruby-corded handle sticking out toward the viewer with a small cast shadow and a tiny splinter burst where it bit the wood. Keep: two knives together in the same ivory outer wedge at the upper left, one in a violet middle wedge, one in a sapphire middle wedge, one in the ruby band right beside her ear, and the softly glowing solid GOLD knife in an emerald outer wedge at the lower right.

CORRECTION 4 - BACKGROUND LIGHTER AND CALMER. The big-top tent behind is lighter in value and hazier than the wheel: pale mint-cream and soft emerald canvas stripes melting into a luminous violet-blue haze, two soft violet spotlight beams, tiny cool-white bulb garlands, the empty benches only faintly suggested. Less detail than the wheel everywhere, so the wheel and the two characters are the darkest, sharpest, most contrasted things on screen.

KEEP: the left foreground (ruby velvet rope on chrome posts, open black case of spare knives) and the glossy dark teal stage floor in the bottom 12% of the image, so the bottom is never empty or black. Keep the assistant elegant and dangerous, fully covered, not sexualised. Keep the stylized cartoon painting with thin dark contours; not photorealistic.
```

### İstem — `nesne_v1` (`art/gen/prompts/nesne_v1.txt`)
```text
A game asset sheet for the burst casino game "KNIFE ASSISTANT", painted in exactly the same style, palette, lighting and character designs as the attached main-screen image: chunky full-volume stylized cartoon painting, thin dark contour lines, saturated colour, crisp soft shading, cool stage light. Fully transparent background. Nine separate objects arranged in a clean 3 x 3 layout, each one complete and uncropped, each with a wide empty transparent gap around it; nothing touches or overlaps anything else. No text, no letters, no numbers, no labels, no frames, no shadows on the ground, no background scenery.

Row 1, left to right:
1. STEEL KNIFE: one throwing knife lying horizontally, point to the right: a broad polished steel blade with a bright highlight edge, a small chrome cross-guard and a black handle wrapped in ruby-red cord, a chrome pommel ring. Very simple bold silhouette, readable when tiny.
2. GOLDEN KNIFE: the same knife shape in solid polished gold with a warm glowing aura and two small four-point sparkles, the handle wrapped in emerald cord.
3. MULTIPLIER PLATE: an empty oval show plaque, wider than tall, glossy deep emerald enamel face that is completely blank, a thick polished chrome rim with four small chrome rivets and a small ruby jewel at the top. The face is plain and empty so a big number can be printed on it later.

Row 2, left to right (pieces of the wheel face, each shown as a flat front-facing tile cut out of the wheel):
4. OUTER RING SAMPLE: two adjacent wedge segments of the wheel's outer ring, one ivory and one deep emerald green lacquer, with the curved black rim edge and three small cool-white bulbs along the outside.
5. MIDDLE RING SAMPLE: two adjacent wedge segments of the middle ring, one sapphire blue and one violet lacquer, plain colour.
6. HAIR'S-BREADTH BAND SAMPLE: a short curved piece of the narrow glowing ruby-red band with a white-hot inner edge, divided into three segments by thin chrome ticks, lying on a small patch of the dark glossy teal-black inner field.

Row 3, left to right:
7. THE ASSISTANT, head and shoulders, calm: the same woman as in the attached image (sleek black bob, tall black-and-ruby feather plume, dark red lips, ruby sequinned high collar), one eyebrow arched, cool knowing half-smile, eyes on the viewer. Elegant and dangerous.
8. THE ASSISTANT, head and shoulders, "close shave": the same woman at the instant a knife has just thudded in beside her ear: eyes wide, both eyebrows shot up, lips parted in a sharp gasp, head pulled slightly to one side, the plume bent; still glamorous, not comical.
9. THE KNIFE THROWER, from the hips up, mid-throw: the same masked showman (black domino mask, waxed black moustache, slicked hair, dark emerald tailcoat with ruby lining, black leather gloves). His throwing arm is extended straight toward the viewer's left with the hand open just after releasing a knife, a small motion streak leaving the fingers; his other hand holds three more knives fanned against his chest. Focused, intense look. Every hand has exactly five fingers in a black glove.
```

### İstem — `kapak_v1` (aynı metin hem `kapak_flare` hem `kapak_sunburst` için) (`art/gen/prompts/kapak_v1.txt`)
```text
A 3:4 portrait game tile illustration for the casino game "KNIFE ASSISTANT". The woman in it is the SAME character as the assistant in the attached game screen (sleek black bob, tall black-and-ruby feather plume, dark red lips, high-collared ruby sequinned catsuit, long black opera gloves), now painted as a semi-realistic, richly textured and dramatically lit portrait: detailed painted skin, glossy hair, sparkling sequins, strong contrast, cinematic stage light. Glamorous, elegant and dangerous; adult attitude, not sexualised, fully covered, no cleavage.

THE HOOK: she is cuffed to the knife-throwing wheel and completely unafraid. Two steel throwing knives with ruby-corded handles are buried in the wood right beside her head, one a finger's width from her left ear and one just above the other side of her plume, so close they nearly touch her hair. She looks straight into the viewer's eyes with one eyebrow arched and a cool, knowing half-smile, as if daring the viewer to throw the next one.

FRAMING (percent of the canvas; x from the left, y from the top): chest-up portrait, centred, filling the whole width of the canvas. Her face is large and sits in the upper part: the top of the plume 3% to 6% from the top edge, her eyes at about y 27%, her chin at about y 42%. Her shoulders and one gloved wrist in a chrome cuff spread to the sides but everything important stays inside the middle 90% of the width. Her ruby sequinned shoulders and chest continue down to the bottom edge.

BOTTOM 35% (y 65% to 100%): kept calm and simple for a title that will be added later: only her ruby sequinned costume and the dark teal-emerald wheel surface softly falling into shadow, low detail, no faces, no hands, no knives, no bright highlights there.

BACKGROUND: very close behind her, only a softly blurred slice of the lacquered wheel face (curved deep emerald and ivory wedge edges, a few chrome studs, a glowing ruby band tracing her outline), so close that the whole wheel is never visible, plus a violet spotlight haze and cool-white bokeh. Dominant colours: emerald, teal, violet and ivory, with ruby red as the accent; very little orange or gold.

NO text, NO letters, NO numbers, NO logo, NO frame or border anywhere in the image.
```
