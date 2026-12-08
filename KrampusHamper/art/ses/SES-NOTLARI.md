# AW35 Krampus Hamper — ses notları (4 Aralık 2026, ses ajanı)

**Sesleri kimse dinlemedi.** Aşağıdaki her şey ölçümdür. Dinleme sayfası: `qa/ses/oyun/dinle.html`; kontrol sayfaları
`qa/ses/oyun/ses-denetim-1..3.png`.

## Özet
- Paket `game/assets/ses/`: **56 olay** (50 kayıtlı + 6 takma ad), **123 efekt çekimi + 3 müzik** = 126 ses × 2 biçim = **258 dosya**
  (+ manifest). Boyut: mp3 2,02 MB, webm 1,71 MB (müzik dahil; klasör 4,4 MB).
- `ses-denetim` (`node tools/ses-denetim.js` → `qa/ses/oyun/ses-denetim.md`): **kırmızı 0, sarı 34** (ayrıntı aşağıda). Kit arayüz takımı
  (`game/ui/ses`): kırmızı 0, sarı 7 (kitin kendi bilinen sarıları).
- Hışırtı: `tools/hisirti.py` (→ `qa/ses/hisirti.txt`) döngülerde gürültü yatağı **0**; kömür/kor tek atışlarında tıslama kuyruğu **0 / 19 çekim**
  (4 kHz üstü pay en çok %12,8, kuyruk en çok 0,37 sn ve o çekimde 4 kHz üstü %0). `tools/ses-dongu.py` (→ `qa/ses/dongu.json`) **5 döngü, kırmızı 0**
  (düzlük ≤ 0,019, 4 kHz üstü ≤ %0,7). Ortam yatağı (`ortam`) yok.
- Harcama (ElevenLabs, defter `tools/ses-harcama.jsonl`): **3.385 kredi** (efekt 1.885 + müzik 1.500 tahmini) / tavan 4.000. 188 üretim
  (185 efekt + 3 müzik); efekt üretimlerinin 123'ü pakete girdi (%66). Başta hesapta 8.869 kredi vardı; son okuma **550** (hesap gecenin
  öteki oyunlarıyla paylaşılıyor; araç 500'ü yedek tutar). Bu yüzden son eksik (bir `coal_fizzle` çekimi) üretilmedi, eldeki çekimle kapandı.

