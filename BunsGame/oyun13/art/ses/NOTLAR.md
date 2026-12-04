# Hyena Overdue — ses paketi notları (Aşama B, 4 Aralık 2026)

- Kural 30: tavan 2.700 kredi. Harcanan **1.695** (`tools/ses-harcama.jsonl`): 17 kimlik olayı ElevenLabs (~885) + iki müzik (810).
- Kodla sentez (0 kredi, `art/ses/sentez.py`): spin_start, reel_stop, land_high, bonus_land, anticipation, anticipation_end, win_small,
  win_mid, tag_land, tag_fly, tag_count, refill_thud, rate_up, topup_cash, keys_jingle, count_loop, count_end, retrigger.
  `land_wild` = `stamp_slam` takma adı (−2 yarım ton). Müzik `hidden` = `bonus` takma adı.
- Başka oyundan ödünç çekim yok. Reddedilen ham çekimler `art/ses/ham/ret/` (pakete girmez).
- `ses-denetim`: **kırmızı 0**, sarı 12. Bilerek bırakılan sarılar:
  - `tag_fly`, `chain_drop_3`: vuruş 66–96 ms'de — ikisi de kabaran hışırtı/zincir; vuruşu olan ses değil (sarı eşiği 60 ms, kırmızı 150 ms).
  - `lever_pull`, `chain_drop`, `hook_lift`: çekimlerin vuruş sayısı farklı — zincir/cırcır doğası gereği tıkırtı dizisi.
  - `stamp_slam_2/3` (0,957), `refill_thud_2/3` (0,966) benzer — kırmızı eşiği 0,97'nin altında.
- Kimse kulakla dinlemedi. Dinleme sayfası: `game/assets/ses/denetim/dinle.html`.
