DURUM: bitti

# AW31 Medusa Statuary — son sanat (2 Aralık 2026, sanat ajanı)

Kontrol sayfası: `<kök>/orkestra/kanit02/AW31-sanat.jpg` (oyun karesi kodla dizilmiş, kapak 3:4, semboller + taş ikizler + parçalar,
maskot parçaları, logo/amblemler/arka plan katmanları, kapak ön planı). Tam boy oyun karesi `art/maskot-birlesik.png` (1280×720).
K4 kusur avı sayfaları (her sprite doku boyunda, kontrast zeminde): `art/qa/k4-sym.png`, `art/qa/k4-maskot.png`, `art/qa/k4-sahne.png`.

## Yeniden üretim (oyun klasöründen, sırayla; hepsi deterministik, API çağırmaz)
```
PYTHONPATH=art/gen python art/gen/build_sym.py     # semboller, taş ikizler, parçalar, kaide, kırıntılar -> sym/sym.json
PYTHONPATH=art/gen python art/gen/build_sahne.py   # arka plan katmanları, sahne nesneleri, çerçeve, logo, bonus amblemleri -> sahne.json
PYTHONPATH=art/gen python art/gen/build_maskot.py  # Medusa kesme kukla -> maskot/parcalar.json + art/maskot-birlesik.png
python art/gen/build_kapak.py                      # store/ katmanları + önizleme
python art/gen/kontrol.py                          # K4 sayfaları + kanit02/AW31-sanat.jpg
```
Ortak yardımcı `art/gen/kes.py` (bağlı alfa adalarına göre keser, ızgara çizgisiyle dilimlemez), `art/gen/qa_sheet.py`.
İstemler `art/gen/istem/*.txt` (her biri bu oyunun kendi dilinde), ham çıktılar `art/gen/raw/`.

