# Bonelegs (AW18) — çalışma notları

Her ajan kendi bölümünü ekler. Kurallar ve ölçülmüş sayılar `TASARIM.md` §5'te, kararlar §1 tablosunda.

## Matematik (matematik ajanı, 26 Kasım 2026)

### Dosyalar ve komutlar
| Dosya | Ne |
|---|---|
| `engine.js` (= `game/engine.js`, bayt bayt aynı) | Tek kural kaynağı, UMD (`window.BonelegsEngine`), deterministik `playRound(mode, id)`; üçüncü parametre `true` ise olaysız hızlı tur (aynı rastgele çekimler) |
| `math/run.js` | Derleme: `publish/index.json`, `lookUpTable_<mod>_0.csv`, `books_<mod>.jsonl.zst`, `math/report.json`, `game/demo-pack.js`; `engine.js`'i `game/`'e kopyalar |
| `math/verify.js` | Yayın dosyalarını kendi kural koduyla yeniden oynatır; `math/validation.json` ve `math/ornek-turlar.json` yazar |
| `math/EVENTS.md` | Sahne ajanı için olay sözleşmesi + örnek tur |
| `math/ornek-turlar.json` | Test ve kanıt için tur kimlikleri (mod başına; aşağıda) |
| `math/probe.js` | Ön ölçüm aracı (tek katman, ayar denemesi); derlemenin parçası değil |
| `math/build.log`, `math/verify.log` | Son derleme ve doğrulamanın çıktısı |

```
node ../../orkestra/sira.js AW18-mat -- node math/run.js      # tam derleme (ölçülen: 15 dk, makinede başka işler de varken)
node ../../orkestra/sira.js AW18-mat -- node math/verify.js   # ölçülen: ~4 dk; "All checks passed." yazmalı
node math/run.js --scale 0.01 --test <klasör> ; node math/verify.js --test <klasör>   # küçük deneme derlemesi, publish/ değişmez
node math/run.js --modes turn        # yalnız o modu yeniden derler ve rapora katar (motor değişikliği başka modu etkilemiyorsa)
node math/probe.js turn 0 200000 bonus.turn.mortar=0.12        # ön ölçüm: mod, katman, tur sayısı, ayar denemeleri
```
Node 24.19 ile derlendi (yerleşik zstd; ≥ 22.15 gerekir). `publish/` 250 MB (1.287.034 kitap); elle düzenlenmez.

### Ne ölçüldü (yayın tablolarından; `math/report.json`)
| Mod | Fiyat | RTP | İsabet | Maks. kazanç | P(≥ 5.000×) | P(10.000×) | Eğme λ | Kitap |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| base | 1× | %96,22 | %38,58 (1/2,59) | 1/4.727.407 | %0,00015 | %0,00002 | 0,00065 | 419.475 |
| ante | 3× | %96,22 | %38,71 (1/2,58) | 1/347.274 | %0,0014 | %0,0003 | 0,00453 | 419.058 |
| ride (Wild Ride) | 100× | %96,22 | %100 | 1/67.929 | %0,029 | %0,0015 | −0,00047 | 128.304 |
| turn (Turn, Hut, Turn) | 100× | %96,22 | %99,95 | 1/177.060 | %0,028 | %0,0006 | −0,0008 | 105.899 |
| scorch (Scorched Trail) | 300× | %96,22 | %99,99 | 1/540 | %0,528 | %0,185 | −0,0032 | 84.895 |
| mystery | 300× | %96,22 | %84,88 | 1/1.214 | %0,380 | %0,082 | −0,0112 | 129.403 |

