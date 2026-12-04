# Octopus Underhand (BG30, BunsGame) — tasarım

Durum (2 Aralık 2026 gecesi): **v0.2.0** — düzeltme turu (kit 0.3.1, bonus giriş sahneleri, kazanç sönmesi, Mystery ilk iki makara kuralı), paket `release/v0.2.0/`. Ayrıntı §5–6, `NOTLAR.md`, `YUKLEME-TR.md`.
(K2 dönemi notu: stil karesi önce, sonra matematik ve sahne.)
Klasör `asteraworks/BunsGame/oyun10`, slug `octopus-underhand`, port aralığı 8850–8859, marka buns, sürüm 0.1.0.
Klasör `studio-kit/kits/sablon-oyun`'dan kopyalandı (`publish/`, `release/`, `qa/` hariç); kit-kur yapılmadı (birleştirme ajanının işi).

## 0. Kararlar tablosu
| Tarih | Kim | Karar | Gerekçe |
|---|---|---|---|
| 2 Ara 2026 | K1 + şef | Octopus Underhand; Hat 7×5, 25 sabit hat; yen asları = çarpanlı wild; Buns mod seti | `orkestra/k1-2aralik/K1.md` §6 BG30-A, şef kararı (önerilen set kabul) |
| 2 Ara 2026 | K1 | Bonuslar: ante Marked Cards · tek spinlik Ace Up · 3-scatter Riverboat Night · 4-scatter All Eight Arms · Mystery Deck · gizli 5-scatter Stacked Deck | K1 §6 |
| 2 Ara 2026 | ajan (K2) | Tahta = dik duran kumar masası: bordo düğmeli deri **kol dayama rayı** (çerçeve) + çok koyu şarap-siyahı düz çuha (oyun alanı, V ≈ 36/255) + altında koyu maun önlük | Brif: "tahta bordo ama sembollerin oturduğu zemin koyu düz olmalı, masa çerçeve/nesne olarak okunsun". Bordo raya, koyu çuha zemine verildi; hücre kutusu yok, yalnız ince soluk altın makara ayırıcı |
| 2 Ara 2026 | ajan (K2) | Maskot masanın **sağ üst köşesine** tutunur (başı ve yeleği köşenin sağında, kolları rayın üstünden); Eye Owe You gibi ortada üstten bakan baş dilimi değil | Aynı markanın son hat oyunu Eye Owe You'ya kompozisyon benzerliği olmasın (tekrar yasağı); logo sol üst, maskot sağ üst dengesi |
| 2 Ara 2026 | ajan (K2) | Hat kolu: kazanan hat boyunca ayrı bir **kesme parça zinciri** kol sağ raydan çıkıp hattın çizgisini izler; ucundaki gömlek yeninden as kartı kayar, hücrede çevrilir (kart sırtı → WILD) | K1'in "kol = hat" fikri; mesh bükme yasak (ORTAK-2aralik §2 madde 6) |
| 2 Ara 2026 | ajan (K2) | Semboller: yüksek 4 (pembe istiridye + altın inci, mavi fiş kulesi, gümüş derringer + nane sedef kabza, altın mandallı yeşil para tomarı); düşük 10 J Q K A (lake fiş kili, köşede kart rengi: 10 turuncu ♣, J camgöbeği ♦, Q mor ♥, K kırmızı ♠, A sarı ♠); WILD = maça ası kartı + kırmızı kurdele + altın ×N rozeti; BONUS = iki yakut zar + altın şerit (K1: scatter zar); 12. parça kart sırtı (as çevirme animasyonu için) | Net semboller (tek nesne, ayrı renk/siluet); tema: nehir gemisi kumarhanesi + deniz (inci). Kart takımı simgesi harfleri temaya bağlar |
| 2 Ara 2026 | ajan (K2) | Arka plan: nehir gemisi salonu, deniz yeşili çizgili duvar kâğıdı, solda iki pirinç lomboz (gün batımı nehir), sol üstte avize, sağda kırmızı perde, altta koyu maun lambri + koyu güverte tahtası (bar zemini). Oyunda hafif bulanık (dizilimde Gauss 3 px) | Arka plan tahtadan parlak (zemin V 62 / çuha V 36 ≈ 1,7×), sakin; bordo-mercan karşısına deniz yeşili tamamlayıcı; alt %13 koyu sakin zemin |
| 2 Ara 2026 | ajan (K2) | Hücre 100 px, iç alan 700×500, çerçeve 780×582 (+28 px önlük), yatay merkez %50 | 7×5 hat; tahta + çerçeve %80,8 Y (önlük hariç) |