## Dosyalar (`game/assets/art/`, 86 dosya, 2,5 MB)
- `sym/` — 11 renkli sembol (`ten j q k a helmet grapes mirror lyre wild bonus`), 10 **taş ikiz** (`<id>_stone.webp`: aynı siluet,
  mermer, sıcak kenar ışığı), parçalar (`wild_body/head`, `bonus_body/eye`, `helmet_body/crest`), `plinth.webp` (boş yüzlü kaide,
  çarpanı kod yazar), `chip0..7.webp` (taş kırıntısı), `sym.json` (200 birimlik hücrede boy, yer, pivot, parçaların z'si; heykel düzeni:
  taş ikiz ×0,74 kaidenin üstünde, rakam kutusu `statue.text.box`, renk #ffd257 / kontur #5a3a10).
  WILD, BONUS, HELMET'in durağan resmi parçaların dinlenme pozundan birleştirildi (durağan = oynayan aynı resim).
- `maskot/` — 25 parça (27 doku) + `parcalar.json` (pivot, ekrandaki yer, z, ebeveyn, `arc`/`range`, tepki önerileri):
  `torso` (zırh + chiton + görünen kuyruk), `tail` (kuyruğun çerçevenin arkasına giren ucu, z −20), `head` + `head_laugh` + `head_hiss`
  (gözlerden hizalı ifade takası), `armL` (pervaza uzanan kol, tırnağı kaidenin sağ üst köşesinde), `armR` (elde bel, tavır),
  `snake00..11` (her yılan ayrı, kökü başın arkasında; 08/09 tahtaya doğru uzanan), `lidL/R` (göz kapağı, dinlenmede scaleY 0,48 =
  yarı kapalı tehlikeli bakış, 0 = taşlaştırırken açık), `pupilL/R` (yarık bebek), `eyeMaskL/R` (bebek kırpma maskesi), `glowL/R`
  (taşlaştırmada göz parlaması, gizli). Montaj: kol kökleri chiton omuz drapesinin altında (kollar z −5, gövde z 0), baş boynun
  önünde, yılan kökleri başın arkasında (öndeki iki kısa yılan başlığın üstünde), kuyruk ucu çerçevenin dış kenarında ayrılır
  (dikiş çerçevenin arkasında). Yüzü örten nesne yok, kopuk uzuv yok (tam boy `art/maskot-birlesik.png`, gözle bakıldı).
- `bg/` — `far.jpg` (alacakaranlık gök + güneş solda (180,375) + deniz; paralaks 0,15), `far_night.jpg` (bonus/gizli bonus için
  mora dönmüş gece, kodla), `mid.webp` (şeffaf: solda sütunlu harabe + küçük yumuşak heykel, sağda korkuluk + heykel, uzun mor
  gölgeler, altta koyu kayrak teras; paralaks 0,45), büyük yavaş hareket nesneleri `cypress0..2` (tabandan salınır), `cloud0..2`
  (gezinir), `pegasus_body` + `pegasus_wing` (5–12 sn'de bir uzak gökte geçen tema canlısı; kanat omuzdan çırpar), `tail_tip`
  (çerçevenin sağ altındaki kuyruk ucu, altın halkalı, salınır).
- `frame.webp` — mermer kaide + yılan kuyruğu, 9 dilimle açıklık tam 6×5 × 88 px; `sahne.json` (çerçeve, makara, logo, güneş, bar üstü).
- `logo.webp` — "MEDUSA / STATUARY" tombul boyalı, espri: taçlı küçük yılan ilk harfe sarılı, son harf taşa dönmüş ve çatlak
  (yazım gözle kontrol edildi, doğru).
- `bonus/` — `one_glance`, `stone_garden`, `gorgon_glare`, `unveiled`, `mystery_stare` amblemleri (kitin bonus giriş kartı için, yazısız)
  + `petrify_burst` (taşlaşma ışık halkası efekti).

## Ölçüler (1280×720, kodla dizilim `art/maskot-birlesik.png`)
| Ölçü | Değer | Kaynak |
|---|---|---|
| Tahta + çerçeve yüksekliği | **%83,3 Y** (y 34–634), genişlik %48,7 | `sahne.json` |
| Makara | 381,122–909,562 (hücre 88 px, 6×5) | `sahne.json` |
| Sembol doluluğu (kare hücre) | uzun kenar **%86,4** (en az %86,4), kaplama ort. %46,2 | `art/qa/sym-olcum.json` |
| 60 px şerit | 11 sembolün hepsi seçiliyor (gözle) | `art/qa/sym-board.png` |
| Arka plan / tahta zemini parlaklığı | **3,35×** (V 164 / 49) | build sonrası ölçüm |
| Alt %12 (bar zemini) ortalama V | 55,7 (koyu, sakin teras) | aynı |
| Maskot sınır kutusu | 894,6–1271,416; saç tepesi y 6 (ekrandan taşmıyor) | `parcalar.json` `bbox_rest` |
| Taş ikiz en-boy farkı | harfler/yüksekler ≤ %2,4; HELMET %18,5, WILD %10,9 (parçalı birleşim farklı oranda) → ikiz germeden, alt-orta hizalı sığdırılır | `sym.json` `aspectDrift` |

## Şef şartları (K2 kabulü)
1. Alacakaranlık/altın saat: gök mor-turuncu, güneş solda alçakta, uzun mor gölgeler; heykeller bulanık + puslu (küçük ve yumuşak).
2. Tavırlı Medusa: yarı kapalı göz (kapak 0,48), çarpık tehlikeli gülümseme + diş; taşlaştırırken göz parlaması (`glow`), kapak 0;
   her saç yılanı ayrı kesme parça, başın arkasından çıkar; 08/09 tahtaya uzanır. Elde bel pozu (tavır).
3. Saç tepesi y 6 (ekran içinde).
4. Ayna: parlaklık/kontrast +%12 ve ince soğuk beyaz dış kenar; taş ikizlerde sıcak kenar ışığı (koyu zeminde soluk değil).

## Kapak (`store/`, ayrıntı `store/KAPAK.md`)
`bg-3x4.png` 1200×1600, `bg-16x9.png` 1920×1080 (parlak, ızgara/yazı/koyu kenar yok), `fg-3x4.png` 1224×1632 şeffaf (saç üstü %4,4,
genişlik %96, alt %14 yumuşak sönüm), `fg-16x9.png` 1920×1080 ayrı üretim (karakter sağda, sol %38 boş), gradyan **#4B2160**,
önizlemeler `onizleme-3x4.jpg` / `onizleme-16x9.jpg` (başlık yalnız önizlemede, editör yazar), ızgara testi `store/kapak-izgara.jpg`
(anahtar `.anahtar.txt`, açılmadı; sahibe gösterilecek).

## Harcama (`art/gen/spend.jsonl`, OpenAI doğrudan `gpt-image-2.6-sunburst`, ücret jetondan tahmini)
K2: 8 çağrı 0,340 $. Son sanat: 16 çağrı **0,808 $** (hepsi `quality=high`; 5 sayfa K2 referanslı düzenleme). **Toplam 1,148 $ / 1,85.**
Çöpe giden üretim yok (her sayfa kullanıldı; `maskot_govde` sayfasındaki dirsekli kol yerine `maskot_kol_bel` kullanıldı, sayfanın
gövde ve uzanan kolu oyunda).

## Düzeltme turu 2 Aralık 2026 gecesi (DUZELTME §2: bonus girişleri)
7 çağrı **0,257 $** (`quality=high`): üç bonusun giriş levhası (`giris_garden` alacakaranlık çit labirenti, `giris_glare` altın ışınlı
tapınak basamakları, `giris_unveiled` pembe ay altında sütunlu sahne; 1536×864), üç boyanmış ad (`ad_garden/glare/unveiled`, yazım
gözle kontrol edildi), rakam sayfası (`rakam_giris`: 0–9 + RESPINS). Kesim `art/giris-kes.py` → `game/assets/art/giris/` (levhalar,
`ad_*.webp`, `rakam.webp` + `rakam.json`, `respins.webp`, çerçevenin sağ sütunundan kesilen `sutun.webp`: girişte Medusa'nın kuyruk
kesiği bu sütunun arkasında kalır). Çöpe giden üretim yok. **Defter toplamı 1,405 $ / 1,85** (31 kayıt; görevdeki "~1,22" defterde yok,
önceki toplam 1,148 $ idi).

## Doğrulanmadı
- Parçaların oyun motorunda (Pixi kukla) gerçek yüklenmesi, pivotların ve `scaleY` göz kapağının motorda görünümü; `eyeMask` kırpması.
- Taşlaşma geçişinde renkli resimle taş ikizin üst üste oturması (HELMET/WILD oran farkı yüzünden toz/ışık örtüsü gerekebilir).
- Sembol parçalarının (WILD başı, BONUS gözü, HELMET sorgucu) kazanç klibinde açtığı boşluk: dinlenme pozunda boşluk yok, büyük
  dönmede kontrol edilmedi.
- Kapak ızgara testinin sonucu (sahip cevaplayacak); kapak Studio editöründe kurulmadı.
- Gerçek telefon ve dikey (720×1280) yerleşim için ayrı arka plan üretilmedi (birleştirme ajanı `far`/`mid`'i kırparak kullanır).

## Denetim + toplam sahnesi turu (2–3 Aralık 2026 gecesi)
- Yeni görsel çağrısı yok; defter 1,405 $ / 1,85 $. Kuyruk ucu `maskot/tailEnd.webp` var olan `bg/tail_tip.webp`'nin aynası; logodan 8 kopuk
  alfa parçası silindi (eski: `art/logo-v1-tasli.webp`); giriş sütunu (`giris/sutun.webp`) kaldırıldı, `giris-kes.py` artık üretmiyor.
- Bonus toplam sahnesi giriş levhalarını ve boyalı adları yeniden kullanır.

## Denetim 2. tur (3 Aralık 2026)
- Yeni görsel çağrısı yok; defter 1,405 $ / 1,85 $. Kuyruk ucu `maskot/tailEnd.webp` artık Medusa'nın kendi kuyruğundan
  `art/kuyruk-ucu.py` ile (344×285 doku, parça 172×142,5, x −339,74, y 54,57). Eski ayna uç `art/maskot-tailEnd-v1.webp`.
