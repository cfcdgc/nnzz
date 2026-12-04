# Moonskip (AsteraBurst) — tasarım (3 Aralık 2026)

Durum: **K2 stil karesi onaylandı (sahip, 3 Aralık: "betbar dışı ok geç"); bahis barı için iki seçenek (A/B) sahibin seçimini bekliyor.**
Matematik doğrulandı (`math/verify.js` "All checks passed."), sahne ve kabuk oynanıyor, ses üretildi. Kural kaynağı `engine.js`, olay sözleşmesi `math/OLAYLAR.md`.
Araştırma: `studio-kit/arastirma/BURST-YENI-2026-12-03.md`. Stil karesi: `K2-stil-karesi.jpg` (0,035 $).

## Bir cümle
Gece gölünde yassı bir taşı sektirirsin; taş her sekişte suya dokunur, halkalar nilüferleri yakar ve taşın üstündeki çarpan
büyür; taş batana ya da gölün öbür ucundaki ay yansımasına, çanlı taş kemere varana kadar.

## Neden Burst, neden slot değil
- Tek fiil: **SKIP**. Bildik bir ritüel (herkes çocukken taş sektirmiştir), tur 3–7 sn, izlenen tek fiziksel olay.
- Makara, ızgara, ödeme çizgisi, bedava spin, Mystery yok. Canlı sayı taşın üstünde, tur içinde iner çıkar.
- **Maskot yok.** Yıldızlar su, ay ışığı, taş, nilüfer, ateşböceği, sis: hepsi kodla sürülen hareket (dalga gölgelendirici, halka,
  parlama, parçacık). Bizim zayıf yanımız olan karakter animasyonu hiç yok.

## Oyuncu ne yapar
1. **Atış biçimini seçer:** GENTLE / STRONG / WILD (üç mod, hepsi 1×, aynı RTP). Gentle çok seker, küçük nilüferler; Wild az seker ama
   altın nilüfer ve çarpan sıklığı yüksek.
2. İsterse göl üstünde **nişan alır** (sürükle): taşın gittiği yolu seçer. Sonucu değiştirmez; kurallarda açıkça yazar (Juicy Merge'ün
   "your merges score just for fun" yöntemi).
3. **SKIP**'e basar; taş eldeki yığından fırlar, seker, halkalar yayılır.

## Tur içinde (kesin kurallar: `engine.js` başlığı)
Göl 4 bölüm × 5 sekiş: SIĞLIK, NİLÜFER GÖLÜ, DERİN SU, AY YOLU. Her sekişten önce taş batabilir (tur biter, toplam ödenir).
| Dokunuş | Ekranda | Etkisi |
|---|---|---|
| Su (sekiş) | Taş suya dokunur, halka, damlalar | Toplama küçük artı |
| Nilüfer | Halka nilüferi açar, ışık | Daha büyük artı (ileri bölümlerde büyür) |
| Altın nilüfer | Altın çiçek patlar | Toplam ×2 / ×3 / ×5 (Ay Yolu'nda ×10'a kadar) |
| Saz | Taş sazlığa sürtünür | Toplam **yarıya** iner |
| Dalga / kaya | Taş şerit değiştirir / kayaya sürtünür | Değişiklik yok |
| **Ay Çanı** (20 sekişi tamamlayan taş, satılmaz) | Taş öbür kıyıya varır, kemerdeki çana çarpar | Toplam ×2 / ×3 / ×5 / ×10 / ×100 / ×1.000 |

Maks. kazanç 25.000× bahis, doğal turla.

