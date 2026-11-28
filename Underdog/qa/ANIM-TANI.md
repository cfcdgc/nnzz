# AW17 Underdog — animasyon tanısı (v0.1.0 → v0.2.0, 27 Kasım 2026)

Stake 26 Kasım: **Poor animations** (+ Poor bet UI bar, ayrı belge `BAR-TANI.md`). ORTAK.md ders 2: boşta hareketimiz 3★ referansın
~13 katıydı; sorun miktar değil, kalite ve okunurluk. Bu belge önce v0.1.0'ı denetler (sayılar), sonra ne değiştiğini yazar.

## 1. Denetim yöntemi
- Kitin analitik denetimi (`studio-kit/kits/sahne/kanit/klip-denetim.js`) v0.1.0 paketindeki tanımlarla (`release/v0.1.0/frontend/anim/`) ve
  yeni tanımlarla aynı komutla koşuldu. `enerji` = klipte köşelerin toplam yolu (hücre köşegeni biriminde), `atlama` = tek karede en büyük
  sıçrama (% hücre), `evre` = beklenti/eylem/oturma.
- Gerçek oyun kare şeritleri: yeni `tools/film.js` (adımlı saat, zorlanmış tur, kare başına `Sahne.step`) → `qa/film/<ad>.jpg`.
- 26 Kasım kanıtları: `orkestra/kanit/AW17-klipler.jpg` (15 sembol × 10 kare), `AW17-maskot-durumlar.jpg`.

