# Alligator Distillery — ses paketi notları (4 Aralık 2026)

**Sesleri kimse dinlemedi.** Yalnızca ölçüldü (`ses-denetim.py`). Dinleme sayfası: `game/assets/ses/denetim/dinle.html`.

## Hat
`art/ses/build-istem.js` → `art/ses/istem.json` → `ses-uret.js` (tavan 2.700) → `ses-master.py` → `ses-denetim.py`.
Çıktı `game/assets/ses/` (webm + mp3 + `manifest.json`). Defter `tools/ses-harcama.jsonl`. Ağır adımlar `orkestra/sira.js` ile koşuldu.
Günlükler: `uret-1..4.log`, `uret-muzik.log`, `master-1..5.out`, `master-muzik.out`, `denetim-1/2.out`.

## Harcama
- Toplam **2.698 / 2.700 kredi** (defterden): ses efekti 1.828 (171 üretim), müzik 870 (2 parça, tahmini fiyatla; API müzikte gerçek ücreti döndürmedi).
- 1. tur 128 çekim (1.551) → master 23 çekimi reddetti. 2. tur 21 çekim (157) → 11 ret. 3. tur 12 çekim (80) → 9 ret.
  4. tur yalnız `cluster_mark` için 8 aday (40) → 4 geçti. Toplam 47 ham çekim reddedildi (`art/ses/ham/ret/`).
- En sık ret: 0,5 sn'lik vuruşların neredeyse sessiz gelmesi (tepe −31…−51 dBFS: "set down", "tapped" gibi kelimeler), testi notasının
  150 Hz altında kalması ve pirinç gösterge tıkının 6–9 kHz'te gelmesi. Bunlar `build-istem.js` içindeki round 2–4 bloklarında yazılı.
- Kalan 2 krediyle yeni üretim yapılamaz; aşağıdaki eksikler bu yüzden kapanmadı.

## Denetim sonucu: 0 kırmızı, 17 sarı
Kırmızı bir kez çıktı ve düzeltildi: `col_stop` çekimleri arası 5,3 dB (3. çekim tepe sınırında −24,8 dB'den yukarı çıkamıyordu).
Kredi kalmadığı için olayın hedefi −19 → **−22 dB** yapıldı (sütun durması spinde 7 kez çalar, kısık olması sorun değil; karar: ajan).
Aynı nedenle `win_corn` −13 → −15 dB, `mult_hit` −15 → −17 dB (sivri çekimler hedefe çıkamıyordu). `cluster_mark`'ın saf ton (bip)
ölçülen bir çekimi ham/ret'e taşınıp olay yeniden master'landı (4 çekim kaldı).

Sarılar ve gerekçeleri:
1. `pop`: çekimlerin vuruş sayısı 3/2/1. Köpük patlaması doğası gereği birkaç baloncuk; çekimler farklı sayıda baloncuk içeriyor. Bırakıldı.
2. `count_tick`: 2. ve 3. çekim benzerliği 0,963 (eşik sarı 0,95, kırmızı 0,97). Tek banjo notası; budamak olayı 2 çekime düşürür
   (sık olayda kırmızı). Seri olay (gam basamakları) olduğu için perde zaten değişiyor. Bırakıldı.
3. `win_jug`: 2 çekim (hedef 3). Üç turda üretilen 6 adaydan 4'ü 150 Hz altı ya da sessiz geldi; kredi bitti.
4. `win_jug`: çekimler arası 3,4 dB. Kalan iki çekimden biri tepe sınırında. Bırakıldı.
5. `win_pipe`: 2 çekim (hedef 3). 4 adaydan 2'si sessiz geldi; kredi bitti.
6. `win_wild`: çekim süreleri 0,27–1,20 sn. Biri kısa çene vuruşu, diğerleri vuruş + bando. Bırakıldı (ses yine "timsah çenesi").
7. `mult_hit`: 2 çekim (hedef 3). 4 adaydan 2'si 150 Hz altı / sessiz geldi; kredi bitti.
8. `valve_turn`: vuruş sayısı 1/5/1. 2. çekim gıcırtılı çok vuruşlu bir dönüş; diğerleri tek tık. Bırakıldı.
9. `press_lo`: 2 çekim — brifte n2 istendi (nadir an: gösterge ×10).
10. `press_mid`: 2 çekim — brifte n2 (gösterge ×100).
11. `antic_miss` (webm): vuruş 88. ms'de. Olayın `onset` değeri −24 (kayan düdük kabarması korunsun diye, Rat Knotwork'teki gibi). Bırakıldı.
12. `antic_miss` (mp3): aynı.
13. `heat_cool`: 2 çekim — brifte n2 (yalnız Bayou Proof'ta).
14. `retrigger`: 2 çekim — brifte n2 (nadir).
15. `jug_open`: 2 çekim — brifte n2 (One Jug açılışı, nadir).
16. `topup`: 1 çekim (brifte n2). 2. çekim iki kez reddedildi (sessiz, sonra 150 Hz altı); kredi bitti.
17. `total_screen`: çekim süreleri 0,66–2,03 sn. İki farklı kapanış akoru; ikisi de toplam ekranında çalar. Bırakıldı.

## Hedefin altında kalanlar
- `col_stop` 3 çekim (hedef 4–5). `win_jug`, `win_pipe`, `mult_hit` 2/3. `topup` 1/2.
- Manifestin `missing.takes` alanı `cluster_mark 4/9`, `land_high 3/4`, `gauge_tick 3/4` da yazar: bu olaylarda aday sayısı geçici olarak
  artırıldı (README §3.4), hedef 3 tuttu.

## Müzik
- `base` (96 BPM, banjo + washboard + kontrbas + mızıka): 32 sn üretildi, master **6 ölçü = 15,0 sn** döngü seçti (en iyi baş-son
  benzerliği 0,94; 7–11 ölçülük uzunluklar 0,91'in altında kaldı). Brifteki ~30 sn tutmadı; yeniden üretmeye kredi yok. Sonraki
  oturumda kredi açılırsa base yeniden üretilebilir (~480 kredi).
- `bonus` (138 BPM jug band): 13 ölçü = 22,6 sn döngü.
- `hidden`: dosyası yok, `{ "alias": "bonus" }` (oyun `Ses.muzik('gizli')` çağırır, motor `gizli` → `hidden` → `bonus`).
- Müzik −18 dB, karışım `buses.music` 0,69 (Rat Knotwork ile aynı).

## Kontrol sayfası
`denetim/ses-denetim-1..3.png` bir kez küçük boyutta bakıldı: boş ya da tek çizgi (bip) görünen çekim yok. Doğru *ses* mi (ör. düdük
gerçekten düdük mü) ölçüm söyleyemez; dinlenmesi gerekir.