- Modlar arası RTP farkı 0 (hepsi %96,22; `verify.js` CSV'den tam sayı aritmetiğiyle yeniden hesaplar).
- `verify.js`: **"All checks passed."** (`math/verify.log`, `math/validation.json`). Her kitap olaylarından yeniden oynatıldı: tahta biçimi,
  sütun başına tek BONUS, satır başına tek havan, her uçuşun yaktığı hücreler, her fener hareketi, STOMP, bağımsız bir dizi
  değerlendiricisiyle her kazanç, yapışkan izler, dönüş sayaçları, yeniden tetikleme, tavan, tur toplamı; mod biçimleri (Wild Ride 3–5
  havan + iz ≥ 3 + her zaman öder; satın alınan bonusun düz açılış spini; Scorched Trail ilk dönüş ve Black Rider her dönüş havanlı);
  katman payları doğal olasılıklarla, Mystery payları %25/34/33/8 ile birebir; 5.000× ve 10.000× sınırları.
- Ana oyunun RTP dağılımı: bonussuz spinler %63,9 (bunun ≈ %61,5'i havanlı spinlerden, ≈ %2,4'ü çarpansız dizilerden) ·
  Turn, Hut, Turn %28,7 · Scorched Trail %3,2 · Black Rider's Hour %0,3.
- Ana oyun sıklıkları: bonus 325 spinde bir (3 BONUS 1/337, 4 BONUS 1/8.957, 5 BONUS 1/594.990) · havan 12,1 spinde bir, havanlı
  spinin ortalaması 7,47×, %3,9'unda fener yanar ama kazanç çıkmaz · STOMP 40 spinde bir · fener toplamı ≥ ×250, 1.121 spinde bir.
- Ante Bet: bonus 51 spinde bir (6,4 kat).
- Seyir zevki (≥ 100× kazançlarda kazancın fenerlerden gelen payı): base %98,7 · ante %98,4 · ride %98,7 · turn %98,6 ·
  scorch %97,3 · mystery %97,6. Ana oyunda ≥ 100× kazançların %54,9'unda fener toplamı ≥ ×100, %34,2'sinde ≥ ×250.
- Bonus ortalamaları: Turn, Hut, Turn 96,2× · Scorched Trail 288,6× · Black Rider's Hour 2.018× (≥ 5.000× %2,5; 10.000× %0,27) ·
  Wild Ride 96,2×. Gizli bonus en güçlüsü: süper bonusun 7 katı.
- Yerel Studio taklidi (formüller tahminidir): base std sapma 23,8 · ETL > 40× en çok 0,69 (sınır 0,8) · CVaR%1/fiyat en çok 81 (sınır 700).

### Ön ölçümler (`probe.js`, doğal turlar; yayın tablosu değil — kararların dayanağı)
| Soru | Ölçüm | Karar |
|---|---|---|
| Toplam mı çarpım mı | Aynı Turn, Hut, Turn'de çarpım: ortalama 2.031×, turların %13,3'ü 10.000× (60.000 tur); toplam: 96× | Toplam |
| Hat sayısı | 300.000 ana oyun spini: isabet %38,4; satır isabeti %24,7, sütun %21,2, ikisi birden %7,4; çarpansız ödemenin %77'si satırlardan | 10 hat |
| Taslak ödeme tablosu | Havanlı spin ortalaması 27,8×, bonussuz ana oyun tek başına %272 | Tablo düşürüldü ve düzleştirildi |
| İniş sütunu | Ortaya ağırlıklı 5/20/50/20/5 ile iz 1–5: %5,6 / 21,2 / 49,2 / 19,4 / 4,7; havanlı spinlerin %96,1'i öder | Ortaya ağırlıklı |
| Wild Ride havan sayısı (iz 80/15/5) | 3 havan 75× · 4 havan 160× · 5 havan 509× (500.000'er tur); yalnız 3 havanda 10.000× 3.000.000 turda 3 kez | 3–5 havan, %86,5/11,5/2 |
| Scorched Trail başlangıcı | İlk havan kesin değilken (iki fener ×10, havan %3,9): alımların %19'u havansız, alt %10 ≤ 4×, medyan 61×. Kesinken (iki fener ×5, havan %2): alt %10 ≈ 20×, medyan ≈ 77× | İlk dönüşte havan kesin |
| Scorched Trail fener tablosu | Kısık tablo (×250/×500 yok): 10.000× %0,016 → hesapla ana oyunun maks. kazancı ~15 milyonda bire düşüyordu (sınır 10 milyon); ortak tabloyla %0,185 ve ana oyun 1/4,7 M | Ortak tablo |
| Black Rider's Hour | Rastgele havan %10 + STOMP %15: ortalama 1.464×, sd/ort 1,25, ≥ 5.000× %5,5, 10.000× %1,5. Her dönüşte kesin havan: STOMP %0 → 1.854× (sd/ort 0,35); %1 → 2.018×; %2,5 → 2.279×; %5 → 2.752× ve 10.000× %1,66 | Kesin havan + STOMP %1 |
| Black Rider 9 dönüş + STOMP %2,5 | Ortalama 1.678× (Mystery payları 20/28/44/8 olurdu) | 10 dönüş kaldı |
| Turn, Hut, Turn fener tablosu şişirilirse | 10.000× yalnızca %0,0009–0,0011 (1.000.000'ar tur), medyan 26× → 18× | Ortak tablo kaldı |

### Yöntem (kurgulanmış tur yok)
- **Katmanlı kimlikler** (`engine.STRATA`, `STEP` = 10.000.000): base/ante'de 0–2 / 3 / 4 / 5 BONUS'lu açılışlar, Mystery'de dört sonuç
  kendi kimlik aralığında örneklenir; her katmana tam doğal olasılığı verilir (BONUS sayısı sütun başına bağımsız çekildiği için
  binom dağılımı; koşullu tahta reddetmeden kurulur).
- **Kuyruk araması:** her katmanda ilk `sims` kimliğin hepsi yayınlanır; `search`'e kadar olanlar da oynanır ama yalnızca `keep` ve
  üstü ödeyenler yayınlanır (her biri katmanın 1/`search`'i). Küçük turların olasılığı dar ödeme bantlarında (×1,2 adım) **aranan
  bütün kimlikler** üstünden ölçülür ve o bandın yayınlanan turlarına eşit bölünür. Maks. kazanç yalnızca böyle bulunan doğal
  turlardan gelir (aranan kimlik sayısı: base 12,3 M, ante 12,3 M, ride 4 M, turn 3 M, scorch 1 M, mystery 1,5 M).
- **Eğme:** mod başına tek λ (`exp(λ·log(1 + ödeme/fiyat))`), katman payları sabit; |λ| ≤ 0,0112. Önce motor ayarlandı (doğal RTP
  %95,2–96,8), eğme yalnız kalan istatistik farkı kapatıyor.

### Ne ölçülmedi / denenmedi
- **Studio'nun gerçek kontrolleri:** risk rakamları (ETL, CVaR, std) yerel tahmindir; resmi formüller tam yayınlanmadı. Studio'ya
  hiçbir şey yüklenmedi.
- **Oyun oynanmadı:** sahne, kabuk ve RGS katmanı bu ajanın işi değil; `EVENTS.md`'deki sözleşme sahneyle denenmedi.
  `game/demo-pack.js` üretildi ama bir tarayıcıda yüklenmedi. `tests/` altında birim testi yazılmadı (doğrulama `verify.js`).
- **Denenmeyen kural varyantları:** sütun şeritli ızgara üretimi · 4 fenerli çit · "iz yalnızca 3 dönüş yanar" · STOMP'un spin başına
  birden çok düşmesi · bonus içi yeniden tetiklemenin kaldırılması · Wild Ride'da STOMP'suz/farklı fiyat.
- **Oturum ölçümü yok:** bakiye eğrisi, ardışık kayıp serileri, bonusa kadar ortalama harcama simüle edilmedi.
- Ön ölçümlerin çoğu tek tohum dizisiyle ve 40.000–3.000.000 turla yapıldı; yukarıdaki tablodaki sayılar o örneklemlerin
  sonucudur (yayın sayıları değil).

### Bilinen sınırlar (dürüst notlar; karar şefte)
- **Scorched Trail** P(10.000×) %0,185: %0,2 hedefinin hemen altında (sıkı %1 sınırının çok içinde). Daraltmak istenirse ilk kol
  satır başına havan oranıdır, ama ana oyunun maks. kazancı (1/4,7 M) çoğunlukla buradan gelir; ikisi birlikte ayarlanmalı.
- **Çok oynak alımlar:** Wild Ride alımlarının %80,6'sı, Turn, Hut, Turn'ün %80,0'ı, Scorched Trail'in %78,8'i fiyatın altında öder
  (ön ölçüm medyanları ≈ 29× / 26× / 77×). Kazanç seyrek ve büyük gelir; bu AW'nin yüksek volatilite tercihiyle uyumlu ama oyuncuya
  sert gelebilir.
- **Ana oyun çarpansız neredeyse hiç ödemez:** spinlerin %38,6'sı kazanır ama %33,9'u bahsin altında (çoğu 0,05–0,25×). Ödeme tablosu
  bilerek düşük (ürün kuralı: küçük taban × büyük çarpan); isabetlerin "kazanç gibi" kutlanmaması sahne ajanına not.
- **Black Rider's Hour neredeyse sabit öder** (çoğu tur 1.500–1.900×; STOMP ya da yeniden tetikleme gelirse 3.000–10.000×). Bu bilinçli:
  gizli bonus geldiğinde büyük ödesin ve Mystery'nin kuyruğu sınırların içinde kalsın diye.
- Kazançlar 0,05× adımlıdır: 0,10 bahiste 0,005 / 0,015 / 0,145 gibi kuruş altı tutarlar çıkar; **tam** gösterilmelidir.

### Örnek turlar (`math/ornek-turlar.json`, mod → anahtar → kimlikler)
`zeroWin`, `smallWin`, `subCent_5 / _15 / _25 / _145 / _1445` (0,10 bahiste 0,005 … 1,445), `win20x`, `win50x`, `win150x`, `win1000x`,
`trigger_turn / _scorch / _rider` (doğal tetikleme), `mystery_none / _turn / _scorch / _rider`, `maxWin_<bonus>` (her modda),
`ride_3mortars / _4mortars / _5mortars / _withStomp / _lowestWin`, `retrigger_*`, `longestBonus_*`, `mostFlights`, `mostEmbers_scorch`,
`highestLanternTotal_*`, `mostMortarsBaseSpin`, `mortarLanternNoWin` ("×N — no win"), `mortarPlusStomp`, `stompAloneWin / NoWin`,
`trailOverBonusOrStomp` (yanmayan sembolün üstünden geçen iz), `sideFullLowestClimbs` (yan dolu, en düşük fener çıkar),
`lanternAlreadyAtTop` (×500'de `max`), `lantern250BaseSpin / lantern500BaseSpin`, `twoBonusNoTrigger` (iki BONUS, tetikleme yok),
`biggestBelowCap`.

### Araç dersi
Katman kimlikleri `STEP` (10.000.000) aralıklıdır: ilk tam derlemede bonussuz katmanın araması 12.000.000'a ayarlıydı ve 3 BONUS
katmanının kimliklerine taştı (doğal RTP %1.695 göründü, kitap dosyası 224 MB oldu). `run.js` artık `search > STEP` olursa durur.
Kısmi çıktıya bakmadan beklemek yerine derleme sürerken ilk modun satırını okumak hatayı 10 dakikada yakalattı.

## Ses (ses tasarımcısı, 26 Kasım 2026)

**Sesleri kimse dinlemedi.** Paket yalnızca ölçüldü (`studio-kit/kits/ses/araclar/ses-denetim.py`). Dinleme sayfası:
`game/assets/ses/denetim/dinle.html`. Olay → tetik tablosu: `ses/OLAYLAR.md`. Kanıt: `orkestra/kanit/AW18-ses-denetim.md` (+ `-1..4.png`).

Durum: 65 olay, 177 çekim + 2 müzik (base 34,6 sn döngü 13 ölçü @ ~90 BPM; bonus 27,8 sn döngü 15 ölçü @ ~129 BPM; gizli = bonus takma adı),
358 dosya, 4,3 MB (mp3 + webm). Denetim **SARI: kırmızı 0, sarı 17**. Kredi: defter 3.960 / 5.000 (müzik ücreti API başlığından gelmedi,
1.110 tahmin yazıldı).

Kesintiyle devralma: ilk ajan istem dosyasını yazdı, 183 efekt çekimini üretti (1.923 kredi) ve master'ın ortasında kesildi (manifest yoktu).
İkinci ajan: master'ı baştan koştu, müziği üretti ve masterladı, reddedilen çekimler için 3 tur yeni istem + üretim (116 çekim, 927 kredi
+ müzik), denetim, kanıt, `ses/OLAYLAR.md`.

Kararlar (ajan):
- karar: ajan — `run_win_4` / `run_win_5` olayları `run_win_four` / `run_win_five` oldu: adları `run_win`'in 4. / 5. çekim dosyasıyla aynıydı,
  ham dosyalar birbirini ezdi (2 çekimin kredisi gitti). Kit isteği `orkestra/istekler-kit.md`'de.
- karar: ajan — `ember_trail`, `count_tick` (hücre / rakam başına art arda çalan seri sesler) ve `scatter_land_1` (üç scatter basamağının en
  alçağı): hedef seviye −18 dB ve `peaky: true`; kapının "sivri uç" diye reddettiği 7 ham çekim `ham/ret/`'ten geri alındı (hangi dosya hangi
  yuvaya: `istem.json` `meta.note5`, `note6`). Bu yuvalar yeni istemlerle 3–4 kez reddedilmişti; kredi harcamadan 3 çekime tamamlandı.
  `count_tick` için merkez frekans sınırı 5,6 kHz'e açıldı (ilk turun 5,1 kHz'lik çekimi).
- karar: ajan — `mult_fly_2` (mult_fly ile benzerlik 0,959) ve `reel_stop`'un en kısık çekimi (−20,4 dB, tepe sınırlı) budandı; `reel_stop` 4 çekim.
  Bu iki ham `ham/ret/`'te; `ses-uret.js` yeniden koşulursa bu yuvaları yeniden üretir (koşmadan önce `n`'i düşürün).

Sarılar (bilerek bırakıldı):
- `spin_start` vuruş sayıları 3/1/3/2: olay bileşik (gıcırtı + "bok" + puf); tek vuruş beklenmez.
- `scatter_land_1` süreler 0,17–0,61 sn, vuruş 1/2/3: geri alınan sivri çekimler. **Risk:** 1. çekim 0,20 sn'lik tek alçak sönümlü dalga
  (kontrol sayfasında görünür); dinleyen biri boş/zayıf bulursa ilk budanacak çekim bu.
- `scatter_land_3_3` hedefin 4,2–4,5 dB altında: tepe sınırlı (6 dB sınırlayıcıdan sonra). Motor bu olaya gövde 0,8 ekliyor.
- `skull_ignite_big_3` vuruş 94. ms'de: alev kabararak geliyor (çekimin kendisi). `skull_ignite_big` çekimler arası 3,5 dB.
- `sym_win_h3` çekimler arası 4,0 dB, 3. çekim hedefin 4 dB altında: çan tınısı tepe sınırlı.
- `mult_add` çekimler arası 3,1 dB: seri olay, motor her adımda perde yükseltiyor; fark kulağa adım gibi gelebilir.
- `count_loop` hedefin 5–6 dB altında: sayım döngüsü kazanç sesinin altında kalmalı; tepe sınırlı. Kontrol sayfasında döngünün ortasında koyu
  bir dikey bant görünüyor (kısa boşluk olabilir); denetim dikiş hatası vermedi, dinlenmedi.
- `hut_idle_creak`, `hut_stand`, `hut_turn` vuruş sayıları farklı: gıcırtı ve dört adım doğası gereği çok vuruşlu.
- `ambience` (mp3) hedefin 4,3 dB altında: tepe sınırlı; ortam veriyolu zaten 0,6, müziğin altında kalması doğru.

Yapılmayan / doğrulanmayan: oyuna bağlama ve `node test/ses-test.js` (sahne ajanının işi); tarayıcıda çözme testi yok; ayrı gizli bonus
müziği, beklenti müzik katmanı ve kısa büyük kazanç müzik cümlesi üretilmedi (kredi; `bigwin_*` olayları taşıyor); `bigwin_*` TASARIM'daki
3 çekim yerine 1–2 çekim. Kulakla hiçbir şey kontrol edilmedi.

## Birleştirme (birleştirme ajanı, 26 Kasım 2026)

Şablonun "A. Mevcut oyuna şablonu takmak" yolu izlendi. Motor (`engine.js`, `game/engine.js`), `math/`, `publish/`, `game/anim/*.json`,
ses paketi ve sanat **değişmedi** (motorda hata bulunmadı). Oyun mock RGS'te uçtan uca oynanıyor.

### Ne bağlandı
| Parça | Dosya | Not |
|---|---|---|
| Araçlar | `tools/` (şablondan) | `ayar.json` tek marka aw, port 8620 (P; checks P+2, ui-olcum P+3, kanit P+4/P+5). `ortak.js`: `BONELEGS_PACK`, `katmanlar()` (motorun `strataFor` + `STEP`). `checks.js`, `kanit.js`, `package-release.py` oyunun adlarına (`game/anim/`, `store/`) uyarlandı |
| Kitler | `game/ui`, `game/sahne`, `game/ses`, `game/rgs` | `node tools/kit-kur.js aw --ikinci yok` (iki kez: kitler gün içinde değişti) |
| Yükleme | `game/index.html` | şablonun sırası; `window.Motor = BonelegsEngine`, `window.OYUN_PAKET = BONELEGS_PACK` takma adları (motor/math değişmeden) |
| Kabuk içeriği | `game/oyun.js` | 6 kart + gizli: base · Ante 3× (aç/kapa) · Wild Ride 100× (aç/kapa) · Turn, Hut, Turn 100× (al) · Scorched Trail 300× (al) · Mystery 300× (aç/kapa) · Black Rider's Hour (gizli). RTP ve maks. kazanç `report.json`'dan; Mystery payları `E.MYSTERY`'den. Kurallar sayfası `engine.js`'in gerçek kuralları + ödeme tablosu (`E.PAYTABLE`) |
| Kabuk görselleri | `game/assets/ui/*.webp` (23) | `python tools/ui-gorsel.py`: `art/cuts` parçalarından ve orman plakasından **kodla** (amblem, bonus kartı, Mystery kartı, giriş panelleri, kural sembolleri). Yeni üretim yok, 0 $. Aynı betik `game/assets/yerlesim.json`'u yazar (fener yerleri, sahne parçaları, tahta/çatı penceresi; `art/` paketlenmediği için) |
| Sahne | `game/sahne-oyun.js` | aşağıda |
| Ses adı denetimi | `tools/ses-adlari.js` | klip sfx adları + `OLAY_SES` (motor olayı → ses) + koddaki adlar + örnek turlardaki bütün olay türleri, iki manifestte aranır; eksik ad = çıkış 1. `checks kurulum` ve `checks temizlik` (koşu boyunca çalınan adlar) bunu kullanır |
| Kanıt | `tools/kanit-oyun.js` | `orkestra/kanit/AW18-oyun-*.jpg` (gerçek hız, motorla seçilmiş turlar) |

### Sahne (`game/sahne-oyun.js`)
- **Tahta kulübenin içinde:** 5×5 `Sahne.Tahta` (hücre 100, aralık 0) ön yüz kuklasının `floor` ve `frame` parçaları arasına takılır, her karede
  `floor.updateLocalTransform()` + `setFromMatrix` ile zemini izler (oyun saati işi, kukla güncellemesinden sonra). Kazanç rakamları,
  havan uçuşu ve çatı penceresi sayacı çerçevenin üstündeki ikinci kapta (`ustKap`), aynı dönüşümle.
- **Üç yüz:** ön (`maskot`), arka (`maskot-bonus`), Kara Atlı arkası (`maskot-atli`). Dönüş: `bonus_enter`/`bonus_exit` → `face_swap`
  anında tahta öbür yüze taşınır → `bonus_arrive`/`bonus_return`; `board_hide`/`board_show` klip olaylarından (2,22 sn kuralı).
- **Olaylar:** `mystery` (kulübe döner, fırın kapağı açılır, kabuğun Mystery kartı; boşsa geri döner), `reveal` (makara + scatter iniş
  sesi sayımı + beklenti yalnızca görünen 2 BONUS'tan), `mortar` (W `launch` → havan kuklası satır boyunca 55 ms/hücre, geçtiği hücre
  `pop` → `We` `ignite`, duvardan `burst`, duvardan fenere ateş topu, fener `light_/step_/flare_`), `stomp` (X `win`, kulübe `stomp`,
  0,72 sn sonra `ups`), `win` (satır/sütun bantları, çarpansız tutar etiketi; çarpan >1 ise yanan fenerlerden çatı penceresine ateş
  topları, pencereden eşiğe alev sütunu, eşikte `base → spinWin` sayımı), `trigger`, `fsTrigger` (dönüş + bonus kartı; Wild Ride'da
  kart ve dönüş yok), `fsSpin`, `addSpins`, `wincap`, `fsEnd` (toplam kartı + altın parıltı + geri dönüş), `finalWin` (BIG/MEGA/EPIC
  kartının arkasında kulübe `win_big`, fenerler `flare`, ışınlar, korlar). "×N — no win": fener yandı, kazanç yok → `skull_fizzle`.
- **Fener rakamları:** fenerin `plaque` parçası yüklemede görünür yapılır (tanımın kopyasında; dosya aynı), kitin boyanmış rakamları
  (`ui/gorunum/boya/rakam.webp`) tabelanın çizilen merkezine ve salınım açısına her karede oturur. Çatı penceresi toplamı da aynı rakamlar.
- **Arka plan yaşamı:** plaka yavaş kayar/nefes alır, gökte ve altta sis bantları, ay halesi, iki titrek ışık, 9 ateşböceği yayıcısı
  (köşeler dahil), düşen yapraklar, karga sesi; sahne parçaları (gövde, dal, eğrelti, mantar, tümsek) salınım klipli üç durağan kukla.
- **Ton/müzik/duruş farkı:** Turn kor kırmızısı, Scorched lav, **Black Rider** koyu yeşil ton + `gizli` müzik + çökük arka yüz +
  ayın önünden geçen Kara Atlı; **Mystery** mor-yeşil ton + arka yüz + fırın kapağı + cadı kıkırtısı; Wild Ride turuncu ton.
- **Dikey (9:16):** üstte logo, iki yanında üçer fener (çatı çizgisinde, kazıklar çatının arkasına iner), altında kulübe;
  bacaklar 72 px içeri alınmış ayrı kukla kopyası (yön değişince yüzler yeniden kurulur, tur ortasındaysa tur bitince).
  Dikeyde sahne süs parçaları (gövde, eğrelti) gizli.

### Kararlar (karar: ajan)
- Wild Ride ve Mystery `acKapa` (kabuk: "tek spinlik alımlar ilk onaydan sonra açık kalır"); Wild Ride bir tek spin gibi oynar:
  bonus kartı, toplam kartı ve kulübe dönüşü yok (her spinde kart açmak otomatik oyunu boğardı), kendi tonu ve imza sesi var.
- Toplam ekranındaki yumurtlama (atlasta yok): kartın arkasında Efekt altın parıltısı + `egg_lay`/`egg_crack` sesleri; yeni görsel yok.
- Arka yüzlerde fırın kapağı (`door`) 30 px yukarı alındı (yüklemede, tanım kopyasında): tahtanın üst sırasını örtüyordu.
- Kaybeden spinde kulübe `lose` %35 olasılıkla (her kayıpta iç çekmesi tekrarlı olurdu). 20 sn işlemsizlikte `doze` + horlama.
- Kabuğun `sayim` sesi `count_loop` döngüsüyle çalınır, `sure` sonra ya da `final` kancası çözülünce durur; `kademe` sırasıyla
  `bigwin_mega`, `bigwin_epic`; `maks` `bigwin_max`; `toplamKart` `egg_crack`; `bonusKart` `bonus_card` + bonusun imza sesi.
- Tahtanın kendi `spin_start`/`win`/`pop`/`transform` sesleri köprüde ayıklanır (kulübe klibi ve işleyiciler oyunun seslerini çalar).

### Ölçülen (26 Kasım 2026)
- `node tools/checks.js` (hızlı mod, gerçek sahne, 20 grup): **98 kontrol, 0 FAIL** (152 sn; `qa/checks/ozet.txt`, `qa/checks/son-kosu.log`).
  Önceki koşular düzelttiği hatalar: havan hızlı saatte bir hücreyi atlıyordu (her kare aradaki bütün sütunlar yanar), dikeye geçişte
  eski yüzler silinirken tahta da siliniyordu, şablonun temizlik ölçüsü ortam yayıcılarını sızıntı sayıyordu.
- `node tools/ui-olcum.js`: **10 boyut, 820 kontrol, 0 hata** (`qa/ui-olcum/aw/ozet.txt`).
- `node tools/kanit.js hareket` (1280×720, adımlı saat, 4 sn): kontrol barı dışında **4 sn hiç kıpırdamayan blok %0,2**; bar dahil
  bütün ekranda %12,3 (bar HTML, hareketsiz). `qa/kanit/hareket.txt`.
- `node tools/kanit.js denetim`: klip denetimi ihlal yok. `maskot`: üç yüzün bütün durumları tam boy, oyunda (`qa/kanit/maskot/`,
  kırpılmış sayfa `orkestra/kanit/AW18-oyun-maskot.jpg`): kopuk uzuv, yüzü kapatan nesne, ekran dışına taşan parça görülmedi.
- `node tools/ses-denetim.js`: iki paket SARI, kırmızı yok. `node tools/ses-adlari.js`: eksik ad 0.

### Eksik / bilinen hatalar
- `witch_grumble`, `hut_nervous` 2 çekim (seyrek olaylar; motor art arda aynı çekimi çalmaz). Ayrı gizli bonus müziği yok (`hidden`
  = `bonus` takma adı), beklenti müzik katmanı yok. Sesler **kulakla dinlenmedi**.
- Fener rakamı (×500) 74 px'lik tabelaya biraz taşar; dikeyde fener rakamları küçük (390 px'te ~9 px yükseklik), okunurluk denenmedi.
- Mystery kartı açıkken arka yüzdeki kart ve kemikli el tahtanın üst ortasını örter (klibin tasarımı; kabuğun kartı zaten üstte).
- Dikeyde kulübe genişlikle sınırlı (bacaklar): 390×844'te hücre ~50 CSS px; kulübenin altında boş orman zemini kalır.
- Gerçek GPU'da kare hızı, gerçek telefon, Safari/Firefox denenmedi. Kanıt kareleri başsız Edge'de.
- `package-release.py` ve tam `checks` koşusu bitirme turunun işi (kitler tazelenecek); bu turda paket üretilmedi.

