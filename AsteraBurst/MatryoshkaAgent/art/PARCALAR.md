# AB3 Matryoshka Agent — parça listesi (sanat dalgası 2, 1 Aralık 2026)

Sahne ajanı bunu okur. Bütün parçalar `art/parca/<grup>/`, şeffaf PNG (alfa 0–255), boylar piksel. Pivot = parça kutusu içinde 0..1
(`[x, y]`, `API-kukla.md` §2 ile aynı). Sol/sağ = **ekrandaki** sol/sağ. Hepsi kodla üretilebilir/yeniden üretilebilir:
`python art/gen/kes2.py` (ham sayfaları keser) → `python art/gen/uret.py` (alfa, rakam atlası, ışık/gölge/kar, mağaza) →
`python qa/sanat/kontrol.py` (kontrol sayfası). Ham sayfalar `art/gen/raw/`, istemler `art/gen/istem/`.
Kurulmuş örnek (kod): `qa/sanat/kontrol.py` (`PIV`, `BAG`, `kol_cozum` iki kemik IK, `bebek()` istifleme) — sahnede aynı sayılar.

K2 ajanının 21 küçük parçası (`art/parca/*.png`, kök) yerinde duruyor; aşağıdakiler onların yerine geçer:
`bebek1-4_*`, `siyah_*`, `altin_*` → `bebek/`; `levha*`, `mikrofilm` → `nesne/`; `casus_bas_*` (kürklü, eski kesim) → `casus/bas_*`;
`casus_kol_*` (tek parça kol) → `casus/ustkol_*`+`onkol_*`+`el_*`. `casus_acma_pozu.png` (tek parça açma pozu) yedek olarak kalır.

## 1. Bebekler `bebek/` (dev ×1 bebeği için büyük: kapalı bebek ~1.270–1.320 px)

| Parça | Boy | Pivot | Not |
|---|---|---|---|
| `general_ust/alt`, `balerin_ust/alt`, `casus_ust/alt`, `bilim_ust/alt`, `satranc_ust/alt`, `astronot_ust/alt` | üst ~660–690×805–853, alt ~655–670×563–597 | alt: `[0.5, 1.0]` (taban ortası); üst: `[0.5, 1.0]` (kesik kenar ortası) | 6 yüz (kırmızı lake). Hepsi aynı siluet: iç katmanlar aynı parçaların ölçeklenmişi |
| `siyah_ust/alt` | 688×855 / 684×585 | aynı | çift ajan (siyah lake, gümüş) |
| `altin_ust/alt` | 694×894 / 680×588 | aynı | altın bebek (Red Square); içi kırmızı kadife. Kenara gömülü hale silindi: parıltı kodla `isik/altin_hale.png` |
| `ic_kucuk` | 583×1029 | `[0.5, 1.0]` | en içteki küçük bebek, **tek parça, açılmaz** |

**İstifleme (kapalı bebek):** üst yarının alt kenarı, alt yarının üst kenarından **alt yarı yüksekliğinin %24,5'i** aşağıya oturur
(`ORT = 0.245 × alt.h`): böylece üst yarı alt yarının ağız elipsini ve ön altın halkasını örter, dikiş üst yarının kendi altın halkasıdır.
Kapalı yükseklik = `ust.h + alt.h − 0.245·alt.h`. Açılma: üst yarı yalnız **y**'de kalkar (+ en çok ±8° eğilme); alt yarı yerinde.
Açık bebeğin içi: alt yarının çizili oyuğu görünür; içteki bebek alt yarının **arkasında** çizilip alt yarının ön dudağı (alt yarı, üstten %13
kırpılmış kopya) önüne konur (`kontrol.py bebek(ic=…)`). İç katman ölçeği: dışa göre ×0,78 (K2: 100/80/62/46 %), en çok 6 katman; en içte
`ic_kucuk` ya da `nesne/mikrofilm`. Katman sırası (tasarım): general → balerin → casus → bilim → satranç → astronot (oyunun kararı).

## 2. Oyun nesneleri `nesne/`

