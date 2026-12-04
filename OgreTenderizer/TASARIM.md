# AW37 Ogre Tenderizer — tasarım (Aşama A, 4 Aralık 2026)

Kaynaklar: konsept `orkestra/k1-4aralik/K1-SLOT.md` §4 AW37-A · kural `engine.js` (tek kaynak) · olaylar `math/OLAYLAR.md` · sayılar
`math/report.json`, `math/validation.json`, `math/oynaklik.json` (özet `math/DURUM.md`) · görsel `art/k2/` (`K2-PUAN.md`, `tabaka.jpg`).
Şefe kısa not ve "karar: ajan" listesi: `SEF-NOTLARI.md`.

## 0. Kararlar tablosu
| Tarih | Kim | Karar | Gerekçe |
|---|---|---|---|
| 4 Ara 2026 | şef | Konsept AW37-A Ogre Tenderizer, Hat 6×5 30 hat, ek bonus kademeli (tür 5) "Weigh-In" | K1-SLOT.md |
| 4 Ara 2026 | ajan | Terazi eşikleri 4/9/15/22/30, beş seviye (Feast ×25 her bonusta açık) | konseptteki 4/8/12/16 ile terazi bonusun ilk yarısında tepeye çıkıyor, Feast çok sık doluyordu; 5 eşik bonusun sonuna kadar "bir sonraki seviye" gerilimi bırakıyor |
| 4 Ara 2026 | ajan | Teraziye giden şey **PRIME CUT** işareti (bonusta ödeyen sembolün üstüne binen kurdele), her sembol değil | "düşen her et sembolü" her spinde 8–12 ağırlık eder, seviye ilk 2 spinde biterdi; işaret okunur ve sayılabilir |
| 4 Ara 2026 | ajan | Butcher's Dozen Heavy ×3'ten başlar (konsept: Monster), yapışkan satır en çok 4 | Monster başlangıcı + yapışkan satırla 300× fiyatta kuyruk P(≥10.000×) sınırı aşılıyordu |
| 4 Ara 2026 | ajan | Satır değerleri ×2/×3/×5/×10 (Banquet'te ×25 de) | konseptteki ×2/×3/×5 ile 25.000× doğal turla tabanda 1/10 M'den seyrek kalıyordu |
| 4 Ara 2026 | ajan | One Chop: 2–6. sütunda tam 3 satır (konsept: "3 sütun satır wild"), terazi tek atışta seviyeye fırlar | tek spinde "her zaman bir kazanan hat" garantisi ve hat okunurluğu |
| 4 Ara 2026 | ajan | `kit-kur` Aşama B'ye bırakıldı | AW kiti 0.4.0 bu gece geliyor; şablonun ui-buns'ı Aşama B'de kitle değişecek |

## 1. Tek cümlelik fikir
Tahta, dev kasabın dağ geçidindeki tütsühanesinin et rayıdır: altı askı zinciri altı sütun, semboller kancalarda asılı ve sallanır; ogre
rayın arkasından satırını kancalara saplar, kazanan hattı boydan boya keser ve bonusta işaretli parçaları rayın ucundaki dev pirinç teraziye
fırlatır. Maskot tahtanın **arkasında** ve **üstünde**: iki kolu rayın üstünde, satır sağ elinde, terazi sağ uçta (K2: `art/k2/k2-kare.png`).

## 2. Tahta ve semboller
- 6 sütun × 5 satır, 30 sabit hat (`Motor.LINES` 0–29), soldan 3/4/5/6'lı. Ogre's Banquet'te raya 6. sıra iner: 6×6, 40 hat (30–39 altıncı
  satıra değer). Her hücre ayrı çekilir (makara şeridi yok): kancadaki et tek tek asılır.
- Ödeyen 9 sembol, hepsi tek nesne, ayrı renk ve siluet (`art/k2/semboller.png`, 4×3 sayfa):