## Bitirme (bitirme ajanı, 26 Kasım 2026)

Paket `release/v1.0.0/` (ön yüz 554 dosya 11,1 MB · matematik 250,1 MB · mağaza 6,7 MB), bütün kapılar yeşil. Studio'ya yüklenmedi.
Motor, `math/`, `publish/`, `game/anim/*.json` değişmedi; motorda hata bulunmadı. Özet ve K5/K6: `orkestra/kanit/AW18-ozet.md`.

### Ne yapıldı
- **Kitler tazelendi:** `node tools/kit-kur.js aw --ikinci yok`. Önce oyunun kit kopyalarına elle yazıp yazmadığı `KITLER.json` /
  `ui/SURUM.json` karmalarıyla denetlendi: hiçbir kopya değişmemişti (taşınacak dosya yok).
- **Resmi Kukla API'si:** tahta artık `k.araya(tahtaKap, 6, { uzay: 'tanim' })` ile zemin (z 6) ile çerçeve (z 10) arasına, üst kap
  `araya(ustKap, 1e3)` ile en üste takılıyor; yüz değişince `ayir()`. Eski `fig.addChildAt(...)` yaması kalktı. Fener tabelası
  (`plaque.hide`) ve arka yüz kapağı (`door.y`) tanım kopyasında kaldı: `boya()` gizlilik ve konum değiştirmiyor.