| Parça | Boy | Pivot | Katman / not |
|---|---|---|---|
| `oyuk_alt` | 593×330 | `[0.5, 0.5]` | boş alt yarının ağzı (yalnız iç duvar + altın halka): alt yarının ağzına, genişlik = alt yarı eni × 0,9, merkez alt yarının `[0.5, 0.11]`'i |
| `oyuk_ust` | 556×460 | `[0.5, 0.15]` | geriye devrilen üst yarının altı (iç oyuk görünür); üst yarı >25° devrilirse doku takası yerine çapraz soldurma |
| `mikrofilm` / `mikrofilm_parlak` | 553×384 | `[0.5, 0.5]` | kırmızı rulo; ışık hali = `mikrofilm_parlak` + `isik/mikrofilm_hale.png` (add, nabız) |
| `levha1_mavi`, `levha2_mor`, `levha3_altin` | ~471–487×208–210 | `[0.5, 0.5]` | rakamsız değer levhası, bebeğin ön tabanına; değer basamağı = malzeme |
| `lamba` | 626×547 | `[0.5, 0.0]` (zincir kancası) | abajurlu sarkık lamba, zincirden salınır; ampul lamba yüksekliğinin ~%80'inde |

## 3. Masa `masa/masa.png` 2048×607 (tam genişlik, şeffaf zemin)
Pivot `[0.5, 0.0]`. Üst %58'i yeşil çuha (bebekler burada durur; ×5 tabanı masa boyunun ~%52'si, ×10 arka sıra ~%30, ön sıra ~%55), altı
pirinç köşeli ön yüz ve anahtar deliği (bar bunun üstüne biner). Gölge: `golge/masa_ust_golge.png` 2048×352 (masanın çuhasıyla aynı
genişlik ve yer, multiply, yalnız masa üstünde) + her bebeğin altına `golge/bebek_golge.png` (640×150, `[0.5,0.5]`, multiply, eni bebek ×1,15).

## 4. Casus kuklası `casus/` (ağ bükme yok; ek yerleri kostüm kenarının altında)

| Parça | Boy | Pivot | Bağlandığı yer (ebeveyn parçada 0..1) | Z (küçük = arkada) |
|---|---|---|---|---|
| `ustkol_sol` / `ustkol_sag` | 411×536 / 412×533 | `[0.62,0.14]` / `[0.38,0.14]` (omuz başı) | gövde `[0.07,0.40]` / `[0.93,0.40]` | 1 (gövdenin **arkası**: omuz kürk yakanın altından çıkar) |
| `govde` | 906×1008 | `[0.50,0.60]` | kök | 2 |
| `bas_soguk`, `bas_kas`, `bas_sevinc`, `bas_saskin` | ~475–484×653–656 | `[0.46,0.97]` (boyun dibi) | gövde `[0.50,0.245]` | 3 (gövdenin önünde) |
| `govde_yaka_on` | 906×1008 (gövdeyle aynı tuval) | `[0.50,0.60]` | gövdeyle aynı yer | 4 (boynun dibini önden örten kürk pervazlar; kesik kenarları yumuşak) |
| (tutulan bebek yarısı) | — | — | eller arasında, `k.tak` | 5 |
| `el_tutan_sol` / `el_tutan_sag` | 429×398 / 429×396 | `[0.08,0.70]` / `[0.92,0.70]` (eldiven bileği) | önkol `[0.62,0.84]` / `[0.38,0.84]` | 6 (bilek kürk mansetin altına girer) |
| `el_acik_sol` / `el_acik_sag` | 447×468 / 444×470 | `[0.24,0.10]` / `[0.76,0.10]` | aynı | 6 |
| `onkol_sol` / `onkol_sag` | 390×529 / 385×529 | `[0.32,0.12]` / `[0.68,0.12]` (kapalı dirsek ucu) | üst kol `[0.30,0.86]` / `[0.70,0.86]` | 7 (kapalı dirsek ucu üst kolun açık ucunu örter; kürk manşet eli örter) |
| `bonus_poz` | 1022×1287 | `[0.5, 1.0]` | tek parça bonus pozu (altın bebek + mikrofilm, sevinç); kuklanın yerine çapraz soldurmayla | — |

- Eller: tutan el **bebeğin yan kenarını** kavrar; bilek noktası bebek kenarından `0.62 × el eni` dışarıda (`kontrol.py hed`), parmaklar
  kenarın ~%35'ini örter, yüzü kapatmaz. Bütün ellerde 4 parmak + 1 başparmak (kusur avında sayıldı).
- Kollar iki kemik IK ile hedefe uzanır (`kol_cozum`; dirsek dışa: sol `+1`, sağ `−1`). Güvenli yay önerisi: üst kol `arc [-35, 70]`,
  önkol `arc [-80, 80]` (sol için; sağda ayna). Baş `arc [-8, 8]`, baş ifadesi doku takası (göz kırpma ve ağız için ayrı parça yok).
