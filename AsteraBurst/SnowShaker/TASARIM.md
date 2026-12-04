# Snow Shaker (AsteraBurst) — tasarım (3 Aralık 2026)

Durum: **K2 stil karesi onaylandı (sahip, 3 Aralık: "betbar dışı ok geç"); bahis barı için iki seçenek (A/B) sahibin seçimini bekliyor.**
Matematik derlendi, bütün kontroller geçti; sahne ve kabuk oynanıyor, ses üretildi. Kural kaynağı `engine.js`, olay sözleşmesi `math/OLAYLAR.md`.
Araştırma: `studio-kit/arastirma/BURST-YENI-2026-12-03.md`. Stil karesi: `K2-stil-karesi.jpg` (0,035 $).

## Bir cümle
Pencere önündeki dev kar küresini sallarsın; içindeki minik kasabada kar fırtınası döner, sonra yavaş yavaş çöker; çatıya konan her
kar tanesi bir pencereyi yakar ve kaidedeki çarpan büyür, altın kar tanesi her şeyi katlar.

## Neden Burst, neden slot değil
- Tek fiil: **SHAKE**. Herkesin bildiği bir oyuncak ritüeli (Rolly'deki kapsül makinesi gibi), tur 3–6 sn.
- Makara, ızgara, ödeme çizgisi, bedava spin, Mystery yok. Canlı sayı küre kaidesindeki pirinç levhada.
- **Maskot yok.** Yıldızlar cam, kar, ışık ve minik evler: küre sallanması (dönüşüm), yüzlerce kar tanesi (parçacık), yanan
  pencereler, baca dumanı, saat kulesi: hepsi kodla.
- Aralık ayında çıkar, mevsimine oturuyor (kış teması Ocak–Şubat'ta da geçerli; Noel'e özel yazı yok).

## Oyuncu ne yapar
1. **Sallama gücünü seçer:** LIGHT / HARD / WILD (üç mod, hepsi 1×, aynı RTP). Light: çok pencere küçük değer; Wild: az ama altın
   kar ve büyük çarpanlar sık.
2. Küreyi **fareyle/parmakla tutup sallayabilir** ya da SHAKE'e basar. Sallama hareketi yalnız görsel; kurallarda yazar.
3. Kar çöker; sayı kaidede canlı büyür.

## Tur içinde (kesin kurallar: `engine.js`)
Kasabada 12 ev, bir saat kulesi ve tepesinde yıldız olan bir köknar var. Bir sallama Light 3–9, Hard 2–8, Wild 1–7 tane kondurur.
| Tane | Ekranda | Etkisi |
|---|---|---|
| Kar (ev) | Tane çatıya oturur, pencere yanar | Toplama artı (Hard: ×0,03 … ×2,65) |
| Altın tane | Işık iziyle süzülür, yanan bir evde parlar | Toplam ×2 / ×3 / ×5 (Wild'da ×10, ×25'e kadar) |
| Saat kulesi | Kule yanar, çan çalar | Toplam ×2 |
| Rüzgâr | Esinti yanan çatıların yarısını (yukarı yuvarlı) söndürür | Toplam **yarıya** iner |
| Cam | Tane camın içinde erir | Değişiklik yok |
| **Kasabanın Yıldızı** (son tanadan sonra, satılmaz) | Altın tane ağacın yıldızına konar, bütün kasaba parlar | Toplam +×1, sonra ×5 / ×10 / ×25 / ×100 / ×1.000 / ×25.000 |

Maks. kazanç 25.000× bahis, doğal turla (en üstte ×25.000 yıldız).

## Modlar ve sayılar (`math/report.json`, 3 Aralık 2026)
| Mod | Bedel | Ne | RTP | Kazanma | Yıldız | std/bedel |
|---|---|---|---|---|---|---|
| light | 1× | çok pencere, küçük değer | %96,22 | 1/1 | 1/110 | 27,3 |
| hard (varsayılan) | 1× | arada | %96,22 | 1/1 | 1/130 | 27,4 |
| wild | 1× | az tane, büyük altın çarpanlar | %96,22 | 1/1,04 | 1/160 | 29,5 |
| Blizzard | 100× | tek turda üç sallama, rüzgâr yok | %96,22 | her alım öder | 1/24 | 3,61 |
| Music Box | 300× | tek sallama, 10–15 tane, kule hep çalar, rüzgâr yok | %96,22 | her alım öder | 1/12 | 2,48 |

Bought modlarda yıldız ×2 / ×3 / ×5 / ×10 / ×50. Maks. kazanç sıklığı: light 1/2,43 M, hard 1/2,44 M, wild 1/2,10 M,
Blizzard 1/34.315, Music Box 1/4.909. Taban std bandı 15–40 (Moonskip ile aynı; 3 Aralık'ta ×25.000 yıldız eklenince 10–25
bandından çıktı, AW yüksek volatilite için genişletildi). Ante yok.

## Sanat yönü
Stil karesindeki gibi: dolgun hacimli stilize boyama, ince koyu kontur, gece mavisi + buz beyazı + kehribar pencere + altın + ceviz.
Bar oyuna özel: oymalı ceviz + pirinç + buzlu cam pencereler, SHAKE düğmesi kırmızı emaye. Kit barı kullanılmaz.
Toplam ekranı kürenin kendisinde: kasabanın tüm ışıkları yanar, sayı kaide levhasında büyür (kit kartı değil).

## Üretim notları (3 Aralık 2026)
- Sahne: `game/sahne-oyun.js` (oda + küre + kasaba + kodla cam; 230 tane kar her an hareketli; sallanınca fırtına döner, çöker;
  kendi giriş ve toplam sahneleri; kit kartı kullanılmaz). Küreyi elle sallamak yalnız görsel.
- Sanat: `art/build.py`, istemler `art/prompts`, harcama `art/spend.jsonl` (kapak katmanları dahil oyun başı tavan 1,85 $).
  `houses-lit.png`, `houses-dark.png`'nin düzenlenmiş hali; yanık ev, karanlık ikizinin kutusu ve maskesiyle kesilir.
- Boştaki hareket (3 Aralık, son kontroller): ölçümde blokların %70'i hiç kıpırdamıyordu. Pencere dışındaki kar iki katman ve
  yoğun (yalnız camda, pervazın üstünde); soldan titreyen şömine ışığı, mum ışığı daha güçlü. Yerel ölçüm (4 sn, 1280x720):
  hiç kıpırdamayan blok %21 (çoğu bar ve kaide).
- Bar: sahibin seçtiği A (`qa/bar-v2-secenekler.jpg`). 800x450'de seçim düğmesi iki satır, bakiye ve BET ≥ 44 px.
- Ses: `ses/kaynak/istem.json` (ElevenLabs, 329 kredi; tavan 300'den 340'a orkestra kararıyla çıktı, son artış). **Müzik yok:**
  bütçe müziğe yetmiyor. Ortam sesi (şömine + dışarıda rüzgâr) var; tepe sınırlayıcıyla hedef seviyeye (−24 LUFS) çıkarıldı. Sesleri kimse kulakla dinlemedi.
  Ödünç çekimler Moonskip'teki gibi (Porcelain / Knife). Takma adlar: glass_tink, select_shake, gold_land, wind_key. Eksik window
  çekimleri ek kredi harcamadan onaylı çekimlerden türetildi (3 Ara, orkestra kararı; `ses/kaynak/ses_turev.py`): window =
  window_2 + kule çanı kuyruğu, koyu ve uzun; window_3 = window_2 + altın pul parıltısı, orta frekans, kısa. Sayım döngüsü
  sıkıştırılıp hedefe çıkarıldı. Oyun paketi `game/assets/ses/`. Denetim SARI, kırmızı yok (7 sarı not).
