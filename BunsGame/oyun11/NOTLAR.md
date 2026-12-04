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
- Mystery Grate: kart/rulet yok; satın alma spininde 2 BONUS görünür olunca kalan sütunlar tek tek düşer (2 Ara gece: sütun başına ~0,64 sn; 0,22 sn vurgu + 0,26 sn kısa düşüş), BONUS'lar 1, 2, 3…
  diye sayılır, sayı sonucu verir; ardından logar kapağı geçişi ve kitin bonus kartı. Ortada kazanç levhası yok.
- Big Squeak: Kral'ın kuyruğuna gizli sayıda fare bir anda bağlanır, künye başlangıç çarpanına çıkar.
- Bonus geçişi: logar kapağı künyeden yuvarlanıp ekranı kaplar, altında palet/müzik değişir (King of the Drains: gizli müzik).

## Testte dikkat
- Başsız tarayıcı tek kuyruk (`kits/tools/cdp.js`); başka oturumların testleri varken sıra 10+ dk bekleyebilir.
- `package-release.py` oyun dosyaları son checks/kanıt koşusundan yeniyse paket üretmez: `game/` değişince checks + kanit yeniden.

## 2 Aralık 2026 gece düzeltmesi (v0.2.0, kit 0.3.1)
- Kit `kit-kur.js buns … --tam` ile 0.3.1'e çıktı (`game/ui/SURUM.json` "cekirdek": "0.3.1", görünüm buns 3.2.2).
- Bonus girişi artık oyunun kendi tam ekran sahnesi: `oyun.bonusGiris(ctx)` / `bonusGirisBitti({kind,hizli})` → `SahneOyun.bonusGiris`
  (`game/sahne-oyun.js` §6, `GIRIS` tablosu). Kit kartı yalnız dokunma katmanı + ipucu (`is-sahne`, `is-hazir`); ad ve sayı DOM'da gizli.
  Sahne saf zaman fonksiyonu (`poz(g, t)`), `ctx.atla` son kareye atlar, `ctx.hizli` hemen çözer. Çıkışta logar kapağı ekranı kapatır,
  kapak altında sahne silinir, palet/müzik değişir (`bonusGecis(true, e, girisSil)`).
- Kazanç işaretleri: `sondur()` spin bitişinden 0,8 sn sonra (turbo/oto 0,44) çizgi/etiket/karartmayı temizler; sayaçlar
  `SahneOyun.sayac.sondur/sonen/sondurIs`.
- Zincir + halka (`kralAsma`), lambalar boş sütunda (`lambaYer`, `SahneOyun.lambalar`), boru suyu kodla (`suYol/suCiz`), kayıkçı yok.
- Araçlar: `tools/bak.js` (tek kare hızlı bakış, `--seri`), `tools/kanit03.js` (giris/hat/mystery/maskot/kirpim; kanıt
  `orkestra/kanit03/`), `tools/maskot-sayfa.py` (BG32-maskot.jpg), `SahneOyun.parcaKutulari()` (1:1 kırpım kutuları, yalnız QA).
- Mystery gerilim düşüşü (2 Ara gece): sütun başına `koy` (animasyonsuz yer tutucu çıkışı, karartma sönmeden kalır) + 0,26 sn kısa
  düşüş (alttan üste 0,02 sn arayla) + `land` klibi; ölçülen aralık 640 ms (`SahneOyun.sayac.kolonZaman`). Eskisi `patlat`+`doldur` idi:
  sütun başına ~2 sn ve her sütunda karartma söne-yana yanıp sönüyordu.
- Dikeyde Kral kirişte durur ama aynı zinciri pençesiyle tutar (halka `clawTip`'te, zincir ekranın üstüne); lambalar halka+zincir
  sütunundan kaçar.
- Uç nokta ölçümü (2 Ara gece, DENETIM-DONGUSU §1): `tools/uc-olcum.js [--w --h]` her 50 ms karede su, zincir üstü, halka-pençe,
  lambalar, para yığınları, yürüyüş yolu, giriş sahnelerinde Kral/zincir/çete faresi uç noktalarını bar kenarı ve ekran kenarına
  karşı ölçer (`qa/kanit/uc-olcum-<w>x<h>.json`). Kök düzeltmeler: zemin çizgisi = serbest alanın altı (bar üst kenarı) arka
  planda (yol, su ayağı, paralar) ve sahnede (kamera bu çizgi etrafında yakınlaşır; `poz` sonunda Kral'ın alt ucu ölçülür, zincir
  kısalır); kamerayı yalnız `poz` yazar (çıkış itişi `g.zoomEk`, sarsıntı `g.sars`); yarış salınımı sağda `phiSag` ile yumuşak
  (tanh) sınırlı; lamba payı salınım + paralaks, kenara yakın lamba 2,5° sallanır; sahne oluşturulunca hemen `poz(g, 0)`.
  Denetim turunda eklenen ölçümler: Kral'ın ayakları yığının tepesinde (yatay), düğüm ve künye ekranda ve barın üstünde, çete fareleri
  ekranda / barın üstünde / aynı zemin bandında (≤ 10 px) ve künyenin önünde değil, giriş sahnelerinin duruş karesinde "N FREE SPINS"
  Kral'ın yüzüne (ağzın 0,24 boy üstünden 0,05 altına, %40 genişlik) değmiyor.
- Kanıt: `tools/kanit03.js --yalniz kirpim [--klasor BG32-kirpim-v2]` tam kırpım seti + `LISTE.txt` (kart karelerinde kart tutarı ile
  barın WIN/TOTAL'ı yan yana); `--yalniz toplam [--tur race,court,king]` yalnız bonus toplam sahnesi (giriş, sayım ortası, duruş, sonrası).
