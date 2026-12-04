# Octopus Underhand — çalışma notları (birleştirme, 2 Aralık 2026)

Bu dosya oyunu yeniden çalıştırmak, test etmek ve paketlemek için gereken komutları toplar. Kararlar `SEF-NOTLARI.md`, tasarım `TASARIM.md`,
matematik `math/DURUM.md` + `math/OLAYLAR.md`, yükleme `YUKLEME-TR.md`.

## Portlar (8850–8859; 8887 bizim değil)
- 8850 oyun + sahte RGS (`node tools/serve.js`, `node tools/mock-rgs.js`), 8852 `checks.js` ve `dene.js`, 8853 `olcum-fps.js`,
  8854/8855 `kanit.js` / `kanit02.js`.

## Dosyalar
- `game/oyun.js` — oyun nesnesi (modlar + social ikizleri, kurallar, bonus kartları, Mystery payları, ses bağlantısı). Sayılar motordan / `demo-pack.js`'ten.
- `game/sahne-oyun.js` — sahne: `math/OLAYLAR.md`'deki her olay (`reveal, sleeve, win, fsTrigger, fsSpin, retrigger, floor, wincap, fsEnd, finalWin`).
  Kollar kodla çizilir (`kolCiz`, spline + kontur + vantuz), hat kolu (`hatKolu`) yalnız as dağıtırken / kazanan hatta çıkar.
- `game/assets/semboller/*.json`, `game/assets/maskot.json` — `node tools/anim-uret.js` üretir (elle yazma). Sonra
  `node ../../../studio-kit/kits/sahne/kanit/klip-denetim.js game/assets/semboller/*.json game/assets/maskot.json` ihlal 0 olmalı.
- `game/ui/`, `game/rgs/`, `game/sahne/` (çekirdek), `game/ses/ses.js` — kit kopyası (`node tools/kit-kur.js`), elle yazılmaz.
- `ses/kaynak/` — ElevenLabs istemleri ve ham çekimler; harcama defteri `tools/ses-harcama.jsonl`.

## Komutlar
- `node tools/dene.js base:9 mystery:10000000 [--shot qa/tmp-shots/x.jpg]` — tek tur, adımlı saat, sayaçlar ve kancalar.
- `node tools/checks.js [grup ...]` — davranış testleri (tam koşu paketin şartı) → `qa/checks/checks.json`, `ozet.txt`.
- `node tools/ui-olcum.js buns` — 10 boyutta arayüz ölçümü. `node tools/kanit.js` — kanıt paketi. `node tools/ses-denetim.js` — ses denetimi.
- `node tools/olcum-fps.js [--gpu]` — kare süresi + yerleşim → `qa/kanit/olcum-fps*.json`, özet `qa/kanit/olcum.md`.
- `node tools/kanit02.js` — orkestra kanıtları `orkestra/kanit02/BG30-{maskot,bosta,kazanc,mystery}.jpg` + maskot hareket ölçümü (JSON çıktısı).
- `python tools/ses-dongu.py`, `python tools/hisirti.py` — döngü dikişi / >4 kHz enerji ölçümü.
- `python tools/package-release.py --kuru` sonra `python tools/package-release.py` → `release/v0.1.0/`.
- İş sonunda `node tools/temizle.js --kapat`; `Temp\*-cdp-*` ve `scoped_dir*` profilleri silinir.

## Bilinen sınırlar
- Başsız Edge yazılım çiziminde (GPU kapalı) ~49 fps / p95 ~34 ms; ekran kartıyla ~160 fps / p95 7 ms (`qa/kanit/olcum.md`).
- `spin_start_2/3` çekimleri `ses-dongu.py`'de kırmızı görünür: bunlar tek atımlık makara sesi, döngü değil (ölçüm aracı rolü bilmiyor).
- Maskotun yanal hareketi kitin klip denetimi yüzünden küçük (yanal kayma ≤ %5); tepkilerin büyük kısmı dikey (`SEF-NOTLARI.md`).

