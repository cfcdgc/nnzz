# AW37 Ogre Tenderizer — şef notları

## Aşama A (4 Aralık 2026, Aşama A ajanı)
Brif `orkestra/k1-4aralik/SLOT-ASAMA-A.md`, konsept `orkestra/k1-4aralik/K1-SLOT.md` §4 AW37-A. Klasör `kits/sablon-oyun`'dan kopyalandı
(publish/release/qa hariç), port **8920** (`tools/ayar.json`; 8920–8929 boştu). Commit, Studio, sahibe soru yok.

Teslim: `art/k2/` (`tabaka.jpg` = şefe tek sayfa, `K2-PUAN.md` öz puan 8/8) · `engine.js` · `math/` (`run.js`, `verify.js`, `ayar.json`,
`report.json`, `validation.json`, `oynaklik.json`, `OLAYLAR.md`, `DURUM.md`, `build.log`, `verify.log`) · `publish/` · `TASARIM.md`.
Görsel harcama **0,3337 $** (7 çağrı, `art/gen/spend.jsonl`; Aşama A tavanı 0,55 $, oyun toplamı 1,85 $). Ses yok.

### Kararlar (karar: ajan)
- karar: ajan (K2 palet) — `k2_v2`'de sıcak 10–50° ton payı %60'tı (sınır %40): `k2_v3` aynı düzeni serin mint fayans + arduvaz demirle
  yeniden boyadı (%16). Sıcak renk yalnız et sembolleri, terazi, logo, fener.
- karar: ajan (dizilim) — `k2-dizilim.png` kodla (`art/gen/k2_dizilim.py`): kare %96 ölçek, eşik %88 Y, iç alan düz koyu arduvaz + 6
  zincir, semboller sayfadan kesilip kare hücreye FILL 0,94 (uzun kenar %84). Ek görsel çağrısı yok.
