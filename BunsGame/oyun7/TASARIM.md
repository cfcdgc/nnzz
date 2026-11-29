# BG7 — Roll Model (BunsGame oyun 7) — tasarım ve karar kaydı

Marka BunsGame. Yazan: BG7 oyun yönetmeni ajanı, 25 Kasım 2026. Tohum şefin; ayrıntılar yönetmenin (sahibe soru sorulmadı).
**§1'in matematik satırları ve §5 ölçülmüştür** (matematik ajanı, 25 Kasım 2026; `math/report.json`, `verify.js` "All checks passed."). Başka bölümlerdeki
ölçülmemiş her sayı "taslak"tır. "Ön ölçüm" diye geçen sayılar `math/on-olcum.js` çıktısıdır (`math/on-olcum.txt`): kaba, ağırlıksız, yayın matematiği değil.

## 0b. v1.3.0 (29 Kasım 2026): hareket düzeltmesi (bu bölüm aşağıdakilerle çelişirse geçerli)

Kaynak `orkestra/ORTAK-29kasim.md`: Mimic Overbite "arka plan çok durağan, sembol kazanç ve karakter animasyonu geliştirilmeli",
Vampire Teller "sürekli tıslama" ile reddedildi. Matematik, `publish/`, kit kopyası, bar, Mystery akışı aynen; yalnız ön yüz.
1. **Arka plan: büyük, yavaş, okunur hareket** (`game/sahne-oyun.js` `arkaKur`/`huzmeCiz`/`arkaYasa`):
   - **Kumarhane projektörleri:** 4 uzun ışık huzmesi gökyüzünü tarar: ikisi ufuktaki şehrin arkasından (panonun solunda), ikisi
     sağdaki mesaların ardından ("öbür kumarhane"). Her biri kendi periyodunda (9,4 / 11 / 13,6 / 15,2 sn) ±0,26–0,30 rad salınır,
     asla aynı anda dönmez; bulutların ve siluetin arkasında (derinlik), ayak ucu siluetin altında/ufukta solar. Gece paletinde
     daha parlak, Golden Mile'da (gün doğumu) soluk. Kodla üretilmiş doku (yeni görsel yok).
   - **Sahneden geçenler:** 5–9 sn'de bir (bir önceki çıkınca sayar) büyük yuvarlanan çalı (%38 büyük, her sekişte kum pufu,
     yönü sırayla değişir, gittiği yöne döner), üçlü yarasa sürüsü (gevşek V, yön sırayla) ya da kayan yıldız.
   - **Paralaks** 36 → 50 px (derinlik 1), periyot 18 sn; levha payı buna göre büyütüldü (kenar görünmez).
   - **Anlamsız titreşim azaltıldı:** şehir pencereleri 0,6–2,4 → 2,2–5,8 sn döngü, yıldızlar 1,4–3,4 → 2,6–5,8 sn, kum sisi
     hız 26 → 12 px/sn ve alfa 0,2 → 0,1, tabela kelebeklerinin hızlı yanıp sönmesi yavaşladı, pano parlaması 3,4 → 7 sn.
2. **Sembol kazançları** (`tools/anim/semboller.py`, `semboller_v11.py`): her sembolün kendi hikâyesi korundu ve güçlendi:
   her birinin arkasında kendi renginde bir "arka ışık" halkası eylem anında patlar (`backlight` + `burst`); J artık yaylanıp
   zıplar ve iki yana toz bırakır, Q neon atışında zıplar, K çömelip havada tekme atar ve tozla iner (dönüş ≤ 4,7°, denetim
   sınırı 6°), 10 ve A'nın zıplamasının tepesinde ışık; pompa/kaktüs/Cadillac'ta turuncu/yeşil/pembe arka ışık. WILD inişinde
   şok halkası + kıvılcım, kazançta deniz yeşili arka ışık + iki küçük sikke. Sahnenin sikke kancası hücre boyunda sikke
   atar (kitin varsayılan büyük sikkesi tahtayı örtüyordu). Kıvılcım/halka renkleri (`IZ`) v1.1 sanatın renklerine düzeltildi.
3. **Böcek** (`tools/anim/maskot.py`): boşta döngüsü (8 sn) okunur hale geldi: eğilip tahtaya bakar, oyuncuya döner (kaşlar
   kalkar), ağırlık aktarır, kendi kendine başını sallar, topa iki kez vurur; nefes derinleşti; yeni ek oyun `f_bak` (gözlüğün
   üstünden tahtaya bakar, gözler iri); ek oyunlar 4–7 sn'de bir. Küçük kazançta gerçek zıplama (çömel → kalk → ezilerek in).
   Montaj kuralı aynı: parçalar kenarların altında, ağ bükme yok; 1920×1080'de oyun içinde tam boy bakıldı.
