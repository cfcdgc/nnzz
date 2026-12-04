# AB3 Matryoshka Agent — K2 stil karesi brifi (1 Aralık 2026)

**Tek cümle:** Tahta, Moskova güvenli evindeki yeşil çuhalı sorgu masasında dizili iç içe bebeklerdir; casus kadın her turda 1/5/10
bebeği iki eliyle katman katman açar, her katman bebeğin önündeki levhaya çarpan ekler, en içten kırmızı mikrofilm çıkabilir.

Amaç: matematikten önce tek tam ekran kare (1280×720, bar yok) + gerçek boyda nesne sayfası + 3:4 kapak taslağı + kapak ızgarası.
İstem bu oyunun tek cümlesinden sıfırdan yazıldı; `k2-brifler/`'den yalnızca yöntem alındı (yüzdeyle yerleşim, satır satır nesne
listesi, izin verilen yazı, "bahis barı çizme", "neyi istemiyoruz"). Cümle/kompozisyon kopyalanmadı.

- Model `gpt-image-2.6-sunburst` (OpenAI doğrudan, `art/gen/gen.mjs` şablon kopyası), K2 taslakları `quality=medium`, seçilen son
  `quality=high`, `aspect=16:9` (1536×864 → LANCZOS 1280×720 JPEG). `CAP=0.60`.
