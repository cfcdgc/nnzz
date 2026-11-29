# Roll Model (BG7) — animasyon tanımları (sahne ajanı için)

26 Kasım 2026, animasyon ajanı. Hepsi `studio-kit/kits/sahne/kukla.js` tanımı (API: `kits/sahne/API-kukla.md`), **gerçek kesilmiş sanatla**
(dokular `game/assets/*.webp` atlaslarındaki anahtarlar; oyunda `Sahne.doku.yukle({ atlaslar: [...] })`). Dosyaları elle düzenleme:
kaynakları `tools/anim/*.py` üreticileridir (`semboller.py`, `maskot.py`, `sahne_kukla.py`, `yerlesim.py`); değiştir, yeniden çalıştır.

## Dosyalar

| Dosya | Ne | Kaynak |
|---|---|---|
| `semboller/<id>.json` | 12 sembol: `L1 L2 L3 L4 L5 H4 H3 H2 H1 W S N` (kimlikler `engine.js` / `EVENTS.md` ile aynı) | `tools/anim/semboller.py` |
| `maskot.json` | böcek (45 parça: 28 iskelet + takas el/ağız/göz + kanat, ışık şeridi, pırıltı; tanım SAĞA bakar, top sağında) | `tools/anim/maskot.py` |
| `maskot_top.json` | jeton topu (gövde döner; gölge hilali, parlama, plaka dönmez) | `tools/anim/sahne_kukla.py` |
| `maskot_tabela.json` | ampullü kazanç tabelası (marquee) | `tools/anim/sahne_kukla.py` |
| `yerlesim.json` | 1280×720 sahnede konum/boyut, top çapları, uçuş yolu ve çıkartma ayarı | `tools/anim/yerlesim.py` |
| `klip-denetim.txt` / `.json` | kit denetiminin son çıktısı (ihlal 0) | `kits/sahne/kanit/klip-denetim.js` |

Kanıtlar: `orkestra/kanit/BG7-klipler.jpg` (sembol kazanç + iniş şeritleri), `BG7-maskot-durumlar.jpg` (böcek, top, tabela; oyundaki boyda),
`BG7-maskot-sahnede.jpg` (düzen maketinde boşta ve büyük kazanç; `python tools/anim/sahnede.py`). Ham şeritler (15 MB, disk dolu diye silindi) yeniden: `bash tools/anim/serit_hepsi.sh` (cdp.js kuyruğu, port 8641) → `qa/serit/`, sonra `python tools/anim/kontrol_sayfasi.py`. Hızlı bakış (tarayıcısız, PIL):
`python tools/anim/maskot_bak.py <out.jpg> bosta_0,spin_1 [n] [ölçek]`, `python tools/anim/on_bakis.py win`. Dokuları önizleme araçları için
anahtar başına dosyaya bölmek: `python tools/anim/doku_ayir.py` → `qa/anim-doku/` (pakete girmez).

**v1.3.0 (29 Kasım 2026):** her sembolün kazancına kendi renginde arka ışık halkası (`glow`, `backlight`/`burst`), J/Q/K zıplar, K havada tekme (≤ 4,7°),
WILD inişinde `fx:halka` + `fx:kivilcim`, kazancında iki küçük sikke; böcekte büyük boşta döngüsü, ek oyun `f_bak`, `kazanc_k` zıplaması, daha derin nefes.
Ayrıntı `TASARIM.md` §0b. Denetim 0 ihlal.

## 1. Semboller

Her tanım `size [256, 256]`, `fill 1`; hücreye `a.boyut(87, 87)`. Klipler (sn):