| Kod | Sembol | Renk | 3'lü | 4'lü | 5'li | 6'lı |
|---|---|---|---:|---:|---:|---:|
| L1 | **10** (emaye tabela harfi, S-kanca) | kraliyet mavisi | 0,35× | 0,70× | 1,40× | 3,50× |
| L2 | **J** | limon yeşili | 0,35× | 0,70× | 1,40× | 3,50× |
| L3 | **Q** | menekşe | 0,35× | 0,85× | 1,75× | 4,20× |
| L4 | **K** | mandalina | 0,55× | 1,05× | 2,10× | 5,25× |
| L5 | **A** | hardal | 0,55× | 1,05× | 2,10× | 5,25× |
| H4 | Smoke Keg (mint tütsü fıçısı, duman bulutu) | mint-camgöbeği | 0,70× | 1,75× | 3,50× | 8,75× |
| H3 | Smoked Goose (bal sırlı kaz, başsız) | altın kehribar | 1,05× | 2,80× | 5,25× | 14× |
| H2 | Sausage Coil (kırmızı sosis kangalı) | parlak kırmızı | 1,40× | 3,50× | 7× | 17,50× |
| H1 | Ham (jambon, beyaz kemik topuzu) | jambon pembesi | 1,75× | 4,20× | 10,50× | 28× |

  Tutarlar toplam bahsin katı (30 hat bahsi tek bahiste). Harfler bonusta terazi seviyesiyle **en düşükten başlayarak raydan kalkar**.
- **CLEAVER (W, WILD)**: ogrenin çelik satırı, kesme kütüğü madalyonunda. Yalnız 2–6. sütun. Her spinin başında ogre 0–3 satırı kancalara
  saplar; satır bütün ödeyenlerin yerine geçer ve ×2/×3/×5/×10 (Ogre's Banquet'te ×25 de) taşır; **aynı hattaki satırlar çarpılır**.
- **BONUS (S)**: pirinç kefe ağırlığı (kırmızı madalyon, "BONUS" kurdelesi). Sütun başına en çok bir, ödemez. 3/4/5+ = Market Day /
  Butcher's Dozen / Ogre's Banquet.
- **PRIME CUT** (yalnız bonus): ödeyen sembolün üstüne iğnelenen altın rozet (sembol sayfasının 12. hücresi; oyunda sembolün sağ üst
  köşesine küçük rozet + parlama). Spin başına 0–3.

## 3. Bonuslar ve ek bonus "Weigh-In" (tür 5, kademeli)
**Terazi** (tahtanın sağ üstünde, rayın ucunda, ibresi büyük; bonusta tahtanın ortasına yakın tek büyüyen birikim öğesi):

| Seviye | Scraps | Light | Heavy | Monster | Banquet | Feast |
|---|---|---|---|---|---|---|
| Ağırlık | 0 | 4 | 9 | 15 | 22 | 30 |
| Çarpan | ×1 | ×2 | ×3 | ×5 | ×10 | ×25 |
| Raydan kalkan | — | 10 | J | Q | K | — |

Her seviye: **+3 bedava spin** (toplam ≤ 40), spinin bütün hat kazancı × seviye, en düşük harf bonus boyunca kalkar. Seviye düşmez.
Yeniden tetik: bedava spinde 3+ BONUS = +5 spin (≤ 40). Bonusta büyüyen üç şey: terazi (ağırlık → seviye), spin sayısı (seviye ve yeniden
tetik), Butcher's Dozen'da yapışkan satırlar.

| Bonus | Nasıl | Spin | Terazi başlangıcı | Özel |
|---|---|---:|---|---|
| **Market Day** | 3 BONUS · satın alma 100× | 10 | Scraps ×1 (ağırlık 0) | spin başına 0–3 satır |
| **Butcher's Dozen** | 4 BONUS · satın alma 300× | 13 | Heavy ×3 (ağırlık 9, 10 ve J yok) | satırlar yapışkan (değeriyle, en çok 4) |
| **Ogre's Banquet** (gizli) | 5+ BONUS · Mystery %8 · **satılmaz** | 15 | Banquet ×10 (ağırlık 22, 10 J Q K yok) | 6×6, 40 hat, ×25 satır, tur ≥ 300× (ek spin) |
| **One Chop** | satın alma 100× | 1 | tek atışta Light…Feast | tam 3 satır, harfler seyrek, her zaman kazanan hat |
| **Mystery Cut** | satın alma 300× | — | — | 1.–2. sütunda her zaman BONUS; 3–6. sütun sonucu verir: boş %25 · Market %33 · Dozen %34 · Banquet %8 |
| **Fresh Cuts** (ante) | 3× bahis | — | — | BONUS sıklığı artar |