## Düzeltme turu, 2 Aralık 2026 gece (v0.2.0; iş tanımı `orkestra/k2-2aralik/DUZELTME-2aralik-gece.md`)
- Kit: `node <kök>/studio-kit/kits/tools/kit-kur.js buns asteraworks/BunsGame/oyun10 --tam --ikinci yok` → ui-core **0.3.1** (`game/ui/SURUM.json`).
- Bonus giriş sahneleri: `game/sahne-oyun.js` §5 (`GIRIS`, `girisKur`, `poz`, `bonusGiris`, `bonusGirisBitti`); `game/oyun.js` `bonusGiris(ctx)` /
  `bonusGirisBitti(o)`. Sanat `game/assets/art/giris/` (`python art/giris-kes.py`), oyun açılınca arka planda yüklenir.
  Sahne zamanın saf işlevi (`poz(g, t)`): oynatma, `ctx.atla` ve `ctx.hizli` aynı kod; ortam saatinde (turbo kısaltmaz).
- Kazanç sönmesi: `sondur()` (spin sonunda birlikte 0,45 sn → en çok bir tur hat hat ≤ 0,4 sn → 0,35 sn sönme → `kazancTemizle`);
  turbo/otomatik ×0,55; yeni spin, bonus girişi ve çıkışı iptal eder (`sonGen`). Sayaçlar `SahneOyun.sayac.sondur/sonen/sondurTur`.
- Karartma: `karartRenk 0xa6a6ae` (≤ %35), `beklentiEk` 0,7 / turbo 0,35 (AW31 ayarı).
- Hat kolu artık krupiyenin kol kökünden (`kokL`, yeleğin altı) çıkar, sağ rayın altından çuhaya geçer (havada başlayan uç yok).
- Kanıt: `node tools/kanit03.js [--yalniz giris,hat,mystery,maskot] [--dikey]` → `orkestra/kanit03/BG30-*.jpg`, ölçümler `qa/kanit/kanit03.json`;
  `python tools/maskot-levha.py` → `BG30-maskot.jpg` (sayım metni `qa/kanit/anatomi-ozet.txt`, ayrıntı `qa/kanit/anatomi.md`).
- Yeni checks: `bonus` (sahne türü, kart gizli, sahne bonus başlayınca silinir), `kollar` (hatlar/etiket/karartma kendiliğinden söner).
- Görsel denetim kapısı (`studio-kit/gorsel-denetim/GORSEL-DENETIM.md`): `node tools/kirpim.js [--boyut 1920x990,390x844]` →
  `orkestra/kanit03/BG30-kirpim/<boyut>/NN-<durum>.jpg` (27 durum: boşta, 9 maskot klibi, hat kazancı +0/+1/+3 sn, büyük kazanç,
  Mystery spini 4 an, 3 giriş × başlangıç/doruk/dokun) + `kirp/*.png` 1:1 öğe kırpımları (maskot, logo, lombozlar, perde, avize, duvar ışığı,
  tahtanın 4 kenarı, barın 2 ucu, giriş sahnesinde krupiye/ad/sayaç/vapur/uçan kartlar) + `LISTE.md`. Denetimi bağımsız denetçi yapar.
  Araç sahnenin `SahneOyun.dekor` (salt okunur tutamaçlar) alanını okur.
- Mystery (matematik ajanı, 2 Ara): satın alma spininde ilk iki makarada en az 2 BONUS; sahne kitabın `anticipation`'ı ile 3–7. makaraları
  yavaşlatır. `checks mystery` buna bir kontrol ekledi (her sonuç için: makara 1–2'de ≥2 BONUS, beklenti 3–7).
- Görsel denetim çekimi: `node tools/kirpim.js --out <kök>/orkestra/kanit03/BG30-kirpim-v3` (iki boyut, 1:1 kırpımlar, LISTE.md'de ölçüm
  tabloları: hat +0..+3 sn parlaklık, kart sayarken bar, maskot ve giriş sahnelerinde her karede ekran kenarı). Geliştirme bakışı:
  `node tools/prova.js [--yalniz maskot,giris,kol]` → `qa/prova/` (giriş sahnelerinin kenar ölçümü konsola).