- Nesne sayfaları ve kapaklar `refs=art/gen/raw/k2_v3_ref.jpg` (K2'nin 1024 px kopyası) ile `/v1/images/edits` yolundan: karakter
  ve bebeklerin K2'dekiyle aynı kalması için. Nesne sayfaları `background=transparent` (çalıştı: iki sayfada ortalama alfa ~%47).
- Seçilen kare: **k2_v3** → `K2-stil-karesi.jpg`. Ham çıktılar `art/gen/raw/`, istemler `art/gen/istem/`.

## Üretim tablosu (`art/gen/spend.jsonl`; OpenAI jeton döndürür, ücret `gen.mjs` fiyat tablosundan tahmin)

| Çağrı | Model | Kalite / boy | $ (tahmin) | sn | Sonuç |
|---|---|---|---:|---:|---|
| k2_v1 | sunburst | medium 1536×864 | 0,0350 | 30 | iyi açılış hareketi; **atıldı**: bıyıklı, kasketli general bebek gerçek bir siyasi lidere benzeme riski; casus platin sarı dalgalı saç + ben (ünlü bir aktrise benzeme riski) |
| k2_v2 | sunburst | medium 1536×864 | 0,0353 | 37 | yüzler güvenli (monokllu kadın general, taçlı balerin, gözlüklü şifre çözücü), bebekler büyüdü; üst yarı fazla alçakta, açıklık zor okunuyor |
| **k2_v3** | sunburst | **high** 1536×864 | 0,0401 | 44 | **seçildi**: üst yarı havada, arada boşluk, içteki bebeğin başı kapak gibi devrik, mikrofilm parlıyor |
| nesne_bebek | sunburst | high 1536×1024, şeffaf, ref K2 | 0,0501 | 44 | 4 katman × 2 yarı, siyah ve altın bebek (yarılı), mikrofilm, 3 boş levha |
| nesne_casus | sunburst | high 1536×1024, şeffaf, ref K2 | 0,0493 | 41 | açma pozu, 2 ifade başı, 2 ayrı kol |
| kapak_flare | flare | high 1152×1536, ref K2 | 0,0737 | 10 | daha kontrastlı/ayrıntılı; üst eldivende başparmak belirsiz, bebek + el alt %35'e daha çok taşıyor → yedek (`store/kapak-taslak-flare-yedek.png`) |
| **kapak_sunburst** | sunburst | high 1152×1536, ref K2 | 0,0574 | 53 | **seçildi** → `store/kapak-taslak.png` (eller temiz, alt bant daha boş, oyundaki karakterle aynı yüz) |
| **Toplam** | | | **0,3408** | | tavan 0,60 |

K2 üretimi 3 (sınır 3). Kesme: `art/gen/kes.py` (opak çekirdeklere göre bağlı parça, yarı saydam parıltı en yakın parçaya) →
`art/parca/` 21 PNG (`liste.txt`); altın bebeğin iki yarısı parıltıyla birleşik çıktı, en az opak satırdan (306) ikiye bölündü.

## Öz denetim (`gorsel-kurallar.md` §6, K2 = k2_v3; ölçüm `qa/k2/olcum.py`, HSV tanımı şefin)

| # | Madde | Sonuç | Kanıt |
|---|---|---|---|
| 0 | `HEDEF-TARZ.md` §3 eski tarz belirtileri | **yok**: casus tahtanın arkasında, eğilip ortadaki bebeği iki eliyle açıyor (yanında durmuyor); karikatür boyama (gerçekçi değil); altın-kahve tek ton yok; serifli harf yok; "logo + tahta + sağda maskot" kalıbı değil (maskot ortada, tahtanın içinde iş yapıyor); masa ve bebekler süs değil, mekaniğin kendisi. Kıyasta alt iki sıranın ailesinden görünüyor (dolgun hacim, doygun renk, ince kontur, parlak arka plan) | `qa/k2/kiyas.jpg` |
| 1 | Tek cümle kareden okunuyor; maskot tahtaya değiyor, iş yapıyor | geçti: masa + 5 bebek, ortadaki açık, içten mikrofilm; casusun iki eli bebeğin üst yarısında | `K2-stil-karesi.jpg` |
| 2 | Tahta + çerçeve (+ yapışık maskot) ≥ %80 Y; siyah şerit %0; yatay ortada | geçti: masa + bebekler + casus %0–100 Y (casus tepesi üst kenarda, masa önü alt kenara iniyor). **Yalnız masa + bebekler ~%40–100 Y (%60)**: bebeklerin tepe çizgisi ~%40 Y. Alt %12 bandı ortalama parlaklık 77/255, koyu payı %3,7 (siyah şerit yok). Bebek dizisi ~%8–92 G, ortası ~%50 | `qa/k2/olcum.py` |
| 3 | Okunurluk (Burst: nesneler, 60 px) | geçti, koşullu: ×10 düzeninde (2 sıra × 5) bebekler 168/182 px, yüz ve levha rakamı net. 60 px'te bebek **siluet + renkle** ayrılıyor (kasket, taç, gözlük, kask, siyah, altın), yüz ifadesi ve levha rakamı **okunmuyor**; 90 px'te yüzler okunuyor, levha rakamı sınırda. Karar: çarpan rakamı levhada değil, bebeğin üstünde ayrı büyük atlas rakamıyla (≥ 28 px) yazılır; levha yalnız renk/malzeme basamağını taşır | `qa/k2/nesne-tahtada.jpg` |
| 4 | Koyu ≤ %15, canlı ≥ %12, tek sıcak ton ≤ %40 | geçti: koyu **%4,8**, canlı **%37,8**, sıcak (10–50°, S>0,25) **%14,9**; kırmızı lake dahil (0–50° ve 330–360°) %36,5. v1 %20,2 / %48,8 idi: masa önü cevizden soğuk ışığa çekilince düştü | `qa/k2/olcum.py` |
| 5 | Arka plan tahtadan parlak, daha az ayrıntılı | geçti: arka plan parlaklığı 207–231/255, çuha 131, bebek bandı 143 (1,5–1,8×); kenar yoğunluğu arka plan 10–11, bebek bandı 14,7 (0,7×; hedef ~0,5×, oyunda arka plan ayrıca yumuşatılır) | `qa/k2/olcum.py` çıktısı (bu dosyada) |
| 6 | Karikatür; AI kusuru (el, parmak, eldiven, yazım) | geçti: tam boy kırpıntıda iki eldivende de 4 parmak görülüyor, başparmaklar bebeğin arkasında; fazladan parmak/uzuv yok, yazı yalnız `MATRYOSHKA AGENT` ve doğru (O harfi bebek yüzü), levhalar boş, Kiril/orak-çekiç/yıldız/bayrak yok. **Küçük:** penceredeki soğan kubbelerin tepesinde minik haç benzeri uçlar var (oyunda arka plan ayrı çizilir, istemde "no crosses" yazılı) | kırpıntı bakışı |
| 7 | Başka oyunlarımıza benzemiyor | geçti: `OYUNLAR.md`'de casus/bebek/Moskova yok. En yakın: **Bonelegs**'in küçük matruşka sembolü (orada tek hücre sembolü, burada tahtanın kendisi; palet orman yeşili değil buz mavisi + lake). Aynı dalga: AB1 zümrüt-krem çadır, AB2 neon magenta, AB3 buz mavisi + kırmızı → ayrı | `studio-kit/OYUNLAR.md` |
| 8 | Model yerleşimi tutmuyor; oyunda kodla dizilir | not edildi: istemde bebekler %22–70 Y istendi, model ~%40–83 Y çizdi (bebekler istenenden küçük). Oyunda ×5 sırasında bebek boyu ≥ %45 Y (≥ 320 px) hedeflenir | — |

**Kalan madde:** yok (madde 3 ve 5 koşullu geçti, gerekçeleri yukarıda). Kapak notu aşağıda.

### Kapak taslağı (`store/kapak-taslak.png`, 1152×1536 = 3:4)
- Yüz üst %45'te, büyük, izleyiciye bakıyor (tek kaş kalkık, soğuk yarım gülüş); elinde açık kırmızı bebek, sağ eliyle içinden
  parlayan mikrofilm şeridi çekiyor; bebeğin üst yarısı kolunun içinde. Yazı/rakam yok. Arka plan parlak buzlu pencere.
- **Açık:** bebek ve alttaki el kapak boyunun ~%78'ine iniyor; "alt %35 boş" kuralına göre ~%13 taşma var (flare'de daha çok:
  ~%88). Son kapakta (`fg-3x4.png`, şeffaf ön plan) bebek + eller %42–64 bandına çekilecek.