### 3.1 Ekranda saniye saniye (normal hız; turbo ×0,5, süper turbo ×0,25; her adım `math/OLAYLAR.md` olayına bağlı)
**Taban spini, satırlı** (`reveal` cleavers 1+): 0,0 s ogre tokmağı rayın üst demirine vurur, kancalar sallanır, sütunlar soldan aşağı
iner · 0,9 s son sütun oturur, ogre satırı kaldırır (kol pelerinin altından) · 1,1 s satır seçilen kancaya saplanır, kütük madalyonu ve
"×3" rozeti belirir, rayda kısa titreme · 1,5 s `lines`: kazanan hat soldan sağa yanar, satır hattı boydan boya keser (iz çizgisi), hücre
kazanç klibi, hattın tutarı hattın ucunda · 2,3 s `spinWin` toplamı barın kazanç alanına sayılır · 2,8 s kancalar yavaşça durulur.
Satırsız kayıp spinde 0,9 s'de biter; ogre jambonu koklar (boşta).

**Market Day girişi** (`fsTrigger`): 0,0 s üçüncü BONUS ağırlığı oturur, üç ağırlık kancada çan gibi çalar · 0,6 s ogre üç ağırlığı
toplayıp terazinin kefesine bırakır (bonus giriş anı, `art/k2/bonus-giris.png`) · 1,2 s ekran mint fayans ışığıyla aydınlanır, giriş kartı
"MARKET DAY · 10 FREE SPINS" (kit kartı), terazi tabelası "SCRAPS ×1" · 3,0 s dokununca ya da 4 s sonra kart kapanır, terazi rayın
ucundan tahtanın sağ üstüne büyür (bonus boyunca orada).

**Bedava spin, Weigh-In ile** (`fsSpin` → `reveal` cuts 2 → `weighIn` → `levelUp` → `lines` → `spinWin`): 0,0 s sayaç "7 LEFT" · 0,9 s
sütunlar oturur, iki sembolde altın PRIME CUT rozeti parlar · 1,2 s ogre satırla iki işaretli parçayı keser, parçalar yay çizerek
teraziye uçar (0,35 s arayla) · 1,9 s kefe iner, ibre 3 → 5 ağırlığa döner, eşik 4 geçilir: `levelUp` · 2,1 s terazi tabelası
"LIGHT ×2" damgası, kefe ziliyle "kling", "+3 SPINS" sayaca uçar · 2,4 s rayda "10" sembolleri kancadan düşüp tahta dışına yuvarlanır
(sonraki spinlerde 10 yok) · 2,8 s `lines`: hatlar keser, ardından toplam "×2" ile çarpılır (çarpan teraziden tahtaya uçar) · 3,6 s
`spinWin` toplamı. Seviye atlamasız spinde Weigh-In 0,7 s sürer (parça uçar, ibre kıpırdar).
Bir atışta iki seviye: ikinci `levelUp` 0,6 s sonra aynı sırayla.

**Butcher's Dozen**: girişte terazi Heavy ×3'te, 10 ve J raydan baştan yok (giriş kartında iki harf kancadan düşer). Saplanan satır yerinde
kalır: sonraki spinde sütunlar inerken satır kancada sabit, parlaması sürer; 4 satır dolunca ogre "yeter" diye satırı omzuna koyar.

**Ogre's Banquet** (`fsTrigger` → `expand`): 0,0 s beş BONUS çalar, ekran kararır · 0,8 s ogre rayı iki eliyle aşağı çeker, altıncı kanca
sırası zincirle iner (`expand`, 1,2 s), 40 hat · 2,2 s terazi "BANQUET ×10", 10 J Q K kancalardan düşer · 3,5 s kart "OGRE'S BANQUET · 15
FREE SPINS · 300× AT LEAST". Spinler bitip toplam 300×'in altındaysa (`overtime`): tabela "ONE MORE CUT", ogre bir spin daha çevirir.
Feast'e varınca (ağırlık 30): terazi kefesi yere çarpar, rayın bütün zincirleri sallanır, tabela "FEAST ×25".

