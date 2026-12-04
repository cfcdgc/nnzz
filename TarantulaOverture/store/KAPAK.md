# AW44 Tarantula Overture — kapak katmanları (Studio Media Editor, 4 Ara 2026)

| Dosya | Boyut | İçerik |
|---|---|---|
| `bg-3x4.png` | 1224×1632 | Parlak opera sahnesi: sol mor + sağ kırmızı spot, ortada kristal avize, iki yanda bordo kadife perde (altın saçak), altın localar, parlayan sahne tabanı, ince ipek ağ telleri. Yazı/ızgara/tahta/koyu kenar yok (V ort 82, kenar %5 V 73, koyu %0,1, yeşil %0). |
| `bg-16x9.png` | 1920×1080 | Aynı dünya geniş: avize ortada, perdeler iki kenarda, localar arkada (V ort 83, kenar V 63, yeşil %0). |
| `fg-3x4.png` | 1224×1632, şeffaf | Diva Örümcek Kraliçe (yarı gerçekçi): alnında altı yakut göz, örümcek bacağı taç, eldivenli elinde gül + ipek ip, arkasında dört tarantula bacağı taç gibi. Tuvali tam doldurur (x %0–100, tacın üstünde %3 pay), alt %20 yumuşak sönümlü. Yüz: göz ≈ %32, çene ≈ %44 (üst %45 içinde). Yaka kapalı (dantel yaka + dantel göğüs, dekolte yok). |
| `fg-16x9.png` | 1920×1080, şeffaf | Ayrı üretim: kraliçe sağ-ortada (yüz x %61–72), boyu tam dolduran, bacaklar iki yana yelpaze, gül sola uzanır; sol üçte bir boş. Tacın tepesi üst kenarda kesik (kenarda, göze batmıyor). |

- **Gradyan önerisi: `#661B3A`** (şarap/bordo; `grad.py` alt banttan `#661B1E` verdi, perde-mor geçişine uysun diye biraz morlaştırıldı).
- Önizlemeler `onizleme-3x4.jpg` (başlık Impact ile yalnız deneme; başlığı editör yazar), `onizleme-16x9.jpg`.
- Kurulum betiği `art/gen/kapak_kur.py` (ham → store, alfa düzeltme, alt sönüm, önizleme, ölçü). İstemler `art/gen/istem/kapak_bg34|bg169|fg34|fg169.txt`
  (bg ref: oyunun uzak arka planları `b4_uzak_dikey`/`b3_uzak`; fg ref: `art/k2/kapak-taslak.png`).
- **Izgara testi:** `kapak-izgara.jpg` (tohum 44; anahtar `.anahtar.txt`, açılmadı). Sahibe sorulmadı; vekil ölçü (`art/gen/izgara_vekil.py`,
  kenar yoğunluğu + kontrast sırası, kapak-tiklanma §2): kenar 4/16, kontrast 1/16, birleşik **1/16 → GEÇTİ (vekil)**. `izgara-sonuc.txt`.
- **Harcama:** 4 çağrı `gpt-image-2.6-sunburst` high (bg34 0,0636 + bg169 0,0469 + fg34 0,0659 + fg169 0,0492) = **0,2256 $** (tavan 0,30);
  oyun defteri toplamı 1,161 $ (oyun tavanı 1,85).
