# Medusa — montaj planı (K2, 2 Aralık 2026)

Kaynak: `maskot-tam.png` (1536×1024, şeffaf; oyundaki poz: üst gövde sağda, sağ kol sola uzanıp kaidenin üst pervazında yatıyor,
sol el yanakta, belden aşağısı yılan kuyruğu ve sola kıvrılıp tahtanın arkasına giriyor). İkinci poz `maskot-poz-yanak.png`
(dirsek aşağıda, sıkılmış/boşta yüz ifadesi için kaynak; gövde montajında kullanılmaz). Mesh bükme yok; her parça katı, yalnız döner/kayar.

## Yerleşim (k2-dizilim.png, 1280×720)
- Ölçek 0,42; yüz merkezi x ≈ 1130, kaidenin sağ üst köşesinin sağında. Kol pervaz üstünde (çerçevenin önünde), göğüs, bel ve kuyruk
  kaidenin **arkasında** (çerçeve kuyruğu ve gövdenin bir kısmını örter; kesik kenar görünmez). Tahtanın sol ve alt kenarını saran kuyruk
  kaide sayfasının (`art/gen/raw/cerceve.png`) parçasıdır; görsel olarak aynı kuyruk.
- Katman sırası (arkadan öne, hiç değişmez): kuyruk-bel → gövde (zırh + chiton) → sol kol → baş → saç yılanları (arka sıra) → kaide
  çerçevesi → sağ kol (pervaz üstünde) → saç yılanları (ön sıra, pervaza sarkanlar).

## Ayrı kesilecek parçalar ve eklemler
| Parça | Eklem (pivot) | Eklemi örten kenar |
|---|---|---|
| Gövde (zırh + chiton + bel) | kök; nefeste y'de 1–2 px, eğilmede 2–4° döner | bel, kaidenin arkasında |
| Sağ kol (omuzdan tırnağa tek parça, düz kol) | omuz | omuzdaki mor chiton drapesi (kolun üstüne biner) + üst kol tunç bileziği |
| Sağ el işaret parmağı ucu | yok; el tek parça kalır, "dokunma" kolun 3–5° inişiyle | — |
| Sol kol (üst kol + yanaktaki el) | omuz, chiton drapesi altında | bilek tunç bileziği eli ön kola bağlar |
| Baş (yüz, taç, saçın kökü) | boyun, zırhın yüksek yakasının altında | yaka |
| Gözler: iris+bebek, üst göz kapağı | göz yuvası içinde kayar; kapak kodla iner (göz kırpma tek takas izinli) | yüz katmanı |
| Ağız (sırıtış / açık "tıs" / öpücük) | dudak bölgesi | yüz |
| 12 saç yılanı, ayrı ayrı | başın içine gömülü köklerinden döner (±8–15°), dil ayrı küçük parça | baş kütlesi kökü örter |
| Kuyruk ucu (altın halkalı, sağ alt) | halkanın altından | altın halka |

Yüzü örten nesne yok (yanaktaki el çenenin yanında, gözlerin altında). Kopuk uzuv yok: kollar omuz drapesinin altından çıkar.
Oyunda maskot tam boy bir kez görülecek (Badger dersi) — K2'de yalnızca dizilimde görüldü.

## Tepkiler (her biri hazırlık → eylem → oturma, overshoot + ease)
- **Boşta:** gövde nefesi (3,5 sn), yılanlar sırayla ayrı fazlarda sallanır, biri ara sıra dilini çıkarır; 4–7 sn'de bir göz kırpma; gözler
  tahtada gezinir; 9–12 sn'de bir tırnağıyla pervaza tık tık vurur (kol 3° iner-kalkar).
- **Spin:** baş öne eğilir (öngerilim), gözler makaraları takip eder, yılanlar aşağı uzanır.
- **Küçük kazanç:** göz kısılır, kazanan sembole bakar; tek yılan o sütuna doğru uzanıp tıslar.
- **Taşlaşma / çarpan (oyunun imzası):** hazırlık: baş geri çekilir, göz kapakları iner; eylem: gözler açılır, iris parlar, bakış çizgisi
  sembole iner, sembol gri taşa döner (aşağıdan yukarı taş dalgası, kırıntılar), kaidesi altından çıkar, çarpan kaideye kazınır;
  oturma: Medusa memnun sırıtır, saç yılanları "alkışlar" gibi sallanır.
- **Büyük kazanç:** kahkaha: baş geri, omuz sarsılır, bütün yılanlar dışa açılır; kuyruk ucu çerçevede dalgalanır (dönen parçalarla).
- **Bonus girişi:** kol pervazdan kalkar, el izleyiciye "gel" işareti (kol pivotunda 20–30°), yılanlar tahtaya sarkar.
- **Kayıp:** omuz silker, sıkılmış göz devirme (`maskot-poz-yanak.png` ifadesi).
- **Gizli bonus (Unveiled):** taç parlar, gözler tamamen açılır (ilk kez), sahne ışığı mora döner.
