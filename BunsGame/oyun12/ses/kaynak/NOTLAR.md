# BG36 Chameleon Showcase — ses paketi notları (4 Aralık 2026, ses ajanı)

**Güncelleme (4 Ara, şef: yeni anahtar, tavan 2.700):** müzik base + bonus üretildi (smash = alias bonus), kimlik olayları
(glass_smash, bell_ring, lights_out, blue_heart_open, crown_jewel, alarm_wail, bigwin_1..max) gerçek çekimle; finger_tap ve
counter_reset 3. çekimleri kodla sentez (`_sentez.py`). Denetim kırmızı 0, sarı 49. Defter 1.810 / 2.700. Kalan 9 geçici takma ad:
chameleon_grumble, sym_heart, sym_scarab, retrigger, floor_topup, bonus_enter (crown_jewel −2), bonus_exit, bonus_card, total_card.
Müzik döngüleri kısa: base 12 sn (5 ölçü), bonus 19,5 sn (master en iyi dikişi seçti); ikisinin de ağırlık merkezi ~140–160 Hz (bas ağırlıklı).

Aşağısı ilk turun notu:

**Durum (ilk tur): eksik, kredi bitti.** Paylaşımlı ElevenLabs hesabı başta 2.472 kredi gösterdi; ilk turda (öncelik 1–2, 93 çekim)
bu oyun 645 harcadı, aynı anda başka oturumlar ~1.070 harcadı, hesap 550 → 493'e indi (araç 500 yedek bırakır). Üretim durdu.
Müzik (base, bonus) ve öncelik 3 olayları (bonus/smash/bigwin, chameleon_grumble) HİÇ üretilmedi. Defter: `tools/ses-harcama.jsonl`.

Kredi gelince sırayla (oyun klasöründen; K = studio-kit/kits/ses/araclar):
1. `node K/ses-uret.js --istem ses/kaynak/istem.json --tavan 4000` (yalnız eksik çekimler; ~33 öncelik-3 + eksikler)
2. `node K/ses-uret.js --istem ses/kaynak/istem.json --tavan 4000 --muzik` (~780 kredi; base 28 sn, bonus 24 sn)
3. `python K/ses-master.py --istem ses/kaynak/istem.json --cikti game/assets/ses` (+ `--muzik`)
4. `python tools/ses-gecici-alias.py` (gerçek çekimi gelen olayın geçici takma adı kalkar), `node tools/ses-denetim.js`
5. Smash müzik katmanı yok: bonus müziği gelince manifestte `"smash": { "alias": "bonus" }` yaz.

## Kredisiz kurtarma (karar: ajan)
- Mücevher/cam sesleri parlak geldi (93 çekimin 62'si ilk masterda reddedildi, çoğu "merkez frekans 7–12 kHz").
  `_tiz.py`: yalnızca parlaklık yüzünden reddedilen hamlara tiz kısma (treble −12 / −20 dB, 5,5 kHz) uygulanıp masterdan yeniden geçirildi.
- `_sessiz.py`: "çok kısık" reddedilen hamlarda gürültü tabanı ölçüldü; aralığı ≥ 37 dB ve tepesi > −35 dBFS olanlar +12 dB ile geri alındı.
- `_peaky.py` + istemde `peaky: true` (tık/tak olayları): ≤ 8 dB eksik sivri çekimler tutuldu. `_sikistir.py`: birkaç sivri çekime hızlı sınırlayıcı.
- `_char.json` (oyunun marka kapısı) gevşetildi: land 150 Hz altı ≤ %70, win/reel merkez ≤ 8,5 kHz, reel 8 kHz üstü ≤ %45 (mücevher teması).
- `anticipation_2` döngü dikişi bozuktu (ham `ret/anticipation_2.drop-seam.mp3`); tek döngü çekimi kaldı ve enerjisinin %96'sı 150 Hz altında: **telefonda zor duyulur**.
- 19 olay geçici takma adla (yalnız bu oyunun kendi çekimleri, `_gecici: true`, `tools/ses-gecici-alias.py`).

## Denetim (qa/ses/oyun/ses-denetim.md): KIRMIZI 2, SARI 51
- Kırmızı: `finger_tap` 2 çekim, `counter_reset` 2 çekim (3 gerekir; kredi olmadan üretilemedi).
- Sarıların çoğu sivri tıkların hedefin 4–7,6 dB altında kalması ve çekimler arası 3,3–5 dB fark (kurtarılan çekimler);
  kalanı win/multiplier olaylarında 1–2 çekim (`mult_x2` 1, `sym_crown` 1, `win_big`, `count_end`, `sym_letter`, `sym_pearl`,
  `wild_transform`, `tongue_out` 2). Hepsi kredi gelince 1. adımla kapanır.
- Döngü tıslama ölçümü (`tools/ses-dongu.py`, `tools/hisirti.py`): 0 kırmızı, gürültü yatağı yok. `ses-dongu.py` artık yalnız
  döngüleri ölçer (tek atış reel tıkları döngü değil).
- Sesleri kimse dinlemedi. Dinleme sayfası `qa/ses/oyun/dinle.html`.
