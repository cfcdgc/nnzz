# BG45 Alligator Distillery — şef notları (Aşama A, 4 Aralık 2026)

Klasör `asteraworks/BunsGame/oyun15` (yeni açıldı, `studio-kit/kits/sablon-oyun`'dan; `publish/ release/ qa/` hariç kopyalandı).
`tools/ayar.json`: ad Alligator Distillery, slug `alligator-distillery`, marka buns, port 9000. Portlar 9000–9009 kullanılmadan önce
`netstat` ile boş bulundu; bu aşamada sunucu açılmadı, **tarayıcı kullanılmadı** (cdp sırası ve `temizle.js --kapat` gerekmedi).
Commit/push yok, Studio yok, sahibe soru yok, `studio-kit/kits/*`'e yazılmadı, başka oyun klasöründe betik çalıştırılmadı
(oyun11/12/13'ten yalnız okunup kopyalandı: run.js, verify.js, oynaklik.js iskeleti).

## Teslim
- `art/k2/`: `k2-kare.png`, `semboller-koyu.png`, `semboller-60px.png`, `kapak-taslak.png`, `bonus-giris-taslak.png`, `basinc-boil-ani.png`,
  `kapak-izgara.jpg` (+ anahtar, açılmadı), **`tabaka.jpg`** (tek kontak tabakası), `K2-PUAN.md` (**7/8**).
- `math/`: `report.json`, `build.log`, `verify.log`, `oynaklik.json`, `mystery-taban.txt`, `OLAYLAR.md`, `ayar.json`, `olc.js` (hızlı tarama).
- `publish/` (Stake dosyaları), `engine.js` (tek kaynak; `game/engine.js` Aşama B'de kit-kur sonrası kopyalanır).
- `TASARIM.md` (tahta, semboller, ödeme, bonus ve ek bonus akışı, maskot, ilk 30 sn, ses olayları, Aşama B listesi).

## Kararlar (karar: ajan)
1. **Sabit 7×8 pencere + kapak plakası** (karar: ajan — K1 "7×6 → 7×8" diyor; çerçeveyi büyütmek tahtayı ve barı kaydırır, kural 8
   yerleşimi kodla kurulur). Çerçeve 7×8 için sabit, 7×6'da üst iki sıra perçinli kapak altında; çentikte kapak bir sıra kalkar.
2. **Yumuşak ve uzun gösterge merdiveni** ×1…×500 (22 basamak) (karar: ajan — K1'in ×1/×2/×3'ü ilk üç basamak olarak korundu; kısa ve dik
   merdivende Full Boil ya 3× ya da ×1000+ çıkıyordu, Buns düşük volatilitesine uymuyordu).
3. **Çentik sıklığı:** ana oyunda ve bonuslarda her 2 tumble bir çentik, One Jug'da her tumble (karar: ajan — her tumble çentikse bonus
   kuyruğu patlıyordu; 2'de bir ile imza olay hâlâ açılış spinlerinin ~%45'inde, kural 24 ≥ %8).
4. **Bayou Proof = soğuyan pencere + kalıcı Heat termometresi** (proof × Heat) (karar: ajan — Full Boil ile aynı "kalıcı basınç" olmasın;
   iki bonusun büyüyen şeyi farklı: Full Boil'da pencere, Bayou'da termometre).
5. **Hundred Proof** (gizli, satılmaz): 7×8'den, basınç 4 (×5) + Heat, taban 405× (karar: ajan — `mystery-ust-sonuc-tabani.md`:
   en üst Mystery sonucu fiyatın altında ödemez, p10 ≥ 1,5 × fiyat; 1,5 × 270 = 405).
6. **One Jug 60×** (tek spinlik alım): kapak açık başlar (7×8, ×3), her tumble çentik, taban 12× = fiyatın %20'si `topUp` olayıyla
   (karar: ajan — kural 26; tamamlama kurallarda "the jug tops it up" diye yazılır, gizli değildir).
7. **Fiyatlar matematikten:** Full Boil 104×, Bayou Proof 305×, Mystery Jug 270× (paylar Full Boil %60 / Bayou %32 / Hundred %8, boş yok),
   Swamp Fire ante 2× (karar: ajan — doğal ortalamaya en yakın yuvarlak fiyat; eğme küçük kalsın).
8. **Yeniden tetikleme:** bedava spinde 2+ BONUS → +3 spin, toplam en çok 30 (karar: ajan — ORTAK `SURUKLEYICILIK` §2.3 Buns kuralı).
9. **WILD var** (timsah rozeti, maskotla aynı kostüm); **BONUS = pirinç buhar düdüğü** (karar: ajan — K1'deki testi/kavanoz yüksek sembol
   olduğu için bonus sembolü ayrı siluet olmalıydı).
10. **Ödeme 5+ küme**, 10 düşük/yüksek sembol, boy sütunları 5/6/7/8–9/10–12/13–16/17+ (karar: ajan — 7×8 tahtada 5+ isabeti 1/1,2 civarı;
    Buns taban std ≤ 7,5 için küçük ödeme sık).
11. **Mystery Jug ön yüzü:** sonuç yalnız düşen BONUS sayısıyla, 1–2. sütunda her zaman BONUS, kart/rulet/levha yok (`mystery-kart-yok.md`).
12. **Kitap modeli:** katmanlı kimlikler (`id = katman × 10.000.000 + n`), her katman tam doğal olasılığıyla; kuyruk araması + üstel
    eğme |λ| ≤ 0,1 (karar: ajan — oyun11/13'teki doğrulanmış hat).
13. **K2 tek deneme** (karar: ajan — tavan 0,55 $; tek K2 karesi 7/8 aldı, yalnız koyu piksel %16,4 > %15. İkinci K2 yerine Aşama B'de
    pencere zemini açılır; ek bonus anı karesi 7×8 + kalkmış kapağı doğru gösterdiği için ayrıca K2 yeniden üretilmedi).

14. **Paket sınırı için tur sayısı azaltıldı** (karar: ajan — ilk tam derleme 320,3 MB çıktı; `--modes ... --merge` ile Full Boil
    30k → 16k, Mystery Full Boil katmanı 20k → 15k doğal tur; kuyruk araması aynı, maks. kazanç turları korundu → 297,2 MB).

## Kusurlar / dikkat
- K2'de kapak plakası iki sıra yerine ince şerit (model 7×6 + kubbe çizdi); oyunda kapak ayrı sayfa.
- `engine.js` başlık yorumunda örnek merdiven "x1, x2, x3, x5, x8" yazıyor; gerçek merdiven `T.ladder` (×1 ×2 ×3 ×4 ×5 …). Yorum,
  derlemeden sonra değiştirilmedi (motor karması `report.json` ile eşleşsin); Aşama B'de motor değişirse birlikte düzeltilsin.
- `math/oynaklik.js` başlığındaki eski oyun adı düzeltildi.

## Matematik sonucu
Kaynak `math/report.json` (tam derleme, `fullBuild: true`, bütün `checks` true), `math/oynaklik.json`, `math/mystery-taban.txt`.
Derleme kayıtları: `math/build-ilk.log` (ilk tam derleme: paket 320,3 MB, tek FAIL `bookSizeWithinBudget`), `math/build-merge1.log`
(Full Boil + Mystery yeniden: 302,1 MB), `math/build-merge.log` (Full Boil yeniden: **297,2 MB**, hepsi geçti). Doğrulama `math/verify.log`: **"All checks passed."**, RTP %96,689966–96,690005 (CSV'den, mod başına), her kitap bağımsız yeniden oynatıldı.

| Mod | Maliyet | RTP | İsabet | Std (bahis) | Maks. | Maks. sıklığı | Doğal RTP | Eğme λ |
|---|---|---|---|---|---|---|---|---|
| base | 1× | %96,69 | 1/1,2 | **6,17** (≤ 7,5) | 5.000× | 1/3.453.248 | %96,93 | −0,0039 |
| ante (Swamp Fire) | 2× | %96,69 | 1/1,2 | 25,59 | 5.000× | 1/185.676 | %96,48 | 0,0027 |
| onejug (One Jug) | 60× | %96,69 | 1/1 | 223,55 | 5.000× | 1/2.188 | %94,04 | 0,0213 |
| fullboil (Full Boil) | 104× | %96,69 | 1/1 | 218,29 | 5.000× | 1/2.570 | %97,04 | −0,0052 |
| bayouproof (Bayou Proof) | 305× | %96,69 | 1/1 | 218,78 | 5.000× | 1/645.170 | %96,38 | 0,0147 |
| mystery (Mystery Jug) | 270× | %96,69 | 1/1 | 523,43 | 5.000× | 1/240 | %95,12 | 0,0387 |

- **Ek bonus (Pressure Boil) sıklığı:** ana oyunda açılış spinlerinin **%44,35**'inde en az bir çentik (iki çentik %9,57); ante %43,93.
  Gösterge ≥ ×10 ana oyunda 1/3.280 spin, ≥ ×100 1/56.703.
- **Bonus sıklığı (base):** Full Boil 1/1.912 · Bayou Proof 1/52.952 · Hundred Proof 1/884.796. Ante: 1/108 · 1/3.471 · 1/63.833.
- **Bonusta büyüyen şey:** Full Boil bonuslarının %99,6'sında en az bir çentik (ortalama 8,6; %59'unda 8+), Bayou'da Heat her bonusta
  (ortalama 37,3), Hundred'da çentik ort. 5,4 + Heat 26,5. Yeniden tetikleme payı Full Boil %41, Bayou %47, Hundred %40.
- **One Jug (tek spin):** en az **12×** (= fiyatın %20'si); p10 12×, medyan 21,15×, p90 85,65×; tamamlama (`topUp`) payı %28,6.
- **Mystery Jug:** Full Boil %60 / Bayou %32 / Hundred %8 (boş yok, 1–2. sütunda BONUS 39.740/39.740 kitapta). Hundred min 405×,
  p10 405,15× (≥ 1,5 × 270), fiyat altı %0. Full Boil sonucu fiyat altı %94,6, Bayou %57,4 (`mystery-taban.txt`).
- **Risk:** P(≥5.000×) Mystery %0,417, One Jug %0,046, Full Boil %0,039 (sınır %1); ETL>40× en çok 0,39 (ante; sınır 0,8);
  CVaR/maliyet en çok 52,6 (ante; sınır 700).
- Paket 297,2 MB (sınır 300). Kitap: base 186.659, ante 186.845, onejug 94.649, fullboil 26.508, bayouproof 25.918, mystery 39.740.

## Aşama B kararları (4 Aralık gecesi)
- karar: ajan — Yerleşim: çerçeve 7×8 için sabit, 632 tasarım birimi yüksek (1280×720'de ≈ %88 Y); hücre 57. Kapak, pencereye
  maskelenmiş bir panjur: kalkınca yeni sıra buhardan düşer. Tahta üç ayrı Tahta (6/7/8 sıra), pencerenin dibine hizalı.
- karar: ajan — Basınç göstergesi solda, altında pirinç çarpan plakası (boyanmış ×N rakamları); termometre (Bayou/Hundred) gösterge
  ile imbik arasında. Vana çarkı imbiğin sağında; timsah imbiğin sağında durur, çerçeve onun parçalarının arasına girer (gövde arkada,
  ön kol önde). Logo sol üstte. Dikeyde logo, gösterge ve timsah imbiğin üstünde.
- karar: ajan — Pencere zemini kehribar cam (şefin %16,4 koyu notu); bataklık gecesine ay ışığı, ateş böcekleri, bakır yansıması.
- karar: ajan — Rakam glifleri `glif/g_*.webp` adını aldı ('dot' adı ateş böceği noktasıyla çakışıyordu).
- karar: ajan — Sembol klipleri ve maskot `tools/anim-gen.js` ile üretilir (oyun11 üreteci uyarlandı); maskotun ayakları yere
  sabitlenir (bacaklar gövdeye karşı döndürülür, gövde kaydırılır). `klip-denetim.js` iki bölümde de PASS.
- karar: ajan — `boil_burble` sesi pakette yok; dolu pencerede fokurtu yalnız görsel (buhar + çerçeve fokurtusu), göstergenin
  basınç sesi yeterli.
- karar: ajan — `tools/checks.js` oyun11'den kopyalanıp bu oyuna uyarlandı (Pressure Boil, One Jug, Mystery Jug, üç bonus adı);
  `tools/ses-adlar.js` aynı şekilde. Şablonun eski checks.js'i `tools/checks.sablon.js.bak`.
- karar: ajan — `art/build.py` `parcalar.json`'u oyunun okuduğu `game/assets/art/`'a da yazar (oyun açılışta onu okur).
- karar: ajan — Bonusların `kart` alanı (isim tabelası `ad_*.webp`) kaldırıldı: karşılamadaki "3 BONUSES" kartı ve alım menüsündeki
  Mystery Jug kartı tabela yazısını küçücük gösteriyordu; artık amblemler (gösterge, termometre, Hundred) görünür. Tabelalar bonus
  girişinde kullanılmaya devam eder.
- karar: ajan — kabuk-test popout grubu kitin bir kopyasında (scratchpad) koşuldu: araç sonucunu `kits/ui-core/qa/kabuk`'a yazıyor,
  `studio-kit/kits/*`'e yazmak yasak.
- karar: ajan — `publish/` 311.677.088 bayt (297,2 MiB). "~300 MB" ölçüsü MiB olarak tutuyor; ondalık MB'ta 311,7. Matematik
  yeniden derlenmedi (Aşama B kapsamı dışı); şefe raporda iki sayı da yazıldı.
- karar: ajan — Boşta durağan blok %27,8 çıktı (hedef ≤ %12). Eklenenler: imbiğin bakırında ve kapak plakasında dolaşan sıcak ışık
  havuzları (sanatın kendi alfasıyla maskeli, cama taşmaz), kehribar camın arkasında sembollerin arasından görünen ateş ışığı, gökte
  iki büyük ay ışığı pusu, gösterge camında dönen parıltı, pirinç plakada kayan ışık; tahtanın `bosta` döngüsü açıldı (semboller kendi
  `idle` kliplerini rastgele fazdan çalar). Sonuç: bar dışında en kötü 1 sn %9,8 (`qa/kanit/hareket.txt`).
- karar: ajan — Kural 28 (ses-cakisma): yedi sütun ~40 ms arayla oturduğu için `col_stop` ve `land_high` son çalışından 110 ms
  geçmeden yeniden çalmaz (öteki sütunlar sessiz oturur). Beş senaryoda ihlal yok.
- karar: ajan — Ödeme tablosu kitin birimiyle (yüzde birlik) verildi (`T.pay` /100 bölünüyordu: kurallar ekranı RangeError ile
  açılmıyordu, checks `kurallar`/`social`/`sosyal` yakaladı). Social yasak kelimeler (pay/pays/paying) oyun metinlerinden çıktı.
- karar: ajan — Bonus toplamında kitin tutarı sahne çizgisine oturtulur (oyun11'deki `duzelt`), dikey düzende timsah 30 birim sola
  (390 px'te ekrandan 6 px taşıyordu). Gerçek hızda bonus girişinin kamerası `sayac.gecis`'e sayılır (kanit `gecis`).
- karar: ajan — Tahtanın `bosta` döngüsü yalnız görünen tahtada çalışır: 7 ve 8 satırlık gizli tahtalar gizlenirken aktörlerini
  durdurur (`uyut`). Tam koşuda `temizlik` 148 uyanık aktör buldu (42 + 49 + 56 gizli sembol boşta dönüyordu, sınır 80).

## Şef kontrolü 4 Ara (yüklenmedi, iki düzeltme)
- karar: ajan — **Tahta pencereyi dolduruyor.** Pencere artık ayrı bir kap (`komp.pen`): 57 birimlik 7×8 ızgara aynı kaldı, kap
  açık satırlar pencereyi dolduracak kadar büyütülür. 1280×720'de taban 7×6 hücre **84 px** (önce 57), 7×7 ~73, 7×8 **64 px**.
  Pressure Boil'da kapak kalkarken pencere 0,5 sn'de yumuşakça uzaklaşır (zoom), kapağın bir kopyası pencerenin üstünden fırlayıp
  geri oturur; soğumada tersine yaklaşır. Tavan: çerçevenin üst bandı + bar; 7×8'de 70 px için çerçeve kenarı ~12 px'e inmeliydi.
- karar: ajan — **Fıçı çerçevesi dilimlenerek çiziliyor** (yeni görsel yok): `cerceve.webp`'nin yarım boy kopyası
  (`tahta/cerceve_k.webp`, `art/build.py` üretir) üst kısım (omuzlar, boru, vana çıkıntısı, ortada pirinç lomboz), alt köşeler ve
  aradaki perçinli bantlar tam perçin aralığıyla tekrarlanarak her pencere boyuna kurulur. Kenarlar ince (0,27 ölçek): üst bant
  53 px. Çerçevedeki ateş ışığı maskesi boyut değişince yeniden çizilir.
- karar: ajan — Yatayda tahta biraz sola (merkez 605), gösterge 230 px x=130'da, logo 236 px. Timsah yatayda %83 boyda (0,30), tam
  boy ve elleri ekranda; ağzı pencerenin kenarına değmesin diye çerçevenin 115 birim sağında durur, vana çerçevenin sağ kenarına
  oturur, çerçeve daralınca (7×8) onunla birlikte kayar. Dikeyde pencere genişlikle sınırlı: hücre her satır sayısında aynı (390 px
  telefonda 44 px, önce 33), çerçeve 6 satırda kısalır, gösterge/logo/timsah onun üstüyle iner.
- karar: ajan — **Karşılama orta kartı** kitin `bonuslar` şeridi yerine tek büyük resim: BONUS düdüğü (`semboller/S.webp`, var olan
  sanat, `nabiz`) arkasında dönen ışınlar; 1280×720'de resim 218×220 px (yan kartlarla aynı). Kareler `qa/giris/`.
- checks'e iki madde: 1280×720 taban hücre ≥ 84 px, One Jug 7×8 hücre ≥ 60 px.
- karar: ajan — Çerçeve inceldiği için ateş ışığı sağ sütun ve alt bantta durağan kalıyordu (bar dışı en kötü 1 sn %12,4); çerçeve ışığına
  sağ sütun ve alt bant için iki gezen parıltı eklendi: %11,8 (sınır %12).

## Sahip 4 Ara: kopuk el (Front v2 = release v1.0.1)
- Görülen: izleyicinin solundaki el burnun yanında havada, kavanozlu el omzun arkasında, ikisinde de önkol yok. Neden: önkol
  parçaları (`clawL`, `clawR`) dirsekten YUKARI bükülü çizilmiş (el omuz hizasında), ama kollukların ARKASINDA (z 3,5 < 4) duruyordu;
  önkol kolluğun arkasına gizleniyor, yalnız el dışarıda kalıyordu. Bu dinlenme pozunda bile vardı; eklem aracı bağlantı noktasını
  denetlediği için görmedi (uç nokta kolluk ağzında, doğru yerde).
- karar: ajan — Önkollar kollukların ÖNÜNE alındı (z 4,5; `tools/anim-gen.js` `mParts`): dirsek ucu kolluk ağzında, önkol oradan
  ele kadar görünür. Hareketler aynı kaldı (omuzdan ve dirsekten döner). 11 klibin hepsi dikey 720×1280'de 6 anda tam boy çekilip
  gözle bakıldı, bonus girişindeki aynalı timsah da; her elin önkolu görünüyor. Uç pozlar `qa/maskot/uc-pozlar-720x1280.jpg`.
- karar: ajan — Durağan blok yeniden ölçülünce %12,0–12,4 çıktı (sınırda; en kötü pencerede camın sol yarısı duruyordu). Camın içine
  birincinin aynası olan üçüncü bir ateş ışığı eklendi (camın bir yarısı hiç ışıksız kalmaz), çerçeve üst bandına ters yönde bir parıltı,
  çarpan levhasının ışığına dikey salınım: bar dışı en kötü 1 sn **%5,7–6,1** (iki koşu).
