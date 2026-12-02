# BG32 Rat Knotwork — çalışma notları (birleştirme, 2 Aralık 2026)

## Dosyalar
- `game/oyun.js`: kabuğa verilen oyun nesnesi (modlar, kurallar, paneller, bonus kartları, ses eşlemesi). Sayılar `engine.js` T bloğundan ve
  `game/demo-pack.js` (`OYUN_PAKET.report`) içinden okunur; elle yazılmış oran yok. Metinler sosyal yasaklı kelimesiz yazıldı: aynı metin iki
  modda da çıkar, sosyal Game Info normal ile bölüm bölüm aynı (checks `social`).
- `game/sahne-oyun.js`: sahne. `math/OLAYLAR.md`'deki her olayın işleyicisi `SahneOyun.OLAY` (mystery, squeak, reveal, win, tumble, spinEnd,
  fsTrigger, fsSpin, retrigger, floor, wincap, fsEnd, finalWin). Bölümler: yükleme, arka plan (lambalar, boru suyu, kayık, paralaks), kompozisyon
  (ızgara, Kral, ip, düğüm, logo), yerleşim, olay oynatıcı, geçişler ve kutlama.
- Kit kopyaları: `game/ui/` (ui-core 0.3.0 + buns 3.2.2), `game/sahne/`, `game/ses/`, `game/rgs/` — elle değiştirilmez (`tools/kit-kur.js`).

## Araçlar (port 8870–8879)
| Komut | Port | Ne |
|---|---|---|
| `node tools/checks.js [grup]` | 8872 | davranış testleri (oyun7'den uyarlandı), `qa/checks/` |
| `node tools/ui-olcum.js buns` | 8873 | kitin 10 boyut ölçümü, `qa/ui-olcum/buns/` |
| `node tools/kanit.js` | 8874/8875 | klip denetimi, şeritler, maskot durumları, geçiş, hareket, görüntü ölçümü, `qa/kanit/` |
| `node tools/kanit02.js` | 8875 | şefe kanıt kareleri `orkestra/kanit02/BG32-*.jpg` |
| `node tools/maskot-hareket.js` | 8876 | Kral'ın parça parça hareketi (gövde, uzuv, tahtaya doğru), `qa/kanit/maskot-hareket.md` |
| `node tools/fps-olc.js` | 8877 | `Sahne.istatistik()` boşta + büyük kazançta, `qa/kanit/fps.json` |
| `node tools/ses-adlar.js` | — | sahnenin/kabuğun istediği her ses adı paketlerde mi |
| `node tools/ses-denetim.js` | — | kit ses kapısı (kırmızı 0) |
| `python tools/package-release.py [--kuru]` | — | paket `release/v0.1.0/` |

## Sahne kararları
- Yatay: K2 dizilimi (logo | ızgara 296–984 | Kral + düğüm), alttan hizalı; dikey: ızgara tam genişlik, Kral üst kirişte, logo sol üstte.
- Kral kesme kukla (`assets/maskot.json`), çerçeve parçalarının arasına `araya(cerceve, 3)` ile girer (pelerin/bacak/gövde direğin arkasında,
  kollar/baş önde). Bütün figür pençe çevresinde sallanır (`kralSalla`), tepkiler tahtaya doğru itme verir (`ITME`); çerçeve ters döndürülür.
- Düğüm: en çok 6 görünür fare (`GORUNEN_FARE`), künye gerçek çarpanı boyalı rakamlarla yazar; ondalık/artı glifleri tuvalde çizilir.
- Kazanç adımı: küme çizgisi + tutar etiketi → Kral `grab` (cek olayı) → pençe izi → patlama → damga "küme × düğüm" künyeden tahtaya uçar
  → adım kazancı. Tumble: fareler yürüyüş yolundan zıplayarak düğüme bağlanır, künye büyür.
- Mystery Grate: kart/rulet yok; satın alma spininde 2 BONUS görünür olunca kalan sütunlar tek tek düşer (0,5 sn), BONUS'lar 1, 2, 3…
  diye sayılır, sayı sonucu verir; ardından logar kapağı geçişi ve kitin bonus kartı. Ortada kazanç levhası yok.
- Big Squeak: Kral'ın kuyruğuna gizli sayıda fare bir anda bağlanır, künye başlangıç çarpanına çıkar.
- Bonus geçişi: logar kapağı künyeden yuvarlanıp ekranı kaplar, altında palet/müzik değişir (King of the Drains: gizli müzik).

## Testte dikkat
- Başsız tarayıcı tek kuyruk (`kits/tools/cdp.js`); başka oturumların testleri varken sıra 10+ dk bekleyebilir.
- `package-release.py` oyun dosyaları son checks/kanıt koşusundan yeniyse paket üretmez: `game/` değişince checks + kanit yeniden.