## Modlar ve sayılar (`math/report.json`, 3 Aralık 2026)
| Mod | Bedel | Ne | RTP | Kazanma | Ay Çanı | std/bedel |
|---|---|---|---|---|---|---|
| gentle | 1× | az batar, küçük değerler | %96,22 | 1/1,11 | 1/53,7 | 28,7 |
| strong (varsayılan) | 1× | arada | %96,22 | 1/1,18 | 1/61,7 | 39,5 |
| wild | 1× | sık batar, altın nilüfer bol | %96,22 | 1/1,27 | 1/112 | 57,6 |
| Lantern Night | 100× | taş 3 kez batınca biter (fener kaldırır), Sığlık'ta batmaz | %96,22 | her alım öder | 1/4,26 | 3,98 |
| Moon Path | 300× | Derin Su'dan önce batmaz, su ve saz yok, çan ×50'ye kadar | %96,22 | her alım öder | 1/42,1 | 2,98 |

Maks. kazanç sıklığı: gentle 1/9,73 M, strong 1/1,99 M, wild 1/452 bin, Lantern 1/23.980, Moon 1/2.485. Risk kontrolleri
(p5000×, p10000×, eğme, maks. kazanç ≤ 1/10 M) `math/run.js`'te, hepsi geçti. Ante yok.

## Sanat yönü
Stil karesindeki gibi: dolgun hacimli stilize boyama, ince koyu kontur, gece laciverti + ay gümüşü + camgöbeği halka + pembe/altın
nilüfer. Bar oyuna özel: dalga yemiş kütük + pirinç + buzlu cam pencereler, SKIP düğmesi cilalı dere taşı. Kit barı kullanılmaz.
Toplam/kazanç ekranı gölün kendisinde: göl aydınlanır, sayı ayın önünde büyür (kit kartı değil).

## Üretim notları (3 Aralık 2026)
- Sahne: `game/sahne-oyun.js` (perspektif göl, kamera taşı izler, kendi giriş ve toplam sahneleri; kit kartı kullanılmaz).
- Sanat: `art/build.py`, istemler `art/prompts`, harcama `art/spend.jsonl` (kapak katmanları dahil oyun başı tavan 1,85 $).
- Boştaki hareket (3 Aralık, son kontroller): ölçümde blokların %71'i hiç kıpırdamıyordu. Gölün boyanmış suyu ufkun altında
  kopyalanıp kayan bir dalga haritasıyla oynatılıyor (`suKur`, Pixi DisplacementFilter); gökte yavaş bulut, ufukta daha hızlı sis.
  Yerel ölçüm (4 sn, 1280x720): hiç kıpırdamayan blok %6.
- Bar: sahibin seçtiği A (`qa/bar-v2-secenekler.jpg`). 800x450'de seçim düğmesi iki satır, bakiye ve BET ≥ 44 px.
- Ses: `ses/kaynak/istem.json` (ElevenLabs, 369 kredi; tavan 300'den 380'e orkestra kararıyla çıktı, son artış). **Müzik yok:**
  bütçe müziğe yetmiyor (30 sn'lik iki parça ≈ 900 kredi). Ortam sesi (gece gölü) var. Sesleri kimse kulakla dinlemedi.
  İlk mastering çok çekimi reddetti (sönük, sivri, fazla tiz). Bu yüzden:
  - stamp, count_up, count_end, tier_up, win_small ve win_mid çekimleri Porcelain Panic / Knife Assistant ham çekimlerinden ödünç alındı;
  - stretch, select_stone, rock, reeds, lantern ve lantern_night başka bir olayın takma adı (`alias`), çünkü iki kez reddedildiler.
  Eksik sık çekimler ek kredi harcamadan onaylı çekimlerden türetildi (3 Ara, orkestra kararı; `ses/kaynak/ses_turev.py` kaydı):
  skip_3 = skip_2 + batış katmanı, koyu EQ, kısa kuyruk; lily_2 = lily + sekme sıçraması, yumuşak başlangıç, uzun kuyruk;
  lily_3 = lily + fırlatma fiskesi, orta frekans, kısa. Sayım döngüsü (count_loop) sıkıştırılıp 4–6 dB yükseltildi.
  Oyun paketi `game/assets/ses/`. Denetim SARI, kırmızı yok (gold_lily tek çekim, birkaç seviye notu).