- Izgara testi: `qa/k2/kapak-izgara.jpg` (16 kutucuk, 15 gerçek kapak + bizimki). Anahtar `qa/k2/kapak-izgara.jpg.anahtar.txt`
  **açılmadı**; sahibe yalnız ızgara gösterilip "ilk hangi üçüne tıklardın?" diye sorulacak.

## Açık kalanlar
1. Penceredeki kubbelerin minik haç benzeri uçları (K2'de, küçük): oyunun arka plan sayfasında "düz sivri uç, haç/yıldız yok".
2. K2'deki bebekler istenenden küçük (tepe ~%40 Y). Oyun düzeni kodla: ×1'de ortada tek dev bebek (~%60 Y), ×5'te 5'li sıra
   (bebek ≥ %45 Y), ×10'da iki sıra (168–182 px ölçüldü, okunuyor).
3. Kapakta bebek/el alt %35'e taşıyor (yukarıda).
4. Nesne sayfasındaki kollar kukla parçası olarak çizildi ama **kesilip oyunda denenmedi**; omuz başlarının paltonun altına girip
   girmediği kukla önizlemesinde (`kits/sahne/onizleme`) görülmeli. Casusun gövdesi (kolsuz) ayrı sayfa olarak henüz yok: açma
   pozundan kesilecek ya da ayrı üretilecek (sonraki dalga).
5. Arka plan, masa, lamba sayfaları henüz üretilmedi (bu iş K2 + nesne + kapak ile sınırlıydı).

## Oyunda kodla dizilecek katmanlar (arkadan öne)
1. **Arka plan:** güvenli ev duvarı + buzlu pencere + karlı şehir silueti (ayrı sayfa, yumuşak, tahtadan parlak); pencerede kar
   parçacıkları, ay ışığı titrer; barın altında da sürer.
2. **Lamba:** yeşil abajurlu sarkık lamba ayrı sprite, zincirden **sallanır** (sahibin "asılı nesneler sallansın" notu); ışık konisi
   ayrı katman, sallanmayla kayar; büyük kazançta titrer.
3. **Casus gövdesi** (kolsuz, palto + kürk + baş): masanın arkasında. Baş ayrı parça, ifade takası `casus_bas_soguk` ↔
   `casus_bas_sevinc` (+ kodla göz kırpma). **Kukla yöntemi** (`studio-kit/kits/sahne/API-kukla.md`): katı parçalar, ağ bükme yok,
   uzuvlar **kostüm kenarının altına** girer (kol omuz başı kürk yakanın / palto omzunun altında, `k.araya` ile gövde ile baş
   arasına), katman sırası hiç değişmez, parça belirip kaybolmaz.
4. **Kollar:** `casus_kol_sol` / `casus_kol_sag`, omuzdan döner; açma klibinde iki el bebeğin üst yarısına uzanır, üst yarı
   `k.tak('el', bebekUst)` ile ele bağlanıp kalkar.
5. **Masa:** arka kenar + yeşil çuha (bebeklerin arkasında), masanın ön yüzü (pirinç köşe + anahtar deliği) bebeklerin önünde değil
   altında; alt %12'de sahne olarak sürer, bar bunun üstüne biner.
6. **Bebek yarıları:** her bebek iki sprite (`*_alt`, `*_ust`); açılınca üst yarı kalkar, içte bir küçük katmanın `alt`+`ust`'u
   görünür (4 katman: general → balerin → şifre çözücü → kozmonot). Siyah çift ajan ve altın bebek aynı yapıda. En içte
   `mikrofilm` (kırmızı parıltı katmanı ayrı, kodla nabız).
7. **Levhalar:** `levha1_mavi` / `levha2_mor` / `levha3_altin` (değer basamağı = renk/malzeme), rakam atlasla bebeğin üstüne
   büyük yazılır (K2'de rakam çizilmedi).
8. **Logo** sol üst ~%20 G (K2'deki çizim; oyunda logo ayrı şeffaf sayfa olarak yeniden üretilecek).

## İstemler (tam metin)

### K2 v3 (seçilen; `art/gen/istem/k2_v3.txt`)

```text
A single finished main screen of an original "burst" casino game called "MATRYOSHKA AGENT", 16:9 landscape, camera straight-on at table height, looking very slightly down so the top of the table is visible. Painting style: plump, volumetric stylized cartoon painting with theatrical lighting: exaggerated caricature proportions, saturated colour, clear soft-but-firm volumes, rich materials (glossy lacquer, polished gold, fur, felt), thin dark contour lines around every shape, strong light sources and deep but readable shadows. Not photorealistic, not an oil painting, not a 3D render.

THE IDEA IN ONE LOOK: in a Cold War safe house on a snowy night, a row of big nesting dolls stands on a heavy interrogation table, and a femme-fatale spy leans over the table and splits the middle doll open with both hands; inside is a smaller doll, and inside that a glowing red roll of microfilm.

THE TABLE (the play board; the biggest, sharpest, most saturated mass on screen, horizontally centred): a heavy dark cherry-wood interrogation table seen from the front, spanning from 5% to 95% of the image width. Its top is covered in deep teal-green felt (#1F6B5C) with a thin brass edge strip. The far edge of the felt is at 55% of the image height, the near edge at 84%. Below that the thick front apron of the table, dark walnut wood catching cool blue light from the window, with two brass corner plates and a brass keyhole, continues to the very bottom edge of the image. The table fills the whole lower half of the screen.

THE DOLLS (the pieces of the board): exactly five big Russian-style nesting dolls stand in one straight row on the felt, evenly spaced, from 14% to 86% of the image width. The dolls are BIG: each doll is about 14% of the image width wide and stands from 22% down to 70% of the image height (their bases sit on the felt near its front edge): a fat rounded egg-and-head silhouette, glossy cherry-red lacquer (#D3202E) with crisp white highlights, thick gold-leaf scroll ornaments and a gold apron panel on the belly, a horizontal gold seam ring at the waist where the doll splits in two. Each doll has a different big painted cartoon face and headgear, clearly readable from far away:
1 (far left): a stern lady general, clean-shaven round face, a gold monocle in one eye, pursed lips, a grey peaked cap with a plain gold band (no badge, no star, no emblem).
2: a haughty ballerina with a high black hair bun and a small silver tiara, rosy cheeks, long eyelashes, a pale pink tutu collar painted under the face.
3 (centre): this doll is SPLIT OPEN. Its lower half stands on the felt; its upper half (the head, painted as a sly spy in a grey fedora and round dark glasses) is lifted high in the air by the spy woman's two hands, with a clear empty gap of about 12% of the image height between the rim of the lifted top half and the rim of the lower half, so the inside is fully visible. Standing inside the open lower half is a smaller red doll with the face of a nervous young codebreaker with a messy brown fringe and big round glasses; its own top (the codebreaker's head) is tipped back and leans against the rim like an open lid, and from inside its lower half a small red microfilm canister glows with a strong crimson light that rims the gold seams and lights the spy's chin.
4: the "double agent": the same doll shape but in glossy jet-black lacquer with silver ornaments instead of gold, a smug half smile and mirrored sunglasses, strong cold rim light so it reads clearly against the green felt.
5 (far right): a bold cosmonaut with a round white space helmet and a cheeky grin, no letters or emblems on the helmet.
At the foot of each doll a small rounded enamel tag with a brass rim leans against the doll: COMPLETELY BLANK, no characters on it.

THE SPY (fused with the board, she touches it and does the work): a tall caricature femme-fatale secret agent, adult and icy, behind the table, centred slightly right of the middle doll, from 2% of the image height down to the table. She leans forward over the table, both elbows forward, and with both hands lifts the upper half of the centre doll. Long elegant face with sharp cheekbones, a sleek raven-black bob with a blunt straight fringe, heavy-lidded cold ice-grey eyes glancing sideways at the viewer, one arched eyebrow, glossy red lipstick. She is an invented character, not resembling any real actress or person. She wears a long charcoal-blue wool coat with a huge white fur collar and black leather opera gloves; each gloved hand has exactly four fingers and one thumb wrapped around the doll. She is a stylized cartoon character with exaggerated proportions, not a real person.

THE LAMP: a green-glass banker's pendant lamp hangs on a short brass chain from the top edge of the image, at 38% of the image width, its shade from 4% to 14% of the image height, throwing a pale cone of cool white light down onto the dolls; the edges of the cone fall off into soft blue shade.

LOGO: in the top-left corner, from 2% to 22% of the width and 3% to 24% of the height, the game title "MATRYOSHKA AGENT" in two stacked lines of chunky, rounded, hand-painted cartoon letters: glossy red lacquer letters with a thick gold outline and a dark drop shadow; the O of MATRYOSHKA is a tiny nesting-doll face. The logo slightly overlaps the edge of the room.

BACKGROUND (paler, softer and much less detailed than the table, so the board pops): the plain back wall of a sparse safe-house room, frosty pale-blue painted plaster (#BFD7E6). A tall frosted window spans the wall behind the dolls from 18% to 88% of the width, frost ferns on the corners of the glass; through it a calm snowy night city in soft blue and white haze: stylized onion domes and pointed towers as simple pale silhouettes (invented shapes, not a copy of any real building), big soft snowflakes, a cold moon glow. The window is the brightest area of the background. A thin ice-blue radiator under the window on the left, a coat rack with a grey fedora far right, both quiet.

COLOUR: dominant ice blue and snowy white, then cherry-red lacquer; gold only as thin ornament. Warm colours stay under one third of the image. No large black areas: shadows are deep blue, not black.

TEXT RULES: the only words in the whole image are the title "MATRYOSHKA AGENT". No other letters, numbers, Cyrillic characters or symbols anywhere: no hammer and sickle, no stars, no flags, no posters, no emblems, no signs.

NOT IN THE IMAGE: no bet bar, no spin button, no buttons, no numbers, no user interface of any kind; no black or empty strip at the bottom; no extra characters; no character standing idle at the side; no watermark or signature.
```

### k2_v1.txt → k2_v2.txt farkı (satır düzeyinde; v1 tam metni `art/gen/istem/k2_v1.txt`)

```diff
-THE TABLE (the play board; the biggest, sharpest, most saturated mass on screen, horizontally centred): a heavy dark cherry-wood interrogation table seen from the front, spanning from 5% to 95% of the image width. Its top is covered in deep teal-green felt (#1F6B5C) with a thin brass edge strip. The far edge of the felt is at 55% of the image height, the near edge at 84%. Below that the thick front apron of the table, carved wood with two brass corner plates and a brass keyhole, continues to the very bottom edge of the image. The table fills the whole lower half of the screen.
+THE TABLE (the play board; the biggest, sharpest, most saturated mass on screen, horizontally centred): a heavy dark cherry-wood interrogation table seen from the front, spanning from 5% to 95% of the image width. Its top is covered in deep teal-green felt (#1F6B5C) with a thin brass edge strip. The far edge of the felt is at 55% of the image height, the near edge at 84%. Below that the thick front apron of the table, dark walnut wood catching cool blue light from the window, with two brass corner plates and a brass keyhole, continues to the very bottom edge of the image. The table fills the whole lower half of the screen.
-THE DOLLS (the pieces of the board): exactly five big Russian-style nesting dolls stand in one straight row on the felt, evenly spaced, from 14% to 86% of the image width. Each doll is about 13% of the image width wide and stands from 27% down to 68% of the image height: a fat rounded egg-and-head silhouette, glossy cherry-red lacquer (#D3202E) with crisp white highlights, thick gold-leaf scroll ornaments and a gold apron panel on the belly, a horizontal gold seam ring at the waist where the doll splits in two. Each doll has a different big painted cartoon face and headgear, clearly readable from far away:
-1 (far left): a grumpy old general with a huge grey walrus moustache and a peaked military cap with a plain gold band (no badge, no star, no emblem).
-2: a haughty ballerina with a high hair bun, rosy cheeks and long eyelashes, a pale pink shawl painted around the head.
-3 (centre): this doll is SPLIT OPEN. Its lower half stands on the felt; its upper half (the head, painted as a sly spy in a grey fedora and round dark glasses) is held up in the air by the spy woman, 10% of the image height above the lower half. Standing inside the open lower half is a smaller red doll with a stern bespectacled scientist face; its own top is tipped back like a lid, and from inside it a small red microfilm canister glows with a strong crimson light that rims the gold seams and lights the spy's chin.
+THE DOLLS (the pieces of the board): exactly five big Russian-style nesting dolls stand in one straight row on the felt, evenly spaced, from 14% to 86% of the image width. The dolls are BIG: each doll is about 14% of the image width wide and stands from 22% down to 70% of the image height (their bases sit on the felt near its front edge): a fat rounded egg-and-head silhouette, glossy cherry-red lacquer (#D3202E) with crisp white highlights, thick gold-leaf scroll ornaments and a gold apron panel on the belly, a horizontal gold seam ring at the waist where the doll splits in two. Each doll has a different big painted cartoon face and headgear, clearly readable from far away:
+1 (far left): a stern lady general, clean-shaven round face, a gold monocle in one eye, pursed lips, a grey peaked cap with a plain gold band (no badge, no star, no emblem).
+2: a haughty ballerina with a high black hair bun and a small silver tiara, rosy cheeks, long eyelashes, a pale pink tutu collar painted under the face.
+3 (centre): this doll is SPLIT OPEN. Its lower half stands on the felt; its upper half (the head, painted as a sly spy in a grey fedora and round dark glasses) is held up in the air by the spy woman, 10% of the image height above the lower half. Standing inside the open lower half is a smaller red doll with the face of a nervous young codebreaker with a messy brown fringe and big round glasses; its own top is tipped back like a lid, and from inside it a small red microfilm canister glows with a strong crimson light that rims the gold seams and lights the spy's chin.
-THE SPY (fused with the board, she touches it and does the work): a tall caricature femme-fatale secret agent, adult and icy, behind the table, centred slightly right of the middle doll, from 2% of the image height down to the table. She leans forward over the table, both elbows forward, and with both hands lifts the upper half of the centre doll. Long elegant face with sharp cheekbones, platinum-blonde wavy bob, heavy-lidded cold green eyes glancing sideways at the viewer, one arched eyebrow, glossy red lipstick, a tiny beauty mark. She wears a long charcoal-blue wool coat with a huge white fur collar and black leather opera gloves; each gloved hand has exactly four fingers and one thumb wrapped around the doll. She is a stylized cartoon character with exaggerated proportions, not a real person.
+THE SPY (fused with the board, she touches it and does the work): a tall caricature femme-fatale secret agent, adult and icy, behind the table, centred slightly right of the middle doll, from 2% of the image height down to the table. She leans forward over the table, both elbows forward, and with both hands lifts the upper half of the centre doll. Long elegant face with sharp cheekbones, a sleek raven-black bob with a blunt straight fringe, heavy-lidded cold ice-grey eyes glancing sideways at the viewer, one arched eyebrow, glossy red lipstick. She is an invented character, not resembling any real actress or person. She wears a long charcoal-blue wool coat with a huge white fur collar and black leather opera gloves; each gloved hand has exactly four fingers and one thumb wrapped around the doll. She is a stylized cartoon character with exaggerated proportions, not a real person.
```

### k2_v2.txt → k2_v3.txt farkı (satır düzeyinde; v1 tam metni `art/gen/istem/k2_v1.txt`)

```diff
-3 (centre): this doll is SPLIT OPEN. Its lower half stands on the felt; its upper half (the head, painted as a sly spy in a grey fedora and round dark glasses) is held up in the air by the spy woman, 10% of the image height above the lower half. Standing inside the open lower half is a smaller red doll with the face of a nervous young codebreaker with a messy brown fringe and big round glasses; its own top is tipped back like a lid, and from inside it a small red microfilm canister glows with a strong crimson light that rims the gold seams and lights the spy's chin.
+3 (centre): this doll is SPLIT OPEN. Its lower half stands on the felt; its upper half (the head, painted as a sly spy in a grey fedora and round dark glasses) is lifted high in the air by the spy woman's two hands, with a clear empty gap of about 12% of the image height between the rim of the lifted top half and the rim of the lower half, so the inside is fully visible. Standing inside the open lower half is a smaller red doll with the face of a nervous young codebreaker with a messy brown fringe and big round glasses; its own top (the codebreaker's head) is tipped back and leans against the rim like an open lid, and from inside its lower half a small red microfilm canister glows with a strong crimson light that rims the gold seams and lights the spy's chin.
```

### Nesne sayfası: bebekler (`art/gen/istem/nesne_bebek.txt`)

```text
A game asset sheet for the nesting-doll game shown in the reference image: same painting style exactly (plump volumetric stylized cartoon painting, glossy cherry-red lacquer, gold-leaf scroll ornaments, thin dark contour lines, crisp white highlights, theatrical light from the upper left). Every item is a separate cut-out game sprite on a fully transparent background, with generous empty space between items; nothing overlaps, nothing touches another item, no shadows on the ground, no table, no room, no frame around the sheet. Seen straight from the front.

ROW 1 (upper half of the sheet): ONE nesting doll family shown as four nested layers, from left to right getting smaller: 100%, 80%, 62% and 46% of the height of the first one. Every layer is drawn SPLIT OPEN into its two separate pieces: the upper half (head and shoulders) floats directly above its lower half with a clear empty gap between them, the cut is a clean horizontal seam at the waist with a gold seam ring, and the inside of each half shows a pale unpainted wood rim so it reads as hollow. Each layer has its own big painted cartoon face:
- layer 1 (largest): a stern lady general with a gold monocle and a grey peaked cap with a plain gold band (no badge, no star);
- layer 2: a haughty ballerina with a black hair bun and a small silver tiara;
- layer 3: a nervous young codebreaker with a messy brown fringe and big round glasses;
- layer 4 (smallest): a grinning cosmonaut in a round white helmet with no letters.
All four layers: cherry-red lacquer body (#D3202E), gold apron panel with gold scrolls on the belly.

ROW 2 (lower half of the sheet), left to right, each item separate:
- the "double agent" doll: the same doll shape in glossy jet-black lacquer with silver ornaments, a smug face with mirrored sunglasses, also split into an upper half floating above its lower half;
- the golden doll: a doll entirely of polished gold with ruby and sapphire inlays on the apron and a serene smiling face, glowing faintly, also split into its two halves with a gap;
- a red microfilm roll: a short chunky metal canister with a crimson body and a coil of glossy dark film strip unrolling from it, glowing with soft red light;
- three blank value plaques for the multiplier numbers, all the same rounded-rectangle shape, landscape, each in a different material so they read as three value tiers: (a) steel-blue enamel with a polished silver rim, (b) violet-purple enamel with a gold rim, (c) solid polished gold with a small ruby at each end. The plaques are COMPLETELY BLANK: no numbers, no letters, no symbols.

TEXT RULES: no text, numbers, letters, Cyrillic characters, stars, emblems or flags anywhere on the sheet.
```

### Nesne sayfası: casus (`art/gen/istem/nesne_casus.txt`)

```text
A character asset sheet for the female spy from the reference image: the very same woman (sleek raven-black bob with a blunt straight fringe, long elegant face with sharp cheekbones, heavy-lidded ice-grey eyes, arched eyebrows, glossy red lipstick, long charcoal-blue wool coat with a huge white fur collar, black leather opera gloves), in exactly the same plump volumetric stylized cartoon painting style with thin dark contour lines and theatrical light from the upper left. She is an adult, icy femme-fatale caricature, an invented character, not resembling any real person. Every item is a separate cut-out game sprite on a fully transparent background, with generous empty space between items; nothing overlaps or touches, no ground shadows, no table, no room.

LEFT HALF OF THE SHEET: her OPENING POSE, waist up, seen from the front: she leans forward, both elbows out, and with both gloved hands lifts the upper half of a red lacquer nesting doll (gold ornaments, a face in a grey fedora and round dark glasses) in front of her chest; her cold eyes look sideways at the viewer with a small knowing smirk. Each gloved hand has exactly four fingers and one thumb. The figure ends at the waist with a clean straight cut.

RIGHT HALF OF THE SHEET, top: two head-and-neck busts of the same woman, same size, side by side, the neck ending in a clean cut just below the fur collar line:
- expression A "cold": half-closed eyes looking at the viewer, one eyebrow raised, lips closed in a thin cool smirk;
- expression B "delight": eyes wide open with a sharp glint, both eyebrows up, red lips parted in a wicked delighted grin showing a few white teeth.

RIGHT HALF OF THE SHEET, bottom: her two arms as separate puppet pieces for animation, each from a rounded shoulder end (coat sleeve) down to the black-gloved hand, slightly bent at the elbow, the hand open with four fingers and one thumb clearly separated: one left arm, one right arm, mirrored. The shoulder ends are plain rounded sleeve caps that will be tucked under the coat edge.

TEXT RULES: no text, numbers, letters, symbols, emblems or badges anywhere on the sheet.
```

### Kapak (flare ve sunburst aynı istem) (`art/gen/istem/kapak.txt`)

```text
A portrait-format 3:4 game cover painting of the female spy from the reference image: the very same woman (sleek raven-black bob with a blunt straight fringe, long elegant face with sharp cheekbones, heavy-lidded ice-grey eyes, arched eyebrows, glossy red lipstick, charcoal-blue wool coat with a huge white fur collar, black leather opera gloves), now painted semi-realistic: rich painterly texture, detailed skin and fur, glossy lacquer and leather, dramatic cinematic light, high detail and strong contrast. She is an adult, icy, seductive Cold War femme fatale, an invented character, not resembling any real actress or person.

COMPOSITION (important):
- Chest-up, filling the whole width of the canvas. The top of her hair is about 5% below the top edge. Her face is big and sits in the upper 45% of the image, turned to the viewer, looking straight into the camera with a cold, knowing, dangerous half-smile and one eyebrow raised.
- In front of her chest, between 42% and 64% of the image height, her left gloved hand holds the open lower half of a glossy cherry-red nesting doll with gold-leaf scroll ornaments (its painted upper half, a doll face in a grey fedora and dark glasses, is tucked in the crook of her arm). With her right gloved hand she pulls a strip of glossy red microfilm up out of the doll; the film glows crimson and throws red light on her gloves, chin and red lips. Each gloved hand has exactly four fingers and one thumb. Everything important stays inside the middle 90% of the width.
- The lower 35% of the image contains only the soft continuation of her coat and fur collar, darkening gently and fading into the background: no hands, no doll, no detail there (the game title will be placed over it).

BACKGROUND: a bright, cold snowy night seen through a large frosted window behind her: big soft out-of-focus snowflakes, pale ice-blue and white glow, stylized onion-dome silhouettes far away in soft blue haze (invented shapes, no crosses, no stars, no flags), and the warm green glow of a banker's lamp at the upper left edge. Bright and luminous overall, no dark vignette at the edges.

COLOUR: ice blue and snowy white with cherry-red lacquer, crimson microfilm glow and red lips as the hot accents.

NO TEXT: no title, no letters, no numbers, no logo, no Cyrillic characters, no symbols, no watermark, no frame, no border.
```

## Dosyalar
- `K2-stil-karesi.jpg` (1280×720) · ham `art/gen/raw/k2_v1..v3.png`
- Nesne sayfaları (şeffaf): `art/gen/raw/nesne_bebek.png`, `art/gen/raw/nesne_casus.png`; kesilmiş parçalar `art/parca/` (21 PNG, `liste.txt`)
- Kapak: `store/kapak-taslak.png` (seçilen), `store/kapak-taslak-flare-yedek.png`
- QA: `qa/k2/sef-sayfa.jpg` (tek bakış), `qa/k2/kiyas.jpg`, `qa/k2/nesne-tahtada.jpg`, `qa/k2/kapak-izgara.jpg`
- Araçlar: `art/gen/gen.mjs` (şablon kopyası), `art/gen/kes.py`, `qa/k2/olcum.py`, `qa/k2/nesne_tahtada.py`, `qa/k2/sayfalar.py`
