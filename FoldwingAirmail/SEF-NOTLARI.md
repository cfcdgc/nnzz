# AWB41 Foldwing Airmail: şef notları (Aşama A, 4 Aralık 2026)

Aşama B ajanı buradan devam eder. Kurallar ve sayılar `engine.js`'te, tasarım `TASARIM.md`'de, kapı `qa/EGLENCE-KAPISI.md`'de, matematik `math/report.json`'da.
Sahibe hiçbir şey sorulmadı. Aşağıdaki her karar **karar: ajan**.

## Kararlar (karar: ajan)
1. **Mr. Quill'in tek işi damgalamak.** Fırlatma eli yok. Tepsideki seçili katlama kendisi kalkar. Konseptte "Quill'in eli uçağı bırakır" yazıyordu; Burst §9 "tek iş" kuralı ve eklem riski yüzünden çıkarıldı. Quill duvarın tepesinde seker, uzun saplı pirinç damgası tek sert parçadır.
2. **Katlamaya özel duvar** (`WALLS`). Üç katlama aynı duvarı gösterince kör oyuncu "seçim yalnız istatistiği değiştiriyor" dedi. Artık her katlamanın kendi değer kartı var ve seçim değişince etiketler tambur gibi döner. Konseptteki "ulaşılabilir gözler parlar" vurgusu kaldırıldı: olasılık bölgesi gibi okunup yanıltıyordu.
3. **Yapay kıl payı yok** (kural 17):
   - iniş komşusu eşit olasılıkla seçilir;
   - ıskanın yöneldiği göz katlamanın iniş olasılıklarıyla seçilir.

   Önceki eşit (30 göz) seçimde altın sıraya yönelip ıskalayan uçak, altın inişinden ~100 kat sıktı. 2. kör oyuncu bunu "hile gibi" buldu ve düzeltildi.
4. **Tavan turu bitirir.** Toplam 10.000×'e ulaşınca `wincap` olayı gelir ve kalan mektuplar uçmaz. Ilk sürümde çoklu mektupta 10.201× çıkıyordu. `verify.js` "tavandan sonra mektup yok" kuralını denetler.
5. **RTP %96,22** her modda (AW yolu %96,15–96,30).
6. **Taban modu GLIDER.**
   - GLIDER std 8–20 ve isabet ≥ %35 kuralını karşılar.
   - STUNT'ın tek mektup isabeti ~%35,3, bedeli geçen ~%11. Bu bilinçli "yüksek risk" katlamasıdır; Burst "bedeli geçen ≥ %18" kuralı yalnız taban moduna uygulandı.
   - DART bedeli geçme oranı yüksek, std ~9.
7. **Express Post 90×** tek özel turdur (Burst §8: başka bir eylem, satılan "can" ya da Mystery değil). Özellikleri:
   - 5 uçak tomar halinde kalkar;
   - hiçbiri ıskalamaz (`rest:'mid'`);
   - en az biri `top` ya da üstüdür (`enAz:4`);
   - STUNT duvarını kullanır.
8. **10 mod:** 3 katlama × 1/3/5 mektup (bedel = mektup sayısı) + Express. Seçici modları eşit bedelli: aynı adetteki katlamalar aynı fiyattır.
9. **Maks. kazanç 10.000× taban bahis**, yalnız doğal turla. Tavana airmax mektubuyla (×10.000) ulaşılır; çoklu mektupta toplam tavanı geçerse tavanda kesilir. Turu yapay olarak tavana iten bir mekanik yok.
10. **Prototip motoru doğrudan kullanır** (`game/engine.js` = `engine.js` kopyası; her değişiklikten sonra `cp engine.js game/engine.js`). Bu yüzden prototip, kitaplardaki olayları birebir oynatır.
11. **Süre ayarları:** Turbo 2,2× (2× ile tek mektup turbo ortancası 1,55 sn idi; ≤ 1,5 hedefi), takla 0,2 sn (stunt5 p90 5,05 sn idi). 5 mektup arası 0,40 sn. Burst şablonu 0,5–0,7 sn diyor; 5 mektubu ≤ 5 sn'de tutmak için kısaltıldı.
12. **Bedel altı kazanç gri damga**, bedeli geçen kırmızı damga. Kör oyuncu ×0,2'nin "kazandın" gibi basılmasını yanıltıcı buldu.
13. **Görsel üretim:** K2 v1 tek tonlu çıktı (ton payı %60) ve atıldı. v2 renk dengesi istemiyle kabul edildi. Kapak v1 kabul edildi (aşağıda). Harcama 0,140 $ (tavan 0,50 $).