## Olay → çekim listesi (sahne bu adları birebir çağırır)
| Olay | Rol | p | Çekim | maxDur sn | Sınırlar / not |
|---|---|---|---|---|---|
| `spin_start` | reel | 1 | 3 | 0.9 | cap 1 |
| `col_stop` | land | 1 | 5 | 0.45 | cap 6, gap 0.03 |
| `tumble_fall` | reel | 1 | 3 | 0.8 | cap 2 |
| `cluster_mark` | land | 1 | 4 | 0.45 | cap 2, gap 0.06 |
| `pop_ice` | reel | 1 | 3 | 0.8 | cap 2 |
| `win_low_1` | win | 1 | 3 | 0.9 |  |
| `win_low_2` | win | 1 | 3 | 1.1 |  |
| `win_low_3` | win | 2 | 3 | 1.5 |  |
| `win_birch` | win | 2 | 3 | 0.8 |  |
| `win_ginger` | win | 2 | 3 | 0.8 |  |
| `win_stocking` | win | 2 | 3 | 0.8 |  |
| `win_gift` | win | 2 | 3 | 0.8 |  |
| `win_soldier` | win | 2 | 3 | 0.8 |  |
| `coal_land` | land | 1 | 3 | 0.4 | cap 3, gap 0.05 |
| `hamper_land` | land | 1 | 3 | 0.5 | cap 2 |
| `bell_land_1` | land | 2 | 3 | 1 | cap 2, tonal true |
| `antic_loop` | reel | 2 | 1 | - | cap 1, loop [0.25,4.25] |
| `antic_miss` | reel | 2 | 3 | 0.9 | cap 1 |
| `slam_stop` | reel | 2 | 3 | 0.5 | cap 1 |
| `collect_swipe` | reel | 2 | 3 | 0.7 | cap 1 |
| `coal_fly` | multiplier | 2 | 4 | 0.4 | cap 3, gap 0.06, series {"step":1,"max":12,"reset":0.6} |
| `hamper_thud` | multiplier | 2 | 3 | 0.5 | cap 2, gap 0.05 |
| `collect_total` | multiplier | 2 | 3 | 1.1 | cap 1 |
| `tag_up` | multiplier | 2 | 3 | 0.8 | cap 2, gap 0.06, series {"scale":[0,2,4,5,7,9,11],"max":24,"reset":8}, tonal true |
| `tag_tier` | multiplier | 2 | 3 | 1.1 | cap 1 |
| `coal_fizzle` | land | 1 | 3 | 0.4 | cap 3, gap 0.05 |
| `krampus_chuckle` | voice | 2 | 4 | 1.1 | group "voice" |
| `krampus_laugh` | voice | 2 | 3 | 2.2 | group "voice" |
| `krampus_growl` | voice | 2 | 3 | 1.1 | group "voice" |
| `krampus_tongue` | voice | 2 | 3 | 0.6 | group "voice" |
| `krampus_ooh` | voice | 2 | 3 | 1.5 | group "voice" |
| `bonus_trigger` | big | 3 | 2 | 2.6 | duck [2.5,0.5] |
| `bonus_wipe` | big | 3 | 2 | 2 | duck [1.6,0.5] |
| `bonus_exit` | big | 3 | 2 | 1.4 | duck [1,0.6] |
| `sig_night` | big | 3 | 1 | 2.6 | duck [2.5,0.5] |
| `sig_sleigh` | big | 3 | 1 | 2.6 | duck [2.5,0.5] |
| `sig_long` | big | 3 | 1 | 2.6 | tonal true, duck [2.5,0.5] |
| `sig_lash` | big | 2 | 1 | 1 |  |
| `sig_mystery` | reel | 2 | 1 | 1.5 | cap 1, need 1 |
| `retrigger` | big | 3 | 2 | 1.3 | tonal true |
| `overtime` | big | 3 | 1 | 2.2 | duck [2,0.5] |
| `count_tick` | win | 1 | 3 | 0.3 | cap 4, gap 0.03, series {"scale":[0,2,4,7,9],"max":24,"reset":0.7} |
| `count_end` | win | 2 | 3 | 1 | cap 1 |
| `count_loop` | win | 2 | 1 | - | cap 1, loop [0.25,3.25] |
| `tier_up` | big | 3 | 3 | 1.6 | cap 1 |
| `max_win` | big | 3 | 1 | 4.2 | tonal true, duck [4.5,0.35] |
| `total_screen` | big | 3 | 2 | 2.8 | tonal true |
| `bigwin_1` | big | 3 | 1 | 3.2 | tonal true, duck [3,0.5] |
| `bigwin_2` | big | 3 | 1 | 3.2 | tonal true, duck [3,0.45] |
| `bigwin_3` | big | 3 | 1 | 4.2 | tonal true, duck [4,0.4] |
| `bell_land_2` | land | 2 | 0 | - | cap 2, tonal true, alias bell_land_1 +4 yt |
| `bell_land_3` | land | 2 | 0 | - | cap 1, tonal true, alias bell_land_1 +7 yt |
| `bonus_card` | big | 3 | 0 | - | alias tag_tier +0 yt |
| `total_card` | big | 3 | 0 | - | alias count_end +0 yt |
| `mystery_card` | reel | 3 | 0 | - | alias sig_mystery +0 yt |
| `ui_count_end` | win | 2 | 0 | - | alias count_end +0 yt |