4. **Ses:** sürekli ortam döngüsü (`amb_desert`, enerjinin %99,7'si 4 kHz üstünde: cırcır böceği = müzik altında hışırtı)
   artık çalınmıyor; müzik sahneyi taşıyor. Yeni ses üretilmedi (0 kredi).
5. Sürüm **1.3.0**.

## 0a. v1.2.0 (28 Kasım 2026): sahibin sözleri (bu bölüm aşağıdakilerle çelişirse geçerli)

1. **Mystery Ride'da kart dizisi yok** (sahip: "sadece spinde kaç bonus gelecek heyecanı olacak, yan yana dizme şeyi olmasın").
   Kitin Mystery kartı (sonuçları yan yana dizen rulet) gösterilmez: sahne `hooks.mystery`'yi hiç çağırmaz. Satın alma spini:
   ilk iki BONUS 1. ve 2. sütunda iner, kalan dört sütun tek tek (0,45 sn arayla) neon şerit, karartma, `antic_loop` ve böceğin
   eğilmesiyle düşer (gerilim yalnızca ekrandaki 2 BONUS'a bağlı; v1.1'deki beklenti düşüşü). Düşüş bitince BONUS'lar parlar ve
   **sütun sırasıyla 1, 2, 3… diye sayılır** (her rakam tahtada BONUS'un üstünde, her biri bir yarım ton yükselen `neon_ping`;
   5'te kısa sarsıntı). Sayı sonucu söyler: **3 Night Drive, 4 High Roller Suite, 5 Golden Mile** (motor `T.need`), ardından top
   ekranı siler ve kitin bonus giriş kartı bonusun adını ve spin sayısını yazar.
   Motor zaten tutarlıydı (değişmedi): yayın tablosunun 120.577 Mystery turunun hepsinde açılış tahtasındaki BONUS sayısı =
   `reveal.scatters` = `fsTrigger.pos` uzunluğu ve `fsTrigger.kind` o sayının bonusu; 1. ve 2. sütunda her turda BONUS var;
   sütun başına en çok 1; boş sonuç 0; ağırlıklı paylar %50,0000 / %30,0000 / %20,0000. Paylar alım menüsü kartında ve kurallarda
   yazılı kalır; kurallara "kaç BONUS hangi bonus" cümlesi eklendi.
2. **Sayım kuruşları:** tabela (spin kazancı pays → pays × top) sayarken ara değerler para biriminin kendi ondalığıyla (USD 2,
   sıfıra doğru kesik) yazılır, son değer RGS'in bütün ondalıklarıyla ($3.375). Bar ve büyük kazanç kartı kitin (ui-core 0.2.4).
3. Sürüm **1.2.0**. Sanat, ses, matematik, `publish/` değişmedi.

## 0. v1.1.0 (27 Kasım 2026): ret sonrası sanat, düzen ve animasyon (bu bölüm aşağıdakilerle çelişirse geçerli)

Ret (26 Kasım): **Low quality assets, Poor animations** + Studio oynaklığı Medium 10,43. Tanı: `qa/SANAT-TANI.md`, `qa/ANIM-TANI.md`.
**Matematik v1.1 (ayrı ajan, bitti):** `math/MATEMATIK-v1.1.md` geçerlidir; taban lookup std **7,162** (v1.0: 10,435; hedef ≤ 7,5, `math/oynaklik.json`). Night Drive 12 spin ×20'den, High Roller Suite 8 spin ×60'tan, Golden Mile 3 spin ×2'den (her kazançlı adım +1 boy), top eşikleri 24…336; ödeme tablosu, çarpan listesi, fiyatlar, Mystery payları aynı. **Aşağıdaki §1 ve §5 tablolarındaki sayılar v1.0'dır (eski).** Oyun metni güncellendi (karar: ajan, matematik ajanının listesi): Fast Lane "about 10 times", menü oynaklık göstergesi Night 3 / Suite 4, Golden Mile kuralı şefin cümlesiyle ("The hidden top ride: 3 spins, the ball starts at ×2 and grows a size on every winning step."); "the only road where a single run can reach 5,000×" kısmı yazılmadı: maks. kazanç her modda doğal turla ulaşılıyor (`naturalMaxWinInEveryMode`), yani yanlış olurdu (karar: ajan).

**Semboller (yeni, `art/gen/prompts/h1.txt`, `l1.txt`; oyunun kendi istemi):**

| id | v1.0.0 | v1.1.0 | Ana renk | Kazanç hikâyesi (hazırlık → eylem → oturma) |
|---|---|---|---|---|
| H1 | elmas | **Yakut Skarabe** (yakut kabuklu altın böcek muskası) | kırmızı + altın | bastırır (kabuk koyulaşır) → altın kanatlar kabuğun altından açılır, 3 kez çırpar, havada asılı → kanatlar kapanır, iner, yakut çakar |
| H2 | banknot rulosu | **Pembe Cadillac** (1959 üstü açık) | sıcak pembe | yere çöker → hidrolikle iki kez zıplar, her zıplayışta egzoz pufu → yaylanarak oturur, krom parlar |
| H3 | kokteyl | **Kovboy Kaktüs** (bıyık, altın zincir; şapka ayrı parça) | zümrüt yeşil | çömelir → şapkayı havaya atar, iki kez kol şişirir → şapka başına düşer ve ezilir |
| H4 | zar | **Benzin pompası** (turuncu, cam küre, beyaz böcek amblemi) | turuncu | iki yudum (ez-ez) → uzar, ağızdan erimiş altın fışkırır, sikkeler → sıçrama düşer, pompa sallanır |
| L1–L5 | düz harf | motel tabelası emaye harfler: kalın, yan yüzlü, perçinli | 10 turkuaz, J limon, Q mor, K mavi, A sarı | önceki imzalar (jeton çevirme, yay, neon halka, tekme, jumping jack) |
| W, S, N | — | korundu (yazılı rozet şartını tutuyorlar); külçedeki pembe kenar kodla temizlendi | | |

Doluluk (uzun kenar / 256 tuval): hepsi ≥ %89; kaplama ortalama %53 (en düşük Cadillac/kaktüs/pompa %44). Ölçüm `art/assemble.py` + kontrol
sayfası `orkestra/kanit27/BG7-semboller.jpg`.

**Düzen (1280×720):** pano iki katlı otoyol köprüsü (`art/gen/prompts/frame2.txt`, `assemble.frame_build2`): üstte ampullü saçak (y 0–31),
açık üst kat, **yol güvertesi y 124** (böcek, top, tabela onun üstünde, çerçevenin içinde), alt katta tahta. Izgara x 370–910, y 148–598,
**hücre 90** (ekranda 90,3; v1.0.0'da 77). Çerçeve dahil tahta y 0–598 görünür = **%83 Y** (taban barın altında devam eder), genişlik %51.
Böcek 104 px (anten ucu → ayak; kutlama ve bonus zıplamaları kısaltıldı, kalkan kol ekran üstünden taşmasın: checks maskot 0 px), top 56 → 110 px, tabela 110 px. Dikey: aynı kompozisyon genişliğe ölçeklenir.
Arka plan levhası soluklaştırıldı (doygunluk ×0,62, bulanıklık 1,4 px, kontrast ×0,86); ön plan kaktüsleri küçüldü.

**Animasyon (sahne):** kazanan hücreden kalkarken sembol renginde kıvılcım + toz; topa yapışınca sembol renginde şok halkası, kıvılcım,
halka gösterge parlar; boy atlamada rakam sayar (vardı). One Big Roll itişinde **ayak kilidi**: yere basan el kaymaz, yol ellerden çıkar.
Büyük kazanç kademesi 1: kutlama + top nabzı + sikke; kademe 2+: kanatlar, gök çakar, top büyük şişer, sarsıntı, ışınlar büyür.
Sesler: `win_pump`, `win_cactus`, `win_caddy`, `win_scarab` (3'er çekim; eski `win_dice/cocktail/bankroll/diamond` kaldırıldı).

## 1. Kararlar

| Karar | Değer | Kim |
|---|---|---|
| Marka, çizim dili | Buns: kalın mürekkep kontur, düz doygun renk, tek sert gölge (cel / çizgi roman) | şef |
| Tema | para + komedi: gece çölü, ufukta kumarhane şehri, otoyol; "high roller" bok böceği. Mısır / scarab yok | şef |
| Tek fikir | böcek tahtanın üst kenarında altın-jeton topu yuvarlar; kazanan semboller topa yapışır, top büyüdükçe çarpan büyür | şef |
| Mekanik ailesi | Küme (cluster) + tumble | şef |
| Ad | **Roll Model** (yedek: On a Roll) | yönetmen (gerekçe §2) |
| Izgara | **6×5** (6 sütun, 5 satır), hücre kare; 16:9'da 87 px, dikeyde 108 px | **yönetmen** (şef 6×6 önermişti; gerekçe §3.1: 6×6'da hücre 78 px ve maskot 100 px kalıyordu; 6×5'te 87 px ve 137 px. Ön ölçümde zincir farkı yığın eğilimiyle kapanıyor) |
| Ödeme | dik/yatay komşu **5+** aynı sembol; WILD her sembolün yerine geçer | yönetmen (ön ölçüm: 4+ ile isabet gereksiz yüksek, zincir kontrolsüz) |
| Dolum | **yığınlı** (aynı sütunda üst üste aynı sembol gelme eğilimi) | yönetmen (ön ölçüm 6×5: yığın 0,25 / 0,30 / 0,35 ile isabet %49 / %56 / %63, kazanan spinde 1,36 / 1,45 / 1,57 tumble; düz rastgele dolumda 6×6'da bile isabet %20, zincir 1,1) |
| Çarpan | topun **boyu** = çarpan; 12 boy: ×1 ×2 ×3 ×5 ×8 ×12 ×20 ×35 ×60 ×100 ×250 ×500 | yönetmen (eşikler taslak) |
| Özel sembol | **Gold Nugget (külçe)**: kazanç olunca topa yapışır, topu **bir tam boy** büyütür | yönetmen |
| Top sıfırlanması | ana oyunda her spinde ×1'e döner; bonuslarda **dönmez** | şef |
| Mod seti | BunsGame düzeni (base · ante · tek spinlik · 3 scatter · 4 scatter · Mystery; 5 scatter satılmaz) | sahip (marka kuralı) |
| RTP / volatilite | her modda %96,69, düşük volatilite, yüksek isabet | sahip (marka kuralı) |
| Maks. kazanç | 5.000× (her modda doğal turla) | sahip (marka kuralı) |
| Maskotun yeri | tahtanın üst kenarı (çerçevenin üst kirişi = otoyol); yanda duran karakter yok | şef |
| Maskot rengi | teal-yeşil kabuk, siyah baş/uzuv, beyaz çerçeveli gözlük, altın zincir | yönetmen (mor gökyüzünde ve altın topun yanında en yüksek kontrast) |
| Kazanç sayacının yeri | üst kirişin sağ ucunda ampullü yol tabelası; top yuvarlanıp ona çarpar | yönetmen |
| Bonus kural farkları | Night Drive: top kalıcı · High Roller Suite: + Steamroller (sembol eleme) · One Big Roll: gizemli başlangıç boyu · Golden Mile (gizli): her kazançlı tumble bir tam boy | yönetmen |
| Üretim sayfa sayısı | K2 sonrası 13 sayfa + 1 yedek, ≤ 2,10 $ | yönetmen |
| K2 stil karesi | `K2-stil-karesi.jpg` = 2. deneme (`art/gen/raw/k2_v2.png`); 2 çağrı, 0,291 $ (§10) | yönetmen; **sahip/şef onayı bekliyor** |
| **Matematik kararları (25 Kasım 2026)** | aşağıdaki satırlar. Kararların sonucu tam derlemeyle ölçüldü (`math/report.json`, `verify.js` "All checks passed."); gerekçelerde "ara ölçüm" diye geçen sayılar ayar sırasındaki ağırlıksız küçük örneklerdir (`math/olc.js`, 20.000–600.000 tur, o günkü ayarla) | |
| Spin kazancı | **toplam × çarpan**: o spinin küme ödemeleri toplanır, zincir sonundaki top çarpanıyla **bir kez** çarpılır (adım adım çarpım yok) | karar: matematik ajanı (ölçüm: 100×+ kazançlarda çarpanın payı ana oyunda %98,7; tek çarpan animasyonu kuralıyla da uyumlu) |
| Yığın eğilimi | **0,30**, her modda | karar: matematik ajanı (ölçüm: ana oyun isabeti %54,3, kazanan spinde ortalama ~1,45 adım; 0,26'da isabet %50'ye düşüyor) |
| Ödeme tablosu | §5.1; küçük kümeler taslağa yakın, 8–12 sütunları taslağın altında, 13+ sütunları üstünde | karar: matematik ajanı (ara ölçüm: taslak tabloyla bonussuz spin ödemesi 1,19× çıkıyordu; yayın değeri 0,84×. 13+ sütunları maks. kazancı ana oyunda 6.154.599 spinde bire getirdi; 13+ sütunları taslak düzeyindeyken ara ölçümlerden hesaplanan sıklık ~28 milyonda birdi) |
| Top eşikleri | taslak **korundu** (8, 14, 20, 28, 36, 46, 58, 72, 88, 108, 130) | karar: matematik ajanı (ara ölçüm: dört ayrı eşik dizisi denendi; bonus ortanca/ortalama oranı değişmedi (~0,3), ana oyun oturum ölçüsü eşit RTP'de ancak ~%5 oynadı) |
| Gold Nugget | **kaldı**; taze hücrede payı ana oyunda %0,43, bonuslarda %0,86; çarpan taşımaz, +1 boy | karar: matematik ajanı (ara ölçüm: külçesiz ana oyunda ödeme ~%8 düşüyor, ×20+ top yarıya iniyor; aynı ortalamada oynaklık farkı ihmal edilebilir. Şef notu 5: çarpan taşımıyor, yalnızca +1 boy) |
| BONUS sembolü | yalnızca açılış düşüşünde, sütun başına en çok 1; sayısı kendi tablosundan | karar: matematik ajanı (gerekçe: beklenti yalnızca görünen duruma bağlanır, katman payları kesin yazılır) |
| Night Drive | **9 spin** (taslak 8), top ×1, **100×** | karar: matematik ajanı (ara ölçüm, ayar öncesi makaralarla: 8 spin ~67×, 9 spin ~95×, 10 spin ~132×; yayın ortalaması §5.4) |
| High Roller Suite | **8 spin** (taslak 10), top **×2** (taslak ×3), **300×** (taslak 250×); Steamroller **spin takvimiyle** (4., 7., 10. spinden sonra 10, J, Q), top boyuyla değil | karar: matematik ajanı (ara ölçüm: taslak kural (top ×5/×12/×35'te 3 sembol, 10 spin, ×3) ortalama ~2.900× ve alımların %25'inde maks. kazanç verdi. Boya bağlı eleme "zengin daha zengin" yapıyor: 250–460× ortalamada ortanca 41–60×. Takvimli elemede herkes Steamroller'ı görür, ortanca 74×) |
| Golden Mile (gizli) | 10 spin, top **×20** (taslak ×10; ×10 boy listesinde yok), her kazançlı adım +1 boy | karar: matematik ajanı (ölçüm: ortalama 914×, ortanca 796×; en güçlü bonus, maks. kazanç 1.963 turda bir) |
| One Big Roll | **100×**, başlangıç topu ×20 %31 · ×35 %31 · ×60 %22 · ×100 %10 · ×250 %4 · ×500 %2; açılışta küme garantili (kümesiz düşüş dağıtılmaz) | karar: matematik ajanı (ara ölçüm, başlangıç boyu başına ortalama: ×20 ~45×, ×35 ~77×, ×60 ~123×, ×100 ~177×, ×250 ~227×, ×500 ~249×; top spin içinde de büyüdüğü için üst boylar birbirine yaklaşıyor. Hiç ödemeyen alım %0, en küçük ödeme 2×) |
| Mystery Ride | **330×**, paylar **%50 / %30 / %20** (taslak %60 / %30 / %10) | karar: matematik ajanı (hesap: %60/%30/%10 ile ortalama ~237× çıkıyor, yani Mystery High Roller Suite'ten ucuz kalıyordu; %50/%30/%20 taslak fiyatı 330×'i tutturuyor. P(≥5.000×) %0,049) |
| Fast Lane (ante) | **2×**; herhangi bir bonus ana oyunun 8,0 katı sık | karar: matematik ajanı (ölçüm: §5.4) |
| Ana oyun bonus sıklığı | Night Drive 1.018, Suite 9.982, Golden Mile 183.667 spinde bir; RTP'nin %84,0'i bonussuz spinlerde | karar: matematik ajanı (ara ölçüm: bonus payı ~%20 iken 100 bahisle ortanca oturum ~465 spin; yayın ayarında 562 spin; düşük volatilite için bonus payı kısıldı) |
| Ek spin | bedava spinde 3+ BONUS: +3 (spin başına %1,07), bonus en çok 30 spin | karar: matematik ajanı (ara ölçüm: ek spin oranı ×3 artınca Suite'te maks. kazanç ~2 kat sıklaştı; ana oyunda 10 milyonda bir sınırı için gerekli) |
| Sonuç | her modda RTP **%96,69** (modlar arası fark 0,0000 puan), ana oyun isabeti %54,3, maks. kazanç 5.000× her modda doğal | ölçüm: `math/report.json`, `math/validation.json` |

## 2. Ad ve tek cümlelik fikir

**Roll Model.** "Role model" + "roll": örnek alınacak adam ama işi yuvarlamak. İki kısa kelime, logoda büyük okunur; iki "O" bir altın sikke ve bir jeton olur.

**Tek cümle:** Güneş gözlüklü, altın zincirli bok böceği tahtanın üstündeki otoyolda altın ve jetondan bir top yuvarlar; her kazancın sembolleri uçup
topa yapışır, top büyüdükçe çarpanı büyür, zincir bitince top yoldan yuvarlanıp kazanç tabelasına çarpar ve kazancı çarpar.

### Dizin kontrolü (`orkestra/stake-adlar.txt`, 9.173 canlı oyun, `grep -i`, 25 Kasım 2026)
```
grep -i 'roll model'  → (sonuç yok)
grep -i 'model'       → (sonuç yok)
grep -i 'on a roll'   → (sonuç yok)        ← yedek ad da boş
grep -i '\broll\b'    → Gem N Roll | gem-n-roll | Hyperdrop
                        ROLL-DILLO | roll-dillo | INDOMPTABLE
                        Roll 5 Dice | roll-5-dice | OutlawPlay
                        ROLL CALL RASCAL | roll-call-rascal | Vronispins
                        Rock N Roll | rock-n-roll | 18 Gaming
                        Roll Runner | roll-runner | LEVER
                        Rattle&amp;Roll | rattleroll | Nolimitlab
grep -i 'dung'        → DUNG DEAL | dung-deal | BLOCKR          ← şefin örnek adı DOLU, kullanılmadı
                        FAT DUNG FLY | fat-dung-fly | RAKEBACK   (+ 23 "Dungeon ..." oyunu)
grep -i 'rolling in'  → Rolling in it | rolling-in-it | WildCatch Studio   ← dolu
grep -i 'roller'      → High Roller Heist | Redshift Interactive ; High Rollers | Rainfall Gaming (+ "High Rollers", "HighRoller" takım adları)
grep -i 'beetle'      → Beetle Rumble | BLOCKR ; Battle Beetle | Pocket Play
grep -i 'highway'     → Highway Hijack | Phantom Interactive ; Highway Rush | Raw Fun Gaming
```
- "Roll Model" dizinde yok; en yakınlar "Roll Runner" ve "ROLL CALL RASCAL" (tek ortak kelime, farklı anlam). Yasak kalıp ("Gates of", "Bonanza",
  "Megaways", "Xways", "&") yok. Kesme işareti yok (Studio kaçış sorunu yok).
- Elenen adaylar: Dung Deal (dolu), Rolling in It (dolu), Highway Roller ("High Rollers" / "High Roller Heist"e yakın), High Roller (dolu).
- **Tema yakınlığı uyarısı:** BLOCKR'ın "DUNG DEAL" ve "Beetle Rumble" oyunları büyük olasılıkla böcek temalı. Demoları açılmadı (denenmedi);
  mekaniğimizin (üst kenarda büyüyen top) onlarda olup olmadığı **doğrulanmadı**. Risk §9.

### Tekrar yasağı (`studio-kit/OYUNLAR.md`)
- Tema ailesi "gece çölü / kumarhane otoyolu / böcek" kayıtta yok. Maskot türü + ortam (bok böceği + çöl) yok.
- Buns'ın son üç çekirdek mekaniği: HYÖ-T (Gearwhisker), Yol (Ishtar's Gate), Tut ve Kazan (Mead Hall Hoard); BG6 Hat. Küme Buns'ta ilk.
- En yakın oyunumuz **Sweet Seal** (AW, küme 7×6 + tumble + top). Fark: orada fok her patlamada tahtaya ayrı **çarpan topları atar ve toplar toplanır**;
  burada **tek** top var, tahtaya hiç girmez, kazanan sembollerin kendisiyle büyür ve çarpan topun boyudur. Düşen çarpan sembolü yok (Ç-T ailesi değil).

## 3. Ekran kompozisyonu

Koordinatlar ekran yüzdesi (x soldan, y üstten). Piksel karşılıkları 1280×720 ve 720×1280 içindir.

### 3.1 Yatay 16:9 (1280×720)

| Öğe | x | y | Not |
|---|---|---|---|
| **Tahta (çerçeve dahil)** | %26,8 – %73,2 (594 px, **%46,4 G**) | %22 – %87 (468 px, **%65 Y**) | merkez x %50 |
| Üst kiriş = otoyol (çerçevenin üstü) | %25,6 – %74,4 (uçlar %1,2 taşar) | %22 – %25 (22 px) | yandan görülen asfalt, ön yüzünde sarı kesik çizgi, arkasında alçak bariyer |
| Izgara 6×5 | %29,6 – %70,4 (522 px) | %25 – %85,4 (435 px) | hücre **87 px**, kare; zemin düz #140b2a; yalnızca kıl inceliğinde sütun ayırıcı; sembol hücrenin ~%90'ı (≈ 78 px) |
| Yan direkler | her biri %2,8 G (36 px) | kirişten alta | ampul sütunu + ince neon tüp (sol pembe, sağ turkuaz) |
| Alt çerçeve | — | %85,4 – %87 | kuma gömülü taban; bar buraya hafifçe biner |
| **Maskot (böcek)** | %31 – %43 | %3 – %22 (ayak kirişte; boy ~137 px, **%19 Y**) | topu iter; boşta topa yaslanır |
| **Top + çarpan plakası** | sol kenarı %43,5'te sabit, sağa büyür | kirişe oturur; çap ×1'de 60 px (%8,3 Y) → ×500'de 140 px (%19,4 Y) | K2'de ×8, çap ~100 px. Plakadaki rakam topla birlikte büyür (24 px → 58 px) |
| Sıradaki boy göstergesi | plakanın çevresinde 8 dilimli halka | — | yapışan gerçek sembol sayısıyla dolar; sahte ilerleme yok |
| **Kazanç tabelası** | %59 – %71 | %7 – %22 | ampullü, neon oklu yol tabelası; spin kazancı burada sayar, top buna çarpar |
| **Logo** | %2 – %20 (**%18 G**) | %3 – %22 | sol üst, boyanmış, iki satır; ROLL'un O'su sikke, MODEL'in O'su jeton |
| Arka plan ufku | — | ~%62 | sol: şehir silueti x %3–26, y %50–62, kaktüs; sağ: otoyol kıvrımı, mesa, ay (x %82–92, y %5–22) |
| **Bar bölgesi** | kit barı ortada, ~%19 – %81 | **%87 – %100** (alt %13) | sahne altında **devam eder**: mor kum sırtı, çalı, reflektör direği, birkaç sikke; siyah şerit yok |

**GORSEL-KURALLAR.md ile karşılaştırma (dürüst not):** genişlik kuralın içinde (%46,4; kural %43–48). Yükseklik **altında** (%65; kural %72–80). Neden: maskot ve
top tahtanın **üstünde** durmak zorunda (şefin kararı), bu da üstte %22 boşluk ister. Maskot yolu dahil "tahta montajı" %3–87 arası, yani yüksekliğin %84'ü; ekranda
ölü bölge kalmaz. Hücre 87 px (Kraken Slayer referansı 6×5, hücre ~101×78 px; Midas Squares 7×7, ~63 px).

**6×6 yerine neden 6×5 (yönetmen kararı, şefin önerisinden sapma):** 6×6 kare hücreyle aynı alana 78 px hücre ve 100 px maskot sığıyordu (tahta %42 G, kuralın altında).
İlk K2 denemesinde (6×6) model hücreleri yatay dikdörtgen çizdi, tahta barın bölgesine taştı. 6×5'te hücre 87 px, maskot 137 px, tahta genişliği kuralın içinde.
Oynanış bedeli ölçüldü: aynı yığın eğiliminde 6×5 biraz daha az isabet ve daha kısa zincir verir (0,30'da isabet %56'ya karşı %67), eğilim 0,35'e çıkınca 6×6'nın
0,30 değerlerine yaklaşır (`math/on-olcum.txt`). Şef 6×6'da ısrar ederse düzen: hücre 78 px, kiriş %17,5–20,6, ızgara %31,7–68,3 × %20,6–85,6.

**Maskot tahtayla nasıl bütünleşik:** ayakları çerçevenin üst kirişinde; kiriş onun yolu. Boşta kirişin kenarına oturup bacaklarını ilk satırın
üstüne sarkıtır; scatter beklentisinde kenardan aşağı, hâlâ düşen sütunlara eğilir; kazanan semboller tahtadan onun topuna uçar; top kazancı
tahtanın üstünden yuvarlanarak öder. Tahtanın yanında duran, kollarını kavuşturmuş karakter yok.

### 3.2 Dikey 9:16 (720×1280)

| Öğe | x | y | Not |
|---|---|---|---|
| Logo | %20 – %80 | %2 – %15 | üst orta |
| Maskot | %8 – %40 | %21 – %41,4 (boy ~240 px, %19 Y) | genişlikte yatayın 2,6 katı pay; dikeyde maskot daha güçlü |
| Top | sol kenar %41, sağa büyür | kirişe oturur; çap 100 px (×1) → 240 px (×500) | |
| Kazanç tabelası | %70 – %97 | %27 – %41,4 | |
| Tahta (çerçeve dahil) | %2 – %98 (**%96 G**) | %41,4 – %87 (**%45,6 Y**) | kiriş %41,4–43,4, ızgara x %5–95 × y %43,4–85,6, hücre **108 px** |
| Arka plan | ufuk ~%39 (kirişin hemen üstünde), şehir x %0–35, ay x %80–95 y %4–11 | | tahtanın yanları yok; sahne üstte ve alt şeritte görünür |
| Bar bölgesi | tam genişlik | %87 – %100 | sahne altında devam eder |

Kısa ekranlarda (yükseklik/genişlik < 1,6) logo küçülür ve maskotun soluna geçer (Glowfin v1.0.1 dersi); sahne barın **gerçek** yüksekliğini kitten okur.

## 4. Semboller

Hepsi tek nesne, kalın kontur + düz renk + tek sert gölge + tek sert parlama; hücrenin ~%90'ını doldurur; 60 px'te okunur.
Nesneler arasında aynı ton yok; harflerin tonları nesnelerden ve birbirinden ayrı.

| id | Nesne | Ana renk | Siluet | Kademe |
|---|---|---|---|---|
| L1 | **10** (tombul blok rakam, ince altın pah) | limon yeşili `#c8f030` | iki parça: çubuk + halka | düşük 1 |
| L2 | **J** | gök mavisi `#38a6ff` | kanca | düşük 2 |
| L3 | **Q** | mor `#a35cff` | halka + kuyruk | düşük 3 |
| L4 | **K** | sıcak pembe `#ff4f9e` | gövde + iki kol | düşük 4 |
| L5 | **A** | kırmızı `#f0303c` | üçgen | düşük 5 |
| H4 | **Zar** (tek, iri, yuvarlak köşeli, üç yüzü görünür) | fildişi `#fff1d0`, siyah benek | küp / altıgen | yüksek 4 |
| H3 | **Kokteyl** (geniş martini bardağı, kirazlı) | kehribar turuncu `#ff9a1f` | Y biçimi | yüksek 3 |
| H2 | **Para rulosu** (bankroll; krem bantlı, yazısız) | yeşil `#25c05a` | tombul silindir | yüksek 2 |
| H1 | **Elmas** (iri, parlak kesim) | buz camgöbeği `#9ff0ff` | uçurtma / beşgen | yüksek 1 (en değerli) |
| W | **WILD**: teal jeton üstünde böceğin sırıtan başı, altın kurdelede WILD | teal `#14b8a6` + siyah + altın | çentikli daire | wild |
| S | **BONUS**: sivri yıldız patlaması yol tabelası, ampul halkası, kırmızı kurdelede BONUS | kraliyet mavisi `#2f49ff` + sarı ampul | sivri yıldız | scatter |
| N | **Gold Nugget** (külçe) | altın `#ffc21a` | yumrulu kaya | özel |

Notlar: yüksek dört sembol malzemeyle de ayrılır (fildişi, cam + sıvı, kâğıt, mücevher); harfler aynı ailedendir (aynı pah, aynı kalınlık).
Külçe ile WILD'ın altın kurdelesi aynı tonda: siluetle ayrılır (yumru / çentikli daire); K2 karesinde ikisi karışmıyor (§10).
Sembollerde "$" ya da başka yazı yok (yalnızca WILD, BONUS ve harfler).

## 5. Kurallar (ölçülmüş)

Kaynak: `engine.js` (T bloğu tek kural kaynağı) ve tam derlemenin `math/report.json` + `math/validation.json` çıktısı (`verify.js`: "All checks passed.").
Bu bölümdeki her sayı o dosyalardan üretildi; yönetmenin taslağından sapan her nokta §1'de "karar: matematik ajanı" satırındadır.

### 5.1 Tahta ve ödeme
- 6 sütun × 5 satır (30 hücre). Yatay ya da dikey komşu **5 ya da daha çok** aynı sembol bir kümedir ve öder. WILD her ödeyen sembolün yerine geçer, kendi başına ödemez.
- Kazanan kümeler kaldırılır, üstteki semboller düşer, boşluklar yukarıdan dolar (**tumble**); yeni küme oldukça sürer.
- Dolum yığınlıdır: yeni düşen her hücre **%30** olasılıkla hemen altındaki ödeyen sembolü kopyalar, yoksa ağırlık tablosundan çekilir (her modda aynı oran).
  Çekiliş sonuca bakmaz. Ölçüm (yayın ağırlıkları): ana oyunda isabet **%54,3**, bonussuz spinlerde %54,2; bahsin 1 katı ve üstü kazanç
  5,4 spinde bir; kazanan spinin ortancası 0,50×, %90'lık dilimi 3,50×.
- Ödeme tablosu **düşük** (bahsin katı):

| Sembol | 5 | 6 | 7 | 8–9 | 10–12 | 13–16 | 17+ |
|---|---|---|---|---|---|---|---|
| 10 | 0,1 | 0,15 | 0,2 | 0,25 | 0,5 | 1,5 | 5 |
| J | 0,1 | 0,15 | 0,2 | 0,3 | 0,6 | 2 | 6 |
| Q | 0,1 | 0,2 | 0,25 | 0,4 | 0,8 | 2,5 | 8 |
| K | 0,15 | 0,2 | 0,3 | 0,5 | 1 | 3 | 10 |
| A | 0,15 | 0,25 | 0,4 | 0,65 | 1,2 | 4 | 12 |
| Zar | 0,25 | 0,4 | 0,65 | 1 | 2 | 6 | 20 |
| Kokteyl | 0,3 | 0,5 | 0,8 | 1,2 | 2,5 | 8 | 25 |
| Para rulosu | 0,4 | 0,65 | 1 | 1,6 | 3,2 | 10 | 30 |
| Elmas | 0,8 | 1,2 | 2 | 3,2 | 6,5 | 20 | 50 |

  Küçük kümeler yönetmenin taslağına yakın; 13+ sütunları taslaktan **yüksek** (maks. kazancın ana oyunda 10 milyonda birden sık olması için; 13+ küme çok nadir, ortalamayı ~%1 oynatır).

### 5.2 Top ve çarpan (oyunun çekirdeği)
- Top tahtanın üst kenarında durur, tahtaya hiç girmez. Her kazançlı tumble adımında kazanan kümelerin **bütün sembolleri** (WILD'lar dahil) topa yapışır.
- Topun 12 boyu vardır; boy = çarpan. Boy, o ana kadar yapışan sembol sayısıyla atlar (yönetmenin taslak eşikleri ölçüldü ve **korundu**):

| Boy | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Çarpan | ×1 | ×2 | ×3 | ×5 | ×8 | ×12 | ×20 | ×35 | ×60 | ×100 | ×250 | ×500 |
| Yapışan sembol (toplam) | 0 | 8 | 14 | 20 | 28 | 36 | 46 | 58 | 72 | 88 | 108 | 130 |

- Zincir bitince top yoldan yuvarlanıp kazanç tabelasına çarpar: **spin kazancı = o spinin küme ödemelerinin toplamı × topun zincir sonundaki çarpanı**.
  Çarpan bir kez uygulanır, bir kez gösterilir (adım adım çarpım yok).
- **Gold Nugget:** ödemez, küme kurmaz, tahtada kalır. Kazançlı her adımda tahtadaki bütün külçeler topa yapışır ve her biri topu **bir tam boy** büyütür.
  Kazançsız spinde hiçbir şey yapmaz. Her hücreye, her spinde aynı olasılıkla düşer (taze çekilen hücrede külçe payı: ana oyun %0,43, bonuslar %0,86).
- **Ana oyunda** top her spinin başında ×1'e döner. Bonussuz spinlerde kazançların topa göre dağılımı (yayın ağırlıkları):

| Zincir sonu top | Kazanan spinlerin payı | Bonussuz ödemenin payı |
|---|---|---|
| ×1 | %45,0377 | %6,67 |
| ×2 | %30,6106 | %18,56 |
| ×3 | %14,4961 | %20,80 |
| ×5 | %6,9260 | %23,43 |
| ×8 | %2,1472 | %15,45 |
| ×12 | %0,6022 | %8,49 |
| ×20 | %0,1478 | %4,21 |
| ×35 | %0,0280 | %1,70 |
| ×60 | %0,0037 | %0,49 |
| ×100 | %0,0004 | %0,11 |
| ×250 | %0,0001 | %0,09 |

- **Bonuslarda top sıfırlanmaz:** boy spin spin birikir, her spinin kazancı o spinin sonundaki boyla çarpılır.

### 5.3 Özel semboller
- **WILD:** yerine geçer; kümeyle birlikte topa yapışır ve sembol sayılır. Bir WILD aynı adımda iki kümede olabilir, topa bir kez yapışır.
- **BONUS (scatter):** yalnızca spinin **açılış düşüşünde** gelir, sütun başına en çok bir tane; tumble boyunca tahtada kalır. Kaç BONUS geleceği kendi tablosundan,
  tahtadan bağımsız çekilir. 3 / 4 / 5+ BONUS ilgili bonusu başlatır; scatter ödemesi yok. Ana oyunda 2 BONUS 30 spinde bir görülür.
- **Gold Nugget:** §5.2.

### 5.4 Modlar ve fiyatlar (BunsGame düzeni, menü sırası)

| Mod | Tür | Fiyat | RTP | İsabet | Maks. kazanç (5.000×) | Ne yapar |
|---|---|---|---|---|---|---|
| base | — | **1×** | %96,69 | %54,26 | 6.154.599 turda bir | normal spin; top her spinde ×1'den. Night Drive 1.018, High Roller Suite 9.982, Golden Mile 183.667 spinde bir |
| **Fast Lane** | ante, aç/kapa | **2×** | %96,69 | %54,12 | 586.624 turda bir | BONUS daha sık: Night Drive 132, High Roller Suite 879, Golden Mile 26.161 spinde bir (herhangi bir bonus ana oyunun 8,0 katı sık) |
| **One Big Roll** | tek spinlik alım, aç/kapa | **100×** | %96,69 | %100,00 | 28.099 turda bir | tek spin; top **gizemli boyda** gelir (×20 %31 · ×35 %31 · ×60 %22 · ×100 %10 · ×250 %4 · ×500 %2). Açılış düşüşünde her zaman en az bir küme vardır (kümesiz düşüş dağıtılmaz; kartta yazar). Top o spinde normal kuralla büyür. Hiç ödemeyen alım yok (en küçük ödeme 2,00×) |
| **Night Drive** | 3 BONUS; alım | **100×** | %96,69 | %99,95 | 58.633 turda bir | 9 bedava spin; top ×1'den başlar ve **bonus boyunca sıfırlanmaz**. 3+ BONUS: +3 spin |
| **High Roller Suite** | 4 BONUS; alım | **300×** | %96,69 | %99,96 | 799 turda bir | 8 bedava spin; top ×2'den başlar, sıfırlanmaz + **Steamroller**: 4. spinden sonra 10'lar, 7. spinden sonra J'ler, 10. spinden sonra (yalnızca ek spin kazanıldıysa) Q'lar bonusun sonuna kadar makaralardan kalkar. 3+ BONUS: +3 spin |
| **Mystery Ride** | alım, aç/kapa | **330×** | %96,69 | %99,97 | 2.049 turda bir | Night Drive / High Roller Suite / Golden Mile'dan birini verir; **boş yok**. Paylar tam **%50 / %30 / %20** (yayın ağırlıklarında birebir). İlk iki BONUS 1. ve 2. sütunda; sonuç kalan sütunlarda görülür (v1.2.0: kart yok, düşen BONUS sayısı 3/4/5 = Night/Suite/Golden Mile, §0a) |
| **Golden Mile** (gizli) | 5+ BONUS ya da Mystery; **satılmaz, menüde hiç görünmez** | — | — | — | Mystery içinde 1.963 Golden Mile turunda bir | 10 bedava spin; top ×20'den başlar, sıfırlanmaz + **her kazançlı tumble adımı topu bir tam boy büyütür** (sembol saymadan; külçe ayrıca +1). ×500'e ulaşınca orada kalır. 3+ BONUS: +3 spin |

- Bedava spinlerde 3+ BONUS düşme olasılığı spin başına %1,07; bir bonus en çok 30 spin sürer.
- Bonusların ölçülen değeri (bonusun kendi kazancı, bahsin katı; satın alınan modun yayın ağırlıklarıyla):

| Bonus | Ortalama | %10 | Ortanca | %90 | %99 | Fiyatı çıkaran alım | Top ×250+ görülür | Maks. kazanç |
|---|---|---|---|---|---|---|---|---|
| Night Drive | 96,3× | 4,4× | 29,7× | 224,3× | 1.091× | %20,7 | 8,4 turda bir | 58.633 alımda bir |
| High Roller Suite | 289,8× | 8,4× | 73,6× | 860,7× | 2.738× | %23,0 | 3,7 turda bir | 799 alımda bir |
| Golden Mile (Mystery içinde) | 913,7× | 205,0× | 796,0× | 1.750,0× | 2.953× | — | hemen her turda | 1.963 turda bir |
| One Big Roll (tek spin) | 96,7× | 3,5× | 24,0× | 275,0× | 975× | %22,3 | 4,2 turda bir | 28.099 alımda bir |

  **Dürüst not:** bonuslar çarpık dağılır (ortanca ortalamanın üçte biri dolayında): topun son boyları (×250, ×500) değerin büyük kısmını taşır.
  Düşük volatilite sözü ana oyun içindir (§5.7); bonus alımları yüksek oynaktır ve kartlarda öyle anlatılmalıdır.
- **Üç bonus + gizli bonus kural olarak farklı:** (a) One Big Roll: kalıcılık yok, gizemli başlangıç boyu, tek spin; (b) Night Drive: yalnızca kalıcı top;
  (c) High Roller Suite: kalıcı top + sembol eleme (Steamroller); (d) Golden Mile: kalıcı top + adım başına tam boy. Gizli bonus en güçlüsü.
- Aç/kapa modlar ilk onaydan sonra kapatılana kadar açık kalır; kapatma tek dokunuş. "Geç" bonusu oynatmadan toplam ekranına gider. Slam stop var.
- Satın alınan bonusta önce doğru sayıda BONUS'un düştüğü bir ana oyun spini oynar (o spinin kazancı da ödenir).

### 5.5 Maks. kazanç
5.000× (bahsin katı). Tur bu tutara ulaşınca biter. Her modda **doğal turlarla** ulaşılıyor (yayın tablolarındaki maks. kazanç turu sayısı: base 484, ante 499, roll 212, night 52, suite 1919, mystery 644).
Ana oyunda **6.154.599 spinde bir** (sınır: 10.000.000'da birden sık). Tipik yol: ×500 top × 10× küme ödemesi; ana oyunda bu neredeyse yalnızca High Roller Suite içinden gelir.
Risk: P(≥ 5.000×) en yüksek modda %0,125 (sınır %1); 10.000× yok (tavan 5.000×).

### 5.6 "Küçük taban × büyük çarpan" ölçümü
- 100× ve üstü kazançlarda kazancın **çarpandan gelen payı** (küme ödemelerinin üstüne topun eklediği): ana oyun %98,7, Fast Lane %99,0,
  One Big Roll %99,7, Night Drive %98,8, High Roller Suite %99,3, Mystery Ride %99,5.
- Topun ekranda görülme sıklığı (tur başına, yayın ağırlıkları):

| Mod | ×20+ | ×100+ | ×250+ | ×500 |
|---|---|---|---|---|
| base | 569 turda bir | 3.782 turda bir | 6.883 turda bir | 13.808 turda bir |
| ante | 137 turda bir | 448 turda bir | 795 turda bir | 1.528 turda bir |
| roll | 1,0 turda bir | 2,4 turda bir | 4,2 turda bir | 8,3 turda bir |
| night | 1,4 turda bir | 4,5 turda bir | 8,4 turda bir | 17,8 turda bir |
| suite | 1,2 turda bir | 2,4 turda bir | 3,7 turda bir | 6,3 turda bir |
| mystery | 1,2 turda bir | 2,3 turda bir | 3,0 turda bir | 3,9 turda bir |

  **Dürüst not:** ana oyunda top her spinde ×1'den başladığı için ×250–×500 ana oyun spinlerinde pratikte görülmez; görüldüğü yer bonuslardır
  (ana oyun oyuncusu için 6.883 spinde bir, Fast Lane'de 795 spinde bir). One Big Roll'da 4,2 alımda bir.
- Büyük kazanç sıklığı (ana oyun): 20×+ 239, 50×+ 1.075, 100×+ 2.943, 500×+ 16.434, 1.000×+ 43.799 spinde bir.

### 5.7 Volatilite ölçümü (ana oyun, yayın ağırlıklarıyla 20.000 oturum × 1.000 spin, 1 bahis)
- RTP'nin %84,0'i bonussuz spinlerden, kalanı bonuslardan gelir. Standart sapma 10,44 bahis.
- 100 bahislik bakiye: ortanca bakiye 100 / 300 / 500 / 1.000. spinde **80,5 / 54,4 / 21,7 / 0,8**; 1.000 spinden önce biten oturum %72,3; ortanca oturum 562 spin.
- 200 bahislik bakiye: **181,0 / 156,7 / 134,4 / 79,4**; biten oturum %30,0; 1.000 spin sonunda öndeki oturum %23,8.
- 500 bahislik bakiye: **480,4 / 455,8 / 434,7 / 389,2**; biten oturum %0,0.
- Karşılaştırma: markanın önceki oyunu Ishtar's Gate'te 100 bahisle ortanca oturum 359 spindi (`oyun4/math/session-5000.json`).

### 5.8 Dürüstlük notları
- Yapay "az kaldı" yok: külçe, BONUS ve WILD her spinde aynı tablodan, sonuca bakmadan çekilir. `verify.js` ölçümü: açılış tahtasında külçe bulunan spinlerin payı
  %9,40 (ağırlık tablosu ve yığın kuralından hesaplanan değer %9,48). Külçeli tahta biraz daha az kazanır (kazanma olasılığı külçeliyken %49,9,
  külçesizken %54,7): külçe ödeyen bir hücrenin yerini alır ve yığını böler. Bu yüzden külçe kaybeden spinlerde %10,3, kazanan spinlerde %8,6 sıklıkla görünür;
  çekilişte yönlendirme yok, kaybeden spinde külçe hiçbir şey vaat etmez (sahne ek yazı ya da gerilim eklememeli).
- Scatter beklentisi yalnızca ekranda görünen BONUS sayısına bağlıdır. Halka gösterge yapışan **gerçek** sembol sayısıdır.
- One Big Roll'da "açılış düşüşünde küme var" kuralı ve başlangıç boyu payları kartta ve kurallarda yazar; payların yayın tablosundaki karşılığı `validation.json`'da.
- Maks. kazanca yalnızca doğal turlarla ulaşılır; kurgulanmış tur yok (`verify.js` maks. kazanç turlarının hepsini motorla yeniden üretip bayt bayt karşılaştırır).
- RTP ayarı: her modda doğal RTP hedefin çok yakınında; ağırlıklara uygulanan eğme |λ| ≤ 0,0089 (tasarım hedefi 0,03).

## 6. Animasyon senaryosu (reddin 1 numaralı nedeni; en önemli bölüm)

Ortak kurallar: bütün sembolü **döndürme ve sarkaç gibi sallama yok**; hareket zıplama (dikey), ezilme-uzama, büyüme, parça hareketi ve ışıktır. Yana kaçış
≤ hücrenin %5'i (87 px'te ≤ 4 px), ağ/sprite köşeleriyle ölçülür. Her karede ofset sıfırdan kurulur (biriken `+=` yok). Kare takası kullanılırsa ≥ 8 kare;
tercih kodla sürülen parça hareketi. Sahne saati gerçek zamanla ilerler. Süreler normal hız içindir; turbo ×0,5, süper turbo ×0,25.

### 6a. Sembol başına iniş · boşta · kazanç

| Sembol | Parçalar | İniş (0,22–0,30 sn) | Boşta (sıra ile, 0,4 sn'de bir rastgele bir sembol oynar) | Kazanç (0,60 sn, sonra topa uçuş) |
|---|---|---|---|---|
| **10** | "1", "0", pah parlaması | düşer; "1" önce, "0" 40 ms sonra oturur (yalnızca dikey), %12 ezilme | "0" hafif büyür-küçülür (%3, 1,8 sn); pah üstünden sert parlama bandı geçer (0,5 sn) | "1" sonra "0" sırayla zıplar (hücrenin %14'ü, 0,18 sn); "0" sikke gibi dikey ekseninde bir kez çevrilir (scaleX 1→0→1, yerinde); 2 karelik beyaz-limon flaş |
| **J** | gövde, kanca, şapka, parlama | %12 ezilme; kanca ucu 3 px yukarı yaylanır | kanca ucu 2 px iner-çıkar (2,2 sn) | J boyuna uzar (scaleY 1,18) ve geri vurur; kancadan bir sikke fırlar, hücrenin %20'si yükselip kancaya geri düşer |
| **Q** | halka, kuyruk, iç parlama | %12 ezilme; kuyruk 40 ms gecikmeli oturur | kuyruk iki kez "tık tık" vurur (scaleY 0,9, 0,12 sn ×2) | halka neon gibi iki kez dışa atar (1→1,15→1); dolgu mor/beyaz 3 kez yanıp söner (60 ms); kuyruk %6 yukarı teper |
| **K** | gövde, üst kol, alt kol | %12 ezilme; kollar 30 ms sırayla oturur | iki kol bir kez açılıp kapanır (her kol kendi dikey ölçeğinde %8) | iki kol ortada iki kez "alkışlar" (scaleY merkeze doğru); bütün harf %14 zıplar, inişte %10 ezilir |
| **A** | sol bacak, sağ bacak, orta çubuk, tepe parlaması | %12 ezilme | orta çubuk altın parlar (0,3 sn) | "jumping jack": bacaklar simetrik açılır (scaleX 1,12, merkezden; net yana kayma 0), %16 zıplar, orta çubuk altına döner, inişte ezilme |
| **Zar** | küp gövde, üç yüz için benek dokuları (6 değer), gölge | iki kez seker (dikey, %10 ve %4); ilk sekmede görünen yüzlerin benekleri bir kez değişir (dönmeden "yuvarlandı" okunur) | 6 sn'de bir üst yüzde tek benek "pop" yapar (ölçek 1,4) | yerinde "atılır": ezilme, yüzler 5 kez değişir (60 ms: 3→5→2→6→6), çift altıda durur, benekler altın yanar, %14 zıplar |
| **Kokteyl** | bardak haznesi, sap + taban, sıvı (maskeli), kiraz + çubuk, 3 kabarcık, cam parlaması, 4 damla | sıvı yüzeyi maskenin içinde ±6° çalkalanır, 0,5 sn'de söner; kiraz 3 px batıp çıkar | kabarcıklar sıvıda yükselir (3 kabarcık, 2,4 sn döngü); kiraz 2 px salınır | sıvı kabarır, üstten 4 damla sıçrar (hücrenin %25'i yükselir, düşer); kiraz zıplayıp yerine iner; bardak scaleY 1,10; ağızda sert parlama |
| **Para rulosu** | rulo gövde, bant, dış kanat (rulonun serbest ucu), 3 serbest banknot (arkada saklı), parlama | ezilme; kanat çırpar (scaleY 1→0,8→1) | kanat yavaş dalgalanır (3 anahtar kare: scaleY + 4° skewY, 2,6 sn) | bant yukarı fırlar (sonunda geri oturur); rulodan 3 banknot sırayla yukarı yelpaze açar (−%30 hücre, 50 ms arayla), geri emilir; yeşil flaş |
| **Elmas** | taç fasetleri (5), alt fasetler (3), 2 pırıltı yıldızı, ışın sprite'ı | küçük dikey sekme + tepede pırıltı | fasetler soldan sağa sırayla açılır (her biri 120 ms, 3 sn'de bir tur); pırıltı 0→1→0 | fasetler hızlı saat yönü kovalamaca ×2; taş 1→1,20 aşımla büyür; arkasında 4 sert kenarlı ışın büyür (yalnızca ölçek); iki pırıltı patlar |
| **WILD** | jeton diski, çentik halkası, böcek başı, gözlük, 2 kaş, gözler (gözlüğün altında), ağız (sırıtış / kahkaha), diş parıltısı, kurdele + WILD | "güm"; gözlük 4 px kayar, kendisi geri iter | 5 sn'de bir kaş kalkar; diş parlar; çentik halkası bir çentik adımı tıklar (eşmerkezli, yana kayma yok) | gözlük kalkar, gözler görünür, göz kırpar; ağız kahkahaya geçer; W-I-L-D harfleri sırayla "pop" (1,25, 50 ms arayla); jeton atar |
| **BONUS** | arka sivri yıldız, mavi yüz, 12 ampul (açık/kapalı), kurdele, BONUS yazısı, ışınlar | ağır çarpma, sahne 2 px dikey sarsılır, bütün ampuller yanar, sert kenarlı şok halkası, ayrı ses | ampuller halkada kovalar (80 ms'de bir adım); sivri yıldız %4 nefes alır | (tetikleme) sivri yıldız iki ölçek arasında gidip gelir (1 / 1,12), ampuller 6 kez birlikte çakar, kurdele dalgalanır (3 parça skew), tabela %10 yükselir, arkasında ışınlar büyür |
| **Gold Nugget** | külçe gövde, 3 faset parıltısı, 2 toz bulutu | ağır "tak", %8 ezilme, iki yanda toz (toz yana gider, külçe gitmez), sütun çizgileri titrer | parıltı fasetlerde gezer (2,5 sn) | 2 px dikey titrer (6 tur), dolgu 3 düz kademede açılır ("kızar"), dik yukarı fırlayıp yayla topa gider; çarpınca top bir boy atlar |

**Ortak kazanç zinciri (her tumble adımı):** (1) kümenin dış hattı mürekkep çizgisi gibi çizilir, küme dışı semboller %45 kararır (0,25 sn) → (2) kümedeki her sembol kendi
kazanç oyununu oynar (0,60 sn), kümenin üstünde boyanmış rakamla tutar belirir → (3) semboller %60'a küçülüp 40 ms arayla yay çizerek topa uçar, arkalarında
3–4 sikkelik iz (0,45 sn) → (4) her yapışmada top o yönde %4 ezilir, yüzeyine o sembolün çıkartması eklenir, halka göstergede bir dilim dolar, kısa "tup" sesi
(perdesi her yapışmada yükselir) → (5) eşik geçildiyse **boy atlama** (§6b-7) → (6) kalan semboller düşer, yenileri gelir.

### 6b. Durum geçişleri

1. **Spin başı (0,25 sn):** semboller sütun sütun aşağı akar (soldan sağa 30 ms arayla), tahta zemini bir kare aydınlanır; böcek doğrulur, parmak çıtlatır; ana oyunda top ×1'se plaka kısa parlar.
2. **Sütun inişi / duruş:** sütunlar 60 ms arayla düşer; her sembol kendi inişini oynar; sütun oturunca çerçevenin o hizadaki ampulü bir kez yanar, kirişte 1 px titreme. 6 sütun için 6 ayrı duruş sesi (perde merdiveni).
3. **Slam stop:** dokunuş/Space kalan sütunları 80 ms'de indirir; böcek "hop" diye irkilir.
4. **Scatter inişi:** §6a BONUS inişi; inen her BONUS'ta böceğin anteni dikilir, üst kirişte o sütunun üstünde küçük ok yanar.
5. **Scatter beklentisi (yalnızca ekranda 2 BONUS varken ve dolacak sütun kaldıysa):** kalan sütunlar tek tek, 0,45 sn arayla düşer; diğer semboller %50 kararır; sıradaki sütunun arkasında dikey neon şerit yanar; iki yan direğin neonları hızlanır; böcek kenardan aşağı eğilip gözlüğünü indirir; yükselen ses. 3. BONUS gelmezse şerit söner, böcek omuz silker (ek "az kaldı" yazısı yok).
6. **Kazanç izi:** §6a ortak zincir (1)–(4).
7. **Boy atlama (çarpan büyür):** top %15 aşımla yeni çapına şişer (0,30 sn, yaylı), plakadaki rakam eski değerden yenisine "slot makarası" gibi döner, kirişte toz, böcek bir adım geri itilir ve yeniden yüklenir. ×20 ve üstünde ekran 3 px sarsılır, ×100 ve üstünde gökyüzü bir kare beyaza çalar ve şehir ışıkları birlikte çakar.
8. **Çarpanın sayaca gidişi (zincir bitti, kazanç var):** böcek gerilip topu sağa iter → top kirişte **gerçekten yuvarlanır** (doku döner, sert gölge/parlama katmanı sabit kalır, kirişteki sarı çizgiler akar; 0,55 sn) → tabelaya çarpar: tabela %12 ezilip geri atar, ampuller çakar, ekranda "1,85 × ×250" bir an görünür, rakam çarpılmış tutara sayar (0,6–1,4 sn, tutara göre) → **ana oyunda** top sikkelere dağılır, sikkeler tabelaya yağar; böcek ellerini çırpar, sırtının arkasından yeni küçük topu çıkarır; **bonusta** top tabeladan sekip yerine geri yuvarlanır (boy korunur). Çarpan ×1 ise top gitmez; tabela tutarı doğrudan sayar (boş tören yok).
9. **Kazançsız spin:** semboller kısa süre %15 kararıp açılır; böcek (üç spinden birinde) omuz silker ya da çakıl teper. Ek yazı yok.
10. **Bonusa giriş (tam ekran geçiş, 1,6 sn):** BONUS'lar tetikleme oyununu oynar → tahtadan kalkıp topa yapışır → böcek topu **kameraya doğru** iter: top büyüyerek ekranı kaplar (altın-jeton dokusu ekranı siler) → top geçerken arkasında bonusun sahnesi açılır → **başlık kartı**: bonus adı (boyanmış), tek cümle kural, spin sayısı, "press to continue"; böcek kartın üstünde o bonusa özel pozda.
11. **Bonusta sahne değişimi (palet ve katman, yeni levha değil):**
    - *Night Drive:* gökyüzü derin lacivert-turkuaz, şehir katmanı 1,8 kat büyüyüp yaklaşır, trafik ışıkları çoğalır, direk neonları turkuaz; kirişte sokak lambası halkaları kayar.
    - *High Roller Suite:* gökyüzü magenta-altın, çerçeve ampulleri sürekli kovalar, kirişe kırmızı halı serilir; sol direkte **Steamroller panosu** (10, J, Q simgeleri; kaldırılanın üstü boyanarak çizilir).
    - *Golden Mile (gizli):* gün doğumu: altın-turuncu gök, kumlar altın, top saf altın parlar; kirişte her tam boyda bir kilometre taşı yanar.
    - *One Big Roll:* arka plan %40 kararır, topa tek spot ışığı; önce böcek perdenin arkasından gizemli boydaki topu yuvarlar (rakam makara gibi dönüp durur).
    - Hepsinde ek arayüz: tahtanın sol üstünde boyanmış "kalan spin" yol levhası, sağ üstte toplam kazanç tabelası (ana oyundaki tabelanın büyüğü).
12. **Yeniden tetikleme:** BONUS'lar çakar, "+3" boyanmış rakamı kalan spin levhasına uçar, levha zıplar.
13. **Büyük kazanç kademeleri (yalnızca ≥ 20× bahis; taslak eşikler 20× / 60× / 200×):** *ON A ROLL* → *HIGH ROLLER* → *ROLL MODEL*. Böcek topun **üstüne çıkar** ve sirk topu gibi üstünde yürür (1. kademe), yürürken sikke saçar (2.), kabuk kanatları açılır ve topla birlikte havalanır (3.). Boyanmış başlık kademe değişirken topun çarpmasıyla yenisine döner; sikke fıskiyesi toptan çıkar; rakam boyanmış atlasla sayar. Dokununca son tutara atlar.
14. **Toplam ekranı:** sahne kararır, böcek topun üstünde oturur; toplam kazanç + "EN BÜYÜK TOP ×N" + oynanan spin; "press to continue". ×100 ve üstü topta arkada şehir havai fişeği (sert kenarlı, düz renk).
15. **Bonustan çıkış (1,0 sn):** top ekranı ters yönde siler, ana palet geri gelir; top sikkelere dağılır, böcek yeni ×1 topu çıkarır; tabela ana oyun boyuna döner.
16. **Geç (skip):** bonusu oynatmadan toplam ekranına gider; geçiş 10'daki silme ters yönde 0,4 sn.

### 6c. Maskot

**Yöntem:** kesme parça kukla. **Gövde tek parça** (göğüs + karın + kapalı kabuk); hareketli parçaların eklemi gövdenin, kostümün ya da takının kenarının **altına saklanır**.
Ağ bükme yok, kemikle şişirme yok; zıplama ve nefes bütün figüre uygulanır. Katman sırası hiç değişmez; hiçbir parça belirip kaybolmaz (takas edilen el/ağız aynı eklemde, aynı karede değişir).
Her poz ve her geçiş oyunda **tam boyda** görülmeden rapora girmez (Badger dersi).

**Parça listesi (22 parça + takaslar):**
- gövde (tek parça) · baş (iki küt boynuzlu; boyun eklemi altın zincirin altında) · gözlük (ayrı; iner-kalkar) · 2 kaş · gözler (gözlüğün altında: normal / kısık / iri / kırpık)
- ağız takımı: sırıtış (altın dişli), kahkaha, "o", sıkılmış diş
- 2 anten (kökü başın üst kenarının altında)
- sağ/sol üst kol (omuz eklemi kabuk kenarının altında) · sağ/sol ön kol + el (dirsek eklemi altın bileziğin altında); el takımı: açık avuç, yumruk, işaret, "itme" (düz avuç), parmak tabancası
- sağ/sol uyluk (kalça eklemi gövdenin alt kenarının altında) · sağ/sol baldır + ayak (diz eklemi yuvarlak siyah diz kapağının altında)
- orta bacak çifti (küçük; gövdeye yapışık, yalnızca 2 px oynar)
- zincir: sol şerit, sağ şerit, madalyon (şerit uçları başın altında; madalyon yaylı takip eder)
- sağ/sol kabuk kanadı (menteşesi göğüs plakasının altında; yalnızca kutlamada açılır) · 2 karelik turuncu iç kanat
- ter damlası, yer gölgesi
- **Top ayrı varlık:** gövde dokusu (kodla döner) · üstüne binen sabit sert gölge hilali + sert parlama (dönmez; küre hissini bu verir) · çıkartma katmanı (yapışan semboller, topla döner) · çarpan plakası (dönmez, hep dik) · halka gösterge.

**Tepki durumları (12):**
1. **Boşta, yaslanmış:** dirseği topta, ayağıyla tempo tutar; nefes (bütün figür scaleY %1,5, 2,8 sn); antenler ve madalyon hafif oynar. 8–12 sn'de bir iki küçük numaradan biri: gözlüğü geri iter / madalyonu parlatır.
2. **Boşta, kenarda oturur** (10 sn hareketsizlikten sonra): kirişin kenarına oturur, bacakları ilk satırın üstüne sarkar ve sallanır (yalnızca diz altı parçalar, dikey).
3. **Spin başı:** doğrulur, parmak çıtlatır, tahtaya bakar (baş 8° öne, gözlük 2 px kayar).
4. **Yakalama:** semboller uçarken iki eliyle topu tutar; her yapışmada gövde %3 ezilir, ağız "o".
5. **Boy atlama / itme:** top büyür, böcek bir adım geri kayar, kolları gerilir, bacakları kazık atar, ter damlası. ×35 ve üstünde sırtını topa verip iter, ayakları yerde kayar.
6. **Yuvarlama (zincir sonu):** gerilir, topu sağa şutlar; kol uzanmış kalır; top tabelaya çarpınca yumruk sıkar.
7. **Kazançsız:** omuz silker, avuçlar yukarı; ya da çakıl teper (her üç boş spinden birinde, sırayla; tekrarı azaltmak için).
8. **Scatter beklentisi:** tek parmağıyla gözlüğünü indirir, kenardan aşağı eğilir, antenler dimdik; gelmezse omuz silker.
9. **Bonus tetikleme:** zıplar, kabuk kanatları açılır, turuncu iç kanatlar çırpar (0,6 sn havada), iner, zincir savrulur, çift parmak tabancası.
10. **Büyük kazanç:** topun üstünde yürür / sikke saçar / havalanır (§6b-13).
11. **Top yenileme (ana oyun, ödeme sonrası):** ellerini çırpar, sırtının arkasından küçük topu gösterişle çıkarır.
12. **Dokunma tepkisi (oyuncu böceğe dokunur):** gözlüğünü kaldırıp göz kırpar, diş "ting" diye parlar.

### 6d. Arka planın yaşayan öğeleri (hedef: boşta 4 sn'de hiç kıpırdamayan blok ≤ %12, bar hariç)

1. **Şehir neonları:** silüette 16–20 ışık noktası, her biri kendi 0,6–2,4 sn döngüsünde yanıp söner; şehrin üstündeki düz ışık halesi nefes alır (ölçek %3, 4 sn).
2. **Otoyol trafiği:** kıvrımlı yol boyunca uzaklaşan kırmızı stop lambası çiftleri ve yaklaşan sarı-beyaz far çiftleri, aynı anda 3–5 araç, yol eğrisine bağlı; sürekli. Yön ve şerit **doğru** olmalı (Sweet Seal martı dersi: yanlış hareket puan götürür).
3. **Gökyüzü:** iki katman düz bulut bandı farklı hızda kayar (6 ve 10 px/sn); 30 yıldız dört köşeli pırıltıyla sırayla parlar; 12–20 sn'de bir kayan yıldız; ayın önünden ince bulut geçer.
4. **Ön plan (alt şerit dahil):** kum sırtında sert kenarlı kum şeritleri rüzgârla kayar (sürekli); çalılar tabandan ±3° skew ile sallanır; 8–14 sn'de bir **yuvarlanan çalı** (tumbleweed) alt şeritte soldan sağa sekerek geçer.
5. **Çerçeve (ekranda en çok yer kaplayan parça):** iki direkteki ampuller sürekli kovalar (boşta yavaş, zincirde hızlı); neon tüpler arada bir çakar; tabela ampulleri nefes alır; kazanç tabelasının ışığında dönen 3 küçük gece kelebeği.
6. **Tahtanın içi:** sembollerin sıralı boşta oyunları (0,4 sn'de bir rastgele bir sembol) + böceğin sürekli boşta hareketi + topun plakasında gezen parlama.

Ölçüm: adımlı saatle kare farkı haritası (`SpookySuds/tools/motion.js` + `motion.py` yöntemi), 16:9 ve 9:16. Hedefe ulaşılıp ulaşılmadığı **henüz ölçülmedi** (sahne yok).

## 7. Ses olay listesi

Her olay 3–5 çekim; art arda aynı çekim çalmaz; her çalışta küçük perde/seviye oynaması. Kazanç seslerinin altına alçak gövde katmanı (150–300 Hz üst sesli) ve oda yankısı
ses motorundan (Ishtar dersi: ElevenLabs çekimleri ince ve kuru gelir). Bütçe tavanı 5.500 kredi; başlamadan kalan kredi okunur.

| Olay | Çekim | Karakter |
|---|---|---|
| spin başı | 4 | kısa lastik "vınn" + jeton şıkırtısı |
| sütun duruşu | 6 (sütun başına bir, perde merdiveni) | tok, yumuşak "tak"; asfalta düşen jeton |
| slam stop | 3 | hızlı çift vuruş |
| sembol inişi (yüksek) | 4 | zar tıkırtısı / cam tını / kâğıt hışırtısı karışık hafif |
| WILD inişi | 3 | jeton "çın" + kısa sırıtma homurtusu |
| BONUS inişi 1 / 2 / 3 | 3 × 3 kademe | neon çakması + yükselen akor; her biri bir ton yukarı |
| scatter beklentisi | 3 | yükselen neon vızıltısı + trampet rulosu, döngülenebilir |
| beklenti boşa çıktı | 3 | kısa "pıss" neon sönmesi |
| küme vurgusu | 4 | mürekkep çizgisi "şak" |
| düşük sembol kazancı | 5 | hafif jeton şıkırtısı |
| yüksek sembol kazancı (zar, kokteyl, rulo, elmas) | 4 × 1 karışık set | zar atışı, buz şıngırtısı, banknot yelpazesi, kristal tını |
| sembol topa yapışır | 5 (perde her yapışmada yükselir) | yumuşak yapışkan "tup" + metal tık |
| külçe yapışır | 3 | ağır "gonk" + kasa çanı |
| boy atlama (küçük: ×2–×12) | 4 | lastik esneme + "ka-çin" |
| boy atlama (büyük: ×20–×500) | 4 | derin gerilme + büyük orkestra vuruşu, pirinç |
| böcek itme / efor | 5 | kısa komik homurtu (sözsüz) |
| top yuvarlanır | 4 | jeton dolu çuvalın gürültüsü, asfaltta |
| top tabelaya çarpar (çarpma) | 4 | gong + kasa + cam ampul şıngırtısı; gövdeli |
| kazanç sayımı | 4 parça (döngü yerine değişen parçalar) | hızlanan sikke yağmuru |
| sayım bitişi | 3 | kasa çekmecesi |
| top dağılır / yeni top | 3 + 3 | sikke çağlayanı / "pop" + ıslık |
| kazançsız spin | 3 | çok hafif "hımm" ya da çakıl sesi (çoğu spinde sessiz) |
| bonus tetikleme | 3 | neon tabela dizisi yanar + bando girişi |
| bonus geçişi (top ekranı siler) | 3 | büyüyen gürleme + "vuşş" |
| başlık kartı | 3 | kısa fanfar (bonus başına farklı ton) |
| Steamroller (sembol kaldırma) | 3 | silindir ezmesi + komik "bip" |
| yeniden tetikleme | 3 | çan + "+3" tını |
| büyük kazanç 1 / 2 / 3 | 3 kademe × 2 | kademe kademe büyüyen funk-bando fanfarı |
| toplam ekranı | 3 | alkışlı kapanış akoru |
| bonustan çıkış | 3 | ters "vuşş" |
| böceğe dokunma | 4 | diş parıltısı "ting" + kısa kıkırtı |
| ortam (döngü) | 2 | gece çölü: cırcır böceği, uzak otoyol uğultusu, hafif rüzgâr |
| arayüz (kit dışı sahne sesleri: tabela, levha) | 3 | tok tık |

Toplam ≈ 34 olay, ≈ 125 çekim (taslak; kredi yetmezse düşük öncelikliler 3 çekime iner).

**Müzik katmanları:**
- **Base:** tembel çöl-funk, ~96 BPM: slap bas, wah gitar, shaker, arada tek trompet cümlesi. Üstüne **zincir katmanı**: top büyüdükçe (boy ≥ 4) hi-hat + konga katmanı açılır, boy ≥ 8'de pirinç vuruşları; zincir bitince söner. Aynı tempo ve ton, kesintisiz döngü.
- **Bonus (Night Drive / High Roller Suite):** aynı tema synth-funk, ~108 BPM, sürücü bas; High Roller'da üstüne big-band pirinç katmanı.
- **Gizli bonus (Golden Mile):** aynı temanın gospel-funk hali: org, el çırpması, koro "ah" vuruşları (sözsüz), ~112 BPM.
- One Big Roll: müzik kısılır, trampet rulosu + timpani; sonuçta base'e döner.
- Büyük anlarda müzik kısılır (duck). **Sesleri bugüne kadar hiçbir oturum kulakla dinlemedi; bu oyunda da dinlenene kadar raporda öyle yazılır.**

## 8. Görsel üretim: yapılan (25 Kasım 2026 gece, sanat yönetmeni ajanı; şef notlarına göre güncellendi)

Model `openai/gpt-5.4-image-2`, `quality=high`, hepsi 16:9 (1536×864). Tavan 2,60 $ (K2 dahil), 0,20 $ yedek. **Harcama: K2 0,291 $ + üretim 1,502 $ =
1,793 $; kalan 0,807 $** (`art/gen/spend.jsonl`). 11 üretim sayfası, yeniden üretim yok. İstemler `art/gen/make_prompts.py` (bu oyuna özel, sıfırdan; hiçbir kelime
harf harf tarif edilmedi). `background=transparent` sağlayıcıda **desteklenmiyor** (HTTP 400, 0 $): sayfalar düz gri (#808080; çerçeve sayfası düz yeşil) zeminde
üretildi, `art/cutlib.py` zemini kenardan taşırarak ayıklıyor, kenar piksellerini en yakın iç renge göre çözüyor (gri hale kalmıyor), **bağlı parçalara göre** kesiyor.
Stil referansı: sembol sayfalarına K2'nin yalnızca tahta bölgesi; maskot sayfasına K2'nin böcek kırpığı; M2'ye M1; maskotlu kırpık sembol sayfasına verilmedi.

| # | Sayfa (`art/gen/raw/`) | İçerik | $ |
|---|---|---|---|
| 1 | `s1` | 10 J Q K A (jeton kakmalı, altın çerçeveli, neon tüp çizgili tabela harfleri) + zar, kokteyl, para rulosu, elmas, külçe | 0,140 |
| 2 | `s2` | WILD jetonu (gözlüksüz baş), gözlük, WILD kurdelesi, BONUS tabelası (boş), BONUS kurdelesi, çift altı zar, kiraz, banknot, sıçrama, ampul, pırıltı, sikke | 0,140 |
| 3 | `m1` | maskot: gövde, yüzsüz baş, gözlük, zincir, madalyon, üst kol, ön kol (altın bilezik), açık el, uyluk, baldır + ayak, anten, orta bacak | 0,139 |
| 4 | `m2` | maskot takasları: 5 el, 4 ağız, 4 göz çifti, 2 kaş, 2 açık kabuk kanadı, 2 iç kanat karesi, ter damlası, çakıl | 0,139 |
| 5 | `ballfx` | top (jeton + sikke), **altın top (gizli bonus Golden Mile öğesi)**, boş çarpan plakası, 2 sikke, 3 jeton, toz, "pow", pırıltı, şok halkası | 0,138 |
| 6 | `frame` | reklam panosu çerçevesi (otoyol kirişi + korkuluk, ampullü direkler, neon tüpler, alt eşik, pano lambaları, kafes ayaklar), kazanç tabelası, yol levhası | 0,140 |
| 7 | `bg` | arka plan levhası (gök, ay, mesalar, kumullar, otoyol); şehir, kaktüs, çalı yok | 0,133 |
| 8 | `logo` | ROLL MODEL logosu + ON A ROLL + HIGH ROLLER | 0,132 |
| 9 | `props` | orta/yakın katman: şehir silueti, bulut bandı, kum sırtı, saguaro, fıçı kaktüs, çalı, tumbleweed, reflektör direği, kaya + sikke | 0,133 |
| 10 | `glyphs` | boyanmış glif atlası: A–Z, 0–9, × + . , (bonus adları, sayaçlar, çarpan rakamı bundan kodla yazılır) | 0,132 |
| 11 | `hero` | kahraman poz (böcek topun üstünde; giriş kartı, toplam ekranı, mağaza) + Golden Mile kilometre taşı, kırmızı halı (Suite), silindir (Steamroller) | 0,137 |

**Kodla yapılanlar (yeni üretim yok):** bonus sahneleri = aynı levhanın renk matrisi (`bg_night`, `bg_suite`, `bg_gold`, `bg_dark`); çerçeve 6:5 iç alana kodla
uyduruldu (direkler 3 tam ampul periyodu uzatıldı, kiriş %17 inceltildi; iç alan şeffaf, tahta zeminini sahne çizer); logodaki sikkenin üstündeki para işareti
taçlı sikkeyle kapatıldı; para rulosunun soluk yeşili zümrüde çekildi; top gölge hilali + parlaması; mağaza kapağı ve kutucuğu (`art/store.py` → `store/`).

**Hat:** `python art/build.py cut` (ham → `art/cut/`), `python art/build.py game` (→ `game/assets/` atlasları + `art/parcalar.json`), `python art/kanit.py` (K4 kanıtları),
`python art/store.py`. Dinlenme pozları ve pivotlar `art/assemble.py` içindeki `SYMBOLS` ve `MASCOT` tablolarında; kanıt görselleri aynı tablolardan çizilir.

**Çıktı (`game/assets/`, 2,2 MB):** `semboller` (12 sembol, 256 px tuval) · `sembol-parca` (22 parça) · `maskot` (28 iskelet parçası + 16 takas) · `top` · `efekt` (17) ·
`glif` (40) · `sahne` (14) · `logo` (3) · `cerceve.webp` · `hero.webp` · `bg/*.jpg` (5) · `sym/*.webp` · `parcalar.json`. Atlas json'ları kısa biçim (`{ad: [x, y, w, h]}`).

**Oyun düzeni (kanıt `orkestra/kanit/BG7-duzen.jpg`):** hücre 87 px, ızgara x 379–901, y 187–622 (alt kenar %86,4); çerçeve genişliği %50,6 G; kiriş üstü y 164;
maskot 176 px (%24,4 Y), ayakları kirişte; logo %19,2 G. Alt eşik %86–%89 arasında; pano lambaları ve kafes ayaklar bar bölgesinde sürer (bar eşiğin üstüne biner).

**Parçalanamayanlar (karar: ajan; model tek parça çizdi, ayırmak kenarı bozardı):** harfler tek glif ("10"un rakamları bitişik; K kolları, Q kuyruğu, A çubuğu ayrı değil):
hareket ez-uzat + ışık şeridi + yardımcı sprite ile yazılır. Zar: 6 ayrı benek dokusu yerine iki tam gövde (üç yüz / çift altı) takası. Kokteyl: sıvı ayrı maskeli
değil (kiraz ve sıçrama ayrı). Rulo: bant ve kanat ayrı değil (banknot ayrı). Elmas: fasetler ayrı değil (pırıltı ayrı). BONUS: ampuller tek tek ayrı değil
(tek "yanan ampul" sprite'ı 12 konuma bindirilir). §6a'daki klipler bu parçalarla yeniden yazılmalı.

## 9. Riskler ve bilinmeyenler

1. **Maskot küçük (16:9'da ~137 px boy).** Referanslarda maskot yüksekliğin ~%75'i; bizde %19. Şefin "üst kenarda dursun" kararının bedeli. Karşılığı: maskot mekaniğin kendisi, sürekli hareketli; top büyüdükçe o bölge ekranın en canlı yeri; büyük kazanç ve geçişlerde tam ekran görünür; dikeyde iki kat büyük. Yine de hakem "karakter küçük / animasyonu zayıf" diyebilir.
2. **Tahta yüksekliği kuralın altında** (%65 Y; kural %72–80; genişlik %46,4 ile içinde), hücre 87 px. Şefin 6×6 önerisinden sapıldı (§3.1); 6×6 düzeni yedekte.
3. **Yığınlı dolum + 5+ küme matematiği ölçülmedi** (yalnızca kaba ön ölçüm). Düşük volatilite ile "×250–×500 görünür" hedefi çelişebilir: ana oyunda büyük top neredeyse hiç görülmeyebilir; matematik ajanı külçe sıklığı ve eşiklerle dengeleyecek. **Matematik (25 Kasım):** ölçüldü (§5). Çelişki doğrulandı ve böyle çözüldü: ana oyun düşük oynak (isabet %54,3), ×250+ top ana oyun spinlerinde pratikte yok, bonuslarda ve One Big Roll'da var (§5.6).
4. **Steamroller patlayabilir:** ön ölçümde (6×5, yığın 0,30) 3 düşük sembol kalkınca isabet %82, kazanan spin başına 19 sembol, 8 spinde ortanca 123 sembol (×250); ×500'e sık ulaşılır. Maks. kazanç tavanı ve P(≥5.000×) ≤ %1 sınırı için eleme sayısı (3 → 2), eşikler ya da yığın eğilimi kısılmalı. **Matematik (25 Kasım):** patladı (taslak kuralla ortalama ~2.900×); eleme spin takvimine bağlandı, fiyat 300×, P(≥5.000×) %0,125 (§5.4).
5. **Golden Mile (gizli) çok güçlü olabilir:** "adım başına tam boy" 10 spinde ×500'e hızla çıkar. Mystery'deki %10 payı kuyruğu kalınlaştırır; başlangıç boyu / spin sayısı ölçümle belirlenmeli. **Matematik (25 Kasım):** ortalama 914×, başlangıç ×20, 10 spin; Mystery payı %20, Mystery'de P(≥5.000×) %0,049.
6. **Tema yakınlığı:** Stake'te "DUNG DEAL", "Beetle Rumble" (BLOCKR), "FAT DUNG FLY" var. Demolarına bakılmadı; "Not original enough" riski doğrulanmadı.
7. **Külçe "düşen çarpan sembolü" gibi okunabilir** (aşırı kullandığımız Ç-T ailesi). Fark: değer taşımaz, toplanmaz; topu bir boy büyütür. Sahip itiraz ederse külçe çıkarılır, büyük boylar yalnızca sembol sayısından gelir.
8. **Topun üstündeki çıkartmalar** küçük boyda (60 px top) okunmaz; yalnızca ≥ ×5 boylarda anlamlı. Küçük topta sikke/jeton dokusu, büyüdükçe çıkartmalar belirir.
9. **Kesme parça maskot** 22 parça + takas: eklem payları sayfada eksik çizilirse kopuk kol riski (Badger). M1 sayfası tek deneme + tek yedekle sınırlı.
10. **Ses bütçesi:** ≈ 125 çekim + 4 müzik 5.500 krediye sığmayabilir (ölçülmedi); sığmazsa çekim sayısı 3'e iner. Sesler dinlenmedi.
11. **Yazılı sayfalar** (logo, bonus başlıkları) modelde harf hatası verebilir. K2'nin ilk denemesinde logo "ROOL MODEL" çıktı (istem hatası: "ROLL'un iki O'su" yazılmıştı); ikinci denemede doğru (§10).
12. **Denenmeyenler:** oyun yok; bu belge tasarımdır. Animasyon, hareket ölçümü, dikey düzen, kit barıyla birlikte görünüm, gerçek telefon: hiçbiri denenmedi.

## 10. K2 sonucu ve yönetmenin 9 maddelik denetimi (25 Kasım 2026)

- İstem: `K2-BRIEF.md` (bu oyuna özel, sıfırdan; ortak şablon ve eski istemlerden cümle yok). Üretim `art/gen/gen.mjs`, `CAP=0.45`, `openai/gpt-5.4-image-2`, `quality=high`, `aspect=16:9`.
- **1. deneme** `art/gen/raw/k2_v1.png` (0,1447 $): stil, semboller ve maskot iyi; ama logo **"ROOL MODEL"** (istemde "ROLL'un iki O'su" diye yazmışım: benim hatam), tahta 6×6 yatay dikdörtgen hücrelerle
  alt kenarı ~%94'e inmiş (bar bölgesinin içinde). Açıkça kaldı → istem düzeltildi (logo harf harf, 6×5 kare hücre, alt şerit vurgusu).
- **2. deneme** `art/gen/raw/k2_v2.png` (0,1463 $) → `K2-stil-karesi.jpg` (1280×720). Toplam **0,291 $** (`art/gen/spend.jsonl`). Üçüncü deneme yok (kural: en çok bir tekrar).
- Karşılaştırma: `orkestra/k2/BG7-karsilastirma.jpg` (üstte K2, altta Midas Squares ve Kraken Slayer).

| # | Madde | Sonuç | Kanıt / not |
|---|---|---|---|
| 1 | Tahta payı | **kısmen** | karede çerçeve dahil ~%61 G × ~%64 Y (panel x %23,8–77,7, y %32,8–91,7; satır/sütun profiliyle ölçüldü). Büyük, ama model yüzdelere uymadı: tahta istenenden geniş ve **alt kenarı ~%92'de, bar bölgesine ~%5 taşıyor**. Oyunda düzen §3.1'e göre kodla kurulur; kare bu konuda hedef değil |
| 2 | Sembol doluluğu ve netliği | geçti (yatay boşluk notuyla) | 12 sembolün hepsi tek nesne, ayrı renk ve siluet, 0,75 ölçekte de okunuyor. Hücre ~115×85 px çıktı: semboller yükseklikte hücreyi dolduruyor (~80 px), **yatayda ~30 px boşluk** var (kare hücrede kapanır) |
| 3 | Maskot bütünleşikliği + karikatür | geçti | böcek üst kirişte, topu itiyor; iri baş, gözlük, altın diş, zincir; yanda duran karakter yok. Tam boyda bakıldı (`qa/tmp/k2_v2_detay.jpg`): kopuk uzuv, yüze binen nesne yok |
| 4 | Fotoğraf gerçekçiliği yok | geçti | bütün kare kalın kontur + düz renk + sert gölge |
| 5 | Logo okunur | geçti | "ROLL MODEL" doğru yazılmış; O'lar sikke ve jeton; genişlik ~%19 |
| 6 | Alt şerit boş/siyah değil | **kısmen** | alt şeritte boyanmış kum, çalı, sikke, reflektör direği var, siyah değil; ama ortada tahtanın alt kenarı şeride giriyor (madde 1) |
| 7 | AI kusuru yok | geçti (küçük not) | bozuk el/göz, anlamsız yazı yok. Not: böceğin bastığı yol ile tahtanın üst kirişi **iki ayrı şerit** gibi çizilmiş (üretimde tek kiriş olacak) |
| 8 | Marka diline uygun | geçti | Buns: mürekkep konturlu cel / çizgi roman, mor-turuncu gece |
| 9 | Eski karelerimize benzemiyor | geçti (brifteki tarife göre) | küçük tahta, sağda kollarını kavuşturmuş adam, boş siyah alt şerit, soluk palet yok. Eski atılan kareler bu oturumda **açılıp yan yana konmadı**; karşılaştırma brifteki tarife dayanıyor |

**Referansların gerisinde kalan yerler (dürüst):**
- Maskot referanslardaki gibi tahta boyunda değil (karede yüksekliğin ~%22'si); karakter gücü animasyona kalıyor.
- Çerçeve sade çelik direk: Midas'ın güllü, Kraken'in kemikli çerçevesi kadar temaya özgü ve zengin değil.
- Tahtanın iki yanı sakin ama biraz boş (kaktüs, şehir, yol); referanslarda yanlarda büyük bir odak var.
- Düşük semboller düz renkli blok harf; Paperclip'te harfler temanın malzemesiyle (kemik, alev) yapılmış. Yüksek semboller (zar, kokteyl, rulo, elmas) net ama **tema özgünlüğü zayıf**: hiçbiri böceğe ya da çöle özel değil.
- Gökyüzünün üst kısmı tahta zeminine yakın koyulukta; tahtayı üstten ayıran şey yalnızca kiriş. Referanslarda arka plan belirgin biçimde daha açık.
- Karede tahta bar bölgesine taşıyor ve hücreler kare değil: sahibe gösterilirken "düzen kodla §3.1'e göre kurulacak" notu şart.
