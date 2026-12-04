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

## 2 Aralık 2026 gece: düzeltme turu (v0.2.0, ön yüz v2, matematik değişmedi)
- **Kit:** ui-core 0.3.1 (`node tools/kit-kur.js`; `game/ui/`, `sahne/`, `ses/`, `rgs/` yenilendi, elle dokunulmadı).
- **Bonus girişleri:** `oyun.bonusGiris(ctx)` / `oyun.bonusGirisBitti(o)` (`game/oyun.js`) → `SahneOyun.bonusGiris` (`game/sahne-oyun.js` bölüm 5).
  - Sahne `giris` katmanında kurulur.
  - Levha pencereyi kaplar. Dikey düzende sahnenin odağı ortalanır.
  - Başlık ve sayı serbest alana (barın üstüne) oturur.
  - Test durumu: `Sahne.test.durum().oyun.giris` (`kind`, `tamam`, `sayi`, `ad`), sayaç `sayac.giris[kind]`.
  - Ögeler kutusu `SahneOyun.ogeler()` (görsel denetim kırpımları için).
- **Hat gösterimi:** `sunumBaslat` (OLAY.win'den sonra).
  - Sayaçlar: `sayac.sunum`, `sunumTur`, `sunumBitti`.
  - Test durumu: `tahtaDurum` (`karartilan`, `kazanan`, `iz`).
- **Yeni araçlar:**
  - `tools/anatomi.js` + `anatomi_kirp.py`: maskot parçaları uzva göre boyanır, kırpılır.
  - `tools/kanit03.js` + `kare-olc.py`: şef kanıtı; her kare kodla boş/tek renk denetiminden geçer, parlaklık ölçülür.
  - `tools/kirpim.js` + `kirp-kes.py`: görsel denetim kapısı; 1920×990 ve 390×844, ögeler 1:1.
- **`checks.js` yeni maddeler:**
  - bonus girişi oyunun kendi sahnesi;
  - spin bitiminden 3 sn sonra tahta temiz;
  - Serpent ve Night girişleri.

## 3 Aralık 2026: görsel denetim düzeltmesi (teknik)
- **Maskot yeri:** `MASKOT_YER` (yatay x 1090 / tabanlar y 318, k 0,78; dikey x 388 / y 160, k 0,62, aynalı). `maskotYerlestir(port)` tabanı `AYAK_Y = 148.5` ile basamağa koyar; dikeyde heykel, mangal, alev, monstera gizli.
- **Klipler:** `tools/anim-uret.js` maskot bölümü yeniden yazıldı (dinlenme `DUR` ayakta). Yeni durumlar `giris_gunes`, `giris_savas`, `giris_gece`. sad klibi `bas` dokusunu `bas_uzgun` yapar, `cene` gizlenir.
- **Poz önizleme:** `python tools/kukla-poz.py poses.json out.jpg [--renk]` (tarayıcısız; taban y'leri yazılır).
- **Toast:** `oyun.js` `bosta('donuyor')` → `Kabuk.son.ui.toast('')`.
- **Büyük kazanç:** `kutlama.perde` (tahta üstü, alfa 0,62), `kutlaBitir` söndürür.
- **Test durumu:** `tahtaDurum.donuyor` (makara dönüyor mu).
- **kirpim.js:** `--ek <ad>` ek çekim (klasörü silmez); giriş "4-tahta" karesi çıkış bitince, makara dönmeden; "5-donus-*" ilk bedava spin maske kareleri.
- **anatomi.js:** varsayılan durumlara anticipate ve üç giriş duruşu eklendi.
