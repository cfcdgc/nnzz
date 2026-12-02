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
