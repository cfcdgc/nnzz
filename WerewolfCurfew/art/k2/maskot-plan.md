# Kurt adam (eski hancı) — montaj planı

Kaynak çizim `maskot-tam.png` (1024×1536, şeffaf; oyundaki poz: başı sağ üstte, sağ kol aşağı uzanmış, gövde bel hizasında kesik).
Oyunda görünen: baş + boyun yelesi + omuz + sağ kol + el. Gövdenin geri kalanı kapının arkasında; görünmez.
Kural: mesh bükme yok, `tex` takasıyla hareket yok (yalnız göz kırpma); her parça kodla her karede döner/kayar/ölçeklenir.

## 1. Ayrı kesilecek parçalar (arkadan öne)
| # | Parça | Eklem (pivot) | Eklemi örten kenar |
|---|---|---|---|
| 1 | Gövde + yırtık yaka (statik taban) | — | çerçevedeki **kıymıklı delik kenarı** (ayrı sprite, en önde) gövde kesimini örter |
| 2 | Üst kol + yırtık ekose yen | omuz | gömleğin yırtık omuz dikişi (gövde parçasının kenarı) üstte |
| 3 | Ön kol (çıplak kürk) | dirsek | **yen ağzının yırtık saçakları** ön kolun üstünde (yen parçası önde çizilir) |
| 4 | El + dört parmak + başparmak (tek parça) | bilek | bilekteki **kürk püskülü** (ön kol parçasının ucunda, elin üstünde) |
| 5 | Pençe tırnakları (tek grup) | elin parmak uçları | parmak ucu kürkü; tırnak grubu kazırken 4–6 px öne/aşağı kayar |
| 6 | Kafa (üst çene, burun, alın, göz çukurları) | boyun | **boyun/göğüs yelesi** (gümüş-beyaz kürk) kafanın altında önde |
| 7 | Alt çene + dil + salya | çene eklemi (yanak arkası) | **yanak kürkü** (kafa parçasının kenarı) alt çenenin üstünde |
| 8 | Sağ kulak, sol kulak | kulak kökü | kafa kürkü; sol kulak **gece takkesinin** altında |
| 9 | Gece takkesi + ponpon | kulağa takılı ucu | ikincil hareket (yay): kafa dönünce gecikmeli sallanır; ponpon ayrı yaylı uç |
| 10 | Sarı göz (açık), göz kırpma kapağı | — | yalnız göz kırpmada kapak takası (izinli) |
| 11 | Yaralı kapalı göz | — | kafa parçasının içinde, statik |
Yüzü örten nesne yok; kopuk uzuv yok (kol → el → tırnak zinciri hep bağlı, katman sırası hiç değişmez, hiçbir parça belirip kaybolmaz).
Kesim notu: kesimleri bağlı parçalara göre yap (düz çizgiyle değil); her eklemde örtüşme payı ≥ 8 px, örten kenar opak.

## 2. Tepkiler (olay → hareket; hepsi hazırlık → eylem → oturma, overshoot + ease)
| Olay | Hareket |
|---|---|
| Boşta | 3,5 sn nefes (gövde+baş 2 px yukarı-aşağı, yele 1,5° salınım); takke gecikmeli sallanır; 3–6 sn'de göz kırpma; 6–10 sn'de koklama (burun 2 px, kulak titrer); göz son duran sütuna bakar (göz bebeği 3 px) |
| Spin başı | öngerilim: baş deliğe 10 px geri çekilir, kulaklar yatar (180 ms) → makaralar dönünce öne atılır (overshoot 6 px), el direği sıkar (tırnaklar 3 px gömülür) |
| Makara durması | her durmada kulak seğirir; son sütunda baş o sütuna döner |
| Pençe wild (spin başında 0–3 hücre) | kol geri çekilir (hazırlık 200 ms) → el hücrenin üstüne hamle (eylem 160 ms, ease-out) → tırnak kalası deler, kıymık sıçrar → el yaylanarak direğe döner (overshoot) |
| Küçük kazanç (hat) | el hattın başına uzanır, hat boyunca üç çizik kazır (hazırlık → kazıma → kıymık), çizik altın parlar ve söner; kurt sırıtır (alt çene 6°) |
| Ay evresi ilerler | baş yukarı ay penceresine döner, kulaklar dikilir, sarı göz parlar; dolunayda kısa uluma |
| Büyük kazanç | uluma: baş 18° geri, çene tam açık, takke havaya kalkıp yaylanarak düşer, kapı sarsılır (çerçeve 4 px), toz ve kıymık |
| Bonus tetikleme | omuzlar delikten taşar (gövde 20 px öne), çerçevede çatlak açılır, takke düşer ve el onu yakalayıp başına geri koyar (mizah) |
| Gizli Unhinged | iki el kapıyı menteşeden söker; tahta 6×6'ya açılır (ayrı geçiş sahnesi) |
| Mystery Moon | baş kapı aralığından bakar, göz sütunları tarar; 2 ay sembolü düşünce nefesini tutar (yavaşlama süresince donuk, kulak titrer) |
| Kayıp | burnundan solur, gözünü devirir (0,5 sn) |
Hareket doğruluğu: el kayarken parmak uçları direğe yapışık kalır (kayan ayak gibi "janky" olmasın); takke ve yele yönü baş dönüşünü takip eder, ters salınmaz.
Kontrol: maskot oyunun içinde tam boy bir kez görülecek (Badger dersi) — sahne aşamasında.
