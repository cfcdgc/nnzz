DURUM: bitti

# AW29 Jaguar Heartbreak: sanat durumu (2 Aralık 2026, sanat ajanı, DALGA3-4 bölüm B)

Kontrol sayfası: `orkestra/kanit02/AW29-sanat.jpg`. Sayfadakiler:
- 1280×720 kodla dizilmiş ekran
- gizli bonusun düz tahtası
- yılan
- semboller (statik / aktör / kazanç pozu / 60 px)
- maskot pozları
- kapak
- nesneler, fx, logo

Stil K2'deki gibi: AW tam hacimli stilize boyama. Her istem bu oyunun kendi diliyle sıfırdan yazıldı (`art/gen/istem/`); ortak şablon kullanılmadı.

## Dosyalar (oyunun yüklediği: `game/assets/art/`, 2,7 MB)

### Semboller
- Dosyalar: `sym.webp` ve `sym.json`.
- 12 statik sembol ve 20 kazanç-hikâyesi parçası (texScale 2,4).
- Parça yerleşimi, pivotlar ve hareket notları `art/parcalar.json` → `semboller` içinde.

| Sembol | Parçalar |
|---|---|
| Kalp | sol yarı / sağ yarı / tepe |
| Maske | gövde / çene |
| Kafatası | gövde / çene / kırmızı göz parıltısı |
| Tüy | arka yelpaze / ön tüy |
| Kakao | kabuk / kapak |
| WILD | obsidyen disk / jaguar başı / çene / kurdele |
| BONUS | ışın halkası / güneş taşı / kurdele |

- Harfler tek parçadır.
- Spark efekti eklenir (add).

### Maskot
Dosyalar:
- `maskot.webp` ve `maskot.json` (atlas)
- `maskot/*.webp` (25 ayrı parça)
- `maskot/parcalar.json` (`art/parcalar.json` kopyası)

### Çerçeve: `cerceve/`
| Dosya | Ne |
|---|---|
| `piramit.webp` | Basamaklı piramit; makaralar 5-6-7-7-6-5, alt hizalı, hücre 74 tasarım px. |
| `piramit_duz.webp` | Night of the Jaguar: bütün makaralar 7 hücre. |
| `basamak1/2/5/6.webp` | Kısa makaraların üstündeki taş bloklar. Gece bonusunda iner. |

### Güneş diski: `disk/`
- `disk_kapali` ve `disk_acik`
- `halka1–5`: ayrı, ışıklı halka sprite'ları
- `isinlar`
- `gobek`: güneş çekirdeği, seviye 6–9

### Diğer
| Klasör | İçerik |
|---|---|
| `arkaplan/uzak.webp` | Orman ve gökyüzü. Tahtadan parlak, alt %12 koyu ve sakin. |
| `nesne/` (9) | Yılan heykeli, mangal, alev, monstera, palmiye, sarmaşık, kuş gövdesi + iki kanat karesi. Hepsi ayrı hareketli. |
| `fx.webp` / `fx.json` | Siyah zemin, toplamalı (add) karışım. |
| `logo/logo.webp` | "JAGUAR HEARTBREAK" doğru yazıldı. |
| `logo/kalp.webp` | Çatlak yakut kalp süsü. |
| `bonus/` (6) | Her özelliğe bir giriş amblemi: Obsidian Strike, Fifth Sun, Feathered Serpent, Night of the Jaguar, Mystery Sun, War Drums. |

### Yılan: `yilan/`
- `govde`, `bas` ve `cene` ayrı parçalar.
- Matematikteki `serpent` olayı için: yılan makaraya sarılır, başı 1–2 hücreye vurur, o hücreler WILD olur.
- Pivotlar `sahne.json` → `yilan` içinde.

### `art/` (yalnız kaynak ve kontrol, pakete girmez)
| Dosya | Ne |
|---|---|
| `sahne.json` | Bütün sahne katmanları, boyutlar, pivotlar, notlar ve `yerlesim` önerisi. |
| `parcalar.json`, `semboller.json` | Maskot ve sembol parçaları. |
| `sahne-onizleme*.png` | Taban, gece ve yılan ekranları. |
| `olcum-sahne.json` | Sahne ölçümleri. |
| `kontrol-semboller.png` | Sembol kontrolü. |
| `maskot-birlesik.png` | Oyundaki boyda tam önizleme. |
| `maskot-pozlar.png`, `maskot-durus-buyuk.jpg` | Poz önizlemeleri. |
| `build_*.py` + `cutlib.py` + `kontrol_*.py` | Yapım ve kontrol betikleri. Sıra `art/gen/README.md`'de; hiçbiri API çağırmaz. |

### `store/`
- `bg-3x4`, `bg-16x9`, `fg-3x4` (1224×1632, saydam), `fg-16x9` (ayrı üretim)
- `gradyan.txt` (`#575314`)
- `KAPAK.md`
- Izgara testi

## Ölçümler

### Semboller
| Ölçü | Değer |
|---|---|
| Doluluk (uzun kenar / hücre) | Yüksekler + WILD/BONUS 0,88; harfler 0,86 (hepsi ≥ 0,84) |
| Kaplama | 0,47–0,63 |

- 60 px testinde WILD ve BONUS kurdele yazısı okunuyor.
- Kafatası kemik beyazı ve kırmızı gözlü; maske yeşim. Renkleri ve siluetleri ayrı.

### Sahne (`olcum-sahne.json`)
| Ölçü | Değer |
|---|---|
| Koyu (V<10) | %0,1 |
| Canlı | %25,2 |
| Sıcak 10–50° | %12,8 |
| Tahta + çerçeve | ekran yüksekliğinin %87,8'i |
| Makara alanı | %71,9 |
| Güneş diski görünen | %53,7 (şart ≥ %50) |
| Bar bölgesi V | 0,296 |
| Arka plan üst V | 0,571 |
| Panel V | 0,448 |