## K2 stil karesi denetimi (`gorsel-kurallar.md` §6, Burst'e uyarlanmış)
Kare: `art/k2/k2-stil-karesi.png`. İstem: `art/k2/k2-istem.txt` (v2); v1 istemi `art/k2/k2-istem-v1.txt`; yerleşim referansı `art/k2/yerlesim-ref.jpg`.

**0. HEDEF-TARZ §3 eski tarz belirtileri:**

| Belirti | Durum |
|---|---|
| Maskot tahtanın yanında, iş yapmıyor | Yok. Quill duvarın tepesinde, damgası göze iniyor. |
| Yarı gerçekçi ya da fotoğraf | Yok. Stilize, dolgun hacimli boyama; kuzgun karikatür. |
| Altın-kahve tek ton | Pirinç duvar var ama ortam şişe yeşili/teal ve ay mavisi. Tek ton payı %40, sınırda. |
| Her hücrede süslü çerçeve | Gözler duvarın kendisi; oyunun hedefi, süs değil. |
| Logo + tahta + yarım maskot kalıbı | Yok. |

`kiyas-eski-yeni.jpg` ile yan yana görsel kıyas yapılmadı (görsele az bakma kuralı); metin kurallarıyla karar verildi.

**1–8. maddeler:**
1. Fikir kareden okunuyor: tepside üç katlama, havada uçak, noktalı yol, değer etiketli güvercinlik, damgalı Quill, ay ışıklı tavan penceresi (Air Mail), vantilatör, avize, sepet, Express tomarı. **Geçti.**
2. Tahta yüksekliği %70,1. Slot kuralı ≥ %80, ama Burst sahnesinde uçuş alanı, tepsi ve bar gerekir; proto yerleşimi korunur. Siyah şerit: alt 16'da %0, tahta dışı boş siyah %3,5. **Burst uyarlamasıyla geçti.**
3. Sembol doluluğu: Burst'te sembol yok. Göz etiketleri kodla boyanacak. **Uygulanmaz.**
4. Koyu V10 %14,9 (≤ 15), canlı %14,4 (≥ 12), tek ton %40 (≤ 40). Ölçüm: `orkestra/referans/bizim-fark-olcum.py`, kutular `545 100 1268 605`. **Geçti, iki ölçü sınırda.**
5. Arka plan tahtadan koyu (zemin V 30,7, tahta V 37,6). Kural "arka plan parlak" diyor; brif "gece, mum ve avize ışığı, gölgeli" diyor. Duvar arka plandan ayrışıyor ve yarışmıyor. **Brif gereği bilinçli sapma.**
6. Karikatür; yazı yok, AI kusuru görülmedi. **Geçti.**
7. `OYUNLAR.md`'de kuzgun, postane ya da kâğıt uçak yok. Aynı dalgada AWB40 ruh tahtası, AB39 ayrı. **Geçti.**
8. Aşama B'de duvar, etiketler, Quill, uçaklar, tepsi, tomar, sepet, vantilatör ve avize ayrı sayfalardan kodla dizilir.

**Bar:** hap y = 648. Tepsi ve zemin nesneleri y ≤ 600'de biter. Barın üstünde 48 px boş (≥ 40). **Geçti.**