- Oyun ölçeği: ×5 kompozisyonunda kukla ×0,27 (gövde ~245 px eni 1280×720'de); ×1'de daha büyük olabilir (kaynak 1:1).

## 5. Rakam atlası `rakam/` (oyunun kendi boyanmış rakamları)
`rakam_mavi.png/.json`, `rakam_mor.png/.json`, `rakam_altin.png/.json`: karakterler `0–9`, `x` (çarpım işareti), `.`, `K`; tasarım glif boyu
160 px (`glyphHeight`), `baseline` json'da, kare kutuları `frames`. Değer basamağı = renk: mavi (gümüş-mavi) < mor < altın (levhalarla aynı
sıra). 46 px'te okundu (kompozisyon); 60 px hedef rahat. Harfleri arası `−4 px` (tasarım ölçeğinde) bindirme ile yaz.

## 6. Arka plan `arkaplan/` (arkadan öne)
1. `disari_169.jpg` 2048×1152 / `disari_916.jpg` 1152×2048: pencere dışı karlı şehir (kubbe uçları top/sivri, haç yok), pencere kutusunu %8
   payla kaplar (paralaks için ±%4 kaydırılabilir). Ham: `art/gen/raw/disari.png` 2048×1536.
2. `kar_uzak_169/916.png`: uzak kar (dikeyde dikişsiz döngü; yavaş aşağı kaydır).
3. `oda_169.png` / `oda_916.png`: oda, **cam şeffaf** (16:9 cam kutusu x357–1685 y160–623; 9:16 x189–962 y200–1001).
4. (lamba + ışık konisi, casus, masa, bebekler)
5. `kar_yakin_169/916.png`: yakın büyük kar (hızlı kaydır, en önde, düşük opaklık). Tek tane sprite: `kar_tane1-3.png` (24/48/96).
Önizleme bileşimi: `oda_tam_169.jpg`, `oda_tam_916.jpg` (oyunda kullanılmaz).

## 7. Işık `isik/` (hepsi yumuşak, merkezden söner; sert kenarlı ışın yok)
| Parça | Blend | Not |
|---|---|---|
| `lamba_isik` 1100×1250 | add/screen, pivot `[0.5,0]` | lamba konisi, lambanın ampulüne bağlı, salınımla döner |
| `lamba_parilti` 700×700 | add | ampul halesi |
| `mikrofilm_hale` 900×900, `altin_hale` 1400×1600, `siyah_hale` 900×1000 | add | mikrofilm / altın bebek / çift ajan parıltısı (nabız) |
| `deepcover_perde_169/916` | multiply | Deep Cover: oda lacivert-mor, pencere açık kalır |
| `deepcover_huzme` 600×1500 | add, pivot `[0.5,0]` | projektör hüzmesi, yavaş tarar |
| `redsquare_parilti_169/916` | screen/add | Red Square: pencereden ve alttan kırmızı-altın parıltı |
| `redsquare_isinlar` 1600×1600 | add, merkez | yavaş dönen yumuşak ışın yelpazesi (blur yok) |

## 8. Logo ve arayüz yuvaları
- `logo/logo.png` 1505×821, şeffaf, yazım `MATRYOSHKA AGENT` (O = bebek yüzü). Oyunda sol üst ~%20 G.
- `ui/amblem_safehouse` 509×534, `ui/amblem_deepcover` 516×535, `ui/amblem_doubleagents` 1024×1024 (ante): alım kartı amblemleri (yuvarlak).
- `ui/kart_safehouse`, `ui/kart_deepcover`, `ui/kart_redsquare` ~647×950: özel tur giriş/toplam kartı görselleri (opak dikdörtgen).
- `ui/panel1_katman`, `ui/panel2_ciftajan`, `ui/panel3_mikrofilm` ~640×666: giriş ekranı 3 paneli (opak kare). Hepsi yazısız.

## 9. Mağaza `store/`
`bg-16x9.png` 1920×1080, `bg-3x4.png` 1224×1632 (oda + pencere dışı + kar; tahta/yazı/karanlık kenar yok), `fg-3x4.png` 1224×1632 (şeffaf,
yarı gerçekçi casus, flare; figür %94 ölçek, saç üstü %3 pay, alt %20 yumuşak sönüm), `fg-16x9.png` 1536×864 (şeffaf, casus sağda, alt %15
sönüm). Kaynak: `art/gen/raw/fg_3x4_v2.png`, `fg_16x9.png`. `kapak-taslak*.png` K2'nin taslakları.
