# AW35 Krampus Hamper — kapak katmanları (Studio Media Editor, 4 Aralık 2026)

| Dosya | Boyut | İçerik |
|---|---|---|
| `bg-3x4.png` | 1224×1632 | Arka plan: içeriden kor ateşiyle yanan buz mağarası (Krampus'un ini). Ortada kor çukuru, yukarı vuran turuncu-altın ışık, kıvılcımlar, sıcak amber sis; iki yanda kırmızı hasır sepet yığınları (çalınmış hediyeler, dökülen kor kömürler), zincir, huş dalı, kırmızı fenerler. Buz ve sarkıtlar ateşten turuncu-pembe parlıyor. Karakter, yazı, ızgara, tahta, koyu kenar yok. |
| `bg-16x9.png` | 1920×1080 | Aynı dünya geniş: solda dev sepet yığını, ortada kor çukuru, sağda sepetler ve zincirler (Krampus sağa oturur). |
| `fg-3x4.png` | 1224×1632, şeffaf | K2 taslağındaki Krampus (yarı gerçekçi, dokulu, kor ışıklı): kıvrık kara koç boynuzları, sarı keçi gözleri izleyicide, kötü sırıtış, sarkan kırmızı dil, sol pençede çatlak kor kömür, omzunda paslı zincir ve huş demeti. Tuvali tam doldurur: üst pay %5,5, gözler ~%31'de (yüz üst %45'te), omuzlar tuvalin %2,6–97,3'ünü kaplar, boynuz uçları ~%4–96; alt ~%20 yumuşak sönümlü. |
| `fg-16x9.png` | 1920×1080, şeffaf | **Ayrı üretim** (3:4'ün kırpması değil): Krampus sağ yarıda, boyu tam dolduran (üst pay %5,6), kor kömürlü pençesi sola uzanır; figür x %21–100, sol beşte bir boş. |
| `onizleme-3x4.jpg` | 816×1092 | bg + fg (full fit) + editör gradyanı taklidi (alt %42), başlık yok. |
| `onizleme-16x9.jpg` | 1280×720 | bg + fg + gradyan (alt %30), başlık yok. |
| `kapak-izgara.jpg` (+ `.anahtar.txt`) | 4×4 | Izgara testi; anahtar sahip cevap vermeden açılmaz (ajan da açmadı). |

- **Gradyan önerisi: `#662213`** (koyu pas-kan kırmızısı; `studio-kit/orkestra/araclar/kapak/grad.py` bg-3x4 alt bandından, ton 11°). Başlık beyazı üstünde okunur.
- Yerleşim "full fit": ön plan kutucuğu tam kaplar (%100 ölçek); başlığı editör yazar.
- **Kanca (150 px):** tehditkâr, sırıtan, dili sarkık Krampus yüzü + elde kor kömür ("yaramazsan kömür senin"); sevimli maskot değil (kapak-tiklanma §2'de Krampus tutan kapaklar arasında).

## Şefin notu ve ölçüm (Snow Shaker'dan ayrışma)
Not: "parlak arka plan; buzun yanında sıcak kor ve kırmızı öne çıksın". Ölçüm (S > 0,25 olan pikseller; sıcak = ton 0–50° ve 330–360°, mavi = 170–260°):

| Görsel | V ort. | Koyu (V<0,2) | Kenar %5 şerit V | Sıcak pay | Mavi pay | Gri/beyaz |
|---|---|---|---|---|---|---|
| `bg-3x4.png` | **78,6** | %0,8 | 74,5 | **%94,4** | **%0,1** | %3,6 |
| `bg-16x9.png` | **75,9** | %1,5 | 69,6 | **%93,6** | **%0,1** | %4,4 |
| `onizleme-3x4.jpg` (birleşik) | 39,7 | %24,3 | 61,2 | %79,2 | %1,9 | %17,7 |
| K2 `kapak-taslak.png` (kıyas) | 33,8 | %33,6 | 46,0 | %22,1 | %61,8 | %14,6 |

Mavi baskınlık tamamen kalktı (%61,8 → %0,1). Buz hâlâ var ama ateş ışığıyla turuncu-pembe boyanmış; mavi yalnız birkaç kırağı parıltısı. Kenarlar karanlık değil.

## Kararlar (karar: ajan)
1. Sepet ön planda değil arka planda (kırmızı sepet yığınları): ön plan yalnız Krampus + kömür + zincir + huş; sepet kırmızısı bg'yi ısıtır, figür siluetini sadeleştirir.
2. Buz ikincil bırakıldı (istemde "yalnız uzak köşelerde küçük soluk mavi"); model mavi payını %0,1'e indirdi. Snow Shaker'dan ayrışma öncelikli olduğu için yeniden üretilmedi.
3. Ön planlar ham çıktıdan %95 ölçekle alta oturtuldu (ham çıktıda boynuz üst kenara %0,6 yapışıktı; kural %3–8 üst pay). Omuz kenarlarında ~%2,6 şerit kalır; boynuz uçları ortadaki %92'de (kural %90; uçlar kesilmiyor, ölçeği daha küçültmek omuz boşluğunu büyüteceği için kabul edildi).
4. Model şeffaf çıktıda alfayı en çok 253 veriyor; alfa ×255/250 ile doldu (gövde hafif saydam kalmasın).
5. Izgara testinde aday, `onizleme-3x4` + yalnız teste özel Impact "KRAMPUS / HAMPER" başlığı (gerçek kutucuklar başlıklı olduğundan adil olsun diye; teslim edilen önizlemelerde başlık yok). Aday dosyası teslim değil (geçici klasörde).
6. 16:9 ön planda sol beşte bir boş bırakıldı: editör 16:9'da başlık koyarsa sol-alt boş kalır, kor kömürlü pençe başlığın üstünde kalır.

## Görüp kontrol edilenler
- `fg-3x4` tam boy bir kez görüldü: yüz açık (el/nesne yüzü örtmüyor), pençe kömürü başparmak + işaret pençesiyle tutuyor, diğer parmaklar kıvrık; fazla parmak ya da kopuk uzuv görülmedi. Zincir ve huş demeti göğüs önünde omuzdan sarkıyor (tutan ikinci el yok; doğal okunuyor). Alt kürk yumuşak sönümlü.
- `fg-16x9` ve bg'ler küçük kontrol sayfasında: yazı/harf/ızgara yok; bg'lerde karakter yok.
- Risk: ızgarada kırmızı şeytan temalı başka bir kapak (Underworld 2) da vardı; bizimki koyu kürkle biraz daha karanlık okunuyor. Sıra sonucu sahibin cevabına bağlı.

## İstemler ve yeniden üretim
- İstemler: `art/gen/istem/kapak_fg34.txt`, `kapak_fg169.txt` (ref `art/gen/raw/kapak_v1.png` = K2 kapak taslağı ham hali, `background=transparent`), `kapak_bg34.txt`, `kapak_bg169.txt`.
- Ham çıktılar: `art/gen/raw/kapak_fg34.png`, `kapak_fg169.png`, `kapak_bg34.png`, `kapak_bg169.png`.
- Katman/önizleme/ölçüm betiği: `art/gen/kapak_kur.py` (`PYTHONIOENCODING=utf-8 python art/gen/kapak_kur.py`).
- Izgara: `python studio-kit/kits/tools/kapak-izgara.py izgara <aday.jpg> --cikti asteraworks/KrampusHamper/store/kapak-izgara.jpg`.

## Harcama (`art/gen/spend.jsonl`, OpenAI doğrudan, `gpt-image-2.6-sunburst`, tahmini)
| Çağrı | Ayar | $ |
|---|---|---:|
| kapak_bg34 | 3:4 high | 0,0505 |
| kapak_bg169 | 16:9 high | 0,0340 |
| kapak_fg34 | 3:4 high, şeffaf, ref kapak_v1 | 0,0653 |
| kapak_fg169 | 16:9 high, şeffaf, ref kapak_v1 | 0,0489 |
| **Kapak toplamı** | pay ≤ 0,30 $ | **0,1986** (4 çağrı; ilk denemede ref yolu yanlıştı, 2 çağrı API'ye gitmeden düştü, deftere yazılmadı) |

Oyunun görsel toplamı bu işten sonra **0,4831 $** (tavan 1,85 $).