**Sonuç: K2 KABUL** (karar: ajan).

## Kapak taslağı (3:4) ve tıklanma ızgarası
- Taslak: `art/k2/kapak-taslak-3x4.png`. Quill göğüsten yukarı, kırmızı mürekkep damlayan damga ve mühürlü kâğıt uçak tutuyor; arkada güvercinlik ve ay; yazısız. İstem `art/k2/kapak-istem.txt`, K2 karesi referans.
- Izgara: `art/k2/kapak-izgara.jpg` (15 gerçek Stake kapağı + biz, 16. sıra). Anahtar `kapak-izgara.jpg.anahtar.txt`.
- **Sahip bakmadı, doğrulanmadı.** Ajanın okuması:
  - Kuzgun yüzü lobi boyunda net ve tanınır, tehditkâr ifade okunuyor.
  - Kapak komşularından belirgin şekilde **daha koyu ve az doygun**. Izgaradaki 15 kapağın hepsi parlak, doygun arka planlı.
  - Yazı alanı (alt %35) koyu ve uygun.

  Aşama B'de nihai kapak için: arka planı aydınlat (mum ve ay ışığı daha güçlü, güvercinlik altın parlasın), doygunluğu artır, kapak kancası olarak öne süzülen kâğıt uçak ekle. Sahibin ızgara cevabı alınmalı (`kapak-tiklanma.md`).

## Matematik
`math/report.json` (aşağıdaki sayılar oradan). Ağır koşu `node ../../orkestra/sira.js foldwing-math -- node math/run.js`, ardından `node math/verify.js`.
Derleme 4 Aralık 10:10 (simsScale 1): `math/verify.js` **"All checks passed."**, `report.json` kontrollerinin hepsi true, `publish/` 29 MB.
| Mod | Bedel | RTP | std (×bahis) | std/bedel | isabet | bedel altı | maks. (1/n) | eğme λ |
|---|---|---|---|---|---|---|---|---|
| dart | 1 | %96,22 | 9,03 | 9,03 | %82,9 | %59,4 | 10.000× (1/3M) | 0,010 |
| dart3 | 3 | %96,22 | 15,78 | 5,26 | %99,5 | %64,0 | 10.000× (1/1M) | −0,009 |
| dart5 | 5 | %96,22 | 20,52 | 4,10 | %99,99 | %65,8 | 10.000× (1/600k) | 0,022 |
| **glider (taban)** | 1 | %96,22 | **12,43** | 12,43 | **%57,7** | %57,3 | 10.000× (1/2,5M) | 0,015 |
| glider3 | 3 | %96,22 | 21,58 | 7,20 | %92,4 | %71,5 | 10.000× (1/833k) | −0,012 |
| glider5 | 5 | %96,22 | 27,82 | 5,56 | %98,7 | %73,1 | 10.000× (1/500k) | 0,012 |
| stunt | 1 | %96,22 | 18,73 | 18,73 | %35,3 | %89,2 | 10.000× (1/2M) | 0,006 |
| stunt3 | 3 | %96,22 | 32,24 | 10,75 | %73,0 | %84,3 | 10.000× (1/667k) | −0,007 |
| stunt5 | 5 | %96,22 | 41,77 | 8,35 | %88,7 | %83,1 | 10.000× (1/400k) | 0,004 |
| express | 90 | %96,22 | 197,98 | 2,20 | %100 | %80,9 | 10.000× (1/7.161) | −0,013 |
Maks. kazanç her modda doğal turla (200–1.000 doğal tavan turu); eğme |λ| ≤ 0,022. Risk sınırları (P≥5.000×, P≥10.000×, ETL>40×, CVaR/bedel) içinde.
Not: 09:55'teki ara rapor (`--sims-carpan 0.3`) DART std'yi 7,99 göstermişti; tam koşuda 9,03.