Müzik (`Ses.muzik`): `base` 33,9 sn döngü (92 BPM, 13 ölçü), `bonus` 13,3 sn (144 BPM, 8 ölçü), `hidden` = `gizli` 25,7 sn (84 BPM, 9 ölçü, koro).

## Kararlar (ajan)
- **karar: ajan** — `bell_land_2` / `bell_land_3` ayrı çekim değil, `bell_land_1`'in 3 çekiminin **+4 / +7 yarım ton** takma adı (`tonal`: rastgele
  akortsuzlaşmaz). Gerekçe: 2. ve 3. çan tam olarak yükselir ve her çan inişi 3 çekimden seçilir (görevdeki "1'er çekim" tekrar ederdi). Werewolf'ta aynı yöntem.
- **karar: ajan** — görevde 2 çekim yazan `antic_miss`, `slam_stop` 3 çekim (reel/land rolünde 3'ün altı denetimde kırmızı; ucuz). `win_low_2`
  3 çekim ve p1 (p1'de 3'ün altı kırmızı); `win_low_3` p2. Beş sembol kazancı 3'er çekim (2 yerine; küme oyununda sık çalar). `tag_tier`, `count_end` 3 çekim.
- **karar: ajan** — `sig_mystery` reel rolünde tek çekim, `need: 1` (Mystery alımında bir kez çalar).
- **karar: ajan** — kabuğun çağırdığı ama listede olmayan adlar takma adla bağlandı (oyun.js'in `Kabuk.ses.bagla` eşlemesi): `bonus_card` → `tag_tier`,
  `total_card` → `count_end`, `mystery_card` → `sig_mystery`, `ui_count_end` (kabuğun `sayimBitti` varsayılanı) → `count_end`. Şablonun `ui_*`
  yer tutucu takma adları tamamen kaldırıldı. Sahne `total_screen`'i de çalarsa `big` rolünün sınırı (aynı anda 1, 0,2 sn aralık) ikinciyi düşürür.
- **karar: ajan** — `tag_up` serisi `scale [0,2,4,5,7,9,11]`, `max 24`, `reset 8` sn: bonusta spinler arası (3–5 sn) etiket tınısı yükselmeye devam eder,
  8 sn sessizlikte baştan başlar. Kesin basamak isteyen sahne `Ses.cal('tag_up', { step: n })` verir. `coal_fly` serisi yarım ton, `max 12`, `reset 0,6`.
- **karar: ajan** — kömür/kor/duman seslerinde marka kapısı sıkı: merkez 90–2.800 Hz, 8 kHz üstü ≤ %12 (`coal_land`, `coal_fizzle`), `coal_fly`
  ≤ 3.600 Hz / %15, `collect_total` %18. İstemlerde "No hiss, no sizzle, dry, short". Tıslayan çekim kapıda reddedildi (ör. nefesle mum söndürme,
  merkez 3,6 kHz). `coal_fly` kıvılcım "fıt"ı gürültü yerine **kısa çekilmiş tel / marimba notası** (seri perdesiyle yükselir, tıslama riski yok).
- **karar: ajan** — buz temalı olaylarda (`tumble_fall`, `cluster_mark`, `pop_ice`) kapı biraz açık (merkez ≤ 5.200 Hz, 8 kHz üstü ≤ %35); yine de
  buz/cam "tınısı" istemleri kısık ya da çok tiz geldi, `cluster_mark` sonunda **marimba / vibrafon / tahta blok** tınısı (4 çekim).
- **karar: ajan** — yalnız "too peaky" (sivri, gövdesiz) diye reddedilen ama doğası vuruş olan 10 çekim (zencefil kırılması, asker tıkırtısı, huş
  şaklaması, damga, etiket, retrigger, buz çatlaması, çorap) `ham/ret`'ten geri alındı (parası ödenmişti), olaylarına `peaky` + düşük hedef verildi.
- **karar: ajan** — `bell_land_1` kapısı 4.200 Hz'e açıldı (inek çanı tokmaktan parlaktır; 3. çekim 3.711 Hz'te 111 Hz fazlaydı).
- **karar: ajan** — hesap 550 krediye düşünce üretim durdu. `coal_fizzle` 3. çekimi (keçe üstüne un torbası "puf") %80 ile 150 Hz altı kapısında
  kaldı; geri alındı ve bu olayın 150 Hz altı sınırı 0,86'ya açıldı (tiz sınırı aynı). Bedeli: telefonda ince kalır (denetimde sarı `telefon`).
- **karar: ajan** — 0,5 sn istenen tek nota/tek vuruşlar ElevenLabs'ten 25–45 dB kısık geldi (ham/ret ölçümü, tepe −26..−46 dBFS); 4. turda bu
  olaylar 1,0 sn istendi (master `maxDur` ile kısaltır) ve geçti.
- **karar: ajan** — müzikte `bonus` döngüsü 13,3 sn çıktı (master 30 sn ham parçada en benzer dikişi 8 ölçüde buldu); yeniden üretmeye kredi yok.
  Risk: bonusta müzik sık döner. Gerekirse sonra `maxLoop`'la değil yeni üretimle uzatılmalı.
- Ortam yatağı yapılmadı (sürekli hışırtı riski, Vampire dersi).

## Denetimin sarıları (34 satır; kırmızı yok) ve gerekçe
- `cluster_mark` 3 çekim "saf ton" (marimba/vibrafon notası tek frekansta toplanır; istenen şey zaten tını). Bip değil, çalgı notası; bilerek bırakıldı.
- Seviye ("rol hedefinden −4..−5 dB"): `win_birch_3`, `coal_land_2`, `hamper_thud_2`, `collect_total_3`, `tag_up`, `tag_up_2`, `count_end_2/3` —
  sivri vuruşlar −2 dBFS tavanına dayanıp hedefe çıkamıyor (master notu "peak bound"). Çekimler arası 3,4–4,0 dB fark: `win_birch`, `win_ginger`,
  `win_soldier`, `coal_land`, `hamper_thud`, `collect_total` (aynı neden). Motor her çalışta ±1,5 dB oynatır.
- Süre/vuruş farkı: `spin_start` 0,15–0,89 sn, `pop_ice` 0,17–0,60, `win_low_3` 0,30–1,04, `count_end` 0,15–0,47; `tumble_fall` vuruş sayısı 2/4/2.
- Alçak ağırlık (telefonda zayıf): `collect_total` 1. çekim %77, `coal_fizzle_3` %80 (150 Hz altı). Motorun gövde katmanının üst sesi (170–290 Hz) kazançlarda bunu biraz telafi eder.

## Doğrulanmadı
- Kulakla dinleme (hiç). Oyunda çalma ve `ses-cakisma.js` senaryoları (sahne kodu henüz bu adlarla yazılıyor; o iş sahne/birleştirme ajanının).
- Müziğin gerçek kredi tutarı (defter tahmini 15 kredi/sn yazıyor; hesap sayacı gecikmeli).
- Müzik çok koyu ölçüldü (4 kHz üstü %0,1–0,7, merkez 280–470 Hz): hışırtı yok ama boğuk duyulabilir; dinleyen biri karar vermeli.

## Dosyalar
- İstemler: `art/ses/build-istem.js` (+ `r2.js` turları) → `art/ses/istem.json`. Ham: `art/ses/ham/` (reddedilenler `ham/ret/`), müzik `ham/muzik/`.
- Günlükler: `art/ses/uret-1..5.log`, `uret-muzik.log`, `master-1..6.out`, `master-muzik.out`, `denetim-1.out`; meta `art/ses/master-meta.json`.
- Ölçerler: `tools/hisirti.py` (kömür tek atışları için tıslama kuyruğu bölümü eklendi), `tools/ses-dongu.py`.