- **Bilinen hatalar listesi kapatıldı:**
  - `witch_grumble`, `hut_nervous` 3. çekim (`ses-uret.js --olay`, 32 kredi; ilk cadı çekimi marka karakteri dışında reddedildi, istem değişti).
  - **Gizli bonus müziği** `music_hidden`: bonus müziğinden ffmpeg ile türetildi (−3 yarım ton, 132 → 111 BPM, 4,2 kHz alçak geçiren,
    alçak raf +3 dB, iki kısa yankı), `ses-master.py --muzik` ile döngülendi (15 ölçü, 33,1 sn). API yok. `hidden` takma adı artık gerçek parça.
  - Fener rakamı (×500) tabelaya sığdırılıyor: yeni metinde bir kez ölçülür, tabelanın çizilen genişliğinin %82'sine küçültülür.
  - Dikey: grup serbest alanın boşluğunun %72'si aşağıya oturuyor (kulübe bara yakın, üstte gök); 390×844'te hücre yine ~50 px (genişlik sınırı).
  - Mystery kartı ve kemikli el tahtanın üst ortasını örtüyor: klibin tasarımı, kabuğun kartı üstte; dokunulmadı (karar: ajan).
- **Bitirmede bulunan ve düzeltilen hatalar:**
  - **16:9'da logo hiç çizilmiyordu:** `yerlesim.json` `logo` bir nesne (`yer16x9: [x, y, w]`), kod dizi bekliyordu → ölçek NaN.
    Düzeltildi; `checks boyut`'a 4 boyutta "logo ekranda ve okunur" kontrolü eklendi (eski kodda bu kontrol düşer).
  - **Paket kırık resimle gidecekti:** `package-release.py` yalnızca `checks` sırasında yüklenen dosyaları alıyordu; kurallar sayfasının
    14 ödeme tablosu sembolü (`assets/sym/*.webp`) ve 4 kart/kural görseli "unused" sayılıyordu. `tools/ayar.json` `"pakete": ["assets/ui",
    "assets/sym"]` ile bu iki klasör bütün gider (betik bu anahtarı okur).
  - Kontrol barının yanındaki iki ekran köşesine ateşböceği (arka katmanda, `arkaCiz` konumlar): bar dahil 4 sn durağan blok %12,3 → %11,8.
  - Arka plaka biraz daha yumuşak: `art/arkaplan-ayar.json` bulanıklık 3 → 4, doygunluk 1 → 0,88 (K6: arka/tahta doygunluğu 1,07 → 0,98).