## Dosyalar
- Prototip: `game/proto.html` (`?clock=manual`), `game/proto-sched.js`.
- Araçlar:
  - `tools/proto-kayit.js` (port 8961, cdp.js sırası);
  - `tools/sure-olc.js`;
  - `tools/kor-log.js`.
- Kanıt: `qa/proto/tabaka.jpg`, `qa/proto/kare-v2/`, `sure-dagilim.json`, `kayit*.json`, `kor-oyun-log.txt`.
- Eski `qa/proto/kare/` (81 kare, 5,5 MB): ilk prototipten kaldı. Silme komutu oturumda güvenlik denetimince reddedildi, bu yüzden duruyor. Aşama B ajanı ya da sahip silebilir.
- Görsel defteri: `art/gen/spend.jsonl`. Ham çıktılar: `art/gen/raw/`.

## Doğrulanmayanlar
- Sahip kapak ızgarasına bakmadı.
- Ses yok.
- Gerçek cihaz ve telefon denenmedi.
- Kör oyuncular animasyonu değil, kareleri ve metin dökümünü gördü.
- `tabaka.jpg` ıska hedefi düzeltmesinden önceki karelerle yapıldı.
- Sıkı kıl payı DART'ta %18,6 (gevşek tanımda %57,5).

## Aşama B (4 Aralık 2026 gecesi)
Brif `orkestra/k1-4aralik/BURST-ASAMA-B.md`. Şefin K2 kabulündeki dört notu ve kararlar:
- **Not 1, Quill büyük ve her turda iş yapıyor.** Tek parça sprite yerine kit `Sahne.Kukla` kesme parça kukla (`game/assets/quill.json`:
  gövde+bacaklar, baş, iki kapalı kanat gövdenin arkasında, uçuşta açık kanat). Boy yatayda 205, dikeyde 250 sahne pikseli (eskisinin ~2 katı).
  Damgası teleskop pirinç çubukta: iniş gözüne iner, kırmızı (≥ bedel) / gri (< bedel) mühür basar; ıskada kanat açıp omuz silker,
  tüy düşer; altın sıra ya da ≥ ×10 mektupta pervazdan uçup iki gözün arasına konar, elle damgalar, "caw", geri uçar; Air Mail'de paketin
  yanına uçar. (karar: ajan: tek kostümlü kukla, uzuvlar kostüm kenarının altında; eklem-denetim 68 poz, kırmızı 0, sarı 0.)
  İlk duman testinde Quill pencerenin üstünden taşıyordu: kukla tanımındaki gövde y'si kutunun ortasındaydı; kök parçalar +260 kaydırıldı.
- **Not 2, kapak parlak.** Arka plan ×1,16, ön plan gama 0,6 + parlaklık 1,15. Önizleme parlaklığı 81 → 110 (gerçek kapaklar 112–171).
  Kuzgunu daha fazla açmak onu griye çeviriyor; burada durdum (karar: ajan). `store/KAPAK.md`, ızgara `qa/kapak/kapak-izgara.jpg`.
