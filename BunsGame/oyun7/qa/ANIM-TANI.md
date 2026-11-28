# Roll Model v1.0.0 — animasyon denetimi (27 Kasım 2026, sanat/anim ajanı)

Kaynak: `game/anim/*` tanımları, `game/sahne-oyun.js`, kit denetimi `game/anim/klip-denetim.txt`, 26 Kasım kareleri
(`orkestra/kanit/BG7-oyun-kazanc.jpg`, `BG7-klipler.jpg`). Ret etiketi "Poor animations"; ORTAK.md ders 2: miktar değil kalite ve doğruluk.

| # | Ne | Zayıflık (neden "poor" okunur) | Bu turda |
|---|---|---|---|
| 1 | Yüksek semboller (zar, kokteyl, rulo, elmas) | Klipler iyi kurulmuştu ama nesneler jenerik; zarın "çift altı" takası ve elmasın ışık koşusu küçük hücrede (77 px) seçilmiyordu | Yeni nesneler, yeni hikâyeler: pompa iki yudum alıp altın fışkırtır; kaktüs şapkasını atar, iki kez kol şişirir, şapka başına oturur; Cadillac hidrolikle iki kez zıplar, egzoz pufu; skarabe altın kanatlarını açıp üç kez çırpar, havada asılı kalır, kanatlar kapanarak iner. Hepsi hazırlık → eylem → oturma, 1,24–1,3 sn |
| 2 | Düşük harfler | Tek glif; ez-uzat + parıltı; ince harfte hareket görünmüyordu | Kalın hacimli yeni harflerle aynı imzalar (10 jeton gibi çevrilir, J yay, Q neon halka, K tekme, A jumping jack) 90 px hücrede okunur |
| 3 | Kazananların topa uçuşu | Kopya yayla uçuyor, varınca top yalnızca %4 eziliyordu; çarpan rakamı yalnızca boy atlarken değişiyordu; uçuş başında patlama yok | Her yapışmada top şişer (o yönde ez + %8 nabız), halka göstergenin dolan dilimi parlar; patlayan hücrede sembol renginde kıvılcım + toz; boy atlamada rakam eskiden yeniye sayar (vardı) |
| 4 | Böceğin itme döngüsü (One Big Roll) | Görünüm sabit hızla kayarken bacaklar sinüsle dönüyordu: **ayaklar zeminde kayıyordu** | Ayak kilidi: her karede yere basan arka ayak bulunur, görünüm o ayak yerinde kalacak kadar ilerler (yol bacaklardan çıkar); döngü hızı gereken yola göre ayarlanır |
| 5 | Büyük kazanç kademeleri | Böcek yerinde zıplıyor, "havalanma" 3 px (görünmüyor); kademe yalnızca logo başlığını değiştiriyordu | Kademe 1: kutlama + top nabzı + sikke; kademe 2: top kirişte yerinde döner, tabela çakar, sikke fıskiyesi; kademe 3: kanatlar açılır, gökyüzü bir kez çakar, ışınlar büyür |
| 6 | Boş spin / bonus tetiği | Tepkiler vardı (omuz silkme, çakıl, kanatlı zıplama) | Korundu; düzen değişince konum doğrulandı |
| 7 | Bonus giriş/çıkış | Top kameraya gelip ekranı siliyor, sahne değişiyor | Korundu (yeni düzende topun başlangıç noktası güncellendi) |
| 8 | Boşta | Tahta sırayla bir sembol oynatır; arka plan katmanları | Korundu; arka plan sakinleştirildi (soluk/yumuşak levha); ölçüm ≤ %12 hedefi |

Kit denetimi (yeni klipler): ihlal 0; benzerlik uyarısı 2 (iniş: H1~L5 0,88, H2~H4 0,93; kazanç klipleri hepsi ≤ 0,81).