## 2. v0.1.0 zayıflık listesi (bulunan)
1. **Kazanç klipleri ekranda küçük.** Hikâyeler doğru yazılmıştı (10'un çarpışması, lirin telleri, kesenin sikkeleri) ama genlikler 256 birimlik
   kutuda 2–8 birim: 112 px hücrede **1–3,5 px**. Kare şeridinde 10, Q, K neredeyse kıpırdamıyor. Kazanç enerjisi: L4 **0,319**, L5 0,457,
   L3 0,497, L1 0,567, L2 0,69; yüksekler H1 1,074, H4 1,283. Ölçek vuruşları 1,10–1,15.
2. **Kazanan sembolün arkasında hiçbir şey yok.** Kazanan/kaybeden ayrımı yalnız karartma + kitin varsayılan iz çerçevesi (iki çizgili düz
   yuvarlak dikdörtgen, kitin kendi notu: "gri kutu aşaması, son görsel için kancalar kullanılmalı").
3. **Bütün yollar aynı anda** (`tahta.kazanc([...hepsi])`): 3 yollu bir kazançta 10+ hücre birlikte zıplıyor, hangi yolun ne ödediği okunmuyor.
4. **Köpeğin kemik kapması beklentisiz:** denetimde `grab_snarl`, `grab_chomp`, `grab_snooze` üçü de `beklenti: false`
   (geri çekilme oranı 0,034 / 0,015 / 0). Dönüşte aşma yok, baş dalıştan doğrudan dinlenmeye dönüyor.
5. **Kemik uçuşu düz:** kemik dönmeden, ölçek doğrusal küçülerek ağza kayıyordu; yolda kırıntı yok.
6. **Büyük kazanç kademe geçişleri sahnede sessiz:** BIG → MEGA → EPIC kabuğun kartında sayıyor, sahne yalnız ilk anda bir kez tepki veriyordu.
7. **Boşa giden spin:** köpek yalnız künyesi boşa gidince (`miss`) tepki veriyordu; kemiksiz/kazançsız spinlere hiç.
8. **Künye büyürken** yalnız yay itmesi + kademe atlarsa halka; rakam büyürken künye parlamıyordu.
9. **Boşta parçacık yoğunluğu:** köz 9/sn + kül 7/sn + 3 sis şeridi + 5 ruh ışığı: "titreşen parçacık sisi" riski (ders 2); anlamlı olaylar
   (Snooze'un uyuklayıp irkilmesi, Chomp'un soluması, kuyruk) zaten vardı.
10. Doğru olan, korunan: klip denetimi ihlal 0 (yana kaçış, kök dönmesi, takas, son poz), maskotta katman sırası sabit, uzuvlar yaylı.

## 3. v0.2.0'da yapılan (hepsi üreticilerde: `game/anim/araclar/uret-semboller.js`, `uret-maskot.js`; tanımlar yeniden üretildi)
| Zayıflık | Düzeltme | Ölçü (v0.1.0 → v0.2.0) |
|---|---|---|
| 1 | Her sembolün kendi hikâyesi büyütüldü: 10 iki rakam ±11 birim ayrılıp çarpışır (16 kıvılcım + halka); J 58 birimlik yay zıplaması; Q 1,30'a şişer, delikten ışık patlar; K 30 birim kalkıp sert damga (ezilme 0,80, toz + halka); A 1,30 boy uzar, ışık sütunu; fener alevi 1,75 kat fışkırır, ruh ışığı 170 birim yükselir; lir telleri ±6,5° (yay ±8°) titreşir, notalar 92 birim uçar; kese 0,80'e sıkılıp 12 sikke ~2 kat yükseğe fışkırır; miğfer 44 birim zıplar, sorguç 1,5 kabarır, yeni ısırık izi 1,35; WILD pati yastıkları 1,55 basar, kalkan 1,30 yumruk + halka + sarsıntı; BONUS'ta biftek 96 birim havaya | kazanç enerjisi L1 0,567→0,644 · L2 0,69→0,932 · L3 0,497→0,72 · L4 0,319→0,639 · L5 0,457→0,673 · H4 1,283→2,127 · H3 2,279→2,536 · H2 2,859→5,386 · H1 1,074→1,70 · W 1,76→3,348 · S 1,305→1,58 |
| 2 | Her ödeyen sembolün arkasında kendi renginde **sahne ışığı**: dönen ışınlar + yumuşak hale, sembolün eylem anında açılır (her sembolde ayrı zaman, boy, dönüş yönü/hızı) | 10 sembolde `backRays` + `backGlow` (aux, gövdeye sayılmaz) |
| 3 | **Yollar sırayla:** her yol kendi hücrelerini yakar, diğerleri kararır, sembolleri kendi klibini 1,45 hızla oynar; sonra hepsi birlikte. Turbo, slam ya da 5+ yol: hepsi birlikte. Varsayılan çerçeve izi yerine sembol renginde, makara makara (70 ms) açılan yumuşak ışık izi (`yolIzi`) | `qa/film/ways.jpg` (J → Q → K yolları sırayla) |
| 4 | Kapma klipleri: geri çekilme 5→11 (Snarl), 4→10 (Chomp), 3→7 (Snooze) + ezilme; dönüşte aşma (−8 / −8 / −5) ve iki vuruşta oturma; havlama itişi 6→9 | denetim `beklenti`: grab_snarl false→**true**, grab_chomp false→**true** (Snooze bilerek tembel: geç, yavaş; beklenti oranı 0→0,043) |
| 5 | Kemik yay boyunca ~1,3 tur takla atar (başa doğru), yayın tepesinde %22 şişer, üç noktada kırıntı döker, ağza küçülerek girer | `qa/film/kemik.jpg` |
| 6 | Kabuğun her kademe geçişinde (`#kademe`) sahne: lav daha sert fışkırır, sarsıntı, ruh ışıkları dağılır, kapıdan ışık halkası çıkar, ışınlar parlar; köpek `react_big` / `react_epic` kuyruğa girer | `SO.sayac.kademe` |
| 7 | Yeni `meh` klibi (0,8 sn): Snarl burnundan solur, Chomp dudak yalayıp sonraki makaraya bakar, Snooze'un kapakları düşer; her 3. ölü ana oyun spininde | `SO.sayac.olu` |
| 8 | Künye büyürken hale 0,5 sn şişip (+%70) parlar, kademesine döner; künye salınımı 9°→14° | — |
| 9 | Boşta köz 9→6/sn, kül 7→3/sn (sis değil olaylar: köpeğin kendi döngüsü, numaralar, damla) | hareket ölçüsü `qa/kanit/hareket/` |

Klip denetimi (yeni tanımlar): **ihlal 0** (`game/anim/klip-denetim.txt`); kazanç benzerliği en yüksek 0,78 (BONE2–BONE3, değişmedi),
semboller arası en yüksek 0,73 (H2–H4). Uyarı 3: L3.win komşu hücreye %16, W.win %14, W.stamp %30 taşar (kazanan üst katmanda, bilerek).

## 4. Bilinen sınırlar / doğrulanmayan
- Kazanç şeridi tahtanın ortasında (satır 2–3 arası) duruyor; sırayla yol gösterirken orta üç sütunun ortasını ~2 sn örtüyor (v0.1.0'dan beri böyle; karar: ajan — 3★ oyunlarda tutar tahtanın ortasında gösteriliyor, alt tarafta bar var).
- Köpek artık çerçeve ölçeğinin 0,76'sı (yerleşim kararı, `BAR-TANI.md`): başlar ekranda ~%16 küçük; denetim analitik, gerçek boyutta
  bir kez bakıldı (`orkestra/kanit27/AW17-maskot.jpg`).
- Hakem gözüyle kalite yargısı yapılmadı (hakem ajanı başlatılmadı); gerçek telefon/GPU'da kare hızı ölçülmedi.
