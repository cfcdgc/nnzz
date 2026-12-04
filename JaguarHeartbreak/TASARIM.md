# Jaguar Heartbreak (AW29) — tasarım

Marka **AsteraWorks** (aw) · slug `jaguar-heartbreak` · sürüm 0.2.0 · port aralığı 8840–8849 · klasör `asteraworks/JaguarHeartbreak`.
Durum (2 Ara 2026): K2 kabul, matematik doğrulandı (`math/validation.json`), sanat bitti (`art/SANAT-DURUM.md`), ses paketi hazır,
birleştirme ajanı sahneyi, kabuk bağlantısını, testleri ve paketi kurdu. Kit ui-core 0.3.0 (AW v3).

## 0. Kararlar tablosu
| Tarih | Kim | Karar | Gerekçe |
|---|---|---|---|
| 2 Ara 2026 | şef (K1) | Konsept AW29-A Jaguar Heartbreak; mekanik ailesi **Yol**, piramit biçimli makaralar 5-6-7-7-6-5 (36 hücre, 44.100 yol) | Son-3 kuralı (Bonelegs Özel · Mimic Küme · AW27 Hat) → Yol; set içinde Yunan miti/boğa çakışması yok (`orkestra/k1-2aralik/K1.md` §3, §9) |
| 2 Ara 2026 | şef (K1) | Çarpan = güneş diskinin 5 obsidyen halkası (×2, ×5, ×10, ×25, ×100); bonuslar War Drums 3× · Obsidian Strike 100× · Fifth Sun ~100× · Feathered Serpent ~300× · gizli Night of the Jaguar · Mystery Sun | K1 önerisi, şef kabul etti |
| 2 Ara 2026 | şef | Jaguar karikatür yaratık-insan savaşçı (oyunda stilize), kapakta yarı gerçekçi serbest | görev brifi |
| 2 Ara 2026 | ajan | Hücre **74 px** (7 satırlık orta makara 518 px = %72 Y); disk tepenin arkasında, üst kenarı ekrandan taşar (84 px) | ayrıntı `SEF-NOTLARI.md` |
| 2 Ara 2026 | ajan | Piramit taşı kum rengi değil **yeşim-gri** | sıcak tek ton payı %49 → %40; K1 paleti obsidyen + yeşim + altın + kırmızı |
| 2 Ara 2026 | ajan | Beş yüksek sembol: yakut kalp (kırmızı), turkuaz maske, yeşim kafatası (yeşil), ketzal tüyü (mor), kakao kabuğu (turuncu); düşükler taş 10 J Q K A (mavi, açık yeşil, pembe, turuncu-kırmızı, sarı); WILD altın jaguar başı (obsidyen disk), BONUS güneş taşı madalyonu | her biri ayrı renk ve siluet; Mystery Sun'ın "güneş taşı sembolü" = BONUS |

## 1. Tek cümlelik fikir
Tahta, cangıl tapınağının basamaklı piramit cephesidir; makaralar piramidin basamaklarıdır (5-6-7-7-6-5, aynı tabandan yükselir).
Jaguar savaşçı piramidin sağ yamacına tutunup tırmanır; her kazanan yolda sembolün "kalbini" (yakut) söker ve tepedeki obsidyen
güneş diskine fırlatır, diskin bir halkası daha yanar (çarpan).

## 4. Görsel tanım (K2, `art/k2/`)
- `k2-kare.png`: modelin tam ekran stil karesi (stil hedefi; hücreleri yatık, ~99×69 px, tahta ~%68 Y).
- `k2-dizilim.png`: kodla dizilmiş ekran (`tools/k2_dizilim.py 74`): arka plan plakası + piramit sprite'ı (tepe altı dikeyde ×1,288
  gerildi, hücreler kare) + sembol sayfası (%88 uzun kenar) + maskot. Ölçüler `K2-DENETIM.md`, ham ölçüm `olcum-dizilim.json`.
- Palet: obsidyen siyahı tahta zemini (#0f1612), yeşim-gri taş, altın kenar çizgisi, yakut kırmızısı (kalpler, yanan halka, HEARTBREAK);
  arkada parlak sabah sisi (yeşil-altın).
- Sol altta tüylü yılan başı heykeli (ağzında tütsü kâsesi, yavaş duman), sağ altta mangal: arka planın büyük yavaş hareketleri
  (duman kıvrımı, alev, sis bandı, yaprak salınımı, 5–12 sn'de bir geçen ketzal kuşu) buradan kurulacak.
- Alt %12: koyu sakin taş plaza (kit barının zemini; ölçüm V %27,5).
- Maskot: `art/k2/maskot-tam.png`, montaj planı `art/k2/maskot-plan.md`.
- Kapak: `art/k2/kapak-taslak.png` (1224×1632), ızgara `art/k2/kapak-izgara.jpg` (anahtar açılmadı).
- İstemler `art/gen/istem/`, ham çıktılar `art/gen/raw/`, harcama `art/gen/spend.jsonl` (K2: 0,257 $ / tavan 0,45 $).

## 2. Kurallar (motor `engine.js` T bloğu; sayılar yalnız `math/report.json`'dan)
- Tahta 5-6-7-7-6-5, soldan sağa yollar (44.100); ödemeler bahsin binde biri (0,004×–0,300× yol başına), spin kazancı 0,01×'e aşağı yuvarlanır.
- Kazanan her sembolün kalbi diske uçar ve bir halka yakar: ×2, ×5, ×10, ×25, ×100; sonra çekirdek ×200–×500 ısınır. Ana oyunda disk her
  spinde söner; bonuslarda hiç sönmez. Maks. kazanç 10.000×.
- 3 BONUS Fifth Sun (8 FS), 4 Feathered Serpent (8 FS, her spin 1–2 hücre WILD), 5+ gizli Night of the Jaguar (12 FS, düz 7 satır =
  117.649 yol, disk ×10'dan, kalp başına iki halka, en az 300×). Bonusta 3 BONUS +3 spin (en çok 30).
- Modlar: base 1× · War Drums 3× (aç/kapa) · Obsidian Strike 100× (aç/kapa; disk ×10, 1. makara WILD, kazanana kadar yeniden döner) ·
  Fifth Sun 100× · Feathered Serpent 300× · Mystery Sun 300× (aç/kapa; kart yok, sonuç satın alma spinindeki BONUS sayısı; %25/33/34/8).

## 3. Sahne (`game/sahne-oyun.js`)
- Arka plan plakası + sis + ışık şaftları + paralaks; kuş geçişi, rüzgâr, güneş kırılması (`E.ortam.yasam`). Piramit çerçevesi, mangal alevi,
  heykel, bitkiler ayrı hareketli. Güneş diski tepede (640,96): halkalar zamanın saf fonksiyonu olarak döner.
- Jaguar kesme kukla (25 parça, `tools/anim-uret.js`): boşta nefes + kuyruk + taç; spin'de makaraya eğilir; kazançta kalbi tahtaya fırlatır,
  büyük kazançta basamaktan sıçrar, çarpanda kükrer; bonus duruşu.
- Gece bonusu: çerçeve `piramit_duz`, taş bloklar iner, ikinci tahta (7 satır). Yılan: makara yanında yükselir, vurur, kazançtan önce batar.

## 5–7. Test, kanıt, paket
`OKU.md` komut tablosu; sonuçlar `qa/checks/ozet.txt`, `qa/ui-olcum/aw/ozet.txt`, `qa/kanit/`, `qa/AI-REVIEW.md`, `release/v0.2.0/`.
