DURUM: bitti

# BG28 Genie Loophole: son sanat (sanat ajanı, 2 Aralık 2026)

Kontrol sayfaları: `orkestra/kanit02/BG28-semboller2.jpg` (yüksek set, tahta gerçek boy 84 px + 60 px şerit),
`orkestra/kanit02/BG28-sanat.jpg` (sahne önizlemesi, kukla, semboller, parçalar, bonus resimleri, kapak).
Yeniden üretim (API çağrısı yok, ham sayfalardan): `python art/tools/build.py sym` → `python art/tools/maskot.py` →
`python art/tools/sahne.py` → `python art/tools/kanit.py`. Kesim `art/tools/kesim.py` (bağlı alfa adalarına göre; düz çizgiyle kesim yok).

## 1. Semboller `game/assets/art/sym/` (256×256 webp = bir hücre; `semboller.json` kimlik + doluluk + renk ölçüsü)
| Dosya | Kimlik (`math/OLAYLAR.md`) | Nesne, ana renk | Uzun kenar / hücre |
|---|---|---|---|
| ring | H1 | yakut kalp taşlı altın mühür yüzüğü, kırmızı | %90 |
| carpet | H2 | S kıvrımlı uçan halı, macenta + altın püskül | %90 |
| potion | H3 | yuvarlak iksir şişesi, mor, alev biçimli altın tıpa | %90 |
| briefcase | H4 | avukat çantası, zümrüt yeşil, altın kilit, kenarından sözleşme | %90 |
| hourglass | H5 | kum saati, turkuaz cam + pembe kum, macenta mine başlık | %90 |
| wild | WILD | turkuaz mine oval çerçevede göz kırpan cin, macenta "WILD" kurdelesi | %93 |
| bonus | BONUS | yeni lamba (turkuaz mine bant, macenta taşlar, alev, duman), kırmızı "BONUS" kurdelesi | %93 |
| 10 / J / Q / K / A | L1 / L2 / L3 / L4 / L5 | K2 kadife yastık harfler: mavi / yeşil / mor / kırmızı / turuncu | %82 |
- Yüksekler tek nesne, beşi ayrı renk ve siluet, harflerden büyük (uzun kenar %90'a karşı %82; kaplama ~%37–59).
- Sahne önizlemesinde ölçüm (`orkestra/referans/bizim-fark-olcum.py`, harfler sayıca çok olduğu için medyan düşük):
  sembol uzun kenar medyanı %81, kaplama %39, hiçbir hücre %25 altında değil (0/36), sembol doygunluğu 81.
- Kazanç hikâyesi için ayrı parça üretilmedi; yüzük taşı parıltısı, halı dalgası (eğilme + yaylanma), şişe fokurdaması (fx/puff),
  çanta zıplaması, kum saati dönüşü kodla (bütün sprite döner/kayar, bükme yok). Efektler `fx/`.

## 2. Maskot (cin) kesme kukla `game/assets/art/maskot/` + `parcalar.json`
- Kaynak: `art/gen/raw/maskot_parca_v1.png` (K2 cinini referans vererek tek parça sayfası, 16 parça). Montaj `art/tools/maskot.py`,
  birleşik önizleme `art/maskot-birlesik.png` (560 px boyda bakıldı; dinlenme, spin ve büyük kazanç pozları `BG28-sanat.jpg`'de).
- 11 hareketli parça: `torso` (boyun + bolero + kabarık kol başları + bel bandı; kök), `head` (çene hizasında biter), `ponytail`
  (pirinç halkanın altına girer), `armL` (işaret eden kol, omuz kökü bolero kolu altında) + `handL` (işaret eden el, bilek bileziğin altında),
  `armR` + `handR` (yumruk), `contract` (sözleşme, makarası yumruğun arkasında), `tail1/2/3` (duman kuyruğu, her dilim öncekinin altında).
- 5 takas parçası (`aux`): `lidL`, `lidR` (kapalı göz), `mouth_grin`, `mouth_o`, `mouth_laugh`; yalnız göz kırpma ve ağız için.
- `parcalar.json`: `pivot` (dokunun normalize noktası), `parent`, `x,y` (ebeveyn dokusunda bağlanma noktası, sol üstten px), `rot` (dinlenme
  açısı, + saat yönü), `z` (çizim sırası, değişmez), `rest_world` (bel köküne göre dinlenme konumu). Dokular ham sayfanın 0,75'i.
- Sahnede: `sahne.json` → `genie.waist` (1112, 352) bel kökü, çizim ölçeği 0,40/0,75. Parmak tahtanın 6. sütununa değer, kuyruk ucu emziğe iner.
- Dinlenme pozunda kol ve el uçları kostümün altında; −70°…+20° kol açılarında boşluk görülmedi (önizleme).

## 3. Sahne `game/assets/art/sahne/` + `sahne.json` (1280×720 tasarım pikseli; dokular 1,5×)
| Katman | Dosya | Not |
|---|---|---|
| uzak | `bg_far` (+ dikey `bg_port` 720×1280) | turkuaz baklava duvar, macenta saçak, alt %13 koyu yastık; tahtadan parlak (zemin V 68,5, tahta V 41,6) |
| orta | `smoke_big`, `smoke_small`, `lantern`, `curtainL/R`, `carpet_cat` | duman yavaş kayar; fener 4–6 sn sarkaç; perdeler lambanın arkasında yavaş salınır; 7–12 sn'de bir uyuyan kedili uçan halı sağdan girip cinin arkasından geçer |
| tahta | `lamp` | yeni lamba: basık gövde, uzun alçak emzik, turkuaz mine bantlar + macenta taş kakmalar, solda kulp + 3 boş mühür yuvası; açıklık 504×504 (388,66), hücre 84 düz koyu mor, 5 ince dikiş |
| yakın | `bg_near` | yastık + kaide şeridi (y ≥ 622,7) lambanın ayağının önünde; bar adaları bunun üstüne oturur |
| mühür | `fx/seal_off`, `fx/seal_on` | boş; değer (×2/×5/×10, bonusta ×25/×50/×100, One Wish ×500) kodla Lilita One ile yazılır; yuva merkezleri `sahne.json` `seals.centres` |
- Ölçüm (`sahne-onizleme.png`, `bizim-fark-olcum.py`): tahta + çerçeve %87,1 Y (y 0–627), koyu %8,1, canlı %51,8,
  **sıcak ton payı %35** (K2'de %43–49; hedef ≤ %40), siyah boş şerit %0.
- Lamba üstü ekranın üst kenarında kesilir (K2 kararı); Unbottled'da 6×7 için lamba genişletmesi birleştirmenin işi (aynı doku dikey ölçek).

## 4. Logo, bonus, efekt
- `logo/logo.webp` (2× doku, tasarımda 228×~108, (10,4)): "GENIE / LOOPHOLE", ikinci O anahtar deliği, içinden duman çıkar; yazım doğru (gözle).
- `bonus/`: `one_wish` (turkuaz), `three_wishes` (pembe), `master_wish` (altın), `mystery_lamp` (mor), `unbottled` (kırmızı-pembe) giriş resimleri;
  ışık renkleri `sahne.json` `bonus_light`.
- `fx/`: mühür (sönük/yanık), parıltı, duman topu, duman halkası, alev, sikke, duman şeridi (kazanç yolu şeridi kodla çizilir, bu doku baş/uç için).

## 5. Kapak `store/`
`bg-3x4.png` 1224×1632, `bg-16x9.png` 1920×1080 (parlak kadife salon, ızgara/yazı/koyu kenar yok), `fg-3x4.png` 1224×1632 şeffaf
(yüz üst %45'te, karakter tuvali doldurur, alt %20 yumuşak sönüm), `fg-16x9.png` 1920×1080 şeffaf (ayrı üretim, cin sağda, lamba solda).
Gradyan önerisi ve önizlemeler `store/KAPAK.md`, `onizleme-3x4.jpg`, `onizleme-16x9.jpg`; ızgara testi `store/kapak-izgara.jpg` (anahtar açılmadı).

## 6. Harcama (`art/gen/spend.jsonl`, OpenAI doğrudan `gpt-image-2.6-sunburst`, jetondan tahmin)
K2: 0,2886 $. Sanat: sembol_v2 0,0316 · lamba_v2 0,0358 · lamba_v3 0,0361 · arka_v2 0,0340 · sahne_v1 0,0349 · fx_v1 0,0298 ·
logo_v1 0,0289 · logo_v2 0,0291 · bonus_v1 0,0344 · maskot_parca_v1 0,0614 · kapak fg34 0,0655 · fg169 0,0488 · bg34 0,0498 · bg169 0,0332
= 0,5534 $. **Toplam 0,842 $** (tavan 1,85). Kullanılmayan: `lamba_v2` (emzik yüksekti, tahta yerleşimine uymadı), `logo_v1` (duman E harfini örtüyordu).

## 7. Doğrulanmadı
- Hiçbir şey oyunun içinde (PixiJS sahnesinde) görülmedi; önizlemeler Python ile dizildi. Maskotu oyunda tam boy görmek birleştirmenin işi.
- Göz kapağı/ağız yamalarının yüzde dikiş göstermeden oturması yalnız önizlemede, küçük boyda görüldü.
- WILD'daki cinin kulağı sivri (kukla ve kapakta saç altında); tutarsızlık sayılırsa WILD yeniden üretilmeli.
- Lamba `lamba_v3` kare kutuya yakın; "çaydanlık" riski düştü ama sahiplik/hakem gözüyle sınanmadı.
- Kapak ızgara testi sahibe gösterilmedi.

## 8. Düzeltme turu 2 Aralık gece (Front v2, `DUZELTME-2aralik-gece.md`)
- **Bonus giriş sahneleri** (`game/assets/art/giris/`, 780 KB, araç `art/tools/giris.py`, istemler `art/gen/istem/giris_*_v1.txt`, `rakam_v1.txt`):
  `bg_three` (pembe tiyatro, üç spot konisi), `bg_master` (altın kasa, açık kapı, kaide), `bg_unbottled` (kızıl patlama, duman hortumu,
  uçan kapak), 1600×900. Boyanmış adlar `ad_three` (THREE WISHES), `ad_master` (MASTER WISH), `ad_unbottled` (UNBOTTLED),
  `ad_freespins` (FREE SPINS); yazım gözle doğru, kenarlar temiz. Boyanmış rakam seti `rakam.webp` + `rakam.json` (kit atlas biçimi, 0–9,
  pirinç sarısı; kesim noktaları sütun profilinin en düşük yerinden).
- **Cinin kuyruğu (bağımsız denetim sonrası):** `tail2` ve `tail3` gizli; `tail1`'in ucundan lambanın ağzına kodla çizilen tek parça duman
  şeridi gelir (`sahne-oyun.js` `kuyrukKur(kukla, uc)`: kübik eğri, gövdede kalın, ağızda ağız açıklığı kadar incelir; turkuaz dolgu,
  macenta gölge, iki yanda mürekkep). Yatayda kaynak emziğin ağzı (`AGIZ`), dikeyde lambanın kapak topuzu: topuzun bir kopyası
  (`sar.kapak`, lamba dokusunun alt karesi) şeridin üstüne çizilir, duman kapağın altından çıkar; mühürler topuzun iki yanına alındı.
  Kaynaksız `dumanBuyuk`/`dumanKucuk` bulutları kaldırıldı.
- **Küçük lamba** (`game/assets/art/giris/lamba_kucuk.webp` 640×339 + `.json` ağız/kapak/ayak noktaları, istem `kucuk_lamba_v1.txt`,
  oyunun lambası referans): üç giriş sahnesinde cin bu lambadan çıkar; lamba bar çizgisinin hemen üstündeki zemine oturur,
  "Tap to continue" bölgesinin sağında kalır. Unbottled'da kamera boyalı hortumun ayağını lambanın açık tepesine getirir.
- **Boyanmış kazanç başlıkları** (`game/assets/art/baslik/{big,mega,epic,max}.webp`, 900 px, istem `basliklar_v1.txt`, araç
  `art/tools/tur2.py`): `oyun.basliklar`; kitin jenerik patlama/şerit/ışın çizimleri ve parçacıkları bu oyunda gizli (`index.html`),
  kartın arkasında sahnenin kendisi oynar (cin tepkisi, emzikten jeton çeşmesi).
- Harcama: giris_three 0,0297 · giris_master 0,0294 · giris_unbottled 0,0295 · giris_ad 0,0429 · rakam 0,0225 · kucuk_lamba 0,0605 ·
  basliklar 0,0429 = **0,257 $**. **Toplam 1,099 $** (`spend.jsonl`, 28 kayıt; tavan 1,85). ElevenLabs 0 kredi (mevcut sesler).
