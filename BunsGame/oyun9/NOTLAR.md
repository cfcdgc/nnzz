# Genie Loophole (BG28): çalışma notları

## Dosyalar
- `game/oyun.js`: kabuğa verilen oyun nesnesi (modlar, social ikizleri, bonus kartları, kurallar normal + social ayrı yazılı,
  Mystery payları, eşikler, ses bağlantısı). Mod adları ve kimlikleri motordaki `MODES` ile aynı.
- `game/sahne-oyun.js`: sahne. Bölümler: 1 yükleme/kurulum (duvar, perdeler, fener, duman, halı-kedi, lamba + parıltı, mühürler,
  tahta, cin kuklası, logo) · 2 yerleşim (`diz`, yatay `art/sahne.json`, dikey ayrı kutu) · 3 olay oynatıcı (`OLAY`, `oynat`) ·
  4 geçiş/kutlama. Test kancası `Sahne.test.durum().oyun`; `SahneOyun.sayac`, `SahneOyun.sesGunluk`, `SahneOyun.tepkiSay`.
- `game/assets/semboller/*.json` (12 sembol tanımı) ve `game/assets/maskot.json` (cin kuklası): üreteçler `tools/anim/semboller.py`,
  `tools/anim/maskot.py`. Kuklanın kökü belidir (`base` = `meta.waist`), `finger` yuvası kurdelenin başlangıcı.
- Ses: `game/assets/ses/manifest.json` (168 dosya), harcama `tools/ses-harcama.jsonl`.
- Kitler kopya: `game/ui` (ui-core 0.3.0 + buns 3.2.2), `game/sahne`, `game/ses`, `game/rgs`. Elle değiştirilmez (`node tools/kit-kur.js`).

## Komutlar (port 8830–8839)
- `node tools/checks.js [grup]` (8832) · `node tools/ui-olcum.js buns` (8833) · `node tools/kanit.js` (8834/8835) ·
  `node tools/ses-denetim.js` · `python tools/package-release.py --kuru` / gerçek.
- Geliştirme: `node qa/dev/duman.js --force base:1 --spin --bekle 3000 --shot qa/dev/x.jpg` (8836; tek tur, tek kare) ve
  `--kareler 2000,4000,... --sayfa qa/dev/s.jpg` (şerit). `node qa/dev/maskot-olc.js`: cin parçalarının hareket aralığı.
- Örnek tur kimlikleri: `math/validation.json` → `modes.*.examples` (base win 1, loss 6, three 10000001, master 20000001,
  unbottled 30000001, floor 30000024; mysterylamp three 1, master 10000001, unbottled 20000001).