- **Yeni kanıt işleri** (`tools/kanit-oyun.js`): `alt-sent` (motorla bulunan base tur 17, 1,25×, $0,10 bahiste $0,125: bar ve replay kartı;
  `qa/kanit/alt-sent.json`), `bosta` artık tahta/çerçeve/maskot kutularını `qa/kanit/kutu.json`'a yazar (K6 ölçüsü için).

### Ölçülen (son koşular, son kod değişikliğinden sonra)
- `checks` tam: **102 kontrol, 0 FAIL** · `ui-olcum aw`: **10 boyut, 820/0** · `kanit` hepsi geçti · hareket **%11,8** (bar dışı %1,6) ·
  `ses-denetim` iki paket sarı, **kırmızı 0** · eksik ses adı **0** · `package-release.py --kuru` yeşil, "unused" 23 geliştirme dosyası.

### Kararlar (karar: ajan)
- Bakiye alt-senti kesiyor ($100.025 → $100.02): kit kuralı (ORTAK.md "bakiye en çok 2"); kit kopyasına yazılmadı, `orkestra/istekler-kit.md`'de.
- Mağaza kapağı ve kutucuğunda başlık yok: Studio medya editörü başlığı kendisi ekliyor, katmanlar ayrı (`store/*-katman-*`). Yeniden dizilmedi.
- Gizli müzik yeni üretim yerine türetme (kredi ve oyun başına 300 kredi tavanı; müzik üretimi bu tavanı aşardı).

