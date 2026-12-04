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

## Düzeltme turu, 2 Aralık 2026 gecesi (v0.2.0)
- Bonus girişleri `sahne-oyun.js` §6 (`GIRIS`, `girisKur`, `poz`, `bonusGiris`, `bonusGirisBitti`); sanat `art/giris-kes.py` → `game/assets/art/giris/`.
  Sahne saf zamanla çizilir (`poz(g, t)`), bu yüzden `ctx.hizli` son kareyi anında, adımlı saat her kareyi kesin verir.
- Yeni araçlar: `tools/kanit03.js` (`--yalniz giris,hat,mystery,maskot`, `--boyut 1920x990` girişte her öğenin pencere kenarına en küçük
  uzaklığını her karede ölçer, `qa/kanit/kanit03-<boyut>.json`), `tools/maskot-levha.py`, `tools/kirpim.js` (görsel denetim kırpımları).
- Ders: kamera itişi (kap ölçeği) ekran merkezine göre büyütünce kenara yakın Medusa ve uç heykeller pencereden taşıyordu (1920×990'da
  Medusa sağda −134, üstte −75 px). Kök düzeltme: itiş yalnız arka planı (levha + ışık/ay/bulut) büyütür; ön plan yerleşimde kalır.
  Çıkış geçişi de aynı. Ad, en büyük karesine (giriş zoomu 1,2×, eğim, salınım) göre yerleştirilir.
- Ders: `getBounds()` kuklanın saydam ışıma sprite'larını da sayar; ölçüm yalnız görünen (alfa > 0,05) yaprak sprite'ları birleştirir.
- Ders: bulut dokuları koyu boyanınca dikdörtgen kenarları görünür; Unveiled'de bulutlar yumuşak koyu lekelerle, Medusa'nın arkasında.
- Ders: `kanit03`/`kirpim` "spin sonu" beklemesi 16 sn oyun zamanında kesiliyordu; 5 respinlik tur bitmeden "+0 sn" çekiliyordu.
  Sınır 80 sn ve kanca görülmezse hata.
- Ders: `sira.js`'i kısa `timeout` ile sarma; kuyrukta beklerken öldürülür, iş hiç koşmaz.
- Ders: oyunun kendi toplam sahnesinde tutarı kit yazar ama hangi tutar olduğunu oyun verir; `bonusEnd({ win })` bonus kazancı,
  bar ise tur toplamı. Tetik spini ödeyince iki farklı rakam kalıyordu; `win: total`. Para kartı/sahnesi her zaman barla aynı rakam.
- Ders: kitin sayım satırı kendi katmanında (barın üstündeki pencere) konumlanır; sahne satırın yerini o katmanın kutusundan ölçer.
- Ders: girişte ilk "continue" sahneyi son kareye atlatır, ikincisi kapatır; test araçları ikisini de göndermeli.
- Ders: telefonda boyalı ad ve sayaç pencerenin üstündeyken maskot da tepeden başlarsa yüzü kapanır; dikeyde maskot sayacın altından başlar.

- Ders (denetim 2): bir parçayı başka bir resimden (arka plandaki boyalı kuyruk) aynalayıp eklemek dikiş bırakır; renk ve doku
  ölçeği tutmaz. Uzantı, parçanın kendi boyasından, kesik sütundan aynı yön ve kalınlıkla bükülerek üretilmeli (`art/kuyruk-ucu.py`).
- Ders (denetim 2): iki sıralı yerleşimde arka sırayı ön sıranın tam arkasına koyup yükseltmek, kaideyi öndekinin başına oturtur;
  arka sıra ön sıranın boşluklarında, çakışmayacak genişlikte durmalı.

- Ders (denetim 3): bir figürü arka plan levhasındaki zemine oturtmak için ayağın yeri levha biriminde (u, v) ölçülmeli ve
  levhanın ölçeği/itişiyle birlikte hesaplanmalı; pencere oranıyla (`altY - bant`) konan ayak, en/boy değişince havada kalır.

## Son durum (4 Aralık 2026, v0.2.3, Popout S/L)
kit ui-core 0.3.7 (git worktree'den, `kit-kur.js aw --tam --ikinci yok`) · checks 116/116 · ui-olcum 820/0 · kabuk-test popout (aw) 112/112 ·
`tools/popout.js` 112/112 · paket `release/v0.2.3/` (ön yüz 413 / 10,1 MB; matematik v0.2.2 ile aynı) · kanıt `qa/popout-5aralik.jpg`.
- `tools/popout.js`: kitin popout ölçüsü gerçek oyunda (panel ekranda, kesik yok, her düğme üstte ve tıklanabilir, yazı ≥ 9 px) + yalnız gerçek
  fare tıklamasıyla oynanış. `--kok <eski game/ kopyası> --ek <ad>` eski kiti aynı testle ölçer. Tek ek: kayan kurallar sayfasından uzun
  paragraf (320×180) kaydırılarak okunur, kesik sayılmaz.
- Ders: kit worktree'si git'ten LF ile gelir; eski kopya CRLF'ydi. `kit-kur --tam` içerik aynı olsa da 3 dosyayı (kukla/efekt/money) değiştirir;
  Studio farkında onlar da görünür. `KITS_KOK` verilmezse oyunun araçları çalışma klasöründeki (yarım) kiti bulur; testlerde mutlaka ver.
- Ders: makine doluyken test kuyruğu 30 dk'yı aşıyor ve araç "no free test slot" ile düşüyor; `CDP_SLOT_WAIT=7200000` ile koş.

## Son durum (3 Aralık 2026, v0.2.2)
check 116/116 · kanıt 6/6 · ui-olcum 820/0 (kit 0.3.6 aynı) · kırpım v4 `orkestra/kanit03/AW31-kirpim-v4/` (332 = 332) ·
paket `release/v0.2.2/` (ön yüz 413 / 10,1 MB, matematik v0.2.1 ile aynı) · yeni görsel yok.

## Son durum (3 Aralık 2026, v0.2.1)
check 116/116 · ui-olcum 820/0 · kanıt 6/6 · kit 0.3.6 · kırpım v3 `orkestra/kanit03/AW31-kirpim-v3/` (452 = 452) ·
paket `release/v0.2.1/` (ön yüz 413 / 10,1 MB, matematik v0.2.0 ile aynı) · görsel 1,405 $ / 1,85 $.

## Son durum (3 Aralık 2026, v0.2.0)
checks 116/0 · ui-olcum 820/0 · kanıt 6/6 · ses-denetim kırmızı 0 (bu turda ses değişmedi) · kit ui-core 0.3.4 ·
kırpım v2 `orkestra/kanit03/AW31-kirpim-v2/` (452 = 452) · paket `release/v0.2.0/` (ön yüz 413 dosya 10,1 MB, matematik 13 dosya 298,9 MB,
mağaza 11 dosya 10,3 MB) · görsel 1,405 $ / 1,85 $ · ses yeni kredi yok.

## Son durum (2 Aralık 2026)
checks 108/0 · ui-olcum 820/0 · kanıt 6/6 · ses-denetim kırmızı 0 (oyun sarı 21, arayüz sarı 7) · AI-REVIEW 40 PASS / 0 FAIL ·
paket `release/v0.1.0/` (ön yüz 403 dosya 9,0 MB, matematik 13 dosya 299,1 MB, mağaza 11 dosya 10,3 MB) · ses 3.625 / 4.000 kredi.