## 1. Tek cümlelik fikir
Tahta, nehir gemisi kumarhanesinin kumar masasıdır; hileci ahtapot krupiye masanın sağ üst köşesine tutunur, her kazanan hatta
bir kolunu hat boyunca masanın üstünden uzatır ve gömlek yeninden çaktırmadan as kartı kaydırır; her as çarpanlı bir wild'dır.

## 2. Görsel kaynaklar (K2)
- Teslimler `art/k2/`: `k2-kare.png` (model karesi, stil hedefi), `k2-dizilim.png` (kodla dizilmiş, ölçüm bunda), `semboller.png`,
  `semboller-tahta.png`, `maskot-tam.png`, `maskot-plan.md`, `kapak-taslak.png`, `kapak-izgara.jpg`, `K2-DENETIM.md`.
- Ham çıktılar `art/gen/raw/`, istemler `art/gen/istem/`, kesik semboller `art/gen/kesik/`, dizilim betiği `art/gen/dizilim.py`
  (`python art/gen/dizilim.py`; çerçeve 4 satır × 3 sütun dilimle oturtulur, çuha ×1,4 aydınlatılır, semboller bağlı parçalardan kesilir).
- Harcama defteri `art/gen/spend.jsonl`.

## 3. Sonraki aşamalar (K2 onayından sonra)
Matematik (Buns: her modda %96,69, taban std ≤ 7,5, 5.000×), motor, sahne, kit-kur, ses. Bu bölümler o aşamaların ajanlarınca yazılır.

## 4. Matematik (2 Aralık 2026, matematik ajanı)
Durum, mod tablosu ve ölçümler `math/DURUM.md`; olay sözlüğü `math/OLAYLAR.md`; sayılar yalnız `math/report.json`, `math/validation.json`,
`math/oynaklik.json`. Kararlar `SEF-NOTLARI.md` "Matematik" bölümünde (karar: ajan).
- Kural kaynağı `engine.js` (`game/engine.js` bayt bayt aynı, tarayıcıda `window.Motor`). 7×5, 25 hat, soldan 3+; makarada WILD yok.
- **Yen hilesi:** her spin taşlar indikten sonra 0–3 as (2–6. makara), her as WILD ×N; aynı hattaki aslar çarpılır.
- Bonuslar: Riverboat Night (3 zar, 10 spin, yapışkan as) · All Eight Arms (4 zar, 8 spin, her spin 8 as) · Stacked Deck (5+ zar, gizli,
  10 spin, 2.–3. makara tam as, kalıcı, yeni as komşusunu ×2, en az Mystery fiyatı öder) · Ace Up (tek spin, 2.–3. makara tam as) ·
  Mystery Deck (tek spin 3/4/5 zar, %50/35/15, boş yok). +3 spin 3+ zarla, en çok 20.

## 5. Sahne, ses ve birleştirme (2 Aralık 2026, birleştirme ajanı)
Kararlar `SEF-NOTLARI.md` "Birleştirme" (karar: ajan); komutlar `NOTLAR.md`; ölçümler `qa/kanit/olcum.md`.
- **Kit:** BunsGame ui-core 0.3.0 + buns görünüm 3.2.2 (`game/ui/SURUM.json`), `tools/kit-kur.js` ile; kit kopyasına elle yazılmadı.
- **Sahne** (`game/sahne-oyun.js`, PixiJS): yatay 1280×720 tasarım, tahta + çerçeve pencerenin %80,7'si; logo sol üst, maskot sağ üst köşede rayı tutar.
  Dikeyde maskot ve avize tahtanın üstünde. Bonus geçişi kırmızı perde; Riverboat Night'ta duvar/nehir gece mavisine döner.