- Arka plan tahtadan parlak.
- Yanlarda boş sahne yok: piramidin taş basamakları 1280 genişliğe kadar uzanıyor.

### Kapak
- fg-3x4 üst kenarı %0,9, alt kenarı %97,5.
- Yüz üst %45'te.

## Maskot

### Parçalar (25 kesme kukla parçası)
| Bölge | Parçalar |
|---|---|
| Gövde | gövde, peştamal |
| Baş | baş, çene, taç arka, taç ön, iki küpe |
| Gizli yüz katmanları | iki göz kapağı, iki kaş |
| Ön kol | üst, alt |
| Arka kol | üst, alt; elindeki yakut kalp ayrı |
| Bacaklar | ön ve arka, her biri üst ve alt |
| Kuyruk | 3 parça |
| Ön omuz | Kol kökünü örten ön omuz kapağı (`omuz_on`) |

### Kurulum
- Her parçada `parent`, bağlantı noktası, pivot ve sabit z sırası var.
- Eklemler zırh, bilezik ve kemer kenarlarının altında.
- Bükme ve ağ yok.

### Pozlar
Altı hazır poz var. Her biri parça başına dönme açısı ve gövde kökü `[dx,dy,rot]` olarak kayıtlı. `temas` her poz için ayak/pençe temas noktasını verir.

| Poz | Ne |
|---|---|
| `durus` | Duruş |
| `comelme` | Boşta, sağ taraçada çömelir. Ön pençe basamak kenarında. |
| `tutunma` | 6. makaranın kenarına tutunur. |
| `sicrama` | Basamaklar arasında havada. |
| `firlatma` | Kalbi diske atar. |
| `kukreme` | Yanan halkada kükrer. |

- Yerleşim (`sahne.json` → `yerlesim.maskot`): ayak (960,318), kutu [872,41,1142,350], DESIGN_K 0,18.

## Harcama (`art/gen/spend.jsonl`, OpenAI doğrudan, gpt-image-2.6-sunburst, tutarlar jetondan tahmin)
| Kalem | Tutar |
|---|---|
| Oyun toplamı | **1,013 $ / tavan 1,85 $** |
| K2 (6 çağrı) | 0,257 $ |
| Bu ajan (16 çağrı) | **0,756 $** |

Bu ajanın çağrıları:

| Çağrı | Tutar ($) |
|---|---|
| piramit_v2 | ,036 |
| semboller_v2 | ,061 |
| maskot_bas_v1 | ,059 |
| maskot_govde_v1 | ,087 |
| fx_v1 | ,020 |
| disk_v1 | ,029 |
| arkaplan_v2 | ,034 |
| sahne_nesne_v1 | ,078 |
| sembol_parca_v1 | ,065 |
| logo_v1 | ,029 |
| kapak_fg_16x9 | ,042 |
| kapak_fg_3x4 | ,059 |
| bonus_giris_v1 | ,043 |
| kapak_bg_16x9 | ,029 |
| kapak_bg_3x4 | ,042 |
| yilan_v1 | ,043 |

Ses: 0 $.

## K4 kusur avı (bulunan ve düzeltilen)

| Sorun | Düzeltme |
|---|---|
| Disk halkalarında göbek içi sahte tepe vardı. | 0,08R altı yarıçaplar elendi. |
| Kapalı ve açık disk boyları farklıydı. | Ortak ölçek kullanıldı. |
| Ekranın dışından giren nesneler (0,0)'a çiziliyordu. | Kırpmalı yerleştirme eklendi. |
| Gövdede boyun kürkü silinince delik açılıyordu. | Yalnız kalça kalıntısı temizleniyor. |
| Ön kol kökü görünüyordu. | `omuz_on` kapağı eklendi. |
| WILD jaguar başı obsidyen diski kapatıyordu. | Parça ölçeği 0,74 yapıldı. |
| Disk çerçevenin arkasında kalıyordu. | Tepe disk çemberinde temizlendi, merkez (640,96). |
| Maskot üstten kesiliyordu. | DESIGN_K 0,25 → 0,18. |

Bütün kesilen parçalara kontrast zeminde bakıldı (`kontrol-semboller.png`, `maskot-pozlar.png`, kontrol sayfası).

## Bilinen ödünler (birleştirme ajanı için)
- **Kalp sembolünün çatlağı dinlenmede de görünüyor.** Tema gereği (heartbreak); kazançta yarılar ayrılır.
- **Güneş çekirdeği (`gobek`) yarısı orta sütunların arkasında kalıyor.** Merkez y 96, sütun tepesi 94. Seviye 6–9'da üstüne bir parlama (fx) eklenebilir.
- **Yan taraça uzantısı tekrar eden taş şeridi.** Dikkatli bakınca tekrar görünür.
- **`sicrama` ve `comelme` pozları kaba.** Birleştirme ajanı gerçek animasyonda açıları ince ayarlamalı.
- **Yılan gövdesi ~139 px genişlikte, tek makaradan geniş.** Komşu makaraların yarım hücresini örter. Bonus anı olduğu için kabul edildi. Kısa makarada uniform ölçek kullanılır.

## Doğrulanmayan
- Oyun motorunda (PixiJS) canlı animasyon, kare hızı ve parçaların hareket hâlinde ek yeri: yalnız PIL'le statik pozlar çizildi.
- Gerçek telefon ve dikey düzen: yalnız 1280×720 dizildi.
- Kapağın Studio editöründeki görünümü ve ızgara sonucu (anahtar açılmadı).
- Yılanın `serpent` olay zamanlaması (yalnız dinlenme pozu dizildi).