| id | land | idle (döngü) | win | anticipate | İmza (kazanç) |
|---|---|---|---|---|---|
| L1 10 | 0,40 | 3,2 | 1,10 | — | çömel → zıpla, havada jeton gibi bir kez çevrilir (sx 1→kenar→1), kıvılcım |
| L2 J | 0,44 | 3,6 | 1,20 | — | zıplamaz: yay gibi boyuna çekilip iki kez geri vurur, kancadan sikke fırlar ve geri yakalanır |
| L3 Q | 0,42 | 3,0 | 1,00 | — | neon halka iki kez dışa atar (iki şok halkası), tüp rengi titrer, jöle |
| L4 K | 0,42 | 4,0 | 1,14 | — | tabandan geriye yaslanır, öne 5° tekme atar (önüne toz), sallanarak durur |
| L5 A | 0,34 | 2,8 | 1,26 | — | en derin çömelme + en yüksek zıplama, tepede yana açılır, iki yana toz, minede ışık |
| H4 Zar | 0,46 | 3,8 | 1,30 | — | ezilir, havaya atılıp havada kenara döner, çift altı yüzüyle açılır, benekler altın, sekip kendi yüzüne döner |
| H3 Kokteyl | 0,50 | 3,2 | 1,20 | — | bardak eğilip uzar, ağızdan sıçrama + üç damla, kiraz fırlayıp geri düşer |
| H2 Para rulosu | 0,48 | 3,4 | 1,24 | — | rulo sıkışır, arkasından üç banknot sırayla yelpaze açar, asılı kalır, geri çekilir |
| H1 Elmas | 0,38 | 3,0 | 1,16 | — | çöker, aşımla büyür, fasetlerde ışık iki kez (gidiş-dönüş) koşar, arkada şok halkası, tepede iki pırıltı |
| W WILD | 0,46 | 4,4 | 1,30 | 0,60 | jeton seker, gözlük yüzden uçar (gözler görünür), kahkahayla sarsılır, kurdele açılır, gözlük burna geri oturur |
| S BONUS | 0,52 | 4,8 | 1,40 (tetikleme) | 0,56 | ampuller kovalar/çakar, kurdele dalgalanır, tabela yükselir |
| N Külçe | 0,46 | 3,6 | 1,30 | 0,60 | gittikçe sertleşen titreme, üç renk kademesinde kızarır, dik fırlar, tok iner + toz (yana kaymaz) |

Hepsinde ayrıca `pop` (0,30; ez-şiş-yok ol, **görünmez kalır**, olay `fx:ucus`) ve `dim` (0,20; karartır, **karanlık kalır**).
İnişler sınıfına göre: yüksek nesneler tok ve kısa, harfler kısa ez-uzat + kendi ikinci vuruşu, BONUS ağır çarpma + şok halkası, külçe ağır "tak" + toz.
`idle` hücre başına `a.oyna('idle', { loop: true, faz: Math.random() })` ile değil, **tahta sıra ile** (0,4 sn'de bir rastgele bir hücre `idle`'ı bir tur)
oynatılmalı (TASARIM §6a); hepsi aynı anda döngüde oynarsa tahta kaynar.

**Kazanç zinciri (her `win` olayı):** küme dışı `dim` → kümedeki her hücre `win` → `pop` (görünmez kalır) + aynı anda sembolün kopyası topa uçar
(`yerlesim.json → ucus`) → topta `yapis_L|U|R` → eşik geçildiyse `buyu` / `buyu_buyuk` → `tumble`. Külçe: `win` sonu (1,30 sn, yukarı fırlama) → uçuş →
topta `kulce`. Sonra `dur()`/`sifirla()` ile dinlenmeye dönülür (yeni düşen semboller zaten yeni aktör).

## 2. Böcek (`maskot.json`)

**Top sınıfı:** top 60 → 140 px büyürken böcek aynı boyda kalır; ellerin topta kalması için her durumun üç hali var: `_0` (boy 1–4), `_1` (5–8), `_2` (9–12)
(`yerlesim.json → top.maskot_sinifi`). Sınıf yalnızca gövdenin topa eğilişini ve kol yüksekliğini değiştirir. Sınıf atlarken `gec_1` / `gec_2`
(boy atlama zorlanmasıyla birlikte), bonus bitip top ×1'e dönünce `yenile_k` (sonu `bosta_0`).

