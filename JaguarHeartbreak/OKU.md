# Jaguar Heartbreak (AW29) — OKU

AsteraWorks · slug `jaguar-heartbreak` · sürüm 0.2.0 · portlar 8840–8849 · kit ui-core 0.3.1 (AW v3).
Tasarım ve kararlar `TASARIM.md`, şef notları ve "karar: ajan" kayıtları `SEF-NOTLARI.md`, sanat `art/SANAT-DURUM.md`.

```
engine.js            kural kaynağı (game/engine.js bayt bayt kopyası) — birleştirme ajanı dokunmaz   math/, publish/  matematik (dokunulmaz)
game/index.html      yükleme sırası (sahne → ses → rgs → motor → oyun → UI)
game/oyun.js         kabuğa verilen oyun nesnesi: modlar, kurallar (Game Info), paneller, bonus kartları, sosyal metinler, ses bağlantısı
game/sahne-oyun.js   PixiJS sahnesi: arka plan + yaşam, piramit/düz iki tahta, güneş diski, jaguar kuklası, yılan, olay oynatıcı, geçiş, kutlama
game/assets/         semboller/*.json + maskot.json (tools/anim-uret.js yazar), art/ (görseller), ses/ (manifest + 42 olay + 2 müzik)
game/ui, sahne, ses, rgs   kit kopyaları (elle değiştirilmez: node tools/kit-kur.js aw --tam)
```

Portlar: sahte RGS + oyun 8840, `serve.js` 8841, `checks` 8842, `ui-olcum` / `maskot-olc` / `kare` 8843, `kanit` 8844–8845.

## Komutlar
| Ne | Komut | Çıktı |
|---|---|---|
| Oyunu aç | `node tools/mock-rgs.js` | yazdığı adres |
| Sembol + maskot klipleri | `node tools/anim-uret.js` sonra `node <kök>/studio-kit/kits/sahne/kanit/klip-denetim.js game/assets/semboller/*.json game/assets/maskot.json --out qa/klip-denetim.txt` | `game/assets/semboller/`, `maskot.json`; 0 ihlal |
| Hızlı duman testi | `node tools/dene.js [mod:id ...] [--shot dene]` | ekrana özet, `qa/dene/*.jpg` |
| Maskot hareket ölçümü | `node tools/maskot-olc.js` | `qa/maskot-olcum.json` (parça başına tasarım px yol) |
| Poz ve yılan kareleri | `node tools/kare.js` | `qa/kare/` |
| Davranış testleri | `node tools/checks.js [grup ...]` (tam koşu paketten önce) | `qa/checks/checks.json`, `ozet.txt`, `sunulan.json` |
| UI ölçümü | `node tools/ui-olcum.js aw` | `qa/ui-olcum/aw/ozet.txt` |
| Kanıt | `node tools/kanit.js` | `qa/kanit/` |
| Ses denetimi | `node tools/ses-denetim.js` | `qa/ses/` |
| Paket | `python tools/package-release.py --kuru`, sonra `--kuru`'suz | `release/v0.2.0/` |
| Artıklar / sunucular | `node tools/temizle.js --kapat` | — |

Test turları hep motorla bulunur (`math/validation.json` örnekleri ya da `kimlikBul`); rastgele spin döngüsü yok.
Örnekler: base kayıp 4, kazanç 1, Fifth 10000001, Serpent 20000001, Night 30000001 (300× tabanlı: 30000137); strike 14956 (maks.),
serpent 4341 (maks.), fifth 14367 (maks.), mystery Night 30000001.

## Bilinen sınırlar
- Sesler ölçüldü, kulakla dinlenmedi. Gerçek telefon, Safari/Firefox ve Studio RGS'i denenmedi.
- Yılanın ağız noktası görselden tahmin (baş görselinin %10/%62'si); karelerde hedef hücreye denk geliyor.