**One Chop** (100×): 0,0 s sütunlar iner · 0,9 s ogre üç satırı art arda saplar (0,25 s arayla) · 1,8 s `scaleJump`: ogre satırın
sırtıyla terazi kefesine vurur, ibre seviyeye fırlar (Light → Feast) · 2,4 s `lines` + çarpan.

**Mystery Cut** (300×, kart yok): 0,0 s 1. ve 2. sütunda BONUS ağırlıkları her zaman oturur · 0,9 s 3–6. sütunlar birer birer yavaş iner
(gerilim, kanca gıcırtısı) · 3. BONUS gelirse Market Day, 4. Dozen, 5. Banquet; gelmezse ogre omuz silker. Sonra normal bonus akışı.

## 4. Maskot (ogre) durumları ve olaylar
Tek beden kesme kukla; iki omuz ve üst kol kürk pelerinin altında, kollar pelerinin sarkan kenarının altından çıkar (eklem riski, kural 18).
| Durum | Ne zaman | Hareket |
|---|---|---|
| `idle` | boşta | nefes, satırı bileyi taşına sürter, kancalar hafif sallanır, ara sıra jambonu koklar ya da izleyiciye eğilir |
| `spin` | spin başı | tokmakla rayın üst demirine vurur |
| `chop` | `reveal.cleavers` | satırı kaldırır ve kancaya saplar (her satır için bir vuruş) |
| `anticipate` | 2 BONUS görününce | raya eğilir, gözü kalan sütunlarda |
| `slice` | `lines` | kazanan hattı boydan boya keser |
| `weigh` | `weighIn` | işaretli parçaları kesip teraziye fırlatır |
| `levelUp` | `levelUp` | kefeye bakıp sırıtır, dişini dilinle yalar; Feast'te iki yumruğunu raya vurur |
| `react_small` / `react_big` | kazanç < 10× / ≥ 10× | başparmak / göbek atar, sosis atkısı savrulur |
| `sad` | kayıp bonus sonu | omuz silker, satırı kütüğe bırakır |
| `bonus` | `fsTrigger` | ağırlıkları kefeye bırakır (giriş anı) |
| `expand` | `expand` | rayı iki eliyle aşağı çeker |

## 5. İlk 30 saniyede oyuncu ne görür
Normal hızda ~2,5 s/spin → ~12 spin. Taban isabeti %34,26 (her 2,92 spinde bir kazanç, 30 saniyede ~4), ogrenin satır saplaması
spinlerin %17,98'i (her 5,56 spinde bir; 30 saniyede ~2 kez; 12 spinde en az bir kez görme olasılığı ~%91, hesap 1 − 0,82¹²). Yani oyuncu
ilk 30 saniyede büyük olasılıkla ogrenin satırı kancaya sapladığını, birkaç küçük hat kesişini ve terazinin rayın ucunda boş durduğunu
görür. Bonus tabanda 1/273 spin (Market Day 1/298,5), Fresh Cuts'ta 1/57: ilk 30 saniyede bonus beklenmez; terazi boşta yalnız süs olarak
sallanır, dolmaz (durumsuz model).

