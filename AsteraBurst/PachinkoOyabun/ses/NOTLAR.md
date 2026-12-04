# Pachinko Oyabun — ses notları (1 Aralık 2026)

Hat: `ses/kaynak/istem.json` → `kits/ses/araclar/ses-uret.js` → `ses-master.py` → `game/assets/ses/` → `ses-denetim.py` (kırmızı 0).
Harcama `tools/ses-harcama.jsonl` (tavan 6.000 kredi). **Sesleri kimse kulakla dinlemedi**; dinleme sayfası `game/assets/ses/denetim/dinle.html`.
Ortam döngüsü yok (yağmur yalnız görüntü; geniş bantlı hışırtı yok). Müzik: base / bonus (Fever, Kakuhen) / gizli (Jackpot).

Sarılar (kabul, gerekçe):
- pin seviye ve çekim farkı: çivi tıkları sık ve kısık çalınır (vol 0,55); fark perde/seviye oynaması içinde kalır.
- lever süre/vuruş farkı: cırcır kolu doğası gereği 1–4 tık; tek olay (DROP başında bir kez).
- tulip_in seviye farkı 3,2 dB: lale girişi tek başına çalar, ayrı ayrı duyulur.
- reel_stop_3, mask_on_2 DC %1,0–1,1: eşiğin hemen üstü, master tavanında, duyulmaz.
- reach, reach_win, mult_up, gold_ball, count_end 1–2 çekim: seyrek olaylar (Reach turların küçük bir kısmında, mult_up yalnız Kakuhen'de, gold_ball 1/30.000 DROP); motor art arda aynı çekimi perde ve seviye oynamasıyla çalar.
- reach_win süre farkı: damga + çan, iki çekim farklı uzunlukta; tek seferlik vurgu.
