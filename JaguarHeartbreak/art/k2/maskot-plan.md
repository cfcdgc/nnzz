# Jaguar savaşçı: montaj planı (K2, 2 Aralık 2026)

Kaynak poz: `maskot-tam.png` (1024×1536, şeffaf). Bu poz **oyundaki pozdur**: sol pençe 6. makaranın kenar taşını kavrar, sol ayak
sağ yamaçtaki basamakta, sağ ayak plazada, sağ kol havada yakut kalbi diske doğru tutar. Kontrol: yüzü örten nesne yok, iki kol ve iki
bacak gövdeye bağlı, her pençede dört tırnak (`maskot-onizleme.jpg`, tam boy bakıldı).
Yöntem (kurallar): **mesh bükme yok**, katı kesme parçalar; her eklem bir kostüm/altın bilezik kenarının **altında** döner; parça
katman sırası hiç değişmez; hiçbir parça belirip kaybolmaz. Parçalar son sanatta **ayrı sayfada, aralarında şeffaf boşlukla** üretilir
(bu karedeki tek parça poz kesilmez; kesim yalnız eklem yerlerini göstermek için).

## Parçalar (arkadan öne katman sırası)
| # | Parça | Eklem (pivot) | Eklemi örten kenar |
|---|---|---|---|
| 1 | Kuyruk 3 dilim (kök, orta, siyah uç) | kök kalçada | kök peştamalın arka kenarının altında; dilimler birbirinin altına ~%20 biner |
| 2 | Sağ bacak: uyluk / baldır+ayak | kalça, diz | uyluk peştamal eteğinin altında; ayak bileği altın halkanın altında |
| 3 | Sol bacak (kaldırılan): uyluk / baldır+ayak | kalça, diz | aynı |
| 4 | Sağ kol (kalp kolu): üst kol / ön kol+pençe | omuz, dirsek | omuz zırh yeleğinin kol oyuğunun altında; dirsek üst koldaki altın bandın altında; bilek altın bileziğin altında |
| 5 | Yakut kalp | pençenin içinde, pençeye bağlı | pençe parmakları kalbin önünde ayrı ince katman (kalp pençeden kopmaz) |
| 6 | Gövde + kapitone kırmızı zırh + peştamal üst | kök | (ana parça) |
| 7 | Peştamal ön kanadı | bel | kemer altın şeridinin altında; ikincil sallanma |
| 8 | Sol kol (tutunan): üst kol / ön kol+açık pençe | omuz, dirsek | yelek kenarı, altın kol bandı, bilezik |
| 9 | Baş (çene ayrı) | boyun | yeleğin yaka kenarının altında |
| 10 | Alt çene / ağız | çene eklemi | yanak kürkünün altında; ağız takası (kapalı sırıtma, açık kükreme) izinli tek `tex` takası |
| 11 | Gözler (göz kırpma kapağı, bebek) | — | kodla: göz kırpma ve bakış (diske, makaralara, oyuncuya) |
| 12 | Ketzal tüyü tacı 2 katman | alın bandı | altın alın bandının altında; ikincil sallanma, gecikmeli takip |
| 13 | Yeşim küpeler | kulak | sarkaç sallanması |

## Tepkiler (her biri her karede hesaplanır, ease + overshoot; flipbook yok)
- **Boşta:** gövde 3,5 sn'de bir nefes (yukarı-aşağı 4 px + 0,8° dönme, bütün figür), kuyruk S salınımı (3 dilim, faz farklı),
  tüy tacı ve küpeler gecikmeli takip, 3–6 sn'de göz kırpma, 6–9 sn'de bir diske bakış, kalp hafifçe nabız atar (ölçek 1→1,04).
- **Spin:** öngerilim: dizler bükülür (bütün figür 10 px çöker), tutunan pençe sıkar, baş makaralara döner; durunca hafif yaylanma.
- **Küçük kazanç:** sırıtır (ağız takası), kalp parlar, bir basamak zıplayıp geri oturur (ağırlık, iniş ezilmesi yok: katı parçalar,
  yalnız yer değiştirme + dönme).
- **Kazanan yol (asıl iş):** jaguar yol boyunca basamaktan basamağa sıçrar (yay yörünge, 0,18–0,25 sn/sıçrama), son hücrede
  sembolün kalbini söker (sembol "kalp sökülme" kazanç klibi), kalbi diske fırlatır; kalp iz bırakarak uçar, halka yanar, jaguar
  takip hareketiyle dengesini bulup yamaçtaki yerine döner.
- **Çarpan (halka yanınca):** başını kaldırıp kükrer (çene açık, tüyler savrulur), göğsüne vurur.
- **Büyük kazanç:** tepeye tırmanır, iki kolu havada kalple diskin önünde durur; ekran kenarına uzanmaz.
- **Bonus girişi:** davul vuruşlarıyla basamakları tırmanır (War Drums / Fifth Sun), gizli bonusta piramit düzleşirken zıplayıp
  geniş tahtanın üstüne konar.
- **Mystery Sun:** BONUS taşları inerken her taşa bakar; 2 taştan sonra çömelir, nefesini tutar (yalnız ekranda görünene bağlı).
- **Kayıp:** omuz silker, kuyruğu sert çırpar, sonra boşta.
- **Doğruluk:** tutunan pençe kenar taşından kaymaz (pivot taşa sabit, gövde ona göre döner); ayak basamağa basar, kaymaz.