### Doğrulanmayan
- Sesler kulakla dinlenmedi. Gerçek GPU kare hızı, gerçek telefon, Safari/Firefox, gerçek RGS denenmedi. Giriş kartı oyunda gözle görülmedi.

## Son paket (26 Kasım 2026, son paket ajanı)

- **Sonuç:** `release/v1.0.0/` yeniden üretildi (eski klasör silindi; manifest ve zipler yeni): ön yüz 554 dosya 11,1 MB (zip 9,6 MB),
  matematik 13 dosya 250,1 MB (zip 229,2 MB), mağaza 6 dosya 6,7 MB. Studio'ya yüklenmedi, incelemeye gönderilmedi. Commit/push yok.
- **Kitler:** önce `KITLER.json` + `ui/SURUM.json` karmalarıyla 111 kopya denetlendi: hiçbiri elle değişmemiş, ui/'da fazladan dosya yok.
  Sonra `node tools/kit-kur.js aw --ikinci yok`: çekirdek 0.2.1 → 0.2.2, AW 3.2.0 → 3.2.1; değişen 7 dosya `rgs/money.js`, `sahne/kukla.js`,
  `sahne/efekt.js`, `ui/arayuz.js`, `ui/kabuk.js`, `ui/gorunum/skin.css`, `ui/gorunum/skin.js`. Oyun `boya()` ve `Efekt.sayi` `adv` kullanmıyor.