## 6. Ses olayları (Aşama B üretir; her sık sese 3–5 çekim)
| Olay | Ses |
|---|---|
| `spin` | tokmağın demire vuruşu + zincir şıngırtısı |
| sütun iner | kanca/zincir tıkırtısı, sütun başına farklı perde (6 çekim) |
| `reveal.cleavers` | satırın kütüğe saplanması (ağır "thunk", değere göre ×10 / ×25'te metal çınlama) |
| BONUS oturur | pirinç ağırlık "dong" (1., 2., 3. için yükselen perde) |
| anticipate | kanca gıcırtısı + derin gerilim uğultusu |
| `lines` | satır keşi (sıyırma) + hat tutarı "tık" |
| `spinWin` | para sayma döngüsü (değişen parçalar), bitişte kasap zili |
| `weighIn` | et parçasının kefeye "şlap" düşüşü, ibre tıkırtısı |
| `levelUp` | terazi zili + kefe inişi; Feast'te gong ve ogre kahkahası |
| harf kalkar | tahta harfin kancadan düşüp yuvarlanması |
| `retrigger` | üç ağırlık çanı + "+5" |
| `fsTrigger` / `expand` | giriş fanfarı (tütsühane teması) / zincir boşalması + raya inen sıra |
| `scaleJump` | satırın sırtıyla kefeye vuruş + ibre fırlaması |
| ogre | homurtu, koklama, kahkaha (kelimesiz) |
| müzik | taban: ağır tempo, bas + çekiç vuruşu; bonus: daha hızlı, kalabalık pazar |

## 7. Modlar ve matematik (sayılar yalnız `math/report.json` / `verify.js`)
| Mod | Ad | Fiyat | RTP | İsabet | Std (× bahis) | Maks. 25.000× sıklığı | P(≥5.000×) | P(≥10.000×) |
|---|---|---:|---:|---:|---:|---|---:|---:|
| `base` | Base game | 1× | %96,220 | 1/2,92 | 28,90 | 1/5,78 M | %0,0004 | %0,0001 |
| `fresh` | Fresh Cuts (ante) | 3× | %96,220 | 1/2,87 | 62,99 | 1/1,17 M | %0,0020 | %0,0005 |
| `chop` | One Chop (tek spin) | 100× | %96,220 | 1/1 | 383,79 | 1/34,4 k | %0,0887 | %0,0217 |
| `market` | Market Day (normal) | 100× | %96,220 | 1/1,00 | 187,92 | 1/1,38 M | %0,0065 | %0,0010 |
| `dozen` | Butcher's Dozen (süper) | 300× | %96,220 | 1/1,00 | 792,60 | 1/6,8 k | %0,4182 | %0,1062 |
| `mystery` | Mystery Cut | 300× | %96,220 | 1/1,23 | 956,26 | 1/3,6 k | %0,5531 | %0,1515 |

Gizli Ogre's Banquet satılmaz: tabanda 1/15.055, Mystery'nin %8'i, ortalama ~1.827–1.903×, en az 300×, p10 568× (Mystery). Ayrıntı,
seviyelere varma oranları ve Mystery taban tablosu `math/DURUM.md`. `node math/verify.js` → All checks passed. `publish/` 281 MB.

## 8. Aşama B'ye yapılacaklar
1. `kit-kur` (AW kiti 0.4.0; şablonun `game/ui-buns`'ı kalkar), bar AW kiti, değiştirmeden.
2. Görsel: `weigh-in-ani.png` ve `bonus-giris.png` v2'den (sıcak palet) türedi → v3'ün serin mint paletine yeniden boya. BONUS ağırlığı küçükte
   zile benziyor → daha basık "kefe ağırlığı" silueti. Kapak: arka plan daha parlak (mint fayans + açık duman), ön plan `fg-3x4.png` /
   `fg-16x9.png` ayrı, başlıksız. Oyun tahtası `art/gen/k2_dizilim.py` düzeniyle kodla dizilir (sembol doluluğu orada yeniden ölçülür).
3. Ogre kuklası: kesme parça, pivotlar pelerinin içinde; tam boy eklem denetimi (kol kalkarken omuz açılmaz), satır ve jambon ele bağlı.
4. Sahne: kancalarda sürekli yavaş sallanma (kazanç anında durur), arka planda duman, fener titremesi, kapıdan kar; terazi ibresi
   olaylara bağlı. Harf kalkışı (`levelUp.removed`) görünür animasyon.
5. PRIME CUT rozeti: sembolün üstünde okunur (60 px'te), Weigh-In uçuşu.
6. Ses (yukarıdaki liste), kurallar sayfası (terazi tablosu, 300× tabanı, 200 ek spin kuralı), replay kartı altı satır.
7. `node studio-kit/orkestra/araclar/mystery-taban.js publish 300` yeniden (sayılar değişmezse aynı).