- **Kollar:** kodla çizilir (spline boyunca kontur + dolgu + açık şerit + vantuz). Boşta 3 ön kol rayı sarar, 2 arka kol kart ve fiş tutar.
  Hat kolu yalnız tur içinde: her as için hat boyunca uzanır, yeninden kart kayar, hücrede WILD'a döner; kazanan as hattını süpürür;
  as çarpanı olmayan kazanan hatta son hücreye uzanıp dokunur. Boşta hat kolu tahtanın üstünde durmaz.
- **Maskot:** kesik parça kukla (mesh bükme yok). Boşta nefes + bütün figürün yavaş salınımı, puro dumanı, kaş/monokl; tepkiler bütün gövdeyle
  (react_big yükselip tahtaya doğru çöker, react_small eğilir, bonus iki sekme, sad, spin, anticipate, multiplier).
- **Semboller:** her sembolün land/idle/win klibi (hazırlık → eylem → oturma), WILD ve BONUS'a özel klipler; `klip-denetim` ihlal 0.
- **Mystery Deck:** satın alma spininde makaralar tek tek durur, her zar durunca üstünde "#n"; 2 zar görününce kalan makaralar her hızda yavaşlar;
  düşen zar sayısı sonucu belirler (3/4/5); sonra kitin bonus kartı. Kart/rulet yok, `hooks.mystery` çağrılmaz.
- **Ses:** ElevenLabs, 39 olay / 157 çekim + müzik döngüsü + bonus müziği + nehir ortamı (`ses/kaynak/`, defter `tools/ses-harcama.jsonl`).

## 6. Düzeltme turu (2 Aralık 2026 gecesi, v0.2.0)
Kararlar `SEF-NOTLARI.md` "Gece düzeltmesi"; komutlar `NOTLAR.md`.
- **Bonus girişleri:** her bonusun kendi tam ekran sahnesi (kit kartı yok): Riverboat Night (ay, vapur, korna; kart kolu kartı ada fırlatır, 2,6 sn),
  All Eight Arms (spot ışığı, 8 kol yelpaze gibi açılır, kart patlaması, 2,45 sn), Stacked Deck (lamba, kol kuleye vurur, kart fıskiyesi, altın ad
  kuleden yükselir, 2,7 sn). Boyalı ad + boyalı rakamlarla FREE SPINS; son kare tutulur, dokununca 0,4 sn itme + perde açılır.
- **Kazanç hatları:** spin bitince birlikte, en çok bir tur hat hat, ~2 sn içinde tamamen söner (turbo/otomatikte kısa); bonus spinlerinde de.
- **Mystery Deck:** satın alma spininde ilk iki makarada en az 2 BONUS (matematik); kalan makaralar yavaşlar, karartma ≤ %35.
- **Hat kolu** krupiyenin kol kökünden çıkar; kollar her pozda gövdeye bağlı (sayım `qa/kanit/anatomi.md`).
- **Bağımsız görsel denetim turu (12 kırmızı):** krupiye iki boyutta aynı 8 kollu figür (3 ön kol, kolun ucu olan kart eli, perde bağına
  sarılan kol, 3 bacak); başın arkasındaki fiş yığını kaldırıldı. Girişlerde krupiye zemine basar, kalkan kollar eteğin altından çıkar,
  kol uçları başlığın altında ve ekran içinde kalır; All Eight Arms'ta 8 ayrı kol. Hat söndürme 1,7 sn. Ayrıntı `SEF-NOTLARI.md` son bölüm.