| Durum (`k.tepki(ad_k)`) | sn | Ne zaman (motor olayı) | Ne görünür | Olaylar |
|---|---|---|---|---|
| `bosta_k` (taban, döngü 8 sn) | 8,0 | boşta | topa yaslanır, baş bakınır, ayak tıklatır (iki vuruş), kaş kalkar, gözlük parlaması; seyrek `f_gozluk` (gözlüğü iter), `f_anten`, `f_madalya` (5–9 sn) | `fx:ayak` |
| `spin_k` | 0,80 | `reveal` başı | doğrulur, parmak çıtlatır, tahtaya bakar | `sfx:bug_snap`, `fx:parmak` |
| `yakala_k` | 0,50 | her yapışma dalgası (`win`) | topu tutar, gövde %3 ezilir, ağız "o" | — |
| `buyu_k` / `gec_1` / `gec_2` | 0,72 / 0,80 | boy atlama (`win.size` arttı) | geri itilir, kollar gerilir, bacaklar kazık, ter, diş sıkar | `sfx:bug_effort` |
| `it_k` | 1,10 | `spinEnd` | gerilir, topu sağa şutlar, yumruk | `sfx:bug_effort`, `fx:top_git` (0,34: topu yuvarlamaya başla), `fx:yumruk` |
| `kayip_k` / `kayip_b_k` | 1,20 / 1,10 | kazançsız spin (sırayla, üçte bir) | omuz silker, avuçlar yukarı / çakıl teper | `sfx:bug_shrug` + `fx:top_geri` / `sfx:pebble_kick` + `fx:cakil` |
| `bekle_k` (tutulur) | 0,60 döngü | scatter beklentisi (2 BONUS, sütun kaldı) | kenardan eğilir, gözlüğü burnuna iner, gözler iri, antenler dimdik | — (`bug_ooh`'u sahne girişte bir kez çalar); bitince `k.birak()` ya da `kayip_k` |
| `kazanc_k` | 0,95 | spin kazancı < 20× | baş sallar, yumruk | `fx:yumruk` |
| `buyuk_k` (öncelik 2) | 1,90 | büyük kazanç ≥ 20× | zıplar, **uzak kol** başın arkasından kalkar, gözlük alnına çıkar, gözler görünür, göz kırpar, sikke | `sfx:bug_effort`, `sfx:bug_cheer`, `fx:kutlama`, `fx:para` ×2, `fx:kivilcim` |
| `bonus_k` (öncelik 3) | 2,10 | `fsTrigger` | zıplar, kabuk açılır, turuncu iç kanat çırpar, iner, çift parmak tabancası | `sfx:bug_cheer`, `fx:kanat`, `fx:toz`, `fx:tabanca` ×2 |
| `gece_k` / `suite_k` / `altin_k` (tutulur) | 1,11 / 3,20 / 0,90 | bonus duruşu: Night Drive / High Roller Suite / Golden Mile | 108 BPM'e baş sallar + ayak / göğüs dışarı, parmak tabancası çevirir / gözlük yukarıda, parmak uçlarında sekme | `fx:ayak` (gece) |
| `yenile_k` | 1,40 | ana oyun: top tabelaya çarptıktan sonra | irkilir, iki kez el çırpar, yeni küçük topu çıkarır; sonu `bosta_0` | `fx:top_patla` (0,04), `fx:alkis`, `fx:yeni_top` (0,95), `sfx:ball_new`, `sfx:bug_whistle` |
| `dokun_k` | 0,90 | oyuncu böceğe dokunur | gözlüğü kaldırır, göz kırpar, diş parlar | `sfx:bug_tap` (sahne ayrıca çalmasın) |
| `iterek_k` (tutulur) | 0,72 döngü | top taşınırken (bonus girişi, yeni top yuvarlama) | dört ayak üstünde, arka bacaklarla iter | `sfx:bug_effort`, `fx:adim` |

**`iterek` yönü:** bu döngüde top böceğin **arkasında** (tanımda solunda). Sahne görünümü aynalar (`k.view.scale.x = -1`) ve görünümü topla birlikte taşır;
aynalama anını toz bulutu (`fx:toz`) ya da geçiş arkasında yap (çıplak aynalama bir kare "takla" gibi görünür).

Yaşam katmanları her durumda açık: nefes (3,2 sn), göz kırpma (2,4–5 sn; gözler yalnızca gözlük kalkınca görünür), bakış (`k.bak(x, y)`; bakılacak yer yoksa
kendi gezinir: baş, gözlük, kaş, antenler). Yaylı parçalar anahtarlanmaz: antenler, zincir, madalyon gövdeyi gecikmeli izler.
Güvenli yay: yakın kol `[-22, 60]°` (yüzün üstüne çıkamaz), kutlamada kalkan kol **uzak kol** (`armFarU`, z başın altında).

## 3. Top (`maskot_top.json`) ve tabela (`maskot_tabela.json`)

**Boy:** sahnenin işi. `d = cap_px[size-1]` (60 … 140 px, 12 boy), merkez `(sol_x + d/2, taban_y − d/2)`, `k.boyut(300·d/280, 300·d/280)`.
Büyüme klipleri **yeni boyun 0,93'ünden** başlar (≈ eski boy) ve aşar: sahne yeni çapı klibin ilk karesinde (`fx:boy_uygula`) uygular.

| Durum | sn | Ne zaman | Olaylar |
|---|---|---|---|
| `idle` (taban) | 3,2 döngü | hep | plakada ışık şeridi, parıltı |
| `yapis_L` / `yapis_U` / `yapis_R` | 0,36 | sembol topa değer (uçuşun sonu; taraf `yerlesim.json → ucus`) | `fx:yapis` (çıkartmayı `k.parca('body')`'ye ekle; `Ses.cal('stick')`) |
| `buyu` | 0,50 | yeni boy 2–6 | `fx:boy_uygula` (`size_up_1`), `fx:rakam_dondur` (plaka rakamı eskiden yeniye döner), `fx:toz` |
| `buyu_buyuk` | 0,62 | yeni boy ≥ 7 (×20+) | + `fx:sarsinti` (amp 3; boy ≥ 10'da gökyüzü bir kare beyaz) ; ses `size_up_2/3` |
| `kulce` | 0,72 | külçe topa çarptı (+1 boy) | `sfx:nugget_stick {tier:2}`, `fx:boy_uygula`, `fx:rakam_dondur` (0,30) |
| `don` (tutulur) | 0,6 döngü | `spinEnd`: kirişte yuvarlanma (0,55 sn, böceğin `fx:top_git` anından) | `fx:kiris_cizgi`; hız: `oyna('don', { hiz: (v/r) / (2π/0,6) })` (v px/sn, r yarıçap px) |
| `carp` | 0,45 | tabelaya değdiği kare | `fx:tabela_carp` (→ `tabela.tepki('carp')`, `Ses.cal('ball_hit', {tier})`) |
| `patla` (tutulur, görünmez kalır) | 0,50 | ana oyun: sayım sonrası | `sfx:ball_burst`, `fx:para_cesmesi` |
| `dogus` | 0,62 | böceğin `fx:yeni_top` anı | — (ses böcekte) |
| `geri` | 0,70 | kazançsız spin (`fx:top_geri`) | — |
| `bekle` (tutulur) | 0,60 döngü | beklenti, One Big Roll'da gizemli boy dönerken | — |

Bonusta `carp`tan sonra top `geri`/`idle`'a döner (boy korunur; sahne topu yerine geri yuvarlar: `don` + görünümü sola taşı).
Plaka rakamı ve 8 dilimli halka gösterge sahnenin (efekt.js boyanmış rakam sayacı `k.parca('plate')` üstüne; glif anahtarları `g_0…g_9`, `g_mul`).
Golden Mile: bir kez `k.parca('body').texture = Sahne.doku.al('ball_gold')`.

Tabela: `idle` (2,4 döngü), `carp` (0,62; %12 ezilip geri atar, tabela üç kez parlar + ampul sıralarında pırıltılar; sonra `say`), `say` (0,4 döngü; sayım sürerken), `bitis` (0,5;
sayım sonu, `fx:para`), `buyuk` (0,96 döngü; büyük kazançta). Kazanç rakamı sahnenin (panel `yerlesim.json → tabela.panel`).

## 4. Olay adları

- `sfx` = `game/assets/ses/manifest.json` anahtarları (`ses/OLAYLAR.md`): klipler yalnızca OLAYLAR'da "klip sfx" yazanları çalar
  (`land_wild`, `land_nugget`, `nugget_stick`, `ball_burst`, `ball_new`, `bug_*`, `pebble_kick`). `Sahne.sfx = Ses.cal`.
- Küme başına çalan sesler (`win_low_1/2/3`, `win_dice`, `win_cocktail`, `win_bankroll`, `win_diamond`, `win_wild`, `land_high`, `scatter_land_1/2/3`,
  `bonus_trigger`) sahnenin `Ses.cal` çağrısıdır; sembol klipleri doğru kareyi `[t, 'fx', 'ses', { ad }]` kancasıyla bildirir (kümede **bir kez** çal).
- `fx` kancaları (`k.on('fx', e => …)`; `e.part` + `x, y` → `k.nokta(part, x, y)`): `kivilcim`, `toz`, `para`, `halka`, `damla`, `banknot`, `sarsinti {amp}`,
  `ucus`, `ayak`, `parmak`, `yumruk`, `kutlama`, `kanat`, `tabanca`, `alkis`, `cakil`, `adim`, `top_git`, `top_geri`, `top_patla`, `yeni_top`,
  `yapis`, `boy_uygula`, `rakam_dondur`, `kiris_cizgi`, `tabela_carp`, `para_cesmesi`, `ampul_cak`. Hepsi `efekt.js` yayıcılarına (kıvılcım, toz, para,
  şok halkası, sarsıntı) bağlanacak kancalardır; veri `adet`, `amp` gibi alanlar taşır.

## 5. Konum (1280×720, `yerlesim.json`)

| Öğe | Görünüm merkezi (x, y) | `k.boyut` | Not |
|---|---|---|---|
| Böcek | 456,4 , 83,1 | 234,7 × 196,8 (ölçek 0,3785) | ayaklar kirişte y 174,7; kutu x 339–574, y −15–181 |
| Top | `sol_x 549,4`, `taban_y 172,7`, çap tablosu | 300·d/280 | sol kenar sabit, sağa büyür |
| Tabela | 831,0 , 94,9 | 166,3 × 158,0 | panel x 770–893, y 47–116 |
| Izgara | x 379–901, y 187–622 | hücre 87 | |

## 6. Bilinen sınırlar (dürüst)

- **Ekran üstü:** düzende böceğin anten uçları y ≈ 0'da (`kanit.py`: `mascot_top −1`). `buyuk` (−22 birim ≈ 8 px) ve `bonus` (−30 ≈ 11 px)
  zıplamalarında anten uçları birkaç kare ekran dışına çıkar. Düzen sanat yönetmeninin; değiştirmedim. Sahne isterse böcek + topu 8–10 px aşağı alabilir.
- **TASARIM §6b-13** (büyük kazançta böceğin topun üstünde yürümesi / havalanması) kuklada yok: `buyuk` yerinde zıplayan kutlama. Kademeler için `hero.webp`
  (topun üstündeki kahraman poz) kart/toplam ekranında kullanılabilir.
- `iterek` aynalanmış görünüm ister (yukarıda). `idle` boşta oturma (§6c-2, kirişe oturup bacak sallama) yok.
- Plaka rakamı, halka gösterge, uçuş yolu, çıkartmalar, parçacıklar sahnenin kodudur; şeritlerde plaka boş görünür.
- Harfler tek glif (TASARIM §8): parça hareketi yerine ez-uzat, ışık şeridi, yardımcı sprite ve harf başına ayrı imza.
- Denetim analitik; şeritler başsız tarayıcıda gerçek dokuyla. Oyunun içinde (Tahta + sahne) ve gerçek GPU'da kare hızıyla **denenmedi**.
  Dikey (720×1280) yerleşim yok.
