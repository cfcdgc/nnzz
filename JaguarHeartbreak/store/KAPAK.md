# AW29 Jaguar Heartbreak: mağaza kapağı (Stake Media Editor katmanları)

Üretim: `python art/build_kapak.py`. Önce `studio-kit/orkestra/araclar/kapak/kes.py` → `store/ham/fg16_kes.png`. Kaynaklar `art/gen/raw/kapak_*.png`.

| Dosya | Boyut | Ne |
|---|---|---|
| `bg-3x4.png` | 1200×1600, opak | Parlak orman tapınağı. Güneş diski ve basamaklar var. Yazı, tahta ve koyu kenar yok. |
| `bg-16x9.png` | 1920×1080, opak | Aynı sahne, geniş kadraj. Ayrı üretildi; kırpma değil. |
| `fg-3x4.png` | 1224×1632, saydam | Jaguar savaşçı ve elindeki çatlak yakut kalp. Tuvali doldurur: üst kenar %0,9, alt %97,5. Alt %8 yumuşak solar (göğüs kesimi). Yüz üst %45'in içinde. |
| `fg-16x9.png` | 1920×1080, saydam | Ayrı üretim; 3×4'ün kırpması değil. Figür tam boy, ortanın sağında (sağ kenar ~%93). Magenta zeminden `kes.py` ile ayrıldı. |
| `gradyan.txt` | `#575314` | Alt geçiş rengi. `bg-3x4`'ün alt %30'undaki doygun tonların ortalamasından gelir (V 0,34). |
| `onizleme-3x4.jpg`, `onizleme-16x9.jpg` | | Yalnız kontrol için. Başlık yerine geçici yazı var; Studio gerçek başlığı kendisi yazar, yüklenmez. |
| `kapak-izgara.jpg` | | `kapak-izgara.py izgara` testi (yayın grubu kapaklarıyla karışık). |
| `kapak-izgara.jpg.anahtar.txt` | | Izgaranın cevap anahtarı. **Açılmadı**; sahip/şef bakacak. |

## Editörde kurulum
- Yerleşim "full fit": ön plan tuvali tam kaplar. Başlık editörde alttaki geçişin üstüne yazılır.
- Geçiş rengi `#575314`. Ön plan alt kenarda zaten soluyor; ek koyu kenar ya da vinyet ekleme.
- Görsellerde yazı, çarpan, tahta ya da sembol yok (Stake kutucuk kuralı).
- Yüz ve kalp üst yarıda kalıyor; başlık bandı (alt ~%30–40) göğüs ve elleri örter, yüzü örtmez.

## Doğrulanmayan
- Kapağın gerçek Studio Media Editor önizlemesinde nasıl göründüğü (Studio'ya dokunulmadı).
- Izgarada ilk üçe girip girmediği (anahtar açılmadı).
