# Werewolf Curfew (AW27) — ses notları (2 Aralık 2026)

Kaynak: `ses/kaynak/istem.json` (araçlar `ses/araclar/`, kit kopyası). Defter: `tools/ses-harcama.jsonl`.
**Sesleri kimse kulakla dinlemedi.** Dinleme sayfası: `qa/ses/oyun/dinle.html`.

## Sonuç
- `node tools/ses-denetim.js`: oyun paketi **SARI, 0 kırmızı, 13 sarı**; ui kiti sarı (0 kırmızı, 7 sarı, kitin kendi bilinen sarıları).
- 43 olay, 110 çekim (+3 müzik), `game/assets/ses` 227 dosya, 4,74 MB.
- Döngü hışırtı ölçümü (`tools/ses-dongu.py`, `tools/hisirti.py`): 0 kırmızı, 0 "noise bed". Ortam yatağı yok.

## Bilerek bırakılan sarılar
- `sym_bullet`, `sym_hood`, `splinter`, `claw_strike_4`: hedefin 4,0–5,6 dB altında. Sivri sesler (tık, flap, kıymık);
  sınırlayıcıdan sonra tepe −2 dBFS'e dayanıyor. `peaky: true` ile tutuldu (yeniden üretim 3 kez marka dışı/sivri döndü).
- Çekimler arası 3,4–3,6 dB fark (`claw_strike`, `sym_bullet`, `fs_spin`, `splinter`): motor zaten ±1,5 dB oynatıyor; 5 dB kırmızı sınırının altında.
- `count_tick` süreleri 0,13–0,47 sn: seri tık, kuyruk farkı; motor seriyle perdeyi yükseltiyor.
- `sign_creak` vuruş sayısı 3/2/5: gıcırtı doğası; nadir (p3) olay.

## Bilinçli takma adlar (alias)
- `bonus_land_2` = `bonus_land_1` +4 yarım ton, `bonus_land_3` = +7 yarım ton: 1→2→3 güvenilir yükselen üçlü (ayrı üretimlerde perde tutmuyor).
- Müzik `hidden` ayrı üretildi (takma ad değil).

## Sapmalar
- `base` müzik döngüsü 36,5 sn (28 ölçü 3/4), `bonus` 30,4 sn, `hidden` 27,7 sn. İstenen ~45–55 / ~40 sn'ye uzatılamadı:
  daha uzun döngülerde baş-son benzerliği düşüyor. Ham `base` bir ölçü kırpıldı (`ham/muzik/orijinal/` saklı): ilk kesimde dikiş
  susulan ölçüye denk geliyordu (seviye basamağı 28 dB, kırmızı).
- `anticipation`: kalp atışı yok. Kalp atışlı üç üretim enerjinin %87–99'unu 150 Hz altına koydu (telefonda duyulmaz);
  son hali yalnız orta registerde yaylı tremolo (150 Hz altı %0,1).
- `count_loop` ilk üretimi −26 dBFS'lik 262 Hz saf tondu (döngüler marka kapısından geçmiyor); müzik kutusu ile yeniden üretildi.