- karar: ajan (harf renkleri) — 10 mavi · J limon · Q menekşe · K mandalina · A hardal (emaye tabela harfi + S-kanca).
- karar: ajan (yüksek semboller) — Ham > Sausage Coil > Smoked Goose > Smoke Keg (konseptteki bakır kepçe çıkarıldı: 4 yüksek yeterli,
  kepçe 60 px'te fıçıyla karışıyordu). Domuz kafası / kan / organ yok.
- karar: ajan (PRIME CUT) — teraziye giden şey bonusta ödeyen sembolün üstüne iğnelenen altın rozet (spin başına 0–3), "düşen her et
  sembolü" değil: o okumada ağırlık her spinde 8–12 artıyor, terazi 2 spinde bitiyordu.
- karar: ajan (terazi) — eşikler 4/9/15/22/30, beş seviye Light ×2 · Heavy ×3 · Monster ×5 · Banquet ×10 · **Feast ×25 her bonusta**
  (konseptte yalnız gizli bonusta). Her seviye +3 spin ve en düşük harf raydan kalkar (Feast harf almaz). 40 spin sınırı.
- karar: ajan (Butcher's Dozen) — Heavy ×3'ten başlar (konsept: Monster), yapışkan satır en çok 4. Monster + yapışkanla 300× fiyatta
  P(≥10.000×) %0,2 sınırını aşıyordu.
- karar: ajan (satır değeri) — ×2/×3/×5/×10 (Ogre's Banquet'te ×25 de); konseptteki ×2/×3/×5 ile 25.000× doğal turla bulunmuyordu.
- karar: ajan (One Chop) — 2–6. sütunda tam 3 satır, terazi tek atışta seviyeye fırlar (Light %20 · Heavy %30 · Monster %30 · Banquet %15
  · Feast %5 doğal), harfler seyrek, kazanan hatsız spin dağıtılmaz (0 ödeyen alım yok).
- karar: ajan (Ogre's Banquet) — gizli bonus adı konseptteki gibi; içindeki terazi seviyesi de "Banquet" adını taşır (tabela "BANQUET ×10").
  Tur en az 300×: spinler bitince toplam altta kalırsa ek spin (`overtime`), 200 ek spinden sonra fark eklenir (kitaplarda olmuyor).
- karar: ajan (kit) — `kit-kur` çalıştırılmadı; AW kiti 0.4.0 bu gece geliyor, Aşama B kurar (şablonun `game/ui-buns`'ı hâlâ duruyor).
- karar: ajan (RTP hedefi) — her modda %96,22 (AW bandı 96,15–96,30'un ortası; tam sayı ağırlık yuvarlamasına pay).

### Matematik özeti
`node math/verify.js` → **All checks passed.**, `report.json` checks 18/18, `publish/` 281 MB. Ayrıntı `math/DURUM.md`.
- RTP her modda **%96,220** (bant 96,15–96,30). Maks. **25.000×** her modda doğal turla (tabanda 1/5,78 M; sınır 1/10 M). Eğme |λ| ≤ 0,067.
- Std (× bahis): base **28,90** · Fresh Cuts 62,99 · One Chop 383,8 · Market Day 187,9 · Butcher's Dozen 792,6 · Mystery 956,3.
- P(≥5.000×) en çok %0,55, P(≥10.000×) en çok %0,15 (Mystery); sınırlar %1 / %0,2.
- İmza olay (açılış spininde satır) tabanda %17,98 (1/5,56). Ek bonus Weigh-In her bonusta; tabanda bonus 1/273 spin (Market Day
  1/298,5 · Dozen 1/4.006 · Banquet 1/15.055). Market Day'de ortalama 2,43 seviye atlama; Feast'e varma %2,25 (Market) / %67 (Banquet).
- Mystery paylar birebir 25/33/34/8, her spinde 1.–2. sütunda BONUS; Banquet sonucu en az 300×, p10 568× (≥ 450), fiyat altı %0.

### Şefin bakması gerekenler
- `art/k2/tabaka.jpg`: üst sıra K2 / Weigh-In anı / bonus girişi, alt sıra semboller tahtada / kapak / kapak ızgarası.
- Weigh-In anı ve bonus girişi v2'nin sıcak paletinden (Aşama B'de v3 paletine çekilecek). BONUS ağırlığı küçükte zile benziyor.
- Kapak ızgarası anahtarı `art/k2/kapak-izgara.jpg.anahtar.txt` (açılmadı).
- One Chop doğal RTP %87,6 (eğme 0,067, sınır 0,1 içinde ama en büyük eğme bu modda).
- Market Day / Butcher's Dozen alımlarının çok küçük bir kısmı 0 öder (hatsız biten bonus, Market 1/~5.000); kural ihlali değil.
- Doğrulanmadı: Studio'nun kendi risk/volatilite hesabı, sahne ve RGS ile uçtan uca oynatma, tarayıcı (bu aşamada tarayıcı açılmadı).

## Aşama B (4 Aralık 2026, Aşama B ajanı)
Brif `orkestra/k1-4aralik/SLOT-ASAMA-B.md`. Şefin K2 notları (mint palet, parlak kapak, kol eklemi, ilk 30 sn satır) uygulandı.

### Kararlar (karar: ajan)
- karar: ajan (ilk 30 sn) — açılış spinindeki satır %18 olduğu için ilk 30 sn'yi şansa bırakmadım: oyun açıldıktan 3,5 sn sonra ogre boşta
  bir satırı rayın direğine saplar (`ilkChop`), sonra boşta eylem sırasında `chop` 2 ağırlıkla döner. `checks ilk30` bunu ölçer.
- karar: ajan (kol) — iki kol ve el gövdenin ARKASINDA (z −2), omuz kürkünün altından çıkar; dirsek görünmez. Satır vuruşu sol direğe iner,
  bıçak rayın üst kenarının arkasına gömülür; fırlatılan satırlar yumruktan hücreye uçar.
- karar: ajan (Weigh-In paleti) — PRIME CUT rozetleri, terazi parlaması, Market Day/Butcher's Dozen girişi serin mint/buz mavisi;
  yalnız Ogre's Banquet sıcak (amber).
- karar: ajan (eksik ses) — paylaşılan hesapta kredi bitince (493 kaldı) `reel_stop`, `cleaver_thunk`, `cleaver_ring`, `prime_cut`'ın
  bütün üretilmiş çekimleri ses-master'dan geçemediği için bu dört olay **kodla sentezlendi** (`ses/kaynak/sentez.py`; rule 30 da sentezi
  önce kullan diyor). Ret yüzünden 3'ün altında kalan 15 olaya, kabul edilmiş çekimin perde/hız oynatılmış hali eklendi
  (`ses/kaynak/varyant.py`, ±3–5 yarım ton + eğim); hepsi ses-master ölçümünden ve aynı-çekim benzerliğinden geçti.
- karar: ajan (müzik, kural 30) — yeni anahtarla oyun tavanı 2.700: müzik kısaltıldı (base 40 sn, bonus 30 sn, hidden 18 sn → döngü
  36,4 / 24,0 / 11,7 sn); defter 2.689 / 2.700.
- ~~karar: ajan (yerleşim, 16:9, v1.0)~~ — şef reddetti (4 Ara): %74 ogre'nin başını sayarak tutmuştu, hücre 68 px, ogre yalnız kafa.
  v1.1 yerleşimi aşağıda.
- karar: ajan (klip denetimi) — H3/H4/W bütün sembol dönmesi ≤ 2,6°; H2 yayı yumuşadı (tek karede sıçrama yok); H4'e çökme→uzama
  beklentisi; H1 artık L1'in yazı tura dönüşünü yapmıyor (ağır kaldırış + çarpınca yana titreme); L4 iki kez damgalar (küçük + büyük);
  S kısa ve ağır kalkıp sert iner. Ogre `chop` kurması 0,32 sn'de biter (v1.1: vuruş 0,56'da, 0,24 sn'lik inişle; tek karede sıçrama %18,7 → ihlal 0).
  `klip-denetim` ihlal 0.
- karar: ajan (tahta yeniden kurulumu) — bonusta harf raydan kalkınca tahta yeniden kuruluyor; kitin `Tahta.yokEt()` o an uçuşta olan
  sembol aktörünü (hücrede de havuzda da değil) öldürmüyor, görüntüsü tahtayla siliniyor ama saatte kalıyor → ara sıra
  "Cannot set properties of null (setting 'y')" (`kukla.js` applyView; `checks tartim`, j5). Oyun tarafında çözüldü: `sahne-oyun.js`
  `tahtaKur` her tahtanın yaptığı aktörleri tutar, eski tahtadan sonra ölmemiş olanları `yokEt()` eder; ayrıca satırın sembolü W'ye çeviren
  dönüşümü (`tahta.degistir`, beklenmeden 0,34 sn sürer) bitmeden tahta yeniden kurulmaz (`degisimBekle`: spin başı, bonus giriş/çıkış,
  6. satır, atlama). İlk düzeltmeden sonra aynı hata `tahta.js` 556/564'te (dönüşüm) görünmüştü (j7). Kit notu `orkestra/istekler-kit.md`.
- Kare hızı (`tools/olcum-fps.js`, başsız Edge, Ryzen 7 260 / Radeon 780M): **ekran kartıyla** boşta 151,3 fps (p95 11,9 ms),
  büyük kazanç 148,8 fps (p95 12,6 ms, en kötü kare 33,2 ms) `qa/kanit/olcum-fps-gpu.json`; yazılım çizimle ve makine %100 yükteyken
  36,7 / 33,6 fps `qa/kanit/olcum-fps.json`. Görünür, gerçek tarayıcıda ölçülmedi.

## Aşama B v1.1.0 (4 Aralık 2026) — şefin reddi üzerine: büyük tahta, yanda büyük ogre
Şef v1.0.0'ı göndermedi: tahta küçük (hücre 68 px, %74 ogre'nin başıyla), ogre oyunda yalnız kafa. Yeni görsel/ses harcaması yok
(gövde, kürk, önlük ve iki kol mevcut kukla parçalarıyla zaten vardı; yalnız poz ve yerleşim değişti).

### Kararlar (karar: ajan)
- karar: ajan (16:9 yerleşim) — tahta grubu (çerçeve + sağ direkteki terazi) sağda, eşiği barın 4 px üstünde; ogre solda, **aynalı**
  (tahtaya bakıyor), tahtanın ÖNÜNDE, bel hizasından yukarı görünür; kürkünün alt kenarı bar çizgisinin hemen altına iner, koyu zemin
  geçişi (`ogreZemin`) bu kenarı yumuşatır. Tek ölçek s: tahta s, ogre 0,88·s. Satırlı yumruk dinlenmede çerçevenin sol direğinin
  önünde (54 birim örtüşme), sembol açıklığına girmez; vuruşta kol tahtanın üstüne uzanır. Daha geniş ekranda ikili ortalanır.
- karar: ajan (terazi) — tahtanın üstündeki terazi rayın sağ direğine taşındı (eski sol direk ve askı ogre'ye yer açmak için kalktı).
- karar: ajan (9:16) — logo üstte; tahta barın üstünde tam genişlik; ogre tahtanın ARKASINDA, ekranın ortasında, genişliğin izin
  verdiği kadar büyük (kepi logonun altında), başı, kürkü, iki yumruğu ve satırı üst kirişin üstünde, karnı rayın arkasında.
- karar: ajan (kol pozu) — dinlenmede satırlı kol önde-aşağıda (yumruk göğüs hizasında), jambonlu kol yanda; ikisi de kürkün altından
  çıkar (z gövdenin arkasında, kural 18). `armsUp`/`reach`/`sniff` ön kolları içe-yukarı çevirir; `chop` vuruşu 46° dışarı-aşağı, 0,56 sn'de.
- karar: ajan (ölçü) — `checks yer` artık: çerçeve TEK BAŞINA ≥ %74 Y, hücre ≥ 88 px, çerçeve alanı ≥ %30 (`acilis`), ogre'nin dinlenme
  figürü (satır dahil, ekrana kırpılmış) ≥ %55 Y, tahtanın solunda, aynalı, önde, sembol açıklığının dışında; 9:16'da ogre tahtanın
  arkasında, başı kirişin üstünde, logonun altında.
- karar: ajan (durgun blok) — büyük ogre sol duvarı kapatınca barsız durgun blok %11,2'den %15,5'e çıktı (çerçeve, terazi, barın iki
  yanındaki zemin). Düzeltme yeni görsel olmadan: tütsü dumanı zeminde barın iki yanından yavaşça akar (6 `bg/smoke_*` kopyası,
  `yerDuman`), terazinin kefesi hafifçe yaylanır, ibre hiç durmaz. Sonuç %10,0 (≤ %12).
- Ölçüler v1.1.0 (1280×720): çerçeve tek başına %81,0 Y, hücre 88,9 px, çerçeve alanı %41,8; ogre dinlenme figürü %66,4 Y (satır dahil,
  kep–bar arası ~%53), satırlı yumruk sembol açıklığına 0,9 px kalıyor. Eklem: 163 poz, kırmızı 0, sarı 3 (sarılar: kol gövdeye
  yapışık görünüyor `sniff`/`react_big`, kesik kenar `bonus` başı; hepsi uyarı). Klip denetimi ihlal 0 (chop sıçraması giderildi).

### Studio
- 4 Ara (şef): v1.1.0 Front v1 + Math v1 onaya gönderildi (Only on Stake). Kod `asteraworks` deposunda `oyunlar/2aralik` dalında
  (publish/, release/, ham üretim, qa görüntüleri hariç; qa'dan metin özetleri + SEF-TABAKA.jpg).
