# Medusa Statuary — çalışma notları (birleştirme ajanı, 2 Aralık 2026)

Kurallar ve kararlar `TASARIM.md`, şef notları ve "karar: ajan" maddeleri `SEF-NOTLARI.md`, matematik `math/DURUM.md`, sanat `art/SANAT-DURUM.md`.

## Dosyalar
- `game/oyun.js` — oyun nesnesi: modlar (base, hiss, glance, garden, glare, mystery, gizli unveiled), bonuslar, giriş panelleri, kurallar
  (normal ve sosyal metin `w(normal, sosyal)` ile yan yana), ses paketlerinin bağlanması.
- `game/sahne-oyun.js` — PixiJS sahnesi (kit `game/sahne/`): arka plan katmanları (gök, güneş ışınları, bulutlar, Pegasus, servi ağaçları,
  gece göğü), Medusa kesme kuklası ile kaide-tahta kompozisyonu, `math/OLAYLAR.md`'deki her olayın oynatıcısı (reveal, win, petrify,
  spinEnd, trigger, fsTrigger, floor, wincap, fsEnd, finalWin, mystery, glance), heykel aktörü (`heykelYap`: niş, kaide, taş ikiz, rakam),
  geçişler, kutlama. Dışa açık: `SahneOyun.tahta / maskot / durum / komp / heykeller / sayac / sesGunluk`.
- `game/anim/uret-semboller.js` → `game/assets/semboller/*.json` (11 sembol: land / idle / win, W ve S için anticipate).
- `game/anim/uret-maskot.js` → `game/assets/maskot.json` (Medusa: idle 12 sn döngü, 12 yılan ayrı faz, spin, anticipate, petrify,
  react_small, react_big, sad, bonus, multiplier; nefes / göz kırpma / bakış katmanları).
- `ses/kaynak/istem.json` — 40 ses olayı + 2 müzik (ElevenLabs istemleri); ham çekimler `ses/kaynak/ham/`, reddedilenler `ham/ret/`.

## Araçlar (`tools/`)
| Komut | Ne yapar | Port |
|---|---|---|
| `node tools/checks.js` | davranış testleri, gerçek sahne, sahte RGS (gruplar: kurulum acilis kurallar tur bonus gizli mystery glance skip slam turbo otomatik alim ante replay social buyuk maks boyut hata temizlik) | 8862 |
| `node tools/ui-olcum.js aw` | kitin arayüz ölçümü, 10 boyut | 8863 |
| `node tools/kanit.js` | kanıt paketi (klip denetimi, şeritler, maskot, geçiş, hareket, görüntü ölçümü) | 8864 |
| `node tools/kanit02.js` | şef kareleri `orkestra/kanit02/AW31-{maskot,bosta,kazanc,mystery}.jpg` | 8865 |
| `node tools/olcum-fps.js` | `Sahne.istatistik()` boşta ve büyük kazançta + tahta/çerçeve Y oranı | 8866 |
| `node tools/bak.js` / `tools/hata-ayikla.js` | elle bakış ve tek ifade ölçümü (adımlı saat) | 8864 / 8865 |
| `node tools/ses-denetim.js`, `python tools/hisirti.py` | ses paketleri denetimi, döngülerde hışırtı (4 kHz üstü) ölçümü | — |
| `python tools/package-release.py [--kuru]` | kapılar yeşilse `release/v<sürüm>/` | — |
Rastgele spin döngüsü yok: test turları `kimlikBul` ile motordan bulunur, sahte RGS'e `force` ile verilir.

## Hatalar ve dersler (bu oturum)
- Heykel rakamı görünmüyordu: `tasla()` ile `oyna()/dur()` aynı kuşak sayacını kullanıyordu; tahta kazanç temizliği `dur()` çağırınca
  taşlaşma yarıda kesiliyor, rakamın kabı saydam kalıyordu. Taşlaşmaya ayrı sayaç (`tgen`).
- Dikey düzende Medusa'nın gövdesi 0. satırın 3–5. sütunlarını örtüyordu: `PORT_MO.y` gövdeyi çerçeve başlığının 80 px altına çeker.
- Klip denetimi: `H2.land` ve `L1.win` anahtarları klip süresini aşıyordu, `L4.win` bir karede %18,5 sıçrıyordu; süreler ve iniş eğrisi düzeltildi.
- Ses: "soft/deep/coin/metal/hiss/crackle" istem sözcükleri marka kapısında (tepe/yüksek frekans) düşüyor. Kısa "knock" istemleri "gövdesiz
  sivri" diye reddediliyor; "full thump / thud with a short rattle" gibi gövdeli istemler geçti.
- Şablon `checks.js` başka bir mekaniğe göreydi (ante/bonus modları, `fsSpin` olayı, `katmanOf`): Medusa'nın modlarına, `reveal(freegame)`
  respinlerine ve heykel sayaçlarına uyarlandı; `marka` ve `ornek` grupları çıkarıldı (tek marka, örnek olaylar bu oyunda yok).
- Mystery gerilimi: kitin `karartRenk` varsayılanı (0x4b4b58) beklentide duran sütunları ~%70 karartıyor; uzun gerilimde tahta neredeyse
  siyah kalıyordu. Kit ayarı `karartRenk: 0xa6a6ae` + `zaman.makara.beklentiEk: 0.7` ile çözüldü (kit kopyasına dokunulmadı); aynı renk
  kazanç karartmasında da kullanılıyor. Ayrı beklenti karartması kitten istendi (`orkestra/istekler-kit.md`).
- Ses: sık çalan (`reel`) olaylarda 3 çekim zorunlu. fs_spin'in birinci çekimi 7 istemde düştü (çok parlak cırcır, çok alçak gövde,
  sivri tıkırtı); geçen istem, geçmiş iki istemin ailesinden ("big wooden rattle swung ..."). Tek olay için `ses-uret.js ... fs_spin`
  yazılırsa yalnız o olay üretilir (her turda bütün eksikleri üretmek ~80 kredi yakıyordu).
- `b99` zincirinde `tail -1 a b` geçersiz olduğu için denetim adımı hiç koşmadı; uzun zincirlerde `tail -n 1` yaz, sonucu ayrı dosyaya al.

## Son durum (2 Aralık 2026)
checks 108/0 · ui-olcum 820/0 · kanıt 6/6 · ses-denetim kırmızı 0 (oyun sarı 21, arayüz sarı 7) · AI-REVIEW 40 PASS / 0 FAIL ·
paket `release/v0.1.0/` (ön yüz 403 dosya 9,0 MB, matematik 13 dosya 299,1 MB, mağaza 11 dosya 10,3 MB) · ses 3.625 / 4.000 kredi.
