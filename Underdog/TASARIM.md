# HELLFETCH (eski adı UNDERDOG) — tasarım belgesi (AW17, AsteraWorks)

> **1 Aralık 2026 (v0.6.0):** Engine Support "A game with the same title is already live on Stake" dedi (Uppercut Gaming'in
> "Underdog"u). Şef kararıyla oyunun adı **Hellfetch**. Kod klasörü `asteraworks/Underdog`, Studio slug'ı `underdog`, motor globali
> `UnderdogEngine` ve matematik dosyaları aynı kaldı (oyuncu görmez). Aşağıdaki eski bölümlerde geçen "Underdog" tarihçedir; §14.

Durum: K2 karesi üretildi, sahibin sözü bekleniyor (25 Kasım 2026). Yazan: oyun yönetmeni ajanı. Sahibe soru sorulmadı (orkestra kuralı).
**Matematik tamamlandı (25 Kasım 2026, matematik ajanı):** §5'teki bütün sayılar `engine.js` + `math/report.json` + `math/verify.js`
çıktısından yazıldı (`verify`: "All checks passed."); açık sorular ölçülerek karara bağlandı (§1'in sonundaki satırlar, ölçüm dosyası
`math/olcum.json`). Bu belgenin geri kalanında **ölçülmemiş her sayı hâlâ "taslak"tır** (animasyon süreleri, ses, görsel).

---

## 1. Kararlar tablosu

