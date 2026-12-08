# BG36 Chameleon Showcase — K2 öz puanı (gorsel-kurallar.md §6)

Şef bakışı için tek dosya `art/k2/tabaka.jpg`. İçinde altı kare var:
1. stil karesi,
2. koyu zeminde sembol sayfası,
3. kapak,
4. bonus girişi,
5. Smash Round anı,
6. 60 px şeridi.

Ham çıktılar `art/gen/raw/` içinde, istemler `art/gen/istem/*.txt` içinde. Her resmin istemi ayrı yazıldı, ortak şablon yok.

Ölçüm `python orkestra/referans/bizim-fark-olcum.py art/k2/k2-kare.png 234 110 1046 615 258 170 1022 598 7 5` ile alındı.
- Dış kutu çerçevedir, iç kutu 7×5 vitrin camıdır (1280 ölçeğinde).

**Sonuç: 7/8** (madde 0 temiz).

| # | Madde | Ölçüm / gözlem | Puan |
|---|---|---|---|
| 0 | HEDEF-TARZ §3 eski tarz belirtileri | Maskot yanda durmuyor. Bukalemunun gövdesi vitrin başlığının arkasında, kuyruğu köşe başlığına dolanmış. Dili tahtanın içinde 2. satır 5. sütundaki elmasa uzanıyor ve oradaki taşı yalıyor. Boyama karikatür. Tek ton yok: mor kadife, pembe-leylak butik, kırmızı lazer, çok renkli taşlar. Hücreler tek tek çerçevelenmemiş. Logo sol üstte ama kalıp tek başına değil: maskot tahtaya müdahale ediyor. | temiz |
| 1 | Fikir okunuyor; maskot tahtaya değiyor ve iş yapıyor | "Kuyumcu vitrinini soyan bukalemun, diliyle taşları WILD'a çeviriyor." Dil tek eğri, uçta yalanan taş ve yarısı camgöbeğine dönen beden var. | ✔ |
| 2 | Tahta + çerçeve (+ maskot) ≥ %80 Y; boş şerit %0 | Yalnız çerçeve %70,1 (y %15,3 → %85,4). Maskot dahil yaklaşık %85, çünkü bukalemun karenin üstüne, y 0'a kadar çıkıyor. Siyah/boş şerit %0. **Oyun düzeni (kodla, Aşama B):** hücre 104 px, iç cam 728×520, çerçeve yaklaşık 770×600 (y 8 → 608 = **%83 Y**), bar bölgesi 608–720. Kare bu maddeyi yalnız maskotla geçiyor, düzen kodla tutturulacak (madde 8). | ✔ (koşullu) |
| 3 | Sembol doluluğu ≥ %84; tek nesne, ayrı renk/siluet; 60 px'te okunur | Stil karesinde sembol uzun kenarı hücrenin %83'ü. Sembol sayfasında 384 px hücrede %89–98 (WILD, BONUS ve elmas kenara değiyor; kesimde %86'ya küçültülecek). 12 sembolün hepsi 60 px'te okunuyor (`semboller-60px.png`). Renkler: 10 camgöbeği, J turuncu, Q pembe, K mavi, A mor, taç altın, kalp kırmızı, scarab yeşil, inci krem. | ✔ |
| 4 | Koyu ≤ %15, canlı ≥ %12, tek ton ≤ %40 | koyu V<10 %10,6 · canlı %31 · en büyük ton %31 · boş siyah %0 | ✔ |
| 5 | Arka plan tahtadan parlak, daha az ayrıntılı | zemin_V 79,2 > tahta_V 46. Ayrıntı oranı 0,58: arka plan tahtanın ayrıntısının yarısı kadar. | ✔ |
| 6 | Karikatür; AI kusuru yok | Kusurlar aşağıdaki listede. | ✘ (küçük) |
| 7 | OYUNLAR.md'ye ve dalgaya benzemiyor | Bukalemun, kuyumcu soygunu, kadife vitrin ve pembe-kırmızı lazer paleti OYUNLAR.md'de yok. Bu dalgada başka soygun ya da sürüngen yok. Mekanik "Özel" (satır/sütun koşusu + dil), K1-SLOT BG36 sınıfıyla uyumlu. | ✔ |
| 8 | Yerleşim kodla kurulacak | Kabul. Tahta, semboller, maskot ve arka plan ayrı sayfalardan dizilecek; doluluk oyunda ölçülecek. | ✔ |

## Kusurlar ve yapılanlar
- **Madde 6, bilinen kusurlar:**
  - Kaldırılmış elin parmakları karenin üst kenarında kesik.
  - WILD sembolünde bukalemun silindir şapka takıyor, sahnedeki maskotta şapka yok. Aşama B ikisini aynı yapacak; şapkasız WILD önerilir.
  - Bonus giriş taslağında ip kuyruğun yanında bitiyor; bağlantı belirsiz.
- **Rötuş (karar: ajan):** ham karede sağ üstte sarkan bir ip ve ilmik vardı. Kapak ve oyun tonuna uymadığı için `k2-kare.png`'den çizgisel ara değerleme ile silindi. Kemer çizgilerinde hafif bir leke kaldı. Orijinali `art/gen/raw/k2_v1.png`.
- **Eklem riski (brif):** kaldırılmış kol frak kolunun beyaz manşetinden çıkıyor. Bu, kolun kostüm altından çıkması kuralına uygun. Aşama B kesimde omuz ve dirsek eklemlerini kostümün altına koymalı (TASARIM.md §Maskot).
- **Kapak:**
  - `kapak-taslak.png` 1224×1632 boyutunda.
  - Yarı gerçekçi bukalemun hırsız: tek gözü oyuncuda, diğeri dilinin ucundaki elmasta. Eldiveninde cam kesici var.
  - Arka plan mor kadife ve kırmızı lazer, yazı yok.
  - `kapak-izgara.jpg` üretildi, anahtar dosyası açılmadı (kör kıyas şefte).

## Harcama (art/gen/spend.jsonl, tahmini)
| Resim | Kalite | $ |
|---|---|---|
| k2_v1 (16:9) | high | 0,0414 |
| semboller_v1 (1536×1152, saydam) | high | 0,0522 |
| kapak_v1 (3:4) | high | 0,0513 |
| bonus_giris_v1 (16:9) | medium | 0,0301 |
| smash_ani_v1 (16:9) | high | 0,0358 |
| **Toplam** | | **0,2108** (tavan 0,55; oyun tavanı 1,85, kalan 1,64) |