- **cdp boyut:** `checks boyut` artık `p.size()`'ın true/false dönüşünü ve `innerWidth/innerHeight`'ı FAIL olarak sayar (4 boyutta "pencere boyutu
  tuttu"); eski `kadar(innerWidth === w)` bekleme yolu kaldı, yeni cdp ile çalıştı.
- **Bakiye tam (şef kararı 26 Kas):** `checks tur`: `kurus` turu (0,05×) $0,10 bahiste → bar kazancı $0.005, **bakiye $999.905**, onay kartı
  "Balance after" $989.905; `checks replay`: $0,10 replay kartı ve bitişte Total Win $0.005. `kanit-oyun.js alt-sent`: tur 17 (1,25×) →
  bar $0.125, **bakiye $1,000.025**, onay kartı $990.025, replay kartı $0.125 (`qa/kanit/alt-sent.json`, kare `orkestra/kanit/AW18-oyun-altsent.jpg`).
- **Şablondan taşınanlar (karar: ajan):** `checks` `kurallar` grubu (6 bölüm, 20 resim yüklü, 30 ödeme hücresi) ve "UI sesleri tek yerde";
  `package-release.py` sürüm notlarını ayrı adlarla kopyalar (`checks-ozet.txt`, `ui-olcum-ozet.txt`, `ses-ozet.json`; eskiden iki `ozet.txt`
  birbirini eziyordu) ve `--kuru` bütün unused listesini basar.
- **Ölçülen:** `checks` tam **115 kontrol, 0 FAIL** (540 sn) · `ui-olcum aw` **820/0** · `--kuru` yeşil, unused 23 geliştirme dosyası (okundu).
  `kanit.js` ve `ses-denetim` koşulmadı: kapı istemedi (sahne, anim, ses dosyası değişmedi).
- **Doğrulanmayan:** kit-son kukla/efekt ile hareket ve şerit kanıtı yeniden çekilmedi; replay'de bar bakiyesi $0.00 (cüzdansız, kit davranışı).

## v1.1.0 (AW oyun ajanı, 30 Kasım 2026): Engine Support Issue (sosyal mod, para) + sahibin 28 Kasım istekleri

Brif: `orkestra/ORTAK-30kasim.md`, `ORTAK-28kasim-ek.md` madde 1, `studio-kit/BASLA.md` §9.1. Commit, Studio, sahibe soru yok. Kapak başka ajanda.

### Ne değişti
- **Mystery kartsız:** `sahne-oyun.js` `OLAY.mystery` yalnız not eder (cadı kıkırtısı); `hooks.mystery`, kulübe dönüşü, fırın kapağı/kart, mor ton
  ve `mystery_open/blank/reveal` sesleri kalktı. Spin sıradan açılış spini: 2 BONUS ekrandayken kalan makaralar `BEKLENTI` ile yavaşlar;
  3/4/5 BONUS → kulübe yalnız o zaman döner, bonus adı kitin giriş kartında (0.2.6: bedava spin sayısı sayarak). Boş sonuçta makaralar durunca homurtu.
  Kurallar ve alım kartı metni: "One spin decides … their number names the bonus", paylar yazılı (`oyun.js` `MYSTERY_KURAL`).
- **Motor:** `engine.js` `playRound` `mystery`/`none`: açılış spini artık `scatterDist(T.base.scatter)`'in 0–2 koşullu dağılımından BONUS
  gösterir (ana oyunun 0–2 katmanıyla aynı çekim; rng çağrısı yalnız bu dalda). Önceki hâl `qa/v110/engine-oncesi.js`.
  `math/verify.js`: boş Mystery'de BONUS ≤ 2 (önce tam 0); yeni örnek anahtarlar `mystery_none_0bonus/1bonus/2bonus`. `math/EVENTS.md` güncel.
- **Levha:** tahtanın ortasında taş levha yok (tutar eşikte, levhasız rakam); dokunulmadı (karar: ajan, `SEF-NOTLARI.md`).
- **Sosyal mod:** `oyun.js` `kurallar()` → `{ how, pay, feat, social: { how, pay, feat } }` (pays/paid/bet/costs/"never for sale" yerine
  wins/won/play amount/"can be played for"/"never in the feature menu"); Ante sosyalde "Ante Boost". Mod kimlikleri yasak terim içermiyor.
- **Kit:** `node tools/kit-kur.js aw --ikinci yok` → ui-core **0.2.2 → 0.2.6** + AW 3.2.1 → 3.2.2; `game/sahne`, `game/ses`, `game/rgs` tazelendi
  (0.2.3 bonus giriş kartında sayan spin, 0.2.4 sayım ara değerleri 2 ondalık, 0.2.5 BET mod maliyeti + kart karartması, 0.2.6 bakiye/bahis 2 ondalık kesik + sosyal tarayıcı).
- **Araçlar:** `tools/checks.js` `mystery` baştan (kart yok, kanca yok, boş sonuç 2 BONUS + beklenti, boş 0 BONUS beklentisiz, Turn kartı adıyla,
  Black Rider Mystery'den); `social` (XGC; `Kabuk.sosyalTara()` + kabuk uyarısı + kendi tam metin taraması `tools/sosyal-tara.js`: her ekran, 5 onay,
  kuralların her sekmesi, ayarlar, otomatik, bahis, bonus giriş/toplam kartı, replay; denetim: normal modda aynı tarama yasak kelime bulmalı);
  `tur`: bakiye 2 ondalık kesik (kazanç tam). `tools/kanit30.js` (kanıt şeritleri). Sürüm **1.1.0** (`oyun.js` `SURUM`, `tools/ayar.json`).

### Matematik (öncesi → sonrası; `qa/v110/`)
- **Değişti, yeniden yüklenmeli:** yalnız `publish/books_mystery.jsonl.zst` ve `publish/lookUpTable_mystery_0.csv`. Diğer 5 modun kitapları + tabloları
  ve `index.json` SHA-256 ile bayt bayt AYNI (`qa/v110/publish-karsilastirma.txt`). `node math/run.js --modes mystery` (52 sn) → `verify.js` "All checks passed."
- Mystery RTP %96,22 → **%96,22**; isabet 1/1,178 → 1/1,182; doğal RTP %96,794 → %96,805; eğme −0,01117 → −0,01138; maks. 10.000× 1/1.214 (aynı);
  P(≥5.000×) %0,3802, P(≥10.000×) %0,0823 (aynı); payler %25/34/33/8 birebir; boş sonuç ortalaması 0,57× → 0,70×.
- Boş sonucun BONUS dağılımı: yayınlanan 25.000 boş kitapta %69,49 / %26,51 / %4,00 (0/1/2); doğal koşullu %69,78 / %26,26 / %3,95.
- En üst sonuç (Black Rider) fiyat altı %0, en düşük 770,4×, p10 1.528,5× (`mystery-taban.js`, değişmedi).
### Doğrulanan (v1.1.0, kit 0.2.6 ile, sayılarla)
- `node tools/checks.js` tam: **128 kontrol, 0 FAIL** (785 sn; `qa/v110/checks-tam.log`, `qa/checks/checks.json`). Mystery 8 kontrol; `social`
  `Kabuk.sosyalTara()` temiz + kabuk uyarısı 0 + kendi taramamız görünür metinde 0 / gizli DOM'da 0 + denetim (normal modda 36 bulgu: buy, bet, paytable, pays…);
  `tur`: $0,10 bahiste kazanç tam, bakiye 2 ondalık kesik; onay kartı fiyat + işlem sonrası bakiye kesik.
- `node tools/ui-olcum.js`: **820/820**. `node tools/kanit.js`: denetim, şerit, maskot, geçiş, hareket, ölçüm **6/6** (kırmızı bayrak 0; bar dışı 4 sn hiç kıpırdamayan blok %1,6).
- Kanıt şeritleri (`tools/kanit30.js`, elle saat): `orkestra/kanit30/AW-bonelegs-mystery-bonus.jpg` (kimlik 20000002: 4 BONUS, kalan makaralar
  yavaşlıyor, Mystery kartı hiç açılmadı, kulübe döndü, kitin kartında "Scorched Trail" ve sayan spin) · `AW-bonelegs-mystery-bos.jpg` (kimlik 66: boş sonuç,
  2 BONUS erken, kalan makaralar yavaşladı, üçüncü yok, kart yok, kulübe önde) · `AW-bonelegs-sosyal.jpg` (XGC: bar GET BONUS / PLAY / GC, alım menüsü,
  Mystery onayı, kuralların 6 sekmesi; görünür 1.082 metinde yasak ifade 0) · `AW-bonelegs-para.jpg` (USD, $0,01 bahis: bakiye RGS 1.000,0025 → `$1,000.00`;
  0,15× sonrası WIN `$0.0015`, bakiye RGS 999,994 → `$999.99`). Ayrıntı `qa/kanit30/*.json`.

### Doğrulanmayan
- Sesler kulakla dinlenmedi (yeni ses yok; cadı kıkırtısı/homurtu eski çekimler). Gerçek RGS, gerçek telefon, GPU kare hızı denenmedi.
- Resimlere çizili yazı kodla taranamaz: sosyal karelere bakıldı (bar "GET BONUS", "PLAY"); sembol/başlık görsellerinde yasak kelime yok (BONUS, STOMP, harfler).
- Matematik Studio'ya yüklenmedi: mystery modu yeniden yüklenmeli.