| Karar | Değer | Kim |
|---|---|---|
| Çalışma adı | **Underdog** (korundu; dizinde aynı adlı oyun yok, §2) | şef (yönetmen kontrol etti) |
| Tek fikir | Tahta yeraltı kapısıdır; üç başlı bekçi köpeği kapının arkasından üst kirişe abanır, düşen kemiği kapan başın künyesi büyür | şef |
| Marka / stil | AW, dolgun hacimli stilize boyama, karanlık-epik ama mizahlı | şef |
| Mekanik ailesi | Yol (ways) | şef |
| Izgara | **5 makara × 4 satır, 1.024 yol** (soldan sağa, 3+ bitişik makara) | şef önerdi, yönetmen onayladı (gerekçe §5.1) |
| Tahta = kapı | Tahta çerçevesi yeraltı kapısının bazalt/dövme demir söve ve lentosudur; köpek lentoya abanır | yönetmen (maskot bütünleşikliği; "kapıyı bekleyen" fikri tek bakışta okunur) |
| Tahta ölçüsü (16:9) | genişlik %48, yükseklik %64,5 (y %19,5–84); üstteki %19,5 köpek başlarına ayrıldı. Tahta + başlar tek blok: y %0–84. K2'den sonra güncellendi (ilk taslak %70 / başlar %14 idi; başlar o boyda ezik kalıyor) | yönetmen (GORSEL-KURALLAR "yükseklik %72–80, üst kenar %5–12" ölçüsünden sapma; gerekçe §3.1; **sahibin gözüyle onay şart**) |
| Kemik sembolü | Yalnız 2-3-4. makaralara düşer, ödemez; baş kapar, künye büyür, **boşalan hücre WILD olur** | yönetmen (kemik her zaman işe yarar; boş hücre sorunu yok) |
| Çarpanın uygulanışı | Ana oyun, One Big Bite, Dinner Bell, Feeding Frenzy: geçilen künyeler **TOPLANIR**. Yalnız Off the Leash'te **ÇARPILIR** | karar: matematik ajanı (ölçüm: `math/olcum.json`. Ana oyun spini, TOPLAM: kazancın %51'i künyeden, ×250+ çarpanlı kazanç 6.711 spinde bir, ≥ 100× 3.012 spinde bir. ÇARPIM + küçük kemik (+1/+2/+3): görülen en büyük çarpan ×36, ×50+ hiç yok, ≥ 100× 43.478 spinde bir, spin ödemesi 0,57× → 0,40× (aynı RTP için ödeme tablosu ~%40 büyümeli: "düşük tablo, yüksek çarpan" kuralına ters). ÇARPIM + aynı kemikler: Dinner Bell ortalaması 96× → 729×, P(≥ 10.000×) %2,52: kuyruk denetlenemiyor. Off the Leash: çarpım 1.996×, aynı kemikler toplanırsa 182×: gizli bonusu en güçlü yapan çarpım) |
| Ana oyunda künye | Her spinde sıfırlanır | yönetmen |
| Bonusta künye | Sıfırlanmaz | şef |
| Üç kişilik | Sol **Snarl** (huysuz), orta **Chomp** (obur), sağ **Snooze** (uykucu) | yönetmen |
| Düşük semboller | 10 · J · Q · K · A (mineli dolgun harf, dövme demir kenar) | yönetmen |
| Yüksek semboller | 4 adet: miğfer · kese · lir · ruh feneri | yönetmen (5 yerine 4: 12 sembolde ton çakışması yok, §4) |
| WILD / BONUS | WILD = lav pati izli demir kalkan rozet; BONUS = biftek dolu altın mama kabı (üç kap = üç başa yemek) | yönetmen |
| Mod seti | AW bonus düzeni birebir: Ante 3× · tek spin 100× · normal 100× · süper 300× · Mystery 300× · gizli satılmaz | şef (ORTAK.md) |
| RTP hedefi | Her modda %96,15–96,30 | şef |
| Maks. kazanç | 10.000× | şef |
| Künye rakamları K2'de | Künyelerde "x3 / x10 / x2" rakamları var (kelime değil; mekanik göstergesi) | yönetmen (görev "yazı yalnız oyun adı ve WILD/BONUS" diyor; A K Q J 10 gibi rakam da sembolün parçası sayıldı) |
| Görsel üretim | K2 sonrası en çok 11 sayfa + 1 yedek, ≤ 2,10 $ | yönetmen (§8) |
| Yol sayısı | 5×4, **1.024 yol** korundu; yalnız en uzun dizi öder | karar: matematik ajanı (ölçüm: isabet %52,8 (1,89 spinde bir), çarpansız yol ödemesi bahsin 0,28 katı; her kazanç en az iki başın altından geçiyor) |
| Ödeme tablosu | Taslak **aynen** korundu (0,05 adım; §5.2) | karar: matematik ajanı (ölçüm: tablo tek başına RTP'nin ~%28'i; ≥ 100× kazançların %98'i künyeden geliyor, daha düşük tabloya gerek yok) |
| Sembol ağırlıkları, WILD | hücre başına 18·17·16·15·13 (10–A) · 10·9·7·5 (fener–miğfer); WILD %1 (2–5. makara), kendi ödemesi yok | karar: matematik ajanı (ölçüm: dört ağırlık seti tarandı, `math/sweep.js`; seçilen set çarpansız 0,24–0,28×, isabet %50–53) |
| Yalnız WILD'den oluşan yol | En değerli sembol (**miğfer**) olarak öder; yalnız Feeding Frenzy'de olabilir (1. makarada WILD yalnız orada) | karar: matematik ajanı (kural boşluğu kapatıldı: 1. makara WILD olunca "hangi sembol" sorusu tek cümleyle çözüldü; ölçüm: Feeding Frenzy bonuslarının %4'ünde görülüyor, örnek turlar `ornek-turlar.json` `allWildWay`) |
| Ana oyun kemiği | 2–4. makaranın her birinde %3,3 olasılık; %92 tek, %8 çift kemik; değerler §5.3 | karar: matematik ajanı (ölçüm: kemikli spin 10,5 spinde bir, kemikli spinlerin %74'ü kazanıyor, ×250+ kemik 5.276 spinde bir görülüyor) |
| Ana oyunda tek çarpan | Ana oyunda bir spinin bütün kazançları aynı çarpanı alır | karar: matematik ajanı (ölçüm: 200.000 spinde farklı çarpanlı iki kazanç 0 kez; 4. makaradaki kemik WILD olduğu için 3'lü dizi kendiliğinden 4'lüye uzuyor. Bonuslarda künye kalıcı olduğundan iki çarpan olabilir) |
| BONUS sıklığı | Makara başına %7,5 → bonus 266 spinde bir (Dinner Bell 277'de, Feeding Frenzy 6.834'te, Off the Leash 421.399'da bir) | karar: matematik ajanı (ölçüm: bonusların ana oyun RTP'sindeki payı ~%39) |
| Dog Whistle (Ante 3×) | BONUS olasılığı makara başına %13,6 → bonus 49 spinde bir (**5,4 kat sık**) | karar: matematik ajanı (ölçüm: RTP %96,22; 5–7 kat hedefinin içinde) |
| One Big Bite (100×) | Tek spin; 2–4. makaranın her birinde 1 (%83,5) · 2 (%11,8) · 3 (%3,4) · 4 (%1,3) kemik; kendi kemik tablosu (§5.3) | karar: matematik ajanı (ölçüm: hiç ödemeyen alım **%0**, en küçük ödeme 2,40×, ortanca ~43×, ≥ 100× 4,6 alımda bir, maks. kazanç 10.000 alımda bir, tek spinde doğal) |
| Dinner Bell (100×) | 8 bedava spin; kemik olasılığı makara başına %19,2; 3+ BONUS = +4 spin (en çok 24) | karar: matematik ajanı (ölçüm: ortalama 95,9×, ortanca ~35×, ×250+ çarpanlı kazanç 40 bonusta bir, maks. kazanç 18.987'de bir) |
| Feeding Frenzy (300×) | 8 bedava spin; künyeler ×2'den başlar; kemik beş makarada, makara başına %19 | karar: matematik ajanı (ölçüm: ortalama 288,4×, ortanca ~134×, maks. kazanç 1.852'de bir) |
| Off the Leash (gizli) | 10 bedava spin; künyeler ×2'den başlar ve çarpılır; her spinde 2–4. makaranın her birine %46,5 olasılıkla **tek** kemik: +1 (%88) · +2 (%10) · +3 (%2) | karar: matematik ajanı (ölçüm: ortalama ~2.000×, ortanca ~1.445×, P(≥ 5.000×) %6,9, maks. kazanç ~%0,95. Tek kemik + küçük adım kuyruğu daralttı: önceki ayarda (%40, +1/+2/+3 %80/16/4, çift kemik olabilir) aynı ortalamada ortanca 1.317×, P(≥ 5.000×) %8,4, maks. kazanç %1,56 idi; 60.000 bonusluk ön ölçüm) |
| Mystery Bone payları | **%25 boş · %33 Dinner Bell · %34 Feeding Frenzy · %8 Off the Leash**, yayın ağırlıklarında birebir | karar: matematik ajanı (ölçüm: bu paylarla doğal RTP %95,9, eğme 0,005; P(≥ 5.000×) %0,685, P(≥ 10.000×) %0,097) |
| Fiyatlar | 3× · 100× · 100× · 300× · 300× (taslakla aynı) | karar: matematik ajanı (ölçüm: her modun doğal RTP'si hedefin ±%1,7 içinde, eğme en çok 0,008) |
| Büyük kazanç eşikleri | BIG 20× · MEGA 50× · EPIC 100× · MAX 500× korundu | karar: matematik ajanı (ölçüm, ana oyun: 195 / 434 / 858 / 6.095 turda bir) |
| Satın alınan bonusun açılışı | Önce 3 / 4 BONUS gösteren **sıradan** bir spin (ödeyebilir, kemik düşebilir), sonra bonus | karar: matematik ajanı (doğal tetiklemeyle birebir aynı dağılım; ayrı "açılış" kuralı yok) |
| RTP | Altı modun altısı **%96,22**; modlar arası fark 0,00 | karar: matematik ajanı (ölçüm: `report.json`, `verify.js` tam sayı hesabı) |

---

## 2. Ad ve tek cümlelik fikir

**Ad: UNDERDOG.** "Underworld" + "dog" kelime oyunu; aynı zamanda "favori olmayan, sürpriz yapan" anlamı slot oyuncusuna tanıdık.
Yasak kalıp yok ("Gates of", "Bonanza", "Megaways", "Xways", "&" yok).

Dizin kontrolü (`orkestra/stake-adlar.txt`, 9.173 satır, `grep -i`, 25 Kasım 2026):

```
== underdog: 1
PIXEL PLUNDER | pixel-plunder | Underdogs Gaming        <- oyun adı değil, takım adı
== "under dog": 1
Thunder Dog | thunder-dog | ROOFTOP GAMING              <- "Thunder Dog"; farklı kelime
== cerber: 2
Wrath of Cerberus | wrath-of-cerberus | Harmonica
Gates of Cerberus | gates-of-cerberus | Greenery Gaming
== kerber / hellhound / hell hound / three head / guard dog / watchdog / bad dog: 0
== hound: 3   Warhound · Brass Hounds · Hot Rod Hound
== good boy: 1   Good Boy | good-boy | No Internet
== ^under...: Underworld (Titan) · Underworld Unboxing · Underworld Inferno · Underboss · Underlord · UNDER CHARGE ·
              Under The Sea · Under Investigation · Underwater Treasures · Underwater Love
```

Sonuç: **"Underdog" adında oyun yok.** En yakınlar: "Thunder Dog" (tek harf farkı gibi okunur ama ayrı kelime ve tema),
"Underboss", "Underlord". Aynı adlı bir **takım** var ("Underdogs Gaming"); oyun adı çakışması değil ama Studio'da soru
çıkarsa yedek adlar: **"Three Heads Hungry"**, **"Heel, Hades"** (ikisi için de dizinde eşleşme yok: `three head` 0, `heel` yalnız
"Wheel"/"Angel Heel"). Tema olarak Kerberos dizinde 2 oyunda var; biz adı ve mitolojik adı kullanmıyoruz, köpek karikatür.

OYUNLAR.md tekrar kontrolü: maskot türü + ortam (üç başlı köpek + yeraltı kapısı) yok. AW'nin son 3 oyununun çekirdek mekaniği
(Undertaker's Toll: Hat; Badger Express ve Boogie Bolt: HYÖ-T) Yol değil. En yakın oyunlarımız: **Thunder Fleece** (Yol 6×5,
tut-ve-çevir; bizde 5×4, tut yok, künye çarpanı) ve **Ishtar's Gate** (Buns, 5×5 yol + tumble + kapı bekçisi; bizde tumble yok,
bekçi büst değil tahtaya abanan köpek, palet lav/çivit). Tema ailesi "yeraltı miti / köpek" ilk kez; Undertaker's Toll ile
"ölüm" komşuluğu var (risk §9).

**Tek cümle:** *Tahta yeraltının kapısıdır ve kapının üstünden sarkan üç başlı dev köpek, makarasına düşen kemiği kapar;
her kemik o başın tasma künyesindeki çarpanı büyütür.*

---

## 3. Ekran kompozisyonu

Koordinatlar ekranın yüzdesi, köşe sol üst. x = soldan, y = üstten.

### 3.1 Yatay 16:9 (tasarım sahnesi 1280×720)

| Öğe | x | y | Not |
|---|---|---|---|
| Tahta (çerçeve dahil) | %26–74 (**%48**) | %19,5–84 (**%64,5**) | yatay merkez %50 |
| Lento (üst kiriş, "künye kirişi") | %26–74 | %19,5–25 (%5,5 = 40 px) | bazalt + dövme demir; üç künye buna yaslanır |
| Yan ve alt çerçeve | — | — | yan %2 genişlik (26 px), alt %1,5 yükseklik; ince lav dikişi |
| Makara alanı | %28,1–71,9 | %25–82,5 | 5 × 4 hücre, **hücre 112 × 103 px**; zemin düz #14101A; yalnız 4 ince ayırıcı |
| Köpek: üç baş | sol %29–45, orta %42–58, sağ %55–71 | %0,5–22 | çeneler lentoya dayanır; baş ≈ 185 × 145 px, orta baş ≈ 200 × 155 px ve önde; başlar omuz omuza, hafif üst üste |
| Köpek: omuz kütlesi | %28–72 | %0–19,5 | başların arkasında tek koyu kütle (gövde tek parça) |
| Köpek: ön patiler | sol %25–33,5, sağ %66,5–75 | %15–26 | lentonun iki köşesinde, 1. ve 5. makaranın üstünde; tırnaklar lentodan sarkar |
| Köpek: kuyruk | %74–80 | %42–66 | tahtanın sağ kenarının arkasından çıkar, sallanır (K2'de yok; oyunda eklenecek) |
| Künyeler (mekanik göstergesi) | merkez %41,2 · %50 · %58,8 | %18,2–25,4 | pirinç disk ≈ 52 px (kademe büyüdükçe 84 px'e kadar, yukarı doğru büyür); 2-3-4. makaraların tam üstünde, her an görünür; üst sıra sembolünü örtmez |
| Logo | %2–20 (**%18**) | %3–24 | boyanmış; tahtanın sol üst köşesine ve sol patiye değebilir |
| Kazanç çarpan şeridi | %36–64 | %84–87 | yalnız kazançta: "0,40 × (×10 + ×25) = ×35" (boyanmış rakam); bar bölgesinin hemen üstü |
| Bar bölgesi | %19–81 | %87–100 (alt **%13**) | AW kit barı; tahtanın alt kenarına hafifçe biner; **sahne barın altında devam eder** |
| Sol sahne | %0–26 | %24–100 | lav ışıklı mağara; sol altta (x %1–19, y %50–75) kemik dolu dev bronz mama kabı (yumuşak, küçük) |
| Sağ sahne | %74–100 | %0–100 | kapı direği, tasmalardan dirseğe uzanan zincir, uzakta ruh ışıkları |

Kural sapması ve gerekçe (karar: yönetmen): GORSEL-KURALLAR tahta yüksekliği için %72–80, üst kenar için %5–12 diyor; o ölçü
5 satırlı tahtalardan alındı. Burada üst %19,5, mekanik göstergesi olan **başlara ve künyelere** ayrıldı; tahta + başlar tek blok
olarak y %0–84'ü (ekranın %84'ü) doldurur. Hücre 112 × 103 px, yani referansın 100–105 px'lik hücresiyle aynı boy: sembol
küçülmüyor, beşinci satırın yerini köpek alıyor. Atılan karelerdeki kusur (tahta %55, altta siyah şerit, maskot yanda) burada yok.
İlk taslakta başlara %14 ayrılmıştı; K2 üretimi başların o yükseklikte ezik ve kişiliksiz kalacağını gösterdi (model başları
ekranın ~%25'i kadar çizdi), pay %19,5'e çıkarıldı.

**K2 karesiyle fark (dürüst not):** görsel modeli yerleşim yüzdelerine uymadı. K2 karesinde makara alanı x %21–79,5 (genişlik
%58), y %31–84 (yükseklik %53), hücre ≈ 149 × 96 px (yatık), başlar ekranın üst %25'i (ölçüm: `art/gen/measure.py`).
Oyunda tahta bu tablodaki gibi daha dar ve kare hücreli kurulur (semboller yan yana neredeyse değsin diye); köpek tahta
genişliğine göre ölçeklenir. K2'deki geniş hücre aralığı oyunda olmayacak.

Başlar dinlenirken hiçbir sembolü örtmez (çene en çok lentonun alt kenarına iner). Yalnız kemik kapma anında baş kendi makarasına
uzanır (≤ 600 ms), o an makara zaten durmuştur ve kazanç henüz gösterilmemiştir.

### 3.2 Dikey 9:16 (tasarım sahnesi 720×1280)

| Öğe | x | y | Not |
|---|---|---|---|
| Logo | %25–75 (%50) | %2–10 | ortada, tek satır ya da iki satır |
| Köpek: omuz + göğüs | %8–92 | %11–34 | dikeyde köpek çok daha büyük; omuzlar ve boyunlar tam görünür |
| Köpek: üç baş | sol %14–40, orta %36–64, sağ %60–86 | %19–37 | baş ≈ 190 × 165 px |
| Ön patiler | sol %3–22, sağ %78–97 | %31–40 | |
| Tahta (çerçeve dahil) | %3–97 (%94) | %35–81,5 (%46,5) | lento y %35–39; makara alanı y %39–80,5; **hücre 131 × 131 px** |
| Künyeler | merkez %31,5 · %50 · %68,5 | %35,5–40 | ≈ 62 px |
| Kazanç çarpan şeridi | %15–85 | %81,5–86 | |
| Bar bölgesi | %0–100 | %87–100 | kit barının dikey düzeni; sahne altında devam eder |
| Kuyruk | %88–100 | %50–66 | tahtanın sağ kenarı arkasından |
| Sahne | tam ekran | — | üstte lav şelalesi ve mağara tavanı, altta lav çatlaklı zemin |

Popout / küçük boyutlar (400×225, 640×360): yatay düzenin aynısı ölçeklenir; künye rakamı en az 14 px kalacak şekilde künye
disk çapı sahne ölçeğinden bağımsız alt sınırla çizilir (karar: yönetmen).

### 3.3 Okuma sırası (göz)
1) üç baş ve parlayan künyeler → 2) tahta (koyu zemin, doygun semboller) → 3) logo → 4) arka plan. Arka plan tahtadan
parlak (+), doygunluğu ~%80, ayrıntısı ~yarısı (3★ kitabı A1 ölçüsü); en parlak bölge lav şelalesi köpeğin **arkasında**,
böylece koyu çivit başların silueti net çıkar.

---

## 4. Semboller

12 sembol. Hepsi tek nesne, hücrenin ~%88–90'ı, sol üstten ışık, 60 px'te okunur. Her birinin **ana tonu ayrı**
(12 ton + nötrler; yakın çiftler değerle ayrılır: açık lila K / koyu mor kese, sarı-yeşil J / mavi-yeşil lir, turkuaz A / kobalt fener).

| id | Nesne | Ana renk (hex) | Siluet | Kademe |
|---|---|---|---|---|
| `L1` | **10** — dolgun mineli rakam, dövme demir kenar, perçin | bakır `#C9793A` | iki karakter, geniş blok | düşük 1 |
| `L2` | **J** | limon yeşili `#B4DC2C` | kancalı dikey | düşük 2 |
| `L3` | **Q** | sıcak pembe `#F0468F` | halka + kuyruk | düşük 3 |
| `L4` | **K** | açık lila `#B79CFF` | üç kollu köşeli | düşük 4 |
| `L5` | **A** | turkuaz `#25D0C0` | üçgen | düşük 5 |
| `H4` | **Ruh feneri** — siyah demir kafes, içinde iri kobalt alev | kobalt `#2F6BFF` | dikey kafes + üstte halka | yüksek 4 |
| `H3` | **Lir** — yeşim gövde, kıvrık boynuz kollar, parlak teller (Orpheus'un köpeği uyutan liri) | zümrüt `#17A05A` | U biçimi + üst çubuk | yüksek 3 |
| `H2` | **Kayıkçı kesesi** — tombul mor kadife kese, ağzından altın sikkeler taşar | koyu mor `#6A2FC9` | armut/kese | yüksek 2 |
| `H1` | **Isırılmış kahraman miğferi** — parlak çelik, yüksek kızıl sorguç, yanak siperinde diş izi | kızıl `#C9182B` (+ çelik) | miğfer + ibik | yüksek 1 (en değerli) |
| `W` | **WILD** — siyah demir kalkan rozet, parlayan lav pati izi, üstünde WILD | lav turuncusu `#FF7A1A` (siyah zemin) | kalkan | wild (2–5. makara; kemikten de doğar) |
| `S` | **BONUS** — biftek yığılı parlak altın mama kabı, önünde BONUS kurdelesi | altın `#FFC928` | yayvan kap + tepe | scatter (1–5. makara) |
| `B` | **KEMİK** — şişman fildişi karikatür kemik, çapraz durur; değeri üstünde boyanmış rakam | fildişi `#F3EAD3` | çapraz kemik | özel (yalnız 2–4. makara) |

Kemiğin dört görsel kademesi (çarpan büyüdükçe görsel büyür; aynı siluet, tek sembol kimliği):
düz fildişi (×2–×5) · etli/iri kemik, gümüş parıltı (×10–×25) · altın kaplama kemik (×50–×100) · alevli dev altın kemik (×250–×500).

Değer farkı gözle: düşükler tek malzeme (mine + demir), düz yüz; yüksekler çok malzemeli nesne (çelik + at kılı, kadife + altın,
yeşim + tel, demir + alev); özel üçlü (WILD, BONUS, KEMİK) yazılı/ışıklı ve tahtanın en parlak öğeleri.
Künye diskleri pirinç; BONUS altınından ayrı dursun diye daha koyu, mat pirinç `#B8862B` + beyaz rakam.

---

## 5. Kurallar (ölçüldü; matematik ajanı, 25 Kasım 2026)

Tek kural kaynağı `engine.js` (kökte ve `game/engine.js`, bayt bayt aynı). Aşağıdaki her sayı `engine.js`'teki `T` bloğundan
ya da `math/report.json` / `math/verify.js` çıktısından alındı; "ön ölçüm" yazanlar ayar sırasındaki doğal (eğmesiz) motor
ölçümleridir (`math/olcum.json`). Olay biçimi `math/EVENTS.md`, örnek tur kimlikleri `math/ornek-turlar.json`.

### 5.1 Izgara ve ödeme
- **5 makara × 4 satır, 1.024 yol.** Soldan sağa, 1. makaradan başlayan 3+ bitişik makarada aynı sembol. Yol sayısı = her
  makaradaki eşleşen sembol (ve WILD) adetlerinin çarpımı; bir sembolün yalnız **en uzun** dizisi öder. Tumble yok.
- Neden 5×4: (a) köpek tahtanın üstünü kullanıyor; hücre referans boyunda kalıyor; (b) her kazanç en az 2. ve 3. makaradan
  geçer, yani **her kazanç en az iki başın altından geçer**; (c) 1.024 yol küçük ve sık taban kazancı verir: isabet
  **%52,8** (1,89 spinde bir); spinlerin yarısı 0,05× ya da altında, %90'ı 1× ya da altında öder (ön ölçüm).
- WILD: 2–5. makaralarda (hücre başına %1), KEMİK ve BONUS dışında her sembolün yerine geçer; kendi ödemesi yok.
  **Yalnız WILD'lerden oluşan yol en değerli sembol (miğfer) olarak öder**; bu yalnız Feeding Frenzy'de olabilir (1. makarada
  WILD yalnız orada var; ön ölçüm: Feeding Frenzy bonuslarının %4'ünde görülür).
- BONUS (scatter): her makarada en çok 1; makara başına olasılık %7,5. 3 / 4 / 5 adet = Dinner Bell / Feeding Frenzy /
  Off the Leash. Ana oyunda bonus 266 spinde bir: 277'de bir Dinner Bell, 6.834'te bir Feeding Frenzy, 421.399'da bir
  Off the Leash (binom dağılımının kesin değerleri; yayın ağırlıklarında birebir, `verify.js` denetler).
- Sembol ağırlıkları (hücre başına): 10 18 · J 17 · Q 16 · K 15 · A 13 · fener 10 · lir 9 · kese 7 · miğfer 5.

### 5.2 Ödeme tablosu (bahsin katı, **yol başına**; taslak aynen korundu)
| Sembol | 3 | 4 | 5 |
|---|---:|---:|---:|
| 10 | 0,05 | 0,10 | 0,25 |
| J | 0,05 | 0,10 | 0,25 |
| Q | 0,05 | 0,15 | 0,30 |
| K | 0,10 | 0,15 | 0,40 |
| A | 0,10 | 0,20 | 0,50 |
| Ruh feneri | 0,15 | 0,30 | 0,75 |
| Lir | 0,20 | 0,40 | 1,00 |
| Kese | 0,25 | 0,60 | 1,50 |
| Miğfer | 0,40 | 1,00 | 2,50 |

Bilerek düşük: çarpansız yol ödemesi bahsin 0,28 katı (RTP'nin ~%29'u). Ana oyunda 100× ve üstü turlarda kazancın **%98'i
künyeden** gelir (`report.json` `bigWins.multShareOfWin`); bu turların %54'ünde ×50 ya da daha büyük çarpan vardır.
Adım 0,05: 0,10 bahiste 0,005'lik kazançlar olur, kuruş altı tutarlar **tam** gösterilir (örnek: 1,45× tur = 0,145).

### 5.3 Çarpan mekaniği: üç baş, üç künye
- 2., 3. ve 4. makaranın üstünde birer baş (Snarl, Chomp, Snooze); her başın tasmasında bir **künye**. Künye boşken pati izi
  gösterir (çarpan yok).
- **KEMİK** yalnız 2–4. makaralara düşer, ödemez. Makara durunca o makaranın başı kemiği kapar:
  künye = künye + kemiğin üstündeki sayı. **Kemiğin hücresi WILD olur.**
- **Kazancın çarpanı: geçilen künyeler TOPLANIR.** 3'lü kazanç Snarl ve Chomp'un (2. ve 3. makara), 4'lü ve 5'li kazanç üç
  başın künyesinden geçer. Geçilen künyelerin hiçbiri dolu değilse ×1. (Yalnız Off the Leash'te çarpılır, §5.4.)
  Neden toplam: §1 kararlar tablosu, "Çarpanın uygulanışı" satırı (ölçüm `math/olcum.json`).
- **Ana oyunda** künyeler her spinin başında boşalır; künye yalnız o spinin kazancını çarpar. Ana oyunda bir spinin bütün
  kazançları aynı çarpanı alır (4. makaradaki kemik WILD olduğundan 3'lü dizi 4'lüye uzar). **Bonuslarda sıfırlanmaz**;
  bonuslarda aynı spinde 3'lüler ve 4/5'liler iki ayrı çarpan alabilir (kazanç şeridi iki satır gösterir).
- Kemik, BONUS ve WILD kazanan ve kaybeden spinlere **aynı olasılıkla** düşer (tahta kazançtan bağımsız çekilir).
- Ana oyun kemiği: 2–4. makaranın her birinde %3,3 olasılık (%92 tek, %8 çift kemik). Kemikli spin 10,5 spinde bir;
  kemikli spinlerin **%74'ü kazanır**. ×250 ya da ×500 kemik 5.276 spinde bir görülür.

Kemiğin üstündeki sayının olasılıkları (%):

| Durum | ×2 | ×3 | ×5 | ×10 | ×25 | ×50 | ×100 | ×250 | ×500 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Ana oyun (ve açılış spinleri, Mystery "boş") | 56 | 25 | 11 | 5 | 1,8 | 0,7 | 0,3 | 0,13 | 0,07 |
| One Big Bite | 62 | 24 | 9 | 3,5 | 0,9 | 0,3 | 0,15 | 0,09 | 0,06 |
| Dinner Bell, Feeding Frenzy | 55 | 25 | 11 | 5 | 2 | 1 | 0,5 | 0,3 | 0,2 |

Off the Leash kemikleri: +1 %88 · +2 %10 · +3 %2.
Görsel kademeler (§4): düz fildişi ×2–×5 · etli ×10–×25 · altın ×50–×100 · alevli dev ×250–×500.

### 5.4 Modlar, fiyatlar ve ölçülen sonuçlar (AW bonus düzeni, menü sırası)

| Kart (mod adı) | Fiyat | RTP | İsabet | Maks. kazanç (10.000×) | P(≥ 5.000×) | P(≥ 10.000×) |
|---|---:|---:|---:|---:|---:|---:|
| Ana oyun (`base`) | 1× | %96,22 | %52,81 (1,89'da bir) | 4.847.316 turda bir | %0,0002 | %0,00002 |
| **Dog Whistle** (`ante`) | 3× | %96,22 | %52,54 (1,90'da bir) | 427.976 turda bir | %0,0016 | %0,0002 |
| **One Big Bite** (`bite`) | 100× | %96,22 | **%100** | 10.000 alımda bir | %0,058 | %0,010 |
| **Dinner Bell** (`dinner`) | 100× | %96,22 | %99,99 | 18.987 alımda bir | %0,047 | %0,005 |
| **Feeding Frenzy** (`frenzy`) | 300× | %96,22 | %99,99 | 1.852 alımda bir | %0,337 | %0,054 |
| **Mystery Bone** (`mystery`) | 300× | %96,22 | %88,66 | 1.026 alımda bir | %0,685 | %0,097 |
| **Off the Leash** (gizli) | satılmaz | — | — | bonusların ~%0,95'i | — | — |

Kaynak: `math/report.json` (yayın tablolarının tam sayı ağırlıklarından). Modlar arası RTP farkı 0,00. Maks. kazanç her
modda yalnız doğal turlarla; kurgulanmış tur yok. RTP, modun doğal değerine küçük bir üstel eğmeyle oturtuldu (|λ| en çok 0,008).

- **Dog Whistle** (Ante, aç/kapa, kalıcı): BONUS olasılığı makara başına %7,5 → %13,6. Bonus 49 spinde bir (ana oyunda
  266'da bir): **5,4 kat sık**. Başka hiçbir şey değişmez.
- **One Big Bite** (aç/kapa, kalıcı): tek spin, BONUS sembolü yok. 2., 3. ve 4. makaranın **her birine** en az bir kemik düşer
  (1 kemik %83,5 · 2 kemik %11,8 · 3 kemik %3,4 · 4 kemik %1,3): üç baş da kapar, üç makarada da WILD olur, bu yüzden
  1. makaradaki her sembol en az 4'lü kazanır. **Hiç ödemeyen alım %0**; en küçük ödeme 2,40× (yayın tablosundaki en küçük
  değer). Ön ölçüm: ortanca ~43×, alımların %80'i 15–182× arası, ≥ 100× 4,6 alımda bir, ≥ 1.000× 122 alımda bir.
  10.000× **tek spinde doğal**: makarası kemikle dolan başlar hem künyeyi büyütür hem yol sayısını katlar.
- **Dinner Bell** (alım ya da 3 BONUS): 8 bedava spin. Künyeler boş başlar ve bonus boyunca **sıfırlanmaz**; her baş kendi
  kemiğini biriktirir. Kemik: 2–4. makaranın her birinde %19,2 (%90 tek, %10 çift). Bedava spinde 3+ BONUS: **+4 spin**
  (en çok 24 spin). Ortalama 95,9× (ön ölçüm: ortanca ~35×, %10'u 6×'in altında, %10'u 180×'in üstünde); bonus sonunda
  künyelerin toplamı ortalama ×32; ×250+ çarpanla ödenen kazanç 40 bonusta bir.
- **Feeding Frenzy** (alım ya da 4 BONUS): 8 bedava spin. **Kural farkı: kemik beş makaranın hepsine düşer** (makara başına
  %19). 1. makaradaki kemiği sol pati Snarl'a, 5. makaradakini sağ pati Snooze'a iter; o hücreler de WILD olur
  (1. makarada WILD yalnız bu bonusta). Künyeler **×2'den** başlar (ilk kazanç en az ×4 / ×6). +4 spin kuralı aynı.
  Ortalama 288,4× (ön ölçüm: ortanca ~134×); bonus sonunda künyelerin toplamı ortalama ×58; bonusların %97'sinde en az
  bir pati tokadı olur.
- **Mystery Bone** (aç/kapa, kalıcı): sonuç **%25 boş · %33 Dinner Bell · %34 Feeding Frenzy · %8 Off the Leash**
  (yayın ağırlıklarında birebir; `verify.js` denetler). **v0.3.0'dan beri kart yok (§12):** sonuç satın alma spininin
  BONUS sayısıyla görülür (3 Dinner Bell · 4 Feeding Frenzy · 5 Off the Leash). Boş = bonussuz tek sıradan spin; BONUS sayısı
  ana oyundaki doğal 0–2 dağılımından (önce hep 0'dı). Sonuç başına ortalama: §12.
- **Off the Leash** (gizli; yalnız 5 BONUS ya da Mystery; menüde hiç görünmez): 10 bedava spin. **Kural farkı: künyeler
  birbirini ÇARPAR.** Künyeler ×2'den başlar (ilk kazanç en az ×4, 4/5'lide ×8), sıfırlanmaz. Her spinde 2–4. makaranın
  her birine %46,5 olasılıkla **tek** kemik düşer; kemikler küçüktür: +1 / +2 / +3. +4 spin kuralı aynı. Ortalama ~2.000×
  (ön ölçüm: ortanca ~1.445×, %10'u 420×'in altında, P(≥ 5.000×) %6,9, maks. kazanç ~%0,95; 200.000 bonus); bonus sonunda künyeler
  ortalama ×7 × ×7 × ×7 dolayında. En güçlü bonus: aynı kemikler toplansaydı ortalama 182× olurdu.

Satın alınan Dinner Bell / Feeding Frenzy ve Mystery'nin bonuslu sonuçları, 3 / 4 / 5 BONUS gösteren **sıradan bir açılış
spiniyle** başlar (ödeyebilir, kemik düşebilir); dağılım doğal tetiklemeyle aynıdır. One Big Bite'ta açılış spini yoktur.

Üç bonusun kural farkı tek satırda: **Dinner Bell** = her baş kendi künyesini biriktirir, toplanır · **Feeding Frenzy** = patiler
de oyunda, beş makaradan kemik, 1. makarada WILD, künyeler ×2'den · **Off the Leash** = künyeler çarpılır.
Her bonusun kendi açılış resmi ve ışığı var (§6b).

Aç/kapa kartlar (Ante, One Big Bite, Mystery) ilk onaydan sonra kapatılana kadar açık kalır; kapatma tek dokunuş.
"Geç" bonusu oynatmadan toplam ekranına gider. Slam stop var.

### 5.5 Maks. kazanç ve risk
**10.000×**, her modda yalnız doğal turla (sıklıklar §5.4 tablosunda; ana oyunda 4,85 milyonda bir, 10 milyonda bir
sınırından sık). Kazanç 10.000×'e ulaşan spin tavana kadar ödenir ve tur orada biter.
Yerel risk kontrolleri (`report.json` `checks`, hepsi `true`): P(≥ 5.000×) en çok %0,685 (Mystery; sıkı sınır %1),
P(≥ 10.000×) en çok %0,097 (Mystery; hedef %0,2), ETL > 40× en çok 0,61 (sınır 0,8), CVaR %1 / fiyat en çok 75 (sınır 700).
Bu formüller yereldeki taklittir; Studio'nun kendi risk hesabı ayrıca görülmeli.

### 5.6 "Küçük taban × büyük çarpan" ekranda nasıl görünür
- Kazanç şeridi (tahtanın altı) her zaman üç parçayı gösterir: **taban kazancı** · **künyelerin toplanması** · **sonuç**.
  Örnek: `0,40  ×  ( ×10 + ×25 + ×250 )  =  ×285  →  114,00`. Künyeler başlardan şeride **uçarak** gelir, rakamlar boyanmış.
  Olayda karşılığı: `win.parts[] = { heads, mult, base, win }` (ana oyunda tek satır, bonusta en çok iki).
  Off the Leash'te şerit çarpım gösterir: `0,60 × ( ×5 × ×7 × ×6 ) = ×210`.
- Künye büyüdükçe diski de büyür (4 kademe: 52 → 60 → 70 → 84 px; renk mat pirinç → parlak altın → kızgın altın → beyaz-sıcak),
  başın gözü ve tasmanın dikenleri aynı kademede parlar. Kademe eşiği önerisi (künye değeri): < 10 · 10–49 · 50–249 · ≥ 250
  (Off the Leash'te künyeler küçük sayılardır: < 4 · 4–6 · 7–9 · ≥ 10).
- Ölçülen görünürlük (`report.json`): ana oyunda ≥ 100× tur 858 turda bir ve kazancının %98'i künyeden; ×250+ çarpanla
  ödenen kazanç ana oyunda 4.110 turda bir, Dinner Bell'de 40, Feeding Frenzy'de 25, Mystery'de 13 alımda bir.
- Büyük kazanç kademeleri (ana oyunda sıklık): BIG ≥ 20× 195 turda bir · MEGA ≥ 50× 434'te bir · EPIC ≥ 100× 858'de bir ·
  MAX ≥ 500× 6.095'te bir.

### 5.7 Dürüstlük notları
- Kemik, BONUS ve WILD kazanan ve kaybeden spinlere aynı olasılıkla gelir; yapay "az kaldı" yok. Motor tahtayı kazançtan
  bağımsız çeker; katmanlı kimlikler yalnız kuralın **ilk** çektiği şeyi sabitler (açılış spininde kaç makarada BONUS olduğu
  ya da Mystery sonucu) ve her katmana tam doğal olasılığı verilir.
- Makaralar soldan sağa durur. 2. makaraya kemik düşünce başın "bekleyişi" yalnız **ekranda görünen** duruma (dolu künye) bağlıdır;
  kalan makaraların içeriğine bakılmaz. Scatter beklentisi yalnız 2 BONUS görünürken çalışır.
- Ana oyunda kazançsız spinde dolu künye boşa gider (kemikli spinlerin %26'sı): bu kuralda açık yazılır ("künye yalnız o
  spinin kazancını çarpar"). Köpeğin üzülmesi görünen sonuca tepkidir; "az kaldı" yazısı/efekti yok.
- Mystery payları alım menüsü kartında ve kurallarda yazılı, yayın ağırlıklarında birebir. v0.3.0: Mystery kartı yok; boş
  sonuçta BONUS sayısı doğal 0–2 (ana oyundaki gibi), her boş sonuca zorla 2 BONUS konmaz.
- Maks. kazanç kurgulanmış turla verilmez. RTP, isabet, sıklık sayıları yalnız `math/report.json` ve `verify.js`'ten yazılır.
- Tutarlar: kazanç en çok 4, bakiye/bahis/fiyat en çok 2 ondalık; kuruş altı tam gösterilir.

---

## 6. Animasyon senaryosu (reddin 1 numaralı nedeni; her satır kodla yazılacak hareket)

Genel kurallar: sembolün kendisi **döndürülmez, sarkaç gibi sallanmaz**; hareket = zıplama (dikey), ezilme/esneme, ölçek vuruşu,
ışık, parça ayrılması, parçacık. Yana kaçış ≤ hücrenin %5'i (5,6 px @112). Her karede offset sıfırdan kurulur (biriken salınım
yok). Süreler normal hız; turbo ×0,5, süper turbo ×0,25. Işın/halka gibi efekt sprite'ları dönebilir (sembol değil).

### 6a. Semboller: parça listesi + iniş · boşta · kazanç

| Sembol | Parçalar (kesme) | İniş (≈ 260–320 ms) | Boşta (sürekli) | Kazanç (≈ 700–900 ms) |
|---|---|---|---|---|
| **10** | "1", "0", demir kenar gölgesi, parlama şeridi | "1" ve "0" 60 ms arayla düşer; her biri %8 ezilir, geri yaylanır | 6 sn'de bir bakır parlama şeridi soldan sağa geçer; "0" nefes alır (ölçek 1→1,02, 2,8 sn) | "1" ve "0" birbirine doğru 4 px yaklaşıp çarpışır (çınlama), bakır kıvılcım 8 adet; ikisi birlikte 1→1,15→1 vurur |
| **J** | gövde, kanca ucu, mine yüz parlaması | kanca ucu önce değer: dikey %10 ezilme, kanca ölçekY 0,85→1,08→1 | mine yüzün içinde aşağıdan yukarı çıkan ışık kabarcığı (maskeli ışık, 3,5 sn) | yay gibi dikey %12 uzar, hücrenin %10'u kadar zıplar, inişte limon şok halkası |
| **Q** | halka, kuyruk, iç boşluk ışığı | halka düşer; kuyruk 70 ms geç gelir (ölçek 1→1,2→1) | iç boşlukta pembe ışık nabzı (2,2 sn), halka kenarında gezen parlak nokta | halka 1→1,18 şişer, iç boşluktan pembe ışık patlar, kuyruk ayrı vuruşla (ölçek 1,25) cevap verir |
| **K** | dikey gövde, üst kol, alt kol | gövde düşer, iki kol 50 ms arayla "kilitlenir" (her biri 3 px içeri kayar) | üst ve alt kol sırayla hafif ölçek nabzı (1→1,03, faz farklı), lila kenar parlaması | iki kol 6 px dışarı açılıp sertçe kapanır (demir tık), gövde 1,15 vurur, lila kıvılcım kolların ucundan |
| **A** | iki bacak (tek parça), yatay çubuk, tepe parlaması | tepe üstü düşer, %8 ezilir; yatay çubuk 60 ms sonra yerine oturur (3 px yukarıdan) | tepe noktasında 4 sn'de bir yıldız parıltısı; çubukta soldan sağa turkuaz ışık | bütün harf %12 zıplar; tepe parıltısı büyüyüp turkuaz ışın sütunu atar (hücre içinde), çubuk 1,3 ölçekle vurur |
| **Ruh feneri** | kafes, alev (2 katman), cam ışığı, tutma halkası | kafes düşer; alev gecikir: ölçekY 0,6'ya çöker, 1,2'ye sıçrar, 1'e oturur | alev **her an** titrer (ölçekY 0,94–1,06 gürültü, ölçekX tersi, ışık alfa 0,8–1); kafes sabit | alev kafes çubuklarının arasından taşar (ölçek 1,6, renk beyaz-maviye), çubuklar içten aydınlanır, hücrenin üstünden küçük ruh ışığı yükselip söner |
| **Lir** | gövde/kollar, üst çubuk, 5 tel (kodla çizilen çizgi), taban | gövde düşer; teller sönümlenen titreşimle çınlar (orta nokta ±2 px, 400 ms) | 4 sn'de bir tek telde soldan sağa giden ışık | teller sırayla çekilir (5 × 80 ms, her biri ±3 px titreşim), her telden yeşil nota halkası çıkar; gövde 1,12 vurur |
| **Kese** | kese gövdesi, bağ düğümü, 3 sikke, sikke parıltısı | jöle gibi %12 ezilir; sikkeler 6 px sırayla hoplar | kese nefes alır (ölçekX 1,02 / ölçekY 0,98, 3 sn); rastgele bir sikkede parıltı | düğüm 3 px gevşer, kese sıkılır (ölçekX 0,9), ağzından 6 sikke dik yukarı fışkırır (hücre içinde, ±%5 yana), kese geri dolar |
| **Miğfer** | çelik gövde, sorguç (3 dilim), yanak siperi (diş izli), göz yarığı ışığı | ağır düşer (tok ses); sorguç ölçekY 0,8→1,05→1 çöker-kalkar | sorguç dilimleri fazlı dalgalanır (ölçekY sinüs, 3 dilim 120 ms arayla); 5 sn'de bir göz yarığında parıltı | miğfer %10 zıplar; sorguç yelpaze gibi kabarır (ölçekY 1,25); yanak siperinde **yeni bir diş izi** açılır (ısırık yıldızı + çelik kıvılcım); göz yarığı kızıl yanar |
| **WILD** | demir kalkan, ana pati yastığı, 4 parmak yastığı, WILD plakası, köz | (doğal) düşer, kalkan %6 ezilir · (kemikten) 1,6→1 damga gibi basılır, 220 ms, demir çınlaması | lav yastıkları nefes alır (2,4 sn; parmaklar 120 ms arayla); saniyede 1–2 köz yükselir | parmak yastıkları adım atar gibi sırayla dışarı basar (ölçek 1→1,25), kalkanda lav çatlağı çizgileri yanar, kalkan 1,18 vurur, 12 köz |
| **BONUS** | kap, biftek, kurdele, 2 koku buharı, parlama yıldızı | kap **tıngırdar**: iki hızlı dikey sekme (%8, %3; dönme yok); biftek ters fazda titrer; yukarıdan ışık sütunu + zemin halkası; üç baş havayı koklar | koku buharları yükselir (2 sn döngü), kurdelede parlama şeridi | biftek hücrenin %20'si kadar hoplar ve geri düşer (kap ezilir), arkada altın ışınlar döner, zil sesi; tetiklemede her kap bir başa uçar |
| **KEMİK** | kemik, değer rakamı (boyanmış glif), kademe ışığı (3–4. kademede alev/altın parıltı) | ağır düşer, iki sekme (%15, %5), toz bulutu; üstündeki baş anında bakar | (yalnız ~350–600 ms tahtada) rakam nabzı, kemik parlaması | kazanç oyunu yok: **kapılır**. Kemik 1,1 kalkar → baş iner, çene kapanır → kemik çeneyle yukarı gider → hücrede ısırık patlaması (beyaz kıtır yıldızı) → WILD basılır |

### 6b. Durum geçişleri
1. **Spin başı (≈ 120 ms):** semboller aşağı doğru 6 px çöküp makara akışına katılır; ana oyunda dolu künyeler boşalır (rakam
   tasmaya geri "damlar", disk küçülür); üç başın gözleri kendi makarasına iner, kulaklar dikilir (Snooze 200 ms geç).
2. **Makara dönüşü:** hareket bulanıklığı için dikey gerilmiş sembol şeridi (ayrı bulanık atlas değil, ölçekY 1,6 + alfa);
   başların göz bebekleri makara akışını izler (dikey titreşim, 8 Hz, ±2 px).
3. **Makara duruşu (soldan sağa, 110 ms arayla):** her makara 10 px aşar, geri oturur; semboller kendi inişini oynar;
   lento o makaranın üstünde 2 px titrer; her makaranın duruş sesi farklı perde.
4. **Kemik inişi ve kapma (≈ 600 ms, mekaniğin kalbi):** kemik düşer → baş 80 ms geri çekilir (beklenti pozu) → 140 ms'de
   kemiğe uzanır (boyun teleskop gibi uzar, çene 35° açık) → ısırık (çene kapanır, baş %8 ezilir, kıtır sesi) → 220 ms'de kemikle
   yukarı döner → yutkunur (tasma bir kez hoplar) → künye rakamı sayarak artar, disk ölçek vuruşu yapar, kademe atladıysa renk değişir.
   Aynı spinde birden çok kemik: başlar makara sırasıyla kapar, üst üste binmez.
5. **Scatter inişi:** ışık sütunu + halka + kap tıngırtısı; ilk kapta Chomp, ikincide üç baş birden koklar.
6. **Scatter beklentisi (2 BONUS görünürken, kalan makaralar için):** diğer semboller %45 kararır, sıradaki makara lav renginde
   çerçevelenir ve 0,9 sn uzun döner; üç baş burun havada koklar, salya uzar, patiler lentoda parmak tıkırdatır, kuyruk hızlı sallanır;
   müzik alçalır, nabız sesi. Yalnız görünen duruma bağlı.
7. **Kazanç izi:** kazanan semboller sırayla (makara makara, 70 ms) kendi kazanç oyununu oynar; kazanmayanlar %40 kararır;
   kazancın geçtiği makaraların lento bölümü aydınlanır ve o başlar **havlar** (baş %5 öne, çene açık, künyeden şok halkası).
8. **Çarpanın sayaca uçuşu (tek sefer):** önce taban kazancı şeritte belirir (boyanmış rakam) → geçilen künyelerin kopyaları
   yay çizerek şeride uçar (her biri 220 ms, 90 ms arayla, arkasında köz izi) → şeritte toplanır ("×10 + ×25") → sonuç çarpanı
   damgalanır → tutar sayarak büyür. Tek künye varsa toplama adımı atlanır.
9. **Bonusa giriş (tam ekran geçiş, ≈ 2,2 sn):** kaplar başlara uçar, üç baş aynı anda yemeğe dalar (ekran sarsılır) →
   **kapı kanatları açılır**: tahta zemini ortadan ikiye ayrılır, içeriden lav ışığı taşar ve ekranı doldurur (beyaz-turuncu
   silme) → başlık kartı: bonus adı (boyanmış) + tek cümle kural + spin sayısı + "press to continue".
   - Dinner Bell: zil sallanır, sıcak altın ışık.
   - Feeding Frenzy: patiler lentoyu döver, iki pati tahtanın iki yanından içeri sarkar; kızıl-mor ışık.
   - Off the Leash: zincir halkası kırılır (yakın çekim parça), köpek bir an kadrajdan çıkar, geri iner; mavi-beyaz alev ışığı.
10. **Bonusta sahne değişimi:** arka plan paleti bonusa göre kayar (Dinner Bell: altın-amber; Feeding Frenzy: kızıl-mor, lav
    şelalesi hızlanır; Off the Leash: lav mavi-beyaza döner, kopuk zincir sağda sallanır). Ek arayüz: sol üstte logo yerine bonus
    tabelası + **kalan spin sayacı** (kemik biçimli plaka), tahtanın altında bonus toplamı tabelası. Künyeler artık kalıcı: diskler
    lentoya zincirle "kilitlenir" (küçük kilit animasyonu, bir kez).
    Feeding Frenzy'de patiler canlıdır: 1./5. makaraya kemik düşünce pati kemiği yanındaki başa **tokatlar** (kemik yay çizer).
11. **Büyük kazanç kademeleri** (bahsin katı, taslak eşikler 20× / 50× / 100× / 500×): BIG → MEGA → EPIC → MAX. Tabela tahtanın
    önüne iner, tutar sayar (sayım sesi parçalı), her kademede köpek tepkisi büyür (aşağıda c-7); arka planda lav fışkırması
    kademe kademe yükselir; herhangi bir dokunuşla sayım biter.
12. **Bonus toplam ekranı:** kapı kanatları kapanır, önünde dev mama kabı tabelası: toplam kazanç (boyanmış rakam, tam ondalık),
    en büyük künye değerleri üç başın altında; köpek doymuş (üç baş da dil dışarıda, Snooze uyur). "press to continue".
13. **Bonustan çıkış (≈ 900 ms):** palet ana sahneye döner (çapraz geçiş), künyeler boşalır (zincir kilidi düşer), köpek silkinir
    (bütün figür ölçek vuruşu), spin sayacı tabelası logoya döner.
14. **Mystery açılışı:** kapalı bir kemik sandığı köpeğin önüne düşer, üç baş çekiştirir; sonuç kartı: boş kap / zil / pati /
    kopuk zincir. Boş sonuçta kap açıkça boş görünür ve "EMPTY" kartı çıkar (dürüst sunum).

### 6c. Maskot: üç başlı köpek

**Parça listesi (kesme parça; ağ bükme yok).** Gövde tek parça; her hareketli parçanın dönme noktası bir kostüm ya da gövde
kenarının **altında** saklıdır, hiçbir parça belirip kaybolmaz, katman sırası değişmez.

| Parça | Adet | Mafsal nerede saklı |
|---|---:|---|
| Omuz/sırt kütlesi (gövde, **tek parça**) | 1 | alt kenarı lentonun arkasında |
| Boyun (iki parçalı teleskop: alt kılıf + üst sürgü) | 3 × 2 | alt kılıf gövde kenarının arkasında; üst sürgünün ucu **tasmanın** altında |
| Tasma (dikenli; kırmızı / altın / mavi) | 3 | baş-boyun ekini örter |
| Kafatası + üst çene (tek parça, her baş ayrı çizim) | 3 | — |
| Alt çene | 3 | menteşe yanak sarkığının (jowl) altında |
| Kulak | 3 × 2 | kökü kafatası kenarının arkasında |
| Göz kapağı (üst) | 3 × 2 | göz çukurunun üst kenarından aşağı kayar |
| Göz bebeği + parıltı | 3 × 2 | kodla çizilir (boyanmış göz akının üstünde) |
| Kaş | 3 × 2 | küçük sprite; yalnız öteleme ve ±12° |
| Dil | 3 | üst çenenin altından çıkar |
| Salya ipi (Chomp, Snooze) | 2 | kodla çizilen esnek çizgi + damla sprite'ı |
| Künye diski + zincir | 3 | zincir halkası tasmanın altında; disk rakamı boyanmış glif |
| Ön pati (pati + 4 parmak ayrı) | 2 × 5 | bilek lentonun arkasında; parmak kökleri pati yastığının altında |
| Kuyruk | 1 | kökü tahtanın sağ kenarının arkasında |

Toplam ≈ 50 parça, 2 üretim sayfası (§8). Her baş tam boyda (185 px ve 2× 370 px) gözle denetlenecek (Badger dersi).

**Üç kişilik (animasyon ve ses için):**
- **Snarl** (sol, kırmızı tasma): huysuz bekçi. Kaşlar çatık, bir kulağı yırtık, alt dişi çıkık. Hızlı, sert, kısa hareket;
  alçak hırıltı. Kemiği **tek hamlede** kapar (140 ms).
- **Chomp** (orta, altın tasma, en büyük baş): obur ve coşkulu. Gözler iri, dil dışarıda, salya. Hareketleri taşkın ve esnek;
  neşeli, tiz havlama. Kemiği **dil önde** yalayıp kapar, iki kez çiğner.
- **Snooze** (sağ, mavi tasma): uykucu. Göz kapakları yarı kapalı, bir kulağı kıvrık. Her şeye 150–250 ms geç tepki verir;
  esneme, horlama, uykulu "vuf". Kemiği **esnerken** kapar (ağzına düşer gibi).

**Tepki durumları (11):**
1. **Boşta:** bütün figür nefes alır (ölçekY %1,5, 3,2 sn). Snarl'ın gözleri makaraları sağ-sol tarar, kulağı seğirir;
   Chomp soluklanır (çene 3 Hz küçük açılıp kapanır, dil zıplar), salya uzar ve damlar; Snooze'un kapakları düşer, başı 4 px
   çöker, ~9 sn'de bir irkilerek uyanır. Kuyruk yavaş sallanır.
2. **Spin başı:** üç baş makarasına bakar, kulaklar dik; göz bebekleri akışı izler.
3. **Kemik kapma:** §6b-4; her baş kendi tarzıyla. Diğer iki baş kıskanır (göz yana, kaş aşağı), Chomp dudak yalar.
4. **Kazanç havlaması:** kazancın geçtiği başlar havlar; geçmeyen baş havlayana bakar.
5. **Boşa giden künye (ana oyun, kazançsız spin sonu):** baş künyesine bakar, künye boşalır; Snarl homurdanır, Chomp'un
   gözleri büyür ve kulakları düşer, Snooze fark etmez. Abartısız, 500 ms; "az kaldı" yazısı yok.
6. **Scatter beklentisi:** üçü birden koklar (burun delikleri ölçek nabzı), patiler parmak tıkırdatır, kuyruk hızlı.
7. **Büyük kazanç kademeleri:** BIG: Chomp dilini savurur · MEGA: üç baş sırayla havlar, kuyruk zemini döver ·
   EPIC: bütün köpek zıplar (figür −%3 dikey), patiler lentoyu döver, toz · MAX: üç sesli uluma + lav patlaması.
8. **Bonus tetiklemesi:** üç sesli uluma (üç ayrı perde), patiler lentoya vurur, tahta sarsılır, zincir şakırdar.
9. **Uzun boşta (≥ 12 sn giriş yok) "numara":** Snooze tamamen uyur, Snarl kafa atıp uyandırır; ya da Chomp kendi künye
   zincirini çiğner. Rastgele değil, sırayla; spin başlayınca anında kesilir.
10. **Dokunma/tıklama:** dokunulan baş göz bebeğini imlece çevirir, kulak seğirir, kendi sesiyle tek "vuf".
11. **Gizli bonus (Off the Leash):** gözler beyaz-sıcak, tasma dikenleri parlar, kopuk zincir ucu sallanır; nefes hızlanır.

### 6d. Arka planın yaşayan öğeleri (hedef: boşta 4 sn'de kıpırdamayan blok ≤ %12, bar hariç)
1. **Lav şelalesi** (köpeğin arkasında, en büyük alan): aşağı kayan doku + ısı titreşimi; gölgelendirici ya da iki kayan katman.
   Sürekli filtre/bulanıklık yok (Ishtar dersi: dönen büyük katmanda `blur` GPU'yu yedi); yumuşaklık dokunun kendisinde.
2. **Zemin lav çatlakları** (alt şerit ve yanlar, barın altında da): akan parlaklık maskesi, yavaş nabız; alt %13 ölü kalmaz.
3. **Sis ve ışık huzmeleri:** ters yönde kayan iki düşük alfa sis katmanı; tahtanın arkasında derinlik verir.
4. **Zincir** (sağda, tasmalardan direğe): kodla çizilen halkalar, ip fiziğiyle salınır; köpeğin her hamlesinde gerilir, şakırdar.
5. **Ruh ışıkları:** 3–5 soluk mavi-yeşil ışık bir yol boyunca süzülür; köpek havlayınca dağılıp geri toplanır (tepki veren seyirci).
6. **Köz ve kül:** üç derinlikte yükselen parçacık (yalnız destek; tek başına "canlılık" sayılmaz).
Artı köpeğin kendisi (başlar, patiler, kuyruk) ekranın üst orta %48 × %17'sini her an hareketli tutar. Yanlış hareket puan
kaybettirir (ters çırpan martı dersi): her öğe K3'te adımlı saatle kare kare denetlenecek, `motion.js` ile ölçülecek.

---

## 7. Ses olay listesi

Her olay 3–5 çekim; art arda aynı çekim çalmaz; küçük perde/seviye oynaması. Kazanç seslerinin altına 150–300 Hz gövde katmanı
(Ishtar dersi), role göre oda yankısı (mağara: uzun, koyu). Paketten önce bant dağılımı ölçülecek. **Sesleri kulakla dinleyen
olmayacak; raporda yazılacak.**

| Olay | Çekim | Karakter |
|---|---:|---|
| Spin başı | 4 | zincir gerilmesi + kısa taş sürtünmesi |
| Makara dönüşü (döngü) | 3 | boğuk taş değirmen uğultusu, alçak |
| Makara duruşu | 5 | taş kapı tokmağı; her makara bir perde yukarı |
| Sembol inişi (yüksek) | 3 | metal/kadife tok vuruş |
| Kemik inişi | 4 | kuru, tok kemik takırtısı + küçük sekme |
| Kemik kapma: Snarl | 4 | sert tek ısırık, kısa hırıltı |
| Kemik kapma: Chomp | 4 | yalama + çifte kıtırtı, mutlu inleme |
| Kemik kapma: Snooze | 4 | esneme + geç, tembel ısırık |
| Yutkunma + künye büyümesi | 4 | "gulp" + pirinç çınlaması; kademe büyüdükçe pes ve uzun |
| Dev kemik (×250/×500) | 3 | alev üflemesi + gong |
| WILD basılması | 3 | kızgın demir damga, cızırtı |
| BONUS inişi 1 / 2 / 3 | 3 × 3 | mama kabı tıngırtısı, her biri bir perde yukarı + zil |
| Scatter beklentisi (döngü) | 3 | üçlü koklama, kalp atışı gibi alçak davul, salya damlası |
| Küçük kazanç | 5 | kısa pirinç tını + tek havlama |
| Orta kazanç | 4 | iki sesli havlama + sikke |
| Kazanç havlaması (baş başına) | 3 × 3 | Snarl pes ve sert · Chomp tiz ve neşeli · Snooze uykulu |
| Künyenin sayaca uçuşu | 4 | hışırtı + metal "tık" |
| Çarpan toplamı damgası | 3 | ağır pirinç damga, alçak gövde |
| Kazanç sayımı (parçalı döngü) | 4 | sikke/kemik şıkırtısı, değişen parçalar |
| Sayım bitişi | 3 | kap içine son sikke, kısa uluma |
| Boşa giden künye | 3 | sönen pirinç + küçük inilti (abartısız) |
| BIG / MEGA / EPIC / MAX | 4 × 3 | kademeli: havlama → üç sesli havlama → uluma + lav gürlemesi |
| Bonus tetiklemesi | 3 | üç sesli uluma (akor) + zincir |
| Kapı kanatlarının açılması | 3 | dev taş kapı gıcırtısı + lav uğultusu |
| Zincirin kopması (gizli bonus) | 3 | metal kopuş + yankı + alçak patlama |
| Pati tokadı (Feeding Frenzy) | 4 | yumuşak ağır "pat" + kemik vızıltısı |
| Bonus toplam ekranı | 3 | doymuş üç baş: geğirme, iç çekiş, horlama + fanfar |
| Uzun boşta numaraları | 3 | horlama, kafa tokuşması, zincir çiğneme |
| Dokunma "vuf"u | 3 × 3 | baş başına |
| Mystery açılışı / sonuç kartı | 3 + 4 | sandık çekiştirme; sonuç başına ayrı vurgu (boş = içi boş kap tınısı) |
| Arayüz (düğme, aç/kapa, onay) | kit | AW kitinin sesleri |

Müzik katmanları:
- **Base:** alçak, yürüyen tempo (≈ 92 bpm); pes yaylı pizzicato + kemik/tahta vurmalılar + uzak koro uğultusu; mizahi fagot motifi
  (köpeğin teması). Kazançta kısılır (duck).
- **Bonus (Dinner Bell / Feeding Frenzy):** aynı motif hızlanır (≈ 118 bpm), davul ve pirinç girer; Feeding Frenzy'de ek vurmalı katman.
- **Gizli bonus (Off the Leash):** ayrı parça: tam koro + ağır davul + çarpık lir arpeji (≈ 132 bpm); en büyük ses.
Kredi tavanı 5.500 (ORTAK.md); çekim sayıları tavanı aşarsa önce baş başına çekimler 3'e iner.

---

## 8. Görsel üretim: gerçekleşen plan ve kayıt (25 Kasım 2026, sanat yönetmeni; şef notlarına göre güncellendi)

Tavan 2,60 $ (K2 dahil). **Harcanan 1,916 $** (K2 0,284 + 10 sayfa 1,633; `art/gen/spend.jsonl`), kalan 0,684 $ (0,20 $ yedek
dokunulmadı). K2 dahil **12 üretilmiş görsel** (üst sınır 13). Bir çağrı (`s1`, ilk deneme) bağlantı kopmasıyla sonuçsuz kaldı;
günlüğe 0 $ yazıldı, sağlayıcı tarafında ücretlenip ücretlenmediği doğrulanamadı (en kötü ~0,18 $).
Şeffaf zemin: `background=transparent` API'de reddedildi (HTTP 400, "Accepted: auto, opaque", ücret yok). Bütün parça sayfaları düz
**#00FF00** zeminde üretildi ve `art/keylib.py` ile ayıklandı (kenara bağlı yeşil + kapalı delikler, 3 px yumuşak bant, yeşil taşması
kırpılır); efekt sayfası siyah zeminde üretildi, alfa = parlaklık.

| # | Dosya (`art/gen/raw/`) | İçerik | Oran | Referans | $ |
|---|---|---|---|---|---:|
| 1 | `s1.png` | 12 sembol, 4 × 3 eşit ızgara: 10 J Q K A, miğfer, kese, lir, fener, WILD, BONUS, kemik | 3:2 | K2 tahta kırpımı (yalnız semboller) | 0,175 |
| 2 | `s2.png` | Hareketli parçalar: sorguçsuz miğfer + sorguç, boş kafes + alev, sikkesiz kese + 3 sikke, telsiz lir, boş kap + biftek, kemiğin 2–4. kademeleri | 3:2 | sayfa 1 | 0,183 |
| 3 | `m1.png` | Köpek 1: üç kafatası (kulaksız, göz bebeksiz, kaşsız, ağız kapalı) + üç alt çene (ağız içi ve dil boyalı) | 3:2 | K2 köpek kırpımı | 0,173 |
| 4 | `m2.png` | Köpek 2: 6 kulak (uzun köklü), 3 tasma, 3 iris, 3 göz kapağı, 6 kaş, 3 dil (kök paylı), boş künye diski, zincir halkası | 3:2 | sayfa 3 | 0,182 |
| 5 | `m3.png` | Köpek 3: omuz kütlesi (tek parça), boyun tüpü, pati gövdesi, 4 parmak (kök paylı), kuyruk | 16:9 | sayfa 3 | 0,146 |
| 6 | `frame.png` | Kapı çerçevesi (lento + söveler + eşik, içi düz #1B1524) + 3 boş levha (kemik sayaç, şerit, kap tabelası) | 3:2 | yok | 0,169 |
| 7 | `bg.png` | Arka plan levhası (uzak katman): mor-pembe puslu mağara, ortada soluk lav perdesi, alta kadar süren zemin | 16:9 | yok (K2 kızılı taşınmasın diye) | 0,133 |
| 8 | `logo.png` | UNDERDOG logosu + DINNER BELL · FEEDING FRENZY · OFF THE LEASH · ONE BIG BITE levhaları | 3:2 | K2 logo kırpımı | 0,170 |
| 9 | `fx.png` | 10 efekt dokusu: ısırık patlaması, kemik kırıkları, köz, altın ışınlar, şok halkası, ruh ışığı, toz, salya, ışık sütunu, mavi alev | 16:9 | yok | 0,133 |
| 10 | `props.png` | Orta katman ve bonus parçaları: direk + halka, kemik kabı, kaya, dikit, 2 zincir halkası · zil, sandık, kopuk halka, boş kap, pati madalyonu | 3:2 | yok | 0,169 |

Üretilmeyenler (kodla çözüldü ya da kite bırakıldı): rakam atlası (şef notu 3: künye rakamı **kitin boyanmış rakamıyla**), bonus
arka planları (aynı levhanın kodla renk/ışık değişimi: `bg-dinner`, `bg-frenzy`, `bg-leash`), dikey arka plan (aynı levha, kapla-sığdır),
mağaza kapağı ve kutucuğu (`art/store.py`, mevcut katmanlardan, yazısız), lir telleri ve üst çubuğu (kodla çizilen sprite),
fener camı ve hâlesi (kodla), WILD pati yastığı parlamaları (bitmiş sembolden renkle kesildi), BIG/MEGA/EPIC/MAX yazıları (kit).

### 8.1 Kesim ve dışa aktarım
- `python art/build.py all` = `cut` (sayfaları ayıklar, **bağlı parçalara göre** keser → `art/cut/`, kaynak kutuları `art/cut/boxes.json`)
  + `game` (semboller, köpek, çerçeve, sahne, atlaslar → `game/assets/`, bildirim → `art/parcalar.json`). Tam koşu ~5 dk.
- `art/parcalar.json`: her parça için ad, dosya, atlas anahtarı, kaynak kutusu, boyut, **pivot** (parça pikselinde ve oran olarak),
  ebeveyn, z, **dinlenme konumu** (sembolde 256 px hücre koordinatı; köpekte yatay tasarım koordinatı 1280×720) ve ebeveyne göre
  yerel konum. Köpekte `z < 0` çerçevenin **arkası**, `z > 0` lentonun önü (çerçeve z = 0'da). Köpek tanımı `kukla.js` derleyicisiyle
  denendi: 54 parça, 0 uyarı.
- Atlaslar (kısa biçim `{ad: [x, y, w, h]}`, `Sahne.doku` okur): `symbols` (15 × 256 px), `symparts` (24 parça), `dog` (47 resim),
  `fx` (10). Ayrıca her parça tek dosya olarak da durur. `game/assets` toplam 2,5 MB.
- Sayılar: semboller 15 (12 makara sembolü + kemiğin 3 üst kademesi); sembol parçaları: miğfer 2, fener 4, kese 7, lir 7, BONUS 3,
  WILD 5 parlama katmanı; köpek **54 parça** (47 resim; sağ pati ve göz kapakları ayna kopyası); çerçeve 1 + 3 levha; arka plan
  1 + 3 bonus tonu; orta katman 6 + bonus 5 parça; logo 1 + 4 başlık; efekt 10.

### 8.2 Gerçekleşen yatay yerleşim (kodla; `art/layout.py`) — §3.1 tablosunun yerine geçer
- Makara alanı x 360–920, y 168–616: **5 × 4, kare hücre 112 px** (şef notu 1). Çerçeve dışı x 318–963, y 102–631 (lento 66 px,
  söve 28 px (lento iki yanda 13 px taşar), eşik 15 px). Tahta + çerçeve %50,4 G × %73,5 Y; **tahta + köpek bloğu y %0,5–87,6 (≈ %87 Y)**; alt kenar barın üst
  sınırına biner.
- Çerçeve tek resim (`frame/frame.webp`, 2× tasarım, iç açıklık şeffaf), 9 dilimle kurulur: köşeler boyandığı oranda kalır, kenarlar
  **ayna döşemeyle** uzar (germe yok); başka ızgaraya `build_game.frame_image` ile yeniden kurulur.
- Başlar 2-3-4. makaranın üstünde (merkez x 519 · 640 · 762), yaklaşık 129 × 121, 140 × 129, 110 × 132 px; patiler 1. ve 5.
  makaranın üstünde (x 404 · 876). Künyeler makara merkezlerinde (x 528 · 640 · 752, y 149, çap 37 px), boş disk.
  **karar: ajan** — TASARIM'ın ilk taslağındaki 185 px'lik başlar kare 112 px'lik dört satır + bar ile sığmıyor (dikeyde 102 px
  kalıyor); çeneler lentoya 35 px bindirilip künyeler çenenin altına alınarak başlar 121–132 px yüksekliğe çıkarıldı. Daha büyük
  baş için ya hücre küçülmeli ya da baş üst sıraya binmeli; ikisi de kurala aykırı. Dikeyde aynı parçalar ~1,5 kat çizilir.
- Logo x 64–316, y 12–190 (%19,7 G), sağ kenarı çerçevenin sol üst köşesine değer.
- Arka plan K2'deki kızıl yerine **mor (duvarlar) → macenta-kızıl (zemin ve çatlaklar)**, puslu; kodla ayarlandı
  (`BG_GRADE`, `art/tune_bg.py`). Orta katman (direk, kap, kaya, dikit) kodda sise doğru %18–50 soldurulup hafif yumuşatılarak dizilir.

### 8.3 Semboller: ölçek ve renk kararları (karar: ajan)
- Sayfadaki nesnelerin en-boy oranı çok farklı (BONUS 391 px geniş, J 234 px yüksek): tek ölçek harfleri hücrenin %59'unda bırakıyordu.
  **Harfler tek ortak ölçekte** (aynı harf yüksekliği; en geniş olan "10" hücrenin %94'ü), diğerleri uzun kenara göre: yüksekler
  %92–95, WILD %96, BONUS %98, kemik kademeleri %86 → %90 → %93 → %99 (çarpan büyüdükçe görsel büyür).
  Doluluk (uzun kenar / hücre): 10 %94 · J %77 · Q %83 · K %84 · A %92 · fener %92 · lir %92 · kese %95 · miğfer %94 · WILD %96 ·
  BONUS %98 · kemik %86 → **12 sembolün medyanı %92**; cetvelin oyun düzenindeki ölçümü %88.
- Parçalı beş sembol (miğfer, fener, kese, lir, BONUS) oyunda **sayfa 2'nin parçalarından** kurulur ve durağan resimleri de aynı
  parçaların birleşimidir (iki ayrı çizim yok). Sayfa 1'deki bütün halleri yalnız stil referansıdır.
- Kodla yeniden renklendirme: **K** kese ile aynı mordu → açık lila; **J** lir ile aynı yeşildi → sarı-limon; lir biraz zümrüde kaydı.
- Fener koyu zeminde koyu demirdi: kafesin arkasına kodla kobalt cam ve dar bir mavi hâle kondu (K4 düzeltmesi).

### 8.4 K4 denetimi (kanıt `orkestra/kanit/AW17-semboller.jpg`, `AW17-maskot.jpg`, `AW17-duzen.jpg`)
- Her kesilmiş sprite kontrast zeminde bakıldı (`art/qa/k4a-*.jpg`, atlaslar `art/qa/atlas-*.jpg`): yeşil hale, kesik kenar, kopuk
  parça, yazı izi görülmedi. Logo ve dört başlık harf harf okundu: doğru.
- Bulunan ve giderilenler: (1) pati sayfasında bilek düz kesikti ve omuz kütlesinin üstünde görünüyordu → kesim aşamasında yuvarlak
  başlıkla kapatıldı (`build.py round_paw_stub`); (2) Snooze'un alt çenesi yanaktan taşıyordu → küçültülüp yukarı alındı;
  (3) Chomp'un dili künyenin arkasında kalıyordu → yana alındı; (4) fener (yukarıda); (5) K/J renk çakışması (yukarıda);
  (6) çerçeve açıklığı 1,17 orandaydı, hedef 1,25 → 9 dilim + ayna döşeme.
- Giderilemeyen / bilinen: başlar ilk taslaktaki 185 px'ten küçük (yukarıda); lir telleri ve üst çubuğu kodla çizilmiş düz altın
  (boyanmış değil); kese parçalı halinde 6 sikke var (sayfa 1'deki yığından az); omuz kütlesi dikeyde %12 basık ölçeklenir
  (düz kürk, göze batmıyor); kuyruk tahtanın sağında tek başına "kanca" gibi okunabilir (hareketle sınanmalı); pati bileği
  kesimde yuvarlatıldığı için pati "yumruk" gibi durur; dinlenme pozu dışındaki pozlar (çene 35° açık, boyun uzaması, kapak
  kapanması) **denenmedi**, K3 diliminde kare kare bakılmalı.
- Cetvel (`orkestra/referans/bizim-fark-olcum.py`, `AW17-duzen.jpg`): koyu piksel **%2,7** (≤ %15), canlı piksel **%14,3** (≥ %12),
  tek sıcak ton payı **%13** (≤ %40), en büyük ton kutusu %34, tahta dışı boş siyah %0, arka plan V %49 (tahta zemini %14: 3,5 kat),
  arka plan ayrıntısı tahtanın 0,43'ü, sembol uzun kenarı %88, sembol kaplaması %37.

### 8.5 Mağaza görselleri (`store/`, kodla, yeni üretim yok)
`cover-16x9.jpg` (1920×1080) ve `tile-3x4.jpg` (900×1200): parlak mağara levhası + büyük üç baş (lentoya abanmış) + düşen kemikler.
Yazı, logo, çarpan, WILD/BONUS yok; künyeler boş. Studio editörü için katmanlar ayrı da duruyor (`*-bg.jpg`, `*-fg.png`).

---

## 9. Riskler ve bilinmeyenler

1. **Animasyon yükü çok büyük** (≈ 50 parçalı köpek, 12 sembolün parçalı oyunu, 14 geçiş). Ishtar'ın reddi tam buradan geldi.
   K3 dilimi köpeğin kemik kapmasını ve bir kazanç izini gerçek sanatla göstermeden kalan sanat üretilmemeli.
2. **Kesme parça köpek "kopuk/garip" durabilir** (Spooky Suds hayaleti, Badger porsuğu). Boyun teleskopu ve çene menteşesi en riskli
   iki yer; tam boyda ve dikeyde (baş 190 px) ayrı ayrı bakılacak.
3. **Başlar yatayda orta boy** (≈ 185 × 145 px): King Coin'in maskotu ekranın %30 × %75'i; bizimki üç baş halinde %42 × %22.
   Dikeyde sorun yok. Çare kodda: kapma ve havlama anlarında baş ölçek vuruşu ve tahtaya uzanma.
4. **Tahta yüksekliği %64,5** (kural %72–80). Sahip "küçük tahta"ya çok kızmıştı; hücre referans boyunda (112 × 103 px) ve
   tahta + köpek ekranın %84'ünü doldursa da bu, sahibin gözüyle onaylanması gereken 1 numaralı karar. Ayrıca **K2 karesi oyun
   yerleşimini birebir göstermiyor** (§3.1 notu): karede tahta daha geniş, hücreler yatık.
5. **Çarpan kuralı açık** (toplam / çarpım); kemik → WILD dönüşümü isabeti çok yükseltebilir; kemik sıklığı ve RTP dengesi
   ölçülmedi. Ana oyunda "dolu künye boşa gitti" hissi sık yaşanırsa oyun cimri algılanabilir: matematik ajanı "kemikli spinlerin
   kaçı kazandı" oranını raporlasın.
6. **One Big Bite "her alım öder"** kuralı 4'lü garantiye dayanıyor; ortalama ödemenin 96× civarına oturması için kemik tablosu
   ağır biçimde küçük değerlere yaslanacak, ×250/×500 çok nadir olacak. 10.000×'in tek spinde doğal sıklığı ölçülmedi.
7. **Off the Leash'te çarpım** kuyruğu kalınlaştırır; Mystery'de %8 pay ile P(≥5.000×) ≤ %1 sınırı zorlanabilir.
8. **Tema yakınlığı:** dizinde "Wrath of Cerberus" ve "Gates of Cerberus" var (üç başlı köpek teması tanıdık); "Not original
   enough" riski tahtaya abanan köpek + künye mekaniğiyle karşılanıyor, kanıtlanmadı. Kendi içimizde Undertaker's Toll (ölüm
   mizahı) ve Ishtar's Gate (kapı bekçisi) komşu; ikisi de farklı palet ve mekanik.
9. **Ad:** "Underdogs Gaming" adlı takım ve "Thunder Dog" adlı oyun var; Studio'nun yakın ad denetimi bilinmiyor. Yedek adlar §2'de.
10. **K2 tek kare:** görsel modeli künye rakamlarını, 5×4 düzeni ve üç ayrı baş kişiliğini aynı anda tutturamayabilir; en çok bir
    düzeltme hakkı var. K2'deki kusurlar bu belgenin sonundaki denetimde ve dönüş raporunda yazılır.
11. **Sesler:** baş başına ayrı çekimler kredi tavanını (5.500) zorlar; kulakla dinleme yok.
12. **Doğrulanmadı:** hiçbir animasyon, hiçbir ses. Matematik 25 Kasım 2026'da ölçüldü ve doğrulandı (§5, `math/report.json`).

**Matematikten sonra risklerin durumu (matematik ajanı, 25 Kasım 2026):**
- Risk 5 kapandı: kural karara bağlandı (toplam; gizli bonusta çarpım). Kemik → WILD isabeti şişirmedi (isabet %52,8). Ana oyunda
  kemikli spinlerin **%74'ü kazanıyor**, %26'sında dolu künye boşa gidiyor (kemik 10,5 spinde bir düştüğü için ~40 spinde bir).
- Risk 6 kapandı: One Big Bite'ta hiç ödemeyen alım %0 (en küçük ödeme 2,40×), ortanca ~43×, 10.000× tek spinde doğal ve 10.000
  alımda bir. Ortanca fiyatın altında: alımların çoğu 15–180× arası öder, ortalamayı seyrek dev kemikler taşır.
- Risk 7 kapandı: Mystery'de P(≥ 5.000×) %0,685 (sınır %1), P(≥ 10.000×) %0,097 (hedef %0,2); %8 payına dokunulmadı.
- Yeni not: bonus ortancaları fiyatın altında (Dinner Bell ~35× / 100×, Feeding Frenzy ~134× / 300×). Yüksek volatilite bilinçli
  ("az ama dev çarpan"); sahip daha dengeli isterse kemik tablosunun üst ucu kısılıp alt ucu büyütülür (yeniden derleme gerekir).

---

## 10. K2 karesi: üretim kaydı ve 9 maddelik denetim (25 Kasım 2026)

- Model `openai/gpt-5.4-image-2`, `quality=high`, `aspect=16:9`, referans görselsiz. İki üretim: `k2a` 0,141 $ + `k2b` 0,142 $ =
  **0,284 $** (tavan 0,45 $; `art/gen/spend.jsonl`). İstemler `art/gen/prompts/k2a.txt`, `k2b.txt`; ham çıktılar `art/gen/raw/`.
- `k2a` neden kaldı: tahta alt kenarı ekranın %96'sına iniyordu (bar bölgesi boş değildi), köpek yarı gerçekçi bulldog gibiydi,
  arka plan tahtayla aynı keskinlik ve kontrasttaydı. `k2b` isteminde bunlar düzeltildi: köpek daha karikatür ve arka plan daha
  yumuşak çıktı; **tahta yine %95'e indi** (model yerleşim yüzdelerini iki denemede de tutmadı).
- Üçüncü üretim hakkı yok. `K2-stil-karesi.jpg`, `k2b`'nin **yeni piksel üretilmeden** yeniden yerleştirilmiş halidir
  (`art/gen/relayout.py`: kare kendi kenarlarının aynasıyla genişletildi, eklenen şeritler yumuşatıldı, hepsi 0,885 ölçeklendi).
  Böylece tahta %84'te biter ve alt %13 bar için boş kalır. Eklenen bölgeler: sol ve sağ ~%5,8'lik şeritler ve alt ~%11,5
  (zemin aynası). Değiştirilmemiş üretim: `art/gen/k2b-ham-1280.jpg` (ve `k2a-ham-1280.jpg`).

| # | Madde | Sonuç | Not (ölçüm `art/gen/measure.py`, göz) |
|---|---|---|---|
| 1 | Tahta payı | **kısmen** | makara alanı genişlik %58, yükseklik %53; çerçeveyle y %25–85. Hedef yerleşimden (§3.1) geniş ve yatık; alt kenar %84'te (yeniden yerleştirmeyle) |
| 2 | Sembol doluluğu ve netliği | **kısmen** | 12 sembolün hepsi tek nesne, renk ve siluet ayrı, küçükken okunuyor (güçlü yan). Dikeyde hücreyi dolduruyor, **yatayda ~%65–70**: komşular değmiyor (hücre yatık çıktığı için; yüzde gözle tahmin) |
| 3 | Maskot bütünleşikliği ve karikatür | **geçti** | köpek tahtanın arkasında, patiler lentoda, üç baş makaraların üstünde, üç ayrı kişilik bir bakışta okunuyor; künyeler x3 / x10 / x2 doğru yerde |
| 4 | Fotoğraf gerçekçiliği yok | **geçti (sınırda)** | karikatür oran ve ifade var; kürk ve kırışık boyaması Uppercut'ın pürüzsüz oyuncak hacminden daha ayrıntılı, sol baş en gerçekçisi |
| 5 | Logo okunur | **geçti** | UNDER / DOG, O harfinde dikenli tasma; sol üstte, genişliğin ~%18'i |
| 6 | Alt şerit boş/siyah değil | **geçti** | lav çatlaklı zemin devam ediyor (siyaha yakın piksel payı %1); şeridin alt yarısı ayna dolgusu ve yumuşak |
| 7 | AI kusuru yok | **geçti (bir not)** | küçültülmüş karede bozuk el/göz/yazı görülmedi; WILD, BONUS ve rakamlar doğru. Sağ direkte küçük kurukafa kabartması ve sağ kenarda ayna kaynaklı ikinci halka izi var (oyunda yok). Kare 2× büyütülerek parça parça incelenmedi |
| 8 | Marka diline uygun | **geçti** | karanlık-epik + mizah, doygun, dolgun hacim; arayüz parçası yok |
| 9 | Eski karelerimize benzemiyor | **geçti** | yanda duran figür yok, soluk kahverengi palet yok, tahta küçük değil; fikir tek bakışta söyleniyor (eski kareler bu oturumda açılmadı; ORTAK.md'deki tarife göre) |

Referansın gerisinde kalan yerler (King Coin / Vampire 1000 ile yan yana, `orkestra/k2/AW17-karsilastirma.jpg`):
1. Referansta semboller neredeyse birbirine değiyor; bizde yatay boşluk fazla. 2. Referans arka planı sakin ve soluk
(mavi gök, sis); bizimki kızıl-turuncu ve doygun (ölçüm: arka plan doygunluğu 140, sembollerinki 139; hedef ~%80'i), tahtayla hâlâ
biraz yarışıyor; üretimde arka plan levhası daha soluk ve puslu istenmeli. 3. Referans karakterleri pürüzsüz, oyuncak gibi;
bizim köpek daha "boyanmış illüstrasyon". 4. Referansta 5 satır var, tahta daha yoğun; bizde 4 satır + köpek.
5. Soldaki kemik dolu kap fazla ayrıntılı ve parlak, göz çekiyor.

## 11. v0.2.0 (27 Kasım 2026): Stake reddinden sonra ne değişti

Ret 26 Kasım: **Poor animations, Poor bet UI bar.** Matematik, motor, `publish/` değişmedi. Ayrıntı ve sayılar: `qa/BAR-TANI.md`, `qa/ANIM-TANI.md`.

**Yerleşim (§3 ve §8.2'nin yerine geçer):**
- 1280×720'de tahta + çerçeve **%74,1 Y** (önce %67,4), çerçeve 61,6–595,3 px; eşik barın 8 px üstünde biter (önce barın 9 px altına giriyordu).
- Köpek çerçeve ölçeğinin **0,76**'sı (`sahne-oyun.js` `DOG_K`, lento noktası (640, 170) çevresinde, 9 px aşağı): üç baş orta makaraların
  üstünden sarkmaya devam eder, başın tepesi ekranda kalır. Kuyruğun kökü sağ direğin arkasına taşındı (`uret-maskot.js --tail-dx 104`).
  karar: ajan (gerekçe: başlar aynı ölçekte kalsa çerçeve %74'e çıkınca kafalar ekran dışına ya da üst sıra sembollerin yarısına düşüyordu).
- Çerçeve boyalı bazalt **kaidenin** (yeni görsel `props/dais`) üstünde durur; kaide barın arkasında devam eder. Sol ve sağ alt köşede boyalı koyu
  **kaya yığınları** (`props/rocksL`, `rocksR`); köpek kâsesi BUY BONUS kalkanının yanından alınıp sol kayaların üstüne kondu; taş direk spin
  düğmesinden uzaklaştırıldı (x 1118 → 1222). Logo sol üst %20,7 G.
- Dikey: kapı bloğu barın üstüne oturur (eşik 720×1280'de 15 px, 390×844'te 8 px yukarıda), tahta pencere genişliğinin ~%94'ü; logo kalan
  yüksekliğin ortasında. Kazanç şeridi dikeyde de tahtanın ortasında.

**Animasyon (§6'ya ek):** her sembolün kazanç hikâyesi büyütüldü (genlikler 1,5–2,5 kat), her ödeyen sembolün arkasında kendi renginde ışık
(dönen ışın + hale, eylem anında); yollar sırayla gösterilir, sonra hepsi birlikte; iz = sembol renginde makara makara yanan yumuşak ışık;
kemik takla atarak, kırıntı dökerek uçar; kapma kliplerine beklenti ve aşma; yeni `meh` (ölü spin), künye büyürken parlar; büyük kazanç
kademe geçişlerinde sahne (lav, sarsıntı, halka, köpek). Boşta parçacık yoğunluğu düşürüldü.

**Kit:** ui-core 0.2.3 + AW 3.2.2 (Mystery rulet açılışı, bonus giriş kartında sayan spin sayısı). Oyun `mystery.sonuclar` verir; gizli
bonus `ust: true`.
## 12. v0.3.0 (28 Kasım 2026): sahibin oyuna bakıp istedikleri

Ek brif: `orkestra/ORTAK-28kasim-ek.md`. Sayılar ve kanıt: `NOTLAR.md` son bölüm, `orkestra/kanit27/AW17-v030.md`.

**1. Taş kazanç levhası kalktı** (sahip: "şu olayı kaldıralım"). Tahtanın ortasında beliren çatlak taş levha (`frame/plaque_bar`) ve
içindeki altın rakamlar artık yok; yollar gösterilirken orta sütunları ~2 sn örtüyordu (v0.2.0'da "karar: ajan, bırakıldı" denmişti).
Kazanç tutarı yalnız barın WIN alanında (kabuk sayar). Yolların sırayla vurgulanması, sembol klipleri, havlama, künyeler kaldı.
- Yerine küçük **"taban × çarpan" göstergesi** (karar: ajan): levhasız, yalnız boyalı rakamlar + yumuşak koyu gölge; 16:9'da logonun
  altında (kapının solunda, çerçeve direğini geçmez), 9:16'da logo ile başlar arasındaki boşlukta (dar ekranda logonun alt kenarına biner).
  Yalnız künyeler kazancı çarptığında görünür: taban tutar → geçilen künyeler oradan uçar ("×10+×25") → sonuç damgası "×35" → 1,8 sn sonra
  söner. Çarpansız kazançta gösterge yok, tutar yalnız barda. Tahta ile kesişimi 0 px² (`checks kemik`).

**2. Mystery Bone'da kart yok** (sahip: "sadece spinde kaç bonus gelecek heyecanı"). `hooks.mystery` çağrılmaz; sandık ve sonuç resmi de
kalktı (sandığın sesi parlak bir akorla bitip sonucu makaralardan önce söylüyordu). Satın alınan spin sıradan bir açılış spinidir:
BONUS sembolleri makara makara iner, 2 BONUS ekrandayken kalan makaralar oyunun mevcut beklentisiyle yavaşlar (`BEKLENTI`: yalnız
ekranda duran BONUS sayısına bakar), sayı belli olunca bonus kitin giriş kartında adıyla yazar (3 Dinner Bell, 4 Feeding Frenzy, 5 Off the Leash).
- **Motor:** `mystery` + `none` artık ana oyundaki gibi doğal 0–2 BONUS gösterir (`scatterPmf(T.scatter.base)`, s=0 tabanıyla aynı
  koşullu dağılım: %67,97 / %27,56 / %4,47); önce hep 0'dı. Her boş sonuca zorla 2 koymak yapay "az kaldı" olurdu: yapılmadı.
  Yalnız Mystery'nin kitapları değişti; diğer beş modun tabloları ve kitapları bayt bayt aynı (`qa/v030/publish-karsilastirma.txt`).
- Paylar (25/33/34/8) alım menüsü kartında ve kurallarda yazılı kaldı; kural metni "spinin BONUS sayısı karar verir" diye yeniden yazıldı.

**3. Kit:** ui-core 0.2.4 (sayım sırasında ara değerler 2 ondalık, son değer kuruş altı tam): §12 sonu ve `NOTLAR.md`.

## 13. v0.4.0 (29 Kasım 2026): hareketin anlamı (Mimic Overbite reddinin dersi)

Brif: `orkestra/ORTAK-29kasim.md`. Mimic Overbite "The background is too static. The symbol win animations could be improved.
Character animations could be improved." aldı; boşta ekranın %43'ü titriyordu. Ders: **küçük titreşim hareket sayılmaz**. Underdog
aynı yöntemle yapılmıştı; üç başlıkta yükseltildi. Matematik, RGS, kitaplar, mod seti, bar, Mystery akışı, kit kopyası değişmedi.

**1. Arka plan: büyük, yavaş, okunur hareket** (`sahne-oyun.js` `huzmeKur`, `canKur`, `ruhAlayi`, `lavFiskir`, `ruzgar`, `zincirAdim`):
- **Işık huzmeleri:** mağara tavanındaki çatlaklardan dört uzun yumuşak huzme (doku kodla, bir kez: üstte parlak, yere doğru sönen yamuk);
  yan duvarlarda 17–23 sn'lik yavaş süpürme (±6–10°) ve nefes. Bonusta bonusun rengine döner.
- **Yemek Zili (Dinner Bell):** boyalı zil (`props/bell.webp`, duvar ayağı `art/build_bell.py` ile kesildi → `props/bell_hang.webp`) sağ üstte
  tavandan dört halkalık zincirle sarkar, sarkaç gibi sallanır (3,6 sn, boşta ±5,5°); köpeğin havlaması, pati vuruşu, çarpan damgası, büyük
  kazanç kademeleri, bonus uluması ve rüzgâr onu daha geniş salınıma iter (en çok ±24°, 3,2 sn'de söner); zil zincirinin arkasından gelir
  (takip hareketi). Yalnız yatayda (karar: ajan: dikeyde logo ekranın üstünü kaplıyor).
- **Sütun zinciri** (Snooze'un tasmasından sütuna) artık kendiliğinden 5,6 sn'lik yavaş salınımla sallanır; rüzgârda ~2 sn yana kalkar.
- **6–11 sn'de bir olay** (`E.ortam.yasam`): beş ruhtan oluşan **ruh alayı** mağarayı bir yandan öbürüne geçer (kapının arkasından:
  iki yanda görünür), **lav fışkırması** kapının solunda ya da sağında yerden ışık sütunu + köz atar, **rüzgâr** zili ve zinciri savurur.
  Köpek boştayken başlarıyla geçen şeye **bakar** (`bakKoy`).
- Anlamsız titreşim azaldı: hızlı titreyen iki turkuaz ışık kalktı (yerini huzmeler aldı), köz 6 → 2,5/sn, kül 3 → 1/sn, logo parıltısı
  1,3–2,9 sn → 4–7 sn. Paralaks, sis, lav ışığı, ruh ışıkları aynen.

**2. Sembol kazanç animasyonları** (`game/anim/araclar/uret-semboller.js`, tanımlar yeniden üretildi; yama kaydı `qa/v040/yama_semboller*.py`):
her ödeyen sembol eylem anında oyuncuya doğru **öne çıkar** (`$root` ölçek katmanı, sembol başına 1,0–1,17, oturmada hücresine geri
çekilir) ve kendi işini daha büyük yapar:
- `10`: iki karakter daha geniş açılıp çarpışır (22 kıvılcım), sonra **birlikte zıplar** ve ezilerek iner; iki ayrı ışık süpürmesi.
- `J`: daha derin kurulur, daha yükseğe yaylanır, zirvede kanca ucu kırbaçlar (gövde eğimi ≤ 4°), tam harf ışık süpürmesi.
- `Q`: daha ince sıkışır, delikten ışık patlarken **zıplar**, jöle salınımı büyük, pembe halka + ışık süpürmesi.
- `K`: daha yükseğe kalkar, daha sert damgalanır (ezilme 0,76). `A`: daha uzun uzar (1,42), tam harf ışık süpürmesi + ışın sütunu.
- Fener: alev daha derine çöker, daha yükseğe fışkırır (1,95), kafes zıplar ve çınlayarak sallanır (±3,5°). Lir: teller daha sert çekilir,
  son vuruşta lir zıplar. Kese: daha sert sıkılır, sikkeler %20 daha yükseğe. Miğfer: daha ağır zıplar. WILD: pati yastıkları 1,7'ye
  basar, kalkan 1,36 vurur. BONUS: biftek daha yükseğe.
- Klip denetimi ihlal 0 (tek karede sıçrama ≤ %18, yana kaçış ≤ %5, gövde dönmesi ≤ 6°); kazanç benzerliği en çok 0,78 (BONE2–BONE3).

**3. Köpek: ağırlık ve tepki** (`game/anim/araclar/uret-maskot.js`, yama kaydı `qa/v040/yama_maskot.py`): gövde (boyunları ve başları
taşıyan parça, lentonun arkasında) artık tepkileri taşır; patiler lentoda sabit kalır (kayan ayak yok, ek yeri lentonun arkasında).
- Boşta: nefeste bütün üst gövde 2,2 px kalkar, 9,6 sn'de ağırlık bir yandan öbürüne geçer (gövde ±1,1°), Snarl ve Chomp'un baş dönüşleri büyük.
- Spin başı: önce küçük kalkış (öngerilim), sonra ağırlık makaralara doğru düşer ve aşmayla oturur.
- Küçük kazanç (`bark2`/`bark3`): her havlamada gövde öne itilir, geri oturur. Büyük kazanç (`react_big`): gövde zıplar, dil savrulurken
  sağa sola sallanır, parmaklar tıkırdar. Bonus tetikleme: çömelir, ulumaya doğru bütün gövde kalkar, sonra çöker.
- **Yeni `proud` (çarpan artışı):** göstergede çarpan damgalanınca üç baş gururla dikilir: küçük çöküş → gövde kalkar, çeneler yukarı,
  kulaklar dik, gözler göstergeye, Chomp'un dili dışarıda, kuyruk hızlı.

**4. Ses:** sürekli geniş bantlı döngü yok. `tools/ses-dongu.py` her döngüyü ölçer (düzlük 200 Hz–8 kHz, 4 kHz üstü pay):
`amb_cave` saf alçak uğultu (merkez 71 Hz, düzlük 0,002, 4 kHz üstü 0); hiçbir döngü kırmızı değil (`qa/ses/dongu.json`). Yeni ses yok.

## 14. v0.6.0 (1 Aralık 2026): ad Hellfetch, sosyal modda ödeme tablosu

Engine Support'un 1 Aralık'taki iki Issue'su. Matematik, motor, mod adları, kitaplar **değişmedi**.

**1. Ad.** Yeni ad **Hellfetch** (şef kararı). "Hell" + "fetch" (getir oyunu): cehennem kapısındaki köpek kemik kapıyor. `orkestra/stake-adlar.txt`
(9.773 satır, 1 Aralık): `hellfetch` 0 sonuç; en yakınlar "Fetch Frenzy" (LMBT), "Hell Forge", "Hellfoil", "Hellshot" (aynı değil). Yasak
kalıp yok.
- **Logo** (`game/assets/logo/logo.webp`, 560×354, kaynak `art/gen/raw/logo_hf2.png`, kesim `art/build_logo_hf.py`): eski logonun tarzı aynen:
  tombul, pahlı erimiş altın harfler, koyu kontur, çatlak kara demir levha. İki satır **HELL / FETCH**. Espri: son H'nin sağ üst köşesinden
  dişli bir **ısırık** kopmuş (ısırık kenarında kızgın turuncu çekirdek); levhanın altından iki halkalı zincirle **boş pirinç künye**
  sarkıyor (oyunun künye mekaniği). Eski logo `qa/v060/logo-underdog.webp`.
- Logo boyutu artık dokunun kendisinden okunur (`sahne-oyun.js` `LW/LH`; eski sabit 554×391). Yatayda sol üst, dikeyde tahtanın üstünde ortalı.
- Görünen her yerde ad: `index.html` `<title>`, `oyun.js` `AD` (kit yükleme/giriş/replay/kurallar buradan okur), `tools/ayar.json` `ad`
  (paket dosya adları `Hellfetch-v0.6.0-*.zip`), `package.json` açıklaması. Oyun içi metinlerde ad geçmiyordu (kurallar, paneller, bonuslar).
- Bonus başlık levhaları (Dinner Bell, Feeding Frenzy, Off the Leash, One Big Bite) adı taşımadığı için değişmedi.

**2. Sosyal modda ödeme tablosu yoktu.** `oyun.js` `sosyal()` kurallar nesnesini JSON metnine çevirip yasak kelime listesini (`\bpay\b` →
"award") **bütün metne** uyguluyordu; kitin okuduğu bölüm anahtarı `pay` da `award` oldu, kit "Symbol wins" sekmesini boş çizdi. Şimdi
dönüşüm yalnız **metin değerlerine** uygulanır (anahtarlar, `tip`, `gorsel` dokunulmaz; sayılar sayı kalır). `tools/checks.js` `social`
grubu Game Info'yu normal mod (USD) ile sosyal mod (XGC) arasında aynı bahiste karşılaştırır: bölümler ve sırası, her bölümde metin bloğu,
özellik, sembol, satır, resim sayısı; Symbol Wins'te 9 sembol, aynı 9 resim, 27 satır ve aynı tutarlar.