## checks.js uyarlaması
Şablondaki gruplar bu oyuna çevrildi (6×6, mühürler, mod kimlikleri, kart adları motorun `KIND_LABEL`'ından). Şablonun `ornek`
grubu (tumble/çarpan olayları) kaldırıldı; yerine `mystery` (satın alma spini, lamba sayımı, gerilim, kart yok), `unbottled`
(6×7 tahta, sözleşme tabanı, geri dönüş) ve `wish` (One Wish) grupları geldi. Eski hali `qa/dev/checks-sablon.js`.

## Düzeltme turu 2 Aralık gece (v0.2.0, Front v2, kit 0.3.1)
- Bonus girişleri `sahne-oyun.js` bölüm 5: `bonusGiris(ctx)` her tür için ayrı sahne (`giris3` Three Wishes, `girisUsta` Master Wish,
  `girisCin` Unbottled); sahne saf `poz(t)` + zamanlı `olaylar`, sayı olayı `ctx.say` çağırır, `ctx.atla` son kareye atlar,
  `ctx.hizli` hemen çözer. `bonusGirisBitti` tahtayı değiştirir ve ≤0,85 sn duman + yakınlaşmayla çıkar. Yerleşim `girisYerlesim()`.
- Kazanç işaretleri `kazancGoster(paths)`: hepsi birlikte 0,5 sn (oto/turbo 0,25), 2+ yolda tek tur sırayla (yol başına ≤0,4 sn),
  sonra şerit, çerçeve, karartma, tutar tamamen kalkar. Sayaçlar `SahneOyun.sayac.goster/sondu`.
- Mystery karartma `karartRenk 0xa6a6ae` (%35), beklenti ek süresi 0,7 sn (turbo 0,35).
- Cin kuyruğu: `tail2`/`tail3` gizli, `kuyrukKur(kukla, uc)` `tail1` ucundan `uc()`'nin verdiği ağza (global p, yön f, genişlik w)
  tek parça duman şeridi çizer (her kare, `araya(g, 2.5)`). Ana oyunda yatay `AGIZ`, dikey `KAPAK` topuzu (+ `sar.kapak` kopyası üstte);
  girişlerde küçük lambanın ağzı (`lamba_kucuk.json`). `SahneOyun.ogeler()` her öğenin CSS kutusunu verir (dikeyde `kapak` dahil).
- Bağımsız görsel denetim (2 Ara gece) sonrası: `KUTU` tahta kutuları büyüdü (lamba ayağı rafa oturur, 7 sırada `land7/port7`),
  `dumanBuyuk/Kucuk` kalktı; girişlerde küçük lamba bar üstü zemine, "Tap to continue" bölgesinin sağına (`girisYerlesim().ip`);
  Three küreleri ve Master mührü ipucu bölgesinin dışında; Unbottled'da kamera kayar/yakınlaşır, hortumun ayağı lambanın tepesinde.
  Büyük kazanç: `oyun.basliklar` boyalı başlıklar, `index.html` kitin patlama/ışın/parçacığını gizler, `kutla()` tahtanın tutarını
  ve hatlarını kaldırır. Mod toast'u spin başlarken kapanır (`oyun.bosta('donuyor')`).
- Geliştirme araçları: `qa/dev/anatomi.js` (her durum × 3 an, parça maskeleri, kol/el sayısı, kopuk eklem, kırıntı) →
  `qa/kanit/anatomi.json`, `anatomi.md`; `qa/dev/giris-film.js` (giriş kareleri); `qa/dev/kanit03.js [giris|hat|mystery|maskot]` →
  `orkestra/kanit03/BG28-*.jpg`; `qa/dev/kirpim.js` → `orkestra/kanit03/BG28-kirpim/` (1920×990 ve 390×844, denetçi için).
- Kit 0.3.2 sonrası (2 Ara gece): `kit-kur buns --tam --ikinci yok` (core 0.3.2, buns 3.2.2). Tahtadaki tutar tabelası barın o an
  gösterdiği tutarı `MutationObserver` ile aynalar (`barMetin()`); bar boşken (kart sayarken) tabela gizli, `fsEnd`'de kalkar.
  `cikar()` cinin çıkış yolunu ekranın sağ kenarı - 280 × ölçek ile sınırlar (telefonda Unbottled'da emzik kenara 3 px yakın);
  telefonda cinin son duruşu sağdan 32 birim içeride. `qa/dev/uc-olcum.js` (1920×990 + 390×844, her 50 ms: ekran dışı, bar altı,
  ipucu üstü, maskot kaynağı, tabela ↔ bar farkı) → `qa/kanit/uc-olcum.json`. Kırpım `orkestra/kanit03/BG28-kirpim-v2/`
  (eski kırpım `BG28-kirpim-v1/`). Açık kit konusu: bonus toplam kartı bonus kazancını, bar TOTAL turun toplamını gösteriyor
  (tetikleyen spin kazandıysa farklı); `orkestra/istekler-kit.md`.
- Kit 0.3.3 (2 Ara gece): bonus toplamı oyunun kendi sahnesi (`oyun.sayimSahnesi` → `SahneOyun.sayimSahnesi`, `sayimSahnesiBitti`).
  O bonusun giriş tablosu (loş + tutar satırının arkasında koyu yumuşak bant), küçük lamba yerde, cin emzikten çıkıp sevinir, bonusun
  boyalı adı üstte damgalanır; kit sayarken emzikten jeton çeşmesi. Tutarı ve MAX WIN'i kit yazar (`ctx.yer`: dikeyde -300, yatayda
  -70 birim). Yatayda lamba en az x=420'de, cin ortadaki tutarın sağında kalır. Çıkış: taban tahtası sahnenin arkasında kurulur,
  sahne renkli puf ile açılır (0,8 sn); `fsEnd` bu durumda duman perdesini atlar (`st.tabanda`). Yeni görsel yok (harcama yok).
  Kareler: `node qa/dev/kirpim.js --yalniz toplam --out <klasör>` (Three + tavanlı tur 10151382).
- Denetim 2. tur + kit 0.3.4 (3 Ara): `kit-kur buns --tam --ikinci yok` (core 0.3.4: kart/sahne ekrandayken bar WIN/TOTAL boş,
  tavanda kart tavanlı tur toplamını gösterir; denetim kırmızı 3 ve 4 kitte kapandı).
  - Tabela ↔ bar farkı (Mystery 0.05 / $0.06, telefonda spin bitimi 3.87 / $6.60): kaynak ve biçim zaten aynıydı (tabela barın
    metnini `barMetin()` ile birebir aynalar, yani kitin `MONEY.format`'ı ve kesme kuralı). Neden zamanlama: bar DOM'da anında
    değişir, tuval ise ancak bir sonraki karede çizilir (test saatinde `?clock=manual` yalnız `Sahne.step`'te). Bar sayarken
    çekilen karede tabela bir adım geride kalıyordu. Düzeltme: `MutationObserver` (`esle`) tabelayı değiştirdiği anda sahneyi
    hemen çizer (`S.app.render()`); gözlemci tarayıcı boyamadan önce çalıştığı için bar ve tabela aynı boyamada ekrana çıkar.
  - Kuyruk ucu (1920'de 6 poz) ve giriş doruklarında sis: kök çözüm `kuyrukKur` içinde TEK maske. Lambanın ağzı elips olarak
    ölçüldü (`AGIZ_OVAL` ana lamba; `lamba_kucuk.json` `agizIc`/`agizDis` küçük lamba). Maske halkayı (emziğe doğru süpürülmüş) keser,
    koyu oyuğu yeniden açar: şerit halkanın arkasından oyuğa girer. Şerit tail1'in yuvarlak ucunun İÇİNDEN başlar (tail1 px 90,120;
    açık başı ve mürekkep uçları tail1'in arkasında), ağızdan emzik ekseni ile cine giden yön arasında çıkar (kanca/bayrak yok),
    ağızda genişliği halka bandına oturur (mürekkep uçları halkanın altında), ağızdan sonra mürekkepsiz daralarak halka bandında
    biter. Kıvrımda genişlik eğrilik yarıçapını geçmez (mürekkep kıvrılmaz);
    magenta gölge bandı tam opak (yarı saydam kama yok). Girişlerde ağız dumanı, Unbottled patlaması (şok halkası, duman, kıvılcım,
    ışınlar) lambanın ARKASINDAKİ katmanda (`g.arka`) ve kısa ömürlü (dorukta sis kalmaz); cinin ve ağzın önünde sis yok. Unbottled'da hortumun ayağı ve kızıl parıltı
    kapağa değil ağza hizalı. Sonda: `node qa/dev/kuyruk-sonda.js --boyut 1920x990,390x844 --out <klasör>`. Ölçüm araçları
    (`uc-olcum`, `anatomi`) maske nesnesini (`kuyruk-maske`) saymaz, şeridin kutusunu maskesiz geometriden alır.
- Kit 0.3.5 (3 Ara, yalnız CSS: büyük kazanç kartının TAP ipucu koyu hap) kuruldu; yalnız büyük kazanç kareleri yeniden çekildi
  (`node qa/dev/kirpim.js --yalniz buyuk --out <set>`: var olan setin listesini korur). Son kırpım seti `orkestra/kanit03/BG28-kirpim-v3/`.
- Denetim 3. tur (3 Ara) + kit 0.3.6 (boyalı son tutar orantılı aralık; `kit-kur buns --tam --ikinci yok`):
  - Mühürler: ana oyunda kazanç gösterisi bitince (hatlar sönerken, ~2 sn) yanık mühürler 0,35 sn'de boştaki koyu haline döner
    (`muhurSondur`). Matematikte ana oyunda taşıma yok (engine: her spinden önce bütün mühürler sönük); bonuslarda yanık mühür
    bonus sonuna kadar yanık kalır, orada söndürülmez. Kontrol: `base win: the lit seals go dark with the paths`; mühürlerin
    kazanç anındaki hali test kaydında `muhurKazanc`.
  - Kuyruk dolgusu parça parça (her adım bir dörtgen) çiziliyor; geçiş sırasında manzara → portre dönüşünde maske şekli temizleniyor
    (yoksa ekranı kaplayan beyaz alan kalırdı).
  - Kuyruk ikinci konturu KÖKÜ (4. tur, v0.2.1): çizim hatası değildi. Piksel satırı: tail1'in macenta kenarı, tail1'in kendi
    mürekkebi, 2-5 px şerit macentası, şeridin mürekkebi (1a0f24), perde. Yani şerit tail1'in ucundan biraz genişti ve dış kenarı
    tail1'in konturunun hemen dışında ona paralel koşuyordu; aradaki macenta perdeyle aynı renk olduğu için "dolgusuz" okundu (ben de
    öyle okudum). Çözüm: merkezi tail1'in boyasında olan her örnekte iki kenar, mürekkebiyle birlikte tail1 dokusunun alfa ≥ 200
    piksellerinde kalacak kadar daraltılır (`tail1Alfa`, `k.donusum('tail1')` tersi); sonra kenar örnek başına en çok 0,6 × adım
    açılır (tek adımda açılınca şeridin içinden 17 px'lik mürekkep çubuğu çıkıyordu = denetimdeki "içi boş kama"). Ölçüm:
    `kuyruk-sonda.js --fark 1` en büyük kenar adımı 5-9 px (önce 17-18 px).
  - Kırpım `orkestra/kanit03/BG28-kirpim-v4/` (v0.2.0) ve `BG28-kirpim-v5/` (v0.2.1) (hedefli: maskot pozları, kazanç 0-3 sn, üç giriş; bonus toplam ve büyük kazanç
    kareleri boyalı rakam kanıtı). `kirpim.js --yalniz hedef`, `--ekle 1` (var olan sete ekler).
