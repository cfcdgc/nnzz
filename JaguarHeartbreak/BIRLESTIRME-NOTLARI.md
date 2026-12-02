# Birleştirme notları — Jaguar Heartbreak (AW29), 2 Aralık 2026

Şablonun 26 Kasım notları bu oyuna ait değildi; yerine bu oyunun birleştirmesi yazıldı. Kararların gerekçesi `SEF-NOTLARI.md`
("Birleştirme" bölümü, karar: ajan).

| Dosya | Ne yapıldı |
|---|---|
| `tools/anim-uret.js` | 12 sembolün ve jaguar kuklasının bütün klipleri elle yazıldı (land / idle / win / dim, WILD ve BONUS'ta anticipate; jaguar: idle + 4 kıpırtı, spin/reels, anticipate, throw, leap, roar, sad, bonus, bonus_trigger). Klip denetimi 0 ihlal |
| `game/sahne-oyun.js` | Baştan yazıldı: arka plan + yaşam, piramit ve düz iki tahta, güneş diski (halkalar + çekirdek), jaguar, yılan, olay işleyicileri (mystery, strike, reveal, serpent, win, trigger, fsTrigger, fsSpin, addSpins, nightFloor, wincap, fsEnd, finalWin), bonus geçişleri, kutlama, yerleşim |
| `game/oyun.js` | Modlar, kurallar (ödeme birimi ve yuvarlama, Strike yeniden dönüş, Night 300× tabanı, Mystery payları), sosyal metinler, ses bağlantısı |
| `game/index.html` | Underdog'unkinden; başlık ve zemin rengi bu oyunun, marka anahtarı yok |
| `tools/checks.js` | Şablondan bu oyuna uyarlandı: motorla bulunan kimlikler, `ses`, `strike`, `serpent`, `gece`, `mystery` grupları; şablonun `ornek` grubu çıkarıldı |
| `tools/dene.js`, `maskot-olc.js`, `kare.js`, `fps.js`, `ai-denetim.js`, `kanit02.js`, `kare-birlestir.py` | Birleştirme ajanının ölçüm ve kanıt araçları (`OKU.md` komut tablosu) |

Kit kopyalarına (`game/ui`, `game/sahne`, `game/ses`, `game/rgs`) ve matematik dosyalarına (`engine.js`, `math/`, `publish/`) dokunulmadı.
