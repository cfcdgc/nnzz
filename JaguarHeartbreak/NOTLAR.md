# Jaguar Heartbreak — çalışma notları (birleştirme, 2 Aralık 2026)

Komutlar, portlar ve örnek kimlikler `OKU.md`'de; birleştirme kararları `SEF-NOTLARI.md` "Birleştirme (2 Ara) — karar: ajan";
yükleme `YUKLEME-TR.md`; Engine öz denetimi `qa/AI-REVIEW.md`.

## Ölçümler (kanıt yolları)
- Davranış testleri: `qa/checks/ozet.txt` (tam koşu `qa/checks-tam.txt`, 24 grup).
- UI ölçümü: `qa/ui-olcum/aw/ozet.txt` (820 kontrol, 0 hata).
- Kanıt: `qa/kanit/kanit.json`; şef kareleri `orkestra/kanit02/AW29-{maskot,bosta,kazanc,mystery}.jpg` (`node tools/kanit02.js`).
- Maskot hareketi: `qa/maskot-olcum.json` (`node tools/maskot-olc.js`, elle saat, 30 fps, tasarım px).
  Boşta baş 7,6 px / taç 9,6 / kuyruk ucu 20 / ön kol 14; react_small gövde 13×23, kalp 80; react_big gövde 84, kalp 182; carpan kalp 50×84.
- Klip denetimi: `qa/klip-denetim.txt` (0 ihlal).
- fps: `qa/fps.json` (`node tools/fps.js`; başsız Edge, `--disable-gpu` yazılım çizimi, 1280×720): boşta 58,7, büyük kazanç (id 81) 59,9.
- AI denetim kanıtı: `qa/ai/ai.json` (`node tools/ai-denetim.js`).
- Ses denetimi: `qa/ses/ozet.json` (kırmızı 0).

## Birleştirmede değişenler (özet)
- `tools/dene.js`: alımlar onay kartından (`confirmOk`) geçer; `al` modlarında `spin()` çağrılmaz.
- `tools/anim-uret.js`: maskot nefesi ve fırlatma/kükreme ağırlık kayması büyütüldü (şefin "yalnız yüz değişmesin" notu).
- `game/sahne-oyun.js`: çerçeve kutusu `KUTU.h` 618 → 632,4 (çerçevenin ayağı bara girmesin); `barTasma()` bar kutusundan yükselen
  parçaları serbest alandan düşer (400×225); yılan kazanç anında görünürse sayaç.
- Tahta + çerçeve (`checks boyut`): 1280×720 %83,6 Y, hücre 70,4 px; 1920×1080 %83,7; 390×844 %41,6 (hücre 71,1 tasarım px); 400×225 %78 (65,7).
- `game/oyun.js`: sosyal sözlükte `Pay` → `Award`.
- Yeni araçlar: `maskot-olc.js`, `kare.js`, `ai-denetim.js`, `fps.js`, `kanit02.js` + `kare-birlestir.py`; `checks.js` oyuna uyarlandı
  (strike, serpent, gece, mystery, ses grupları; kurallar ve ödeme tablosu motorla karşılaştırılır).

## Doğrulanmadı
Sesler kulakla; gerçek telefon; Safari/Firefox; Studio RGS'i; ekran kartlı tarayıcıda fps; yılan ağız noktası (görselden tahmin).