- **Not 3, tur çeşitliliği** `game/zaman.js`: uçuş yolu biçimleri, avizeden seken uçak (kitabın `graze`), vantilatör itişi (kitabın `gust`),
  ~22 turda bir rüzgâr anı (Express'te yok). Hepsi tur kimliği + mektubun kitaptaki alanlarından türetilir; sonucu değiştirmez, tekrar
  oynatmada aynıdır; kurallarda yazılı. Ayrıntı `TASARIM.md` "Tur çeşitliliği".
- **Not 4** `qa/proto/kare/` silindi. Prototip dosyaları `game/proto.html`, `game/proto-sched.js` pakete girmesin diye `qa/proto/`'ya taşındı.
- Duvar değerleri ve göz etiketleri kodla boyanıyor (AW Archivo 800, altın sıra altın): katlama değişince değerler tambur gibi döner
  (karar: ajan: 9 katlama × 30 göz için sanat üretmek yerine).
- **Ses kredisi:** şefin 4 Ara güncellemesi oyun tavanını 2.700'e indirdi. Defter 2.503 kredi (güncellemeden önce harcandı, tavanın içinde);
  ElevenLabs'e başka çağrı yapılmadı (karar: ajan). `ses-denetim` kırmızı 0.
- **Görsel harcama:** toplam 0,835 $ (tavan 1,85 $), `art/gen/spend.jsonl`.
- Kit `ses-cakisma.js` oyunu `base` moduyla zorlar; bu oyunda `base` yok. `tools/ortak.js` `force.base`'i açılış modu `glider`'a çevirir;
  senaryo kimlikleri `tools/ses-senaryo.json`; Express turu `tools/ses-cakisma-kos.js` ile `--url` yolundan oynatılır.
- Test kuyruğu: başka bir oturumun açık tuttuğu tarayıcı (pid 20612) kuyruğu 30 dk'dan uzun tuttu; işler `qa/bak/tekrar.sh` ile yeniden denendi.
- **Ses çakışması, Express Post:** `ses-cakisma` Express turunda ihlal buldu: beş mektup aynı anda gözlerine girince `slide_in` 100 ms içinde
  3 kez başlıyor ve 4 kopya üst üste çalıyordu (sınır 2 / 3). `game/sahne-oyun.js` `sfx()` aynı adı 120 ms içinde bir kez çalar
  (`slide_in`, `wobble`, damgalar; `takeoff` 70 ms). Sonra bütün senaryolar yeniden koşuldu (karar: ajan: ses aynı anda tek ağızdan gelir,
  duyulan bir şey kaybolmaz).
- Kit `ses-cakisma.js --turbo` var olmayan `Kabuk.son.turbo()`'yu çağırıyor; turbo senaryosu normal hızda oynuyordu. Süper turbo ayrıca
  `--url` yolundan `eylem('turbo')` ile oynatıldı (`turbo-url`, `express-turbo`). Kit isteği `orkestra/istekler-kit.md`.
- `tools/ai.js`'in 400×225 ekran görüntüsü düz yeşil çıktı (tur oynamıştı, kaydırma yoktu). Ayrı bir koşuda aynı tur 400×225'te
  oynatıldı: sahne, Quill, duvar ve bar yerinde (tuval 400×225 görünür); düz yeşil kare başsız tarayıcının çekim hatası. Tabakadaki
  `qa/ai/boy-400x225.jpg` o koşunun tur sonrası karesi (karar: ajan).
- **Kanıt denetimi tekrar koşuda düştü** (uçak sıçraması 0,457 > 0,4; önceki koşu 0,368): iniş salınımı uçuşun bittiği yerden değil
  iki göz arasındaki ortadan başlıyordu ve salınım sayısı sabitti (kısa salınımda hız artıyordu). `inis()` artık uçağı bulduğu yerden
  salınıma yumuşakça alır, salınım sayısı süreye göre (en çok 1,6), sonunda hedef göze oturur.
- **Ses çakışması son sonuç (4 Ara 17:xx):** 6 koşu, ihlal 0 (`qa/ses/cakisma-ozet.json`): normal ve kitin turbo koşusu (taban, spin, büyük,
  Air Mail, rüzgâr, anında durdurma), süper turbo `turbo-url`, Express Post düz / süper turbo / anında durdurma. Express süper turbo
  koşusu bir kez `ui_click` 100 ms'de 3 kez diye düştü: test betiği hız düğmesine aynı anda iki kez basıp Express'i açıyordu (oyuncunun
  yapamayacağı); betik basışları 350 ms arayla yapacak şekilde düzeltildi ve koşu yeniden geçti (karar: ajan: kit sesi kodu değişmedi).
- Son durum: checks 99/99 ve kanıt paketi (denetim 0,358) iki oyun düzeltmesinden sonra yeniden koşuldu.
