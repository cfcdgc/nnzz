# BunsGame oyun 6 (BG6) — Eye Owe You · tasarım ve karar kaydı

Marka BunsGame (AsteraWorks kitiyle karışmaz). Klasör `asteraworks/BunsGame/oyun6`. Port aralığı 8630–8639.
Bu belge oyun yönetmeninin (ajan) K1+K2 teslimidir. **26 Kasım 2026: matematik ajanı §1 ve §5'i ölçülmüş değerlerle güncelledi**
(kaynak: `math/report.json`, `math/validation.json`; tam üretim + `verify.js` "All checks passed."). §5'te "taslak" kalmadı.

## 1. Kararlar tablosu

| Karar | Değer | Kim |
|---|---|---|
| Marka, RTP, volatilite | BunsGame; her modda %96,69; düşük volatilite, yüksek isabet | şef (ürün kuralı) |
| Maks. kazanç | 5.000× (doğal turla) | şef (ürün kuralı) |
| Tema | bugünkü köhne rehinci dükkânı, gece, neon; kara mizah; antik değil | şef |
| Maskot | tek gözlü dev rehinci; tahtanın arkasında, üst kenarından bakar | şef |
| Çekirdek mekanik | her spinde göz tek hücreyi seçer + "ekspertiz çarpanı" ×2…×500; o hücreden geçen hat kazancı çarpanla ödenir; makaralar durmadan görünür | şef |
| Ödeme ailesi | sabit hat | şef |
| Mod seti | base · ante · tek spin · 3 scatter · 4 scatter · Mystery (boş yok) · 5 scatter satılmaz (gizli) | şef (BUNSGAME.md §4) |
| Çizim dili | kalın mürekkep konturlu, sert gölgeli çizgi roman / cel | şef (marka dili) |
| **Ad** | **Eye Owe You** (I.O.U. = borç senedi + "eye"); dizinde yok | yönetmen |
| Izgara | **5×4, 40 sabit hat** (hat sayısı ölçüldü, aşağıda). Gerekçe: 4 satırda hücre 114 px (referans 5 satırda 100–105 px), dev göze üstte yer kalır; 40 hat yüksek isabet verir ve her hücreden ~10 hat geçer (mercek daha sık işe yarar). 5×3 seçilmedi: tahta alçak kalır, hat sayısı düşer | yönetmen |
| Maskotun duruşu | "duvarın üstünden bakan" poz: yalnızca alın, tek göz, kaş, kulaklar, burun görünür; ağız ve çene vitrinin arkasında. Sol el parmakları üst rayda, sağ el çerçevenin sağ kenarını sarar ve **teleskopik pirinç çubuklu lup** tutar | yönetmen (ucuz ama çok canlı: göz + kapak + kaş + parmak) |
| Tahta nesnesi | rehincinin güvenlik vitrini: koyu erik-lacivert düz kadife, sütunlar arasında ince pirinç demirler, altta karo yok | yönetmen |
| Çarpan göstergesi | tek gösterge: **lupa asılı fiyat etiketi** (değer büyüdükçe etiket ve halka büyür, rengi değişir). İkinci kopya yok (kural: aynı çarpan iki kez gösterilmez) | yönetmen |
| Düşük semboller | 10 J Q K A, "bling kolye harfi" (altın kenar + emaye) | yönetmen |
| Yüksek semboller | 4 adet: para tomarı, cam göz, altın diş, pırlanta yüzük. Altın saat alınmadı (Undertaker'da cep saati, Gearwhisker'da saat atölyesi vardı; altın diş ile aynı ton olurdu) | yönetmen |
| Bonus kuralları | I.O.U. Spins (ödenmeyen ekspertizler borç defterine yazılır) · Tag Sale (yapışkan fiyat etiketleri) · gizli Paid in Full (defter hiç sıfırlanmaz, dev mercek) · tek spin Final Offer (mercek 1–3. makaraları kaplar) | yönetmen (sayılar: matematik ajanı, aşağıda) |
| Hücre seçimi | sonuçtan bağımsız; **mercek 1–3. makaraların 12 hücresinden birine, eşit olasılıkla** iner (kurallar ekranına yazılır) | karar: matematik ajanı (ölçüm: 20 hücre eşitken mercekten kazanç geçen spin %19,2, 12 hücrede %27,7; her 3+ hat 1–3. makaradan geçtiği için 4–5. makaradaki mercek çoğu spinde boşa gider) |
| Hat sayısı ve hatlar | **40 hat**; her adım en çok bir satır oynar, her hücreden tam 10 hat geçer, 26 farklı üçlü başlangıcın hepsi kullanılır (`engine.js` `LINES`) | karar: matematik ajanı (ölçüm: ilk 20 hatla isabet %59,2 ve mercekten kazanç %22,9; 40 hatla %65,7 ve %27,7) |
| Ödeme tablosu | düz ve düşük: 3'lü 0,08–0,60×, 5'li 0,40–5× (§5) | karar: matematik ajanı (ölçüm: taslak tablo + ×7 ortalamalı ekspertizle bonussuz spinin std. sapması ~7; düz tabloyla 5,2 ve çizgi kazançlarının RTP payı %44) |
| WILD | 2–5. makara; "WILD beşlisi" ödemesi kaldırıldı | karar: matematik ajanı (gerekçe: 1. makarada WILD yok, saf WILD hattı oluşamaz) |
| Ekspertiz tablosu (ana oyun) | ×2 %68 · ×3 %17 · ×5 %8,5 · ×10 %4,2 · ×25 %1,4 · ×50 %0,5 · ×100 %0,25 · ×250 %0,11 · ×500 %0,04 | karar: matematik ajanı (ölçüm: taslak tablo ×250+ etiketini 200 spinde 1 gösteriyordu ama bonussuz spinin std. sapmasını 7'ye çıkarıyordu; seçilen tabloda ×250+ 687 spinde 1, ×100+ 256'da 1, ×25+ 44'te 1) |
| Tag Sale: toplam mı çarpım mı | **toplam** | karar: matematik ajanı (ölçüm: aynı tablolarla çarpım → ortalama 936×, 27 alımda 1 maks. kazanç, P(≥5.000×) sınırı aşılır; toplam → ortalama 144,6×, maks. kazanç 154.428 alımda 1) |
| Final Offer kuralı | 2. **ve** 3. makara tam WILD, mercek 1–3. makaraları kaplar, değer ×5–×500; 40 hattın hepsi kazanır | karar: matematik ajanı (ölçüm: yalnız 2. makara WILD iken alımların %6,76'sı hiç ödemedi; iki makarayla %0, en düşük alım 16×) |
| Bonus boyları | I.O.U. Spins 10 spin · Tag Sale 10 spin, 3 etiketle başlar · Paid in Full 10 spin, defter ×5'ten başlar · bedava spinde 3+ fiş = +4 spin (en çok 30) | karar: matematik ajanı (ölçüm: I.O.U. 8 spinde dağılım daha saçık, CV 1,11–1,41; 10 spinde 1,08 ve bonusların %0,4'ünde defter hiç ödenmiyor) |
| Fiyatlar | Extra Tickets 2× · Final Offer 100× · I.O.U. Spins **50×** · Tag Sale **150×** · Mystery Ticket **200×** (taslak 2 / 150 / 100 / 250 / 330) | karar: matematik ajanı (gerekçe: düşük volatilite için küçük ve sık bonus; ölçüm: I.O.U. 311 spinde 1, ortalama 47,9×; her mod %96,69) |
| Mystery payları | I.O.U. Spins **%48** · Tag Sale **%34** · Paid in Full **%18** (boş yok; yayın ağırlıklarında birebir) | karar: matematik ajanı (ölçüm: bu paylarla doğal RTP %96,63; P(≥5.000×) %0,42 < %1) |
| Bonus sıklıkları (ana oyun) | 3 fiş 311 spinde 1 · 4 fiş 5.999'da 1 · 5 fiş 130.159'da 1 (Extra Tickets: 49 / 968 / 21.131) | karar: matematik ajanı (ölçüm: RTP payları %15,6 / %2,4 / %0,5; bonussuz spinler %78,2) |
| Büyük kazanç eşikleri | ≥ 20× BIG DEAL · ≥ 50× HUGE DEAL · ≥ 150× DAYLIGHT ROBBERY (taslak korundu) | karar: matematik ajanı (ölçüm: ana oyunda 200 / 565 / 3.384 spinde 1) |
| Volatilite sonucu | ana oyun isabet %65,8; std. sapma 7,70 bahis; 100 bahisle 1.000 spinde iflas %66,7 (medyan iflas 591. spin) | ölçüm: matematik ajanı (karşılaştırma: Ishtar's Gate 9,98 / %76,7 / 359. spin). Dürüst not: bu "çok düşük" değil, **orta-düşük** volatilite; 5.000× tavanı + üç bonus + görünen ×250–×500 ile daha aşağısı ölçülmedi |
| Bonusa giriş geçişi | tam ekran **kepenk** iner, başlık kartı kepengin üstünde | yönetmen |
| K2 karesi | iki üretimden **v1** seçildi (v2'de maskotta üçüncü el); 0,285 $ | yönetmen |
| K2'de "×25" etiketi | stil karesinde mekanik göstergesi olarak tek bir "x25" etiketi var (yazı kuralının bilinçli istisnası: gösterge görünmeden fikir okunmuyor) | yönetmen |

## 2. Ad ve tek cümlelik fikir

**Eye Owe You** — tek gözlü dev rehinci vitrinin arkasından bakar, her spinde lupuyla tek bir hücreye fiyat biçer; o hücreden
geçen kazanç biçilen çarpanla ödenir.

Kelime oyunu: "I owe you" (I.O.U., borç senedi; rehin fişi) + "eye" (tek göz). Bonusun kuralı da addan gelir: devin ödemediği
ekspertizler "borç" olarak birikir.

Dizin kontrolü (`orkestra/stake-adlar.txt`, 9.173 canlı oyun, `grep -i -E`, 25 Kasım 2026):

```
== eye owe            → (eşleşme yok)
== \bowe              → (eşleşme yok)
== owe you            → (eşleşme yok)
== i\.o\.u|\biou\b|i o u → (eşleşme yok)
== \beye \w+ you      → (eşleşme yok)
== loupe | loophole | cyclop | apprais | monocle | one.eye → (eşleşme yok)
== pawn
PAWNED | pawned | Dirty Lemon
Vinnys Pawn | vinnys-pawn | cnbs
Pawn Ticket 77 | pawn-ticket-77 | Maktub
Hells Pawnshop | hells-pawnshop | Golos Games
Midnight Pawn | midnight-pawn | Bow21 Studios
== eye o
Eye of Osiris | Eye of Anubis | Eye of Egypt | Eye of the Viking
== eye (31 satır; en yakınlar)
Devil Eye | Four Eyes | Dragon Eyes | EYES WILD SHUT | The Seventh Eye | Smoothies Eye | Eyes Live | Deadeye
```

- Aynı ya da yakın ad yok. "Eye …" ile başlayanların hepsi "Eye of X" kalıbı; bizim ad üç kelimelik bir deyim.
- **Adda "Pawn" bilinçli olarak yok**: dizinde 5 rehinci adlı oyun var (tema riski §9). Yasak kalıp yok ("Gates of", "Bonanza",
  "Megaways", "Xways", "&"). Kesme işareti ve "&" yok (Studio kaçış sorunu çıkmaz). Slug önerisi `eye-owe-you`.
- Tekrar yasağı (`OYUNLAR.md`): Buns'ın son 5 teması fırın, derin deniz, oyuncak/saat atölyesi, antik Babil, Viking salonu;
  son 3 mekaniği HYÖ-T, Yol, Tut-ve-Kazan. Bu oyun rehinci + sabit hat. En yakın oyunumuz Achoo Dragon (AW, 5×4, 20 hat,
  çarpan merdiveni): fark, çarpan burada **konuma bağlı** (tek hücre) ve her spinde yeniden biçilir; gösterge birikmez.
  Maskot türü + ortam (tek gözlü dev + rehinci) daha önce yok.

## 3. Ekran kompozisyonu

Ölçüler ekranın yüzdesi (x genişlik, y yükseklik). `GORSEL-KURALLAR.md` v0 ile karşılaştırma tablonun altında.

### 16:9 (1280×720)
| Öğe | x | y | Not |
|---|---|---|---|
| Tahta çerçevesi (dış) | %26,0–%74,0 (g %48,0) | %16,0–%84,0 (y %68,0) | merkez x %50; top metal + pirinç köşe, perçin |
| Hücre alanı (5×4, hücre 114 px) | %27,7–%72,3 | %18,9–%82,2 | zemin düz #16112A; yalnızca 4 ince pirinç demir |
| Çerçeve bantları | yan 22 px (%1,7) | üst 21 px, alt 13 px | üst bant kalın: burun ve parmaklar yalnızca banda biner |
| Maskot baş dilimi | %35–%65 (g %30) | %0–%17,5 (üstten kırpık) | göz merkezi (x %50, y %9); göz ~%10 g × %12,5 y; kaş %0–%4 |
| Maskot burnu | %47–%53 | %14–%18,9 | üst bandın önünde, hücreye girmez |
| Omuzlar | sol %19–%36 · sağ %64–%81 | %3–%17 | tahtanın üst köşelerinin arkasından yükselir |
| Sol el (4 parmak) | %28–%36,5 | %13–%19 | üst rayı kavrar; boşta tıkırdatır |
| Sağ el + lup | el %73–%79; çubuk hücre alanına uzanır | satır merkezleri y %26,8 / %42,6 / %58,5 / %74,3 | el çerçevenin sağ kenarında dikey kayar; mercek dış çapı 132 px (hücre × 1,16) |
| Fiyat etiketi (çarpan) | merceğin sağ alt kenarı | — | 64×44 px (×2–×5) → 96×66 px (×250–×500) |
| Logo | %3–%20 (g %17) | %4–%27 | zincirle asılı tabela, üstünde üç altın top; tahta köşesine binmez |
| Sol sahne: yazar kasa + fiş mili | %3–%23 | %40–%84 | bonusta I.O.U. sayacı fiş milinin tabanında (%6–%20, %70–%80) |
| Sağ sahne: çelik kasa, neon, lamba | %79–%97 | %4–%84 | neon üç top %82–%95 × %6–%24 (harfsiz) |
| Bar bölgesi (kit) | bar %19–%81 | %87–%100 | bar tahtanın alt kenarına hafifçe biner; altında **tezgâhın ön yüzü** (tahta kaplama, pirinç ayak rayı) kenara kadar sürer |

`GORSEL-KURALLAR.md` karşılaştırması: tahta genişliği %48 (kural %43–48: uyuyor), merkez %50, alt kenar %84 (uyuyor),
çerçeve ≤ %4 (uyuyor), logo %17 (uyuyor), bar bölgesi alt %13 (uyuyor), tahta zemini koyu düz ve karosuz (uyuyor).
**Sapma (karar: yönetmen):** tahta yüksekliği %68 (kural %72–80), üst kenar %16 (kural %5–12). Gerekçe: üstteki %16 devin
gözüdür ve tahtayla tek kütle okunur (tahta + baş = ekranın %84'ü); 4 satır olduğu için hücre 114 px ile referansın 5 satırlı
hücresinden (100–105 px) büyük. Sahip itiraz ederse seçenek: hücre 118 px, üst kenar %14, baş dilimi %0–%15.

### Dikey 9:16 (720×1280)
| Öğe | x | y | Not |
|---|---|---|---|
| Tahta çerçevesi (dış) | %2,5–%97,5 | %27,5–%72,5 | hücre 132 px |
| Hücre alanı | %4,2–%95,8 | %29,7–%70,9 | |
| Maskot baş dilimi | %14–%86 (g %72) | %11–%28,5 | göz merkezi (x %50, y %19,5), göz çapı ~%27 g; burada baş kırpılmaz, kaş ve kulaklar tam |
| Sol el parmakları | %6–%24 | %25,5–%30 | |
| Sağ el + lup | el %92–%100 (yarısı ekran dışı) | satıra göre | mercek 153 px; el yarım görünür (risk §9) |
| Logo | %27–%73 | %1,5–%10,5 | iki satır ("EYE OWE" / "YOU") ya da tek tabela |
| I.O.U. sayacı / bonus spin sayacı | %5–%45 / %55–%95 | %73,5–%80 | tahtanın hemen altı |
| Bar bölgesi | tam genişlik | %87–%100 (kit dikeyde daha yüksekse %80'e kadar) | tezgâh önü %72,5'ten ekran altına kadar boyalı |
| Arka plan | — | %0–%27,5 duvar + neon; %72,5–%100 tezgâh | yazar kasa ve çelik kasa dikeyde yok (yer yok) |

## 4. Semboller

Her biri tek nesne; hücrenin ~%90'ı; 60 px'te siluet + ana renk ile ayrılır. Hepsi aynı çizgi kalınlığı (114 px'te 4–5 px kontur),
tek sert gölge + tek sert parlama. Sembol içinde sahne, küçük süs yığını yok.

| id | Nesne | Ana renk | Siluet | Kademe |
|---|---|---|---|---|
| L1 | **10** bling kolye rakamı | camgöbeği-yeşil #16C2B0 | iki parça (1 + 0), üstte halka | düşük |
| L2 | **J** bling kolye harfi | sıcak pembe #FF4FA3 | kanca | düşük |
| L3 | **Q** bling kolye harfi | mor #9B5CFF | kuyruklu halka (deliği göz gibi) | düşük |
| L4 | **K** bling kolye harfi | kraliyet mavisi #2F7BFF | dik gövde + iki kol | düşük |
| L5 | **A** bling kolye harfi | kiraz kırmızısı #F0353F | üçgen | düşük |
| H4 | para tomarı (kırmızı lastikli) | banknot yeşili #46B83D | dik silindir, kıvrık köşe | yüksek |
| H3 | cam göz (kehribar irisli) | krem beyaz #FFF4DC (iris #E8891C) | tam küre | yüksek |
| H2 | altın diş (azı dişi, iki kök) | altın #FFC21A | diş: üstü geniş, altı çatallı | yüksek |
| H1 | pırlanta yüzük | buz mavisi #7FE9FF (kısa altın halka) | üstte dev kesme taş, altta halka | en yüksek |
| W | **WILD** neon tabela (mat siyah levha, altında üç altın top) | neon limon yeşili #C8FF2E / siyah #15131C | yatay yuvarlak köşeli levha + 3 top | WILD |
| S | **BONUS** rehin fişi (delikli koçan, arkasında kısa ışınlar) | turuncu #FF7A1A | zikzak kenarlı dikdörtgen + ışın | SCATTER |
| X1 | fiyat etiketi (çarpan; sembol değil, hücre üstü kaplama) | kademe rengi: krem → sarı → turuncu → kırmızı → siyah-altın | köşesi kesik etiket + ip | özel |
| X2 | I.O.U. pusulası (bonus sayacına uçan fiş) | soluk sarı kâğıt #FFE98A | yırtık kenarlı küçük kâğıt | özel |

Ton çakışması denetimi: düşükler camgöbeği / pembe / mor / mavi / kırmızı; yüksekler yeşil / krem / altın / buz mavisi; WILD
limon-siyah; BONUS turuncu. En yakın çift: L1 camgöbeği ile H1 buz mavisi (biri emaye rakam, diğeri beyaza yakın kesme taş;
K2'de 60 px kontrolü yapılacak, karışırsa L1 koyu zümrüde çekilir).

## 5. Kurallar (ölçülmüş; 26 Kasım 2026, matematik ajanı)

Kaynak: `engine.js` (tek kural kaynağı), sayılar `math/report.json` (tam üretim, 1.257.797 kitap) ve `math/validation.json`.
Olay sözleşmesi `math/EVENTS.md`, örnek tur kimlikleri `math/ornek-turlar.json`.

**Izgara ve ödeme.** 5 makara × 4 satır, 40 sabit hat, soldan sağa, 1. makaradan başlayan 3+ aynı sembol. Bahis = toplam (1×). Hat
kazancı toplam bahsin katı. Her hücreden tam 10 hat geçer. Ana oyunda **isabet %65,8** (1,52 spinde 1); 1× ve üstü kazanç 4,75 spinde 1.

Ödeme tablosu (× toplam bahis; 3 / 4 / 5):
10 ve J 0,08 / 0,15 / 0,40 · Q 0,10 / 0,20 / 0,50 · K 0,12 / 0,25 / 0,60 · A 0,15 / 0,30 / 0,80 · para tomarı 0,25 / 0,50 / 1,20 ·
cam göz 0,30 / 0,60 / 1,60 · altın diş 0,40 / 0,80 / 2,50 · pırlanta yüzük 0,60 / 1,20 / 5.

**Özel semboller.**
- WILD: bütün ödeyen sembollerin yerine geçer; 2–5. makaralar. Kendi ödemesi yok (1. makarada WILD olmadığı için saf WILD hattı oluşmaz).
- BONUS (scatter): bütün makaralarda, makara başına en çok 1, konumdan bağımsız sayılır. 3 → I.O.U. Spins, 4 → Tag Sale,
  5 → Paid in Full (gizli). Ana oyunda 311 / 5.999 / 130.159 spinde 1.

**Çekirdek mekanik: Ekspertiz (her spin, her mod).**
1. Spin başlarken, makaralar durmadan **önce** göz 1–3. makaraların 12 hücresinden birini seçer (hepsi eşit olasılıklı); lup o hücreye
   kayar ve etiket bir çarpan gösterir.
2. Makaralar durur. Kazanan bir hattın kazanan konumlarından biri mercekli hücreyse o hattın kazancı × çarpan. Mercekten geçmeyen
   hatlar ×1 öder. Birden çok hat mercekten geçerse hepsi çarpılır. WILD mercekli hücreye düşerse ondan geçen bütün hatlar çarpılır.
3. Hücre ve değer sonuçtan **bağımsız** çekilir (kazanan ve kaybeden spinde aynı dağılım; `verify.js` yayın dosyalarında ölçer).
   Kazanç yoksa ya da kazanç mercekten geçmiyorsa çarpan bir şey ödemez; ana oyunda bir sonraki spine taşınmaz.

Ekspertiz tablosu, ana oyun (%): ×2 68 · ×3 17 · ×5 8,5 · ×10 4,2 · ×25 1,4 · ×50 0,5 · ×100 0,25 · ×250 0,11 · ×500 0,04.
Ölçüm (ana oyun, bonussuz spinler): spinlerin **%27,7**'sinde mercekten bir kazanç geçer. ×25+ etiketi 43,5 spinde 1, ×100+ 256 spinde 1,
**×250–×500 687 spinde 1 ekranda görülür** ve 2.290 spinde 1 öder (bonus spinleri dahil tur başına 662'de 1 görünür).

**"Küçük taban × büyük çarpan".** Hat ödemeleri bilerek küçük (0,08–5×). Ana oyunda kazançların RTP'sinin %50,5'i çarpandan gelir;
**100× ve üstü kazançlarda bu pay %95,7** (`report.json` `multiplierShare`). 100×+ kazanç 1.680 spinde 1. Sunum: önce hattın taban tutarı
yazılır, sonra etiket lupun ipinden kopup tutara çarpar ve tutar yeniden sayılır (tek çarpan animasyonu).

**Maks. kazanç 5.000×** (tavan; tur kesilir). Yalnızca doğal turlarla: ana oyunda **3.378.554 spinde 1** (yayın tablosunda 702 doğal tur;
çoğu Paid in Full, kalanı I.O.U. / Tag Sale kuyruğu ve mercekten geçen çoklu hatlar). Tek hatla en çok yüzük beşlisi 5× × ×500 = 2.500×;
tavana birden çok hat ya da bonus defteri/etiketleriyle ulaşılır. Kurgulanmış tur yok.

**Modlar ve fiyatlar (BunsGame düzeni, menü sırası; hepsi ölçülmüş, her modda RTP %96,69).**

| # | Mod | Fiyat | Tür | Ne yapar | İsabet | Maks. kazanç sıklığı |
|---|---|---:|---|---|---:|---:|
| 1 | base | 1× | — | normal spin | %65,8 | 3.378.554'te 1 |
| 2 | **Extra Tickets** (ante) | 2× | aç/kapa, kalıcı | BONUS fişi daha sık: I.O.U. Spins 49 spinde 1 (ana oyunda 311), Tag Sale 968'de 1, Paid in Full 21.131'de 1 | %65,9 | 861.474'te 1 |
| 3 | **Final Offer** (tek spinlik) | 100× | aç/kapa, kalıcı | tek spin; 2. ve 3. makara tam WILD, mercek 1–3. makaraları kaplar → 40 hattın hepsi kazanır ve hepsi etiketle çarpılır. Etiket (%): ×5 47,2 · ×10 35 · ×25 12,95 · ×50 3,5 · ×100 0,98 · ×250 0,28 · ×500 0,09. **Hiç ödemeyen alım %0**; en düşük 16×, medyan 53,2×, %90'lık 189,5×; alımların %23,2'si 100×+ | %100 | 6.094'te 1 |
| 4 | **I.O.U. Spins** (3 BONUS) | 50× | alım | 10 bedava spin (aşağıda); ortalama 47,9×, medyan 36,0× | %100 | 1.029.638'de 1 |
| 5 | **Tag Sale** (4 BONUS) | 150× | alım | 10 bedava spin (aşağıda); ortalama 144,7×, medyan 114,3× | %100 | 154.428'de 1 |
| 6 | **Mystery Ticket** | 200× | aç/kapa, kalıcı | I.O.U. Spins **%48** / Tag Sale **%34** / Paid in Full **%18**, **boş yok**. Paylar kartta ve kurallarda yazılır, yayın ağırlıklarında birebir. İlk iki fiş 1. ve 2. makaraya düşer, kalan 1–3 fiş 3–5. makaralarda | %100 | 237'de 1 (%0,42) |
| — | **Paid in Full** (5 BONUS) | satılmaz | gizli | yalnızca doğal 5 BONUS ya da Mystery; menüde kart yok; ortalama 671×, medyan 314×, %2,3'ü maks. kazanç | | |

Aç/kapa modlar ilk onaydan sonra kapatılana kadar açık; "Geç" bonusu oynatmadan toplam ekranına gider; slam stop var.
Satın alınan bonusta ve Mystery'de önce fişlerin düştüğü açılış spini oynanır (mercek ana oyun kuralıyla çalışır, kazancı tura dahildir).

**Üç bonus (kural olarak farklı).** Bonus makaralarında WILD daha sıktır. Her bonusta bedava spinde 3+ BONUS = +4 spin (en çok 30 spin).
- **I.O.U. Spins (3 BONUS, 10 spin).** Mercek tek hücre. Mercekten kazanç geçmeyen her spinde o spinin ekspertiz değeri **borç
  defterine eklenir** (fiş miline saplanır, sayaç artar). Mercekten kazanç geçen ilk spinde o hatlar × (o spinin değeri + defterdeki
  toplam) ödenir, sonra defter sıfırlanır. Bonus biterken defterde kalan borç ödenmez (kurallarda açık yazılır).
  Etiket (%): ×2 18 · ×3 32 · ×5 27 · ×10 16 · ×25 4,8 · ×50 1,5 · ×100 0,5 · ×250 0,12 · ×500 0,04.
  Ölçüm: ortalama 47,9×, alt %10'luk 17,3×, medyan 36,0×, üst %10'luk 85×; bonusların %1,7'si 10×'in altında; bonus başına ortalama 4,4
  kez defter ödenir, %0,4'ünde hiç ödenmez; bonus sonunda ortalama ×9,5 borç ödenmeden kalır.
- **Tag Sale (4 BONUS, 10 spin).** Mercek tek hücre; her spinde o hücreye değeriyle bir **fiyat etiketi** yapışır ve bonus sonuna
  kadar kalır. Etiketli hücreye yeniden mercek gelirse değerler toplanır. Bir hat kazancı, kazanan konumlarındaki bütün etiketlerin
  **toplamıyla** çarpılır (etiket yoksa ×1). Konuma bağlı, tahtada birikir; defter yok. **3 etiketle başlar** (1–3. makarada ayrı hücreler).
  Etiket (%): ×2 23 · ×3 33 · ×5 26 · ×10 13 · ×25 3,8 · ×50 1,0 · ×100 0,3 · ×250 0,08 · ×500 0,02.
  Ölçüm: ortalama 144,7×, alt %10'luk 55×, medyan 114×, üst %10'luk 254×; %0,24'ü 20×'in altında.
- **Paid in Full (5 BONUS, gizli, 10 spin).** Dev rehinci borcunu kapatır: mercek 2×2 (dört hücre, 1–3. makara) olur ve her spinin
  değeri, ödesin ödemesin, **hiç sıfırlanmayan** deftere eklenir; mercekten geçen her kazanç × defterin tamamı. Defter ×5'ten başlar.
  Makaralarda yüksek semboller ve WILD en sık. Etiket (%): ×2 31,8 · ×3 29,8 · ×5 19,9 · ×10 11,9 · ×25 4,0 · ×50 0,8 · ×100 0,3 ·
  ×250 0,2 · **×500 1,3** (deftere düşen ×500 bu bonusun büyük anıdır).
  Ölçüm: ortalama 671×, alt %10'luk 137×, medyan 314×, üst %10'luk 1.567×; %13,8'i 1.000×+, %2,3'ü maks. kazanç.

**Volatilite (ölçülen).** Ana oyunda RTP payları: bonussuz spinler %78,2 (hat ödemeleri %44,0 + çarpan %34,2), I.O.U. Spins %15,6,
Tag Sale %2,4, Paid in Full %0,5. Tur başına std. sapma 7,70 bahis. 100 bahislik bakiyeyle 1.000 spinlik 20.000 oturum (yayın
tablosundan, RGS'in çektiği gibi): medyan bakiye 100 / 250 / 500 / 1.000. spinde **77 / 63 / 28 / 0**; iflas oranı %0 / %7,5 / %43,6 /
**%66,7**; medyan iflas 591. spin. 200 bahisle: medyan 177 / 165 / 148 / 112, 1.000 spinde iflas %27,8. Karşılaştırma (Ishtar's Gate,
100 bahis): std. sapma 9,98, 1.000 spinde iflas %76,7, medyan iflas 359. spin. **Dürüst okuma:** oyun stüdyonun önceki düşük volatilite
oyunundan sakin ama "çok düşük" değil; orta-düşük.

**Dürüstlük notları.**
- Yapay "az kaldı" yok. Ekspertiz değeri ve hücresi sonuca bakmadan çekilir; ×500'ün kaybeden spinde görünmesi doğal olasılığıdır.
  `verify.js` yayın dosyalarında ×25+ etiketinin kazanan ve kaybeden spinlerde aynı sıklıkta, merceğin de üç makarada eşit geldiğini ölçer.
- Gerilim yalnızca **görünen** duruma bağlı: (a) 2 BONUS inmiş ve durmamış makara varsa, (b) mercekli hücrenin makarası durmamış
  ve o hücreden geçen bir hat duran makaralarda hâlâ canlıysa. Durmamış makarada ne olduğuna bakılmaz.
- Mystery payları kartta yazan = yayın ağırlığı (%48 / %34 / %18). I.O.U. defterinde kalan borcun ödenmediği kurallarda yazılır.
- Tutarlar: kazanç en çok 4, bakiye/bahis/fiyat en çok 2 ondalık; kuruş altı tam gösterilir (en küçük hat 0,08×: 0,10 bahiste 0,008).
- "Garanti kazanç" dili yok; tanıtım dili "%96,69 RTP, her tur yeniden oynatılabilir". Oyuncu uzun vadede çevirdiğinin ortalama
  %3,31'ini kaybeder.

## 6. Animasyon senaryosu

Yöntem: bütün semboller ve maskot **kesme parça** (katı sprite'lar; ağ bükme yok), hareket anahtar karelerle kodda (PixiJS).
Ortak kısıt: sembolde **döndürme ve sarkaç yok**; hareket = dikey zıplama, ezilme/uzama (alt kenara sabit), ölçek, parça
kayması, parlama. Yana kaçış ≤ hücrenin %5'i (114 px'te ≤ 5 px), her karede ofset sıfırdan kurulur (birikme yok).
Süreler normal hız; turboda × 0,5, süper turboda iniş/kazanç oyunu 120 ms'ye kırpılır.

### 6a. Semboller (iniş · boşta · kazanç)

| Sembol | Parçalar | İniş | Boşta | Kazanç |
|---|---|---|---|---|
| **10** | "1", "0", üst halka, parlama bandı | 180 ms: gövde dikey ezilir 0,92 → 1,04 → 1 (alt kenar sabit); halka 3 px zıplayıp 120 ms sonra oturur | 4–7 sn'de bir sert kenarlı parlama bandı rakamın içinden geçer (350 ms, maskeli; hücreler faz farklı) | 700 ms ×2: "1" 7 px zıplar, inerken "0" zıplar (tahterevalli, yalnız y); "0"ın deliğinden 4 kıvılcım yukarı fışkırır |
| **J** | gövde, kanca ucundaki taş, halka, damla | aynı ezilme; kancadaki taş 2 px geç oturur | parlama bandı; taş 5 sn'de bir kırpışır (ölçek 1 → 1,3 → 1, 160 ms) | 800 ms: gövde alttan uzar (ölçekY 1 → 1,12 → 1), taştan bir pırıltı damlası düşer, hücre tabanında iki kez seker |
| **Q** | gövde, kuyruk taşı, delik içi **göz kapağı** ve iris, halka | ezilme; delikteki göz 1 kez kırpar | delikteki iris lupu izler (≤ 3 px), 6–9 sn'de bir kırpar | 900 ms: göz kapağı iki kez hızlı kırpar, iris büyür (1 → 1,5), gövde 6 px zıplar, kuyruk taşı parlar |
| **K** | dik gövde, üst kol, alt kol (kökleri gövdenin altında), uç yıldızı | ezilme; kollar 1 → 1,06 → 1 | parlama bandı | 700 ms: üst kol kökünden uzar (ölçek 1 → 1,18, "yumruk"), uçta sert yıldız patlar; sonra alt kol; gövde sabit |
| **A** | gövde, çapraz çubuk (ayrı altın külçe), üçgen delik parıltısı, halka | ezilme | parlama bandı; çubuk 5 sn'de bir 1 px inip çıkar | 800 ms: A 9 px zıplar, yere ezilerek iner (0,9), delikten yukarı tek büyük elmas pırıltısı çıkar |
| **Para tomarı** | silindir gövde, kırmızı lastik, kıvrık üst banknot, 3 uçan banknot | ezilme 0,9; üst banknot bir kez açılıp kapanır (ölçekY) | üst banknotun kenarı hafif çırpınır (ölçekY 1 ↔ 0,9, 2,4 sn); lastikte parlama | 950 ms: lastik gerilip kopar (ölçekX 1 → 1,2, yukarı fırlar), tomar şişer (1,12), 3 banknot yukarı süzülüp (her biri ölçekX çevirmeli) hücre içinde geri iner, yeni lastik oturur |
| **Cam göz** | küre, iris + göz bebeği, cam parlaması, kılcal damar katmanı | iki küçük sekme (8 px, 3 px); iris sarsılıp ortalanır | **iris lupu izler** (≤ 8 px), 4–6 sn'de göz bebeği büyür/küçülür | 900 ms: göz bebeği 1 → 1,6 açılır, küre iki kez zıplar, damarlar bir an belirir, parlama yıldıza döner |
| **Altın diş** | diş gövdesi, 4 köşeli parıltı, 2 çınlama halkası | "tak": 6 px ve 2 px iki sekme | köşedeki parıltı 3,5 sn'de bir açılıp kapanır (0 → 1 → 0, 400 ms) | 850 ms: diş 11 px zıplar, parıltı hücrenin %60'ına büyür (sert 8 köşeli), 2 konturlu halka genişleyip söner |
| **Pırlanta yüzük** | halka, taş, yüzey parlaması (3 kare), 2 dörtgen pırıltı, 6 ışık dikeni | halka ezilir; taş 5 px zıplayıp 90 ms geç oturur | yüzey parlaması 3 kare arasında çapraz geçer (2,8 sn); rastgele köşede pırıltı | 1.000 ms: taş halkadan 14 px yükselir, 1,25 büyür, 6 sert ışık dikeni açılır; halka uzar (ölçekY 1,08); taş ezilerek geri oturur |
| **WILD** | siyah levha, W-I-L-D tüpleri (yanık/sönük çift), 3 top, kıvılcım | levha düşer ve seker; harfler sırayla yanar (60 ms arayla) | 3–6 sn'de bir rastgele bir harf 80 ms söner (bozuk neon); toplar farklı fazda 2 px inip çıkar | 900 ms: harfler W→D koşu ışığı ×3, levha 1,08 nabız, toplar sırayla 8 px zıplar, köşelerde kıvılcım |
| **BONUS** | fiş gövdesi, koçan (delikli çizgiden ayrı), "BONUS" damgası, arka ışınlar (6 parça), zımba delikleri | çarparak iner: damga 1,6 → 1 + mürekkep halkası; ışınlar arkadan açılır | ışınlar sırayla uzayıp kısalır (ölçekY, dönme yok); koçan 2 px inip çıkar | tetikleme 1.100 ms: zımba fişi deler (2 delik, konfeti pulları), koçan delik çizgisinden aşağı düşer ve söner, fiş 1,2 büyür, ışınlar hücre dışına uzar |
| **Fiyat etiketi** | etiket gövdesi (5 kademe rengi), ip, boyalı rakamlar | lupun ipine "şak" diye takılır (ezilme 0,85 → 1) | 2 px dikey salınım | çarpmada ip kopar, etiket ölçekX ile kart gibi döner, tutara uçar (bkz. 6b-6) |
| **I.O.U. pusulası** | kâğıt, rakamlar | mercekten çıkar | — | fiş miline yay çizerek uçar (450 ms), saplanınca ezilir; yığın 1 fiş yükselir |

### 6b. Durum geçişleri

1. **Spin başı (0–300 ms).** Lup yeni hücreye kayar (220 ms, yavaşlayarak; çubuk bölmeleri iç içe uzar/kısalır, el sağ kenarda
   dikey kayar). Etiket ölçekX 1 → 0 → 1 ile yeni değere döner (140 ms), kademe rengi ve boyu değişir. Göz bebeği hedef hücreye
   atlar. Makaralar 30 ms arayla, önce 6 px yukarı çekilip sonra akar (semboller dikey 1,15 uzar).
2. **Makara duruşu.** Soldan sağa 130 ms arayla; 10 px taşıp 90 ms'de oturur; her sembol kendi inişini oynar; alt rayda mürekkep
   toz pufu. Mercekli makara durunca mercek halkası "odak" parlaması verir.
3. **Scatter inişi ve beklenti.** Her BONUS çarparak iner (ses perdesi 1., 2., 3. inişte yükselir). 2 BONUS görünür ve duracak
   makara kaldıysa: kalan makaralar yavaşlar (duruş arası 130 → 700 ms), diğer semboller %55'e kararır, sıradaki makaranın
   pirinç demirleri yanıp söner, devin göz bebeği fiş biçimine döner. Yalnızca görünen duruma bağlı.
4. **Mercek beklentisi.** Değer ≥ ×10 ve mercekli hücrenin makarası durmamışken o hücreden geçen bir hat duran makaralarda
   canlıysa: mercek halkası nabız atar, o makara 250 ms geç durur, dev nefesini tutar (6c durum 3).
5. **Kazanç izi.** Kazanan hat soldan sağa mürekkep fırça darbesiyle çizilir (200 ms); kazanan semboller kazanç oyununu oynar,
   diğerleri %60'a kararır; hattın sonunda tutar etiketi belirir. ≤ 3 hat birlikte, fazlası 250 ms arayla.
6. **Çarpanın tutara uçuşu (tek çarpan animasyonu).** Mercekten geçen hatların taban toplamı yazılır → mercek parlar → etiketin
   ipi kopar, etiket 1 → 1,8 büyüyüp yay çizerek tutara uçar (350 ms) → damga gibi çarpar, mürekkep sıçraması → tutar
   taban × N'e sayarak yükselir (boyalı rakamlar, 400–900 ms, kademeye göre) → kademeye göre sert yıldız patlaması.
   Dev "ödeme acısı" tepkisi verir. Lupta bir sonraki spine kadar boş ip kalır.
7. **Bonusa giriş (tam ekran).** Fişler delinir (kazanç oyunu) → dev kordonu çeker → **kepenk** bütün ekranın üstüne iner
   (420 ms, altta sekme, asma kilit "klik") → kepengin üstünde başlık kartı: bonus adı (boyalı), tek cümle kural, spin sayısı,
   bonusa özel resim, "PRESS TO CONTINUE" → dokununca kepenk yukarı sarılır (500 ms), bonus sahnesi açılır.
8. **Bonus sahne değişimi.** I.O.U. Spins: ışıklar söner, gece moru + pembe neon baskın, kepenk yarı inik, fiş mili ve sayaç
   solda büyür. Tag Sale: sıcak sarı ışık, tavanda üçgen bayrak dizisi (harfsiz), tahtada etiketler birikir. Paid in Full: çelik
   kasanın kapısı ardına kadar açılır, sahneyi altın-kırmızı ışık basar, devin gözü kanlı, mercek 2×2 olur, defter tabelası
   logonun yerine iner.
9. **Büyük kazanç kademeleri** (eşikler ölçüldü, §1: ≥ 20× BIG DEAL · ≥ 50× HUGE DEAL · ≥ 150× DAYLIGHT ROBBERY). Yazar kasanın
   çekmecesi fırlar, katmanlı banknot yağmuru (her banknot ölçekX çevirmeli), boyalı başlık mürekkep sıçramasıyla çarpar, tutar
   fiş kâğıdında sayar; kademe atlarken renk ve 4 px sarsıntı; dokununca sayım biter. Dev: 6c durum 8.
10. **Toplam ekranı.** Yazar kasadan tam ekran **fiş** çıkar ve yukarı kayar: bonus adı, toplam (boyalı rakam, sayarak), altında
    yırtık kenar; dev gözünü siler; "PRESS TO CONTINUE".
11. **Bonustan çıkış.** Kepenk iner-kalkar (toplam 700 ms), sahne gece dükkânına döner, fiş milindeki pusulalar vantilatör
    rüzgârıyla uçup gider, etiketler tahtadan sökülür.
12. **Alım / Mystery.** Satın alınan bonusta önce doğru sayıda BONUS'un düştüğü spin oynanır. Mystery: fişler ters (boş yüz)
    iner, sırayla çevrilir (ölçekX), 3/4/5 sayısı kadar damga basılır; 5. damgada kepenk altın renkli iner.

### 6c. Maskot: tepki durumları ve parça listesi

Parçalar (hepsi katı sprite; eklem yok, bindirme var):
baş tabanı (alın + yanaklar, tek parça) · göz akı · iris · göz bebeği (3 biçim: normal, iğne, fiş/para işareti) · üst göz kapağı
(kaşın altından aşağı kayar) · alt göz kapağı (yanağın altından yukarı kayar) · kaş (tek parça; y ± 10 px, eğim ≤ ± 7°) ·
burun (çerçevenin önünde, y ± 4 px) · sol/sağ kulak (ölçekle kıpırdar; kökü başın altında) · küpe · kanlı göz katmanı · damar
işareti · ter damlası · gözyaşı · sol/sağ omuz (kökü tahtanın arkasında, y ± 3 px nefes) · sol elin sırtı (çerçevenin arkasında)
· sol elin 4 parmağı (çerçevenin önünde, ayrı ayrı; üst uçları el sırtına biner) · sağ el + manşet (manşet çerçevenin arkasına
saklı) · teleskopik çubuk 3 bölme · mercek halkası · mercek camı (içinde 1,2× büyütülmüş hücre + sert hilal parlama) · etiket ipi.
Katman sırası sabittir; hiçbir parça belirip kaybolmaz (damla, damar, gözyaşı hariç: bunlar kapağın/kaşın altından çıkar).

| # | Durum | Tetik | Hareket |
|---|---|---|---|
| 1 | Bekleme / izleme | boşta, makaralar dönerken | omuzlar 3,2 sn nefes; 3–5 sn'de bir kırpma (120 ms); göz bebeği dönen makaraları, sonra en son duran makarayı izler; parmaklar rastgele sırayla tıkırdatır (her parmak 6 px, 90 ms arayla) |
| 2 | Ekspertiz | spin başı | göz bebeği hedef hücreye atlar, alt kapak %30 kısılır, kaş 6 px iner, burun 3 px öne; lup kayar |
| 3 | Nefes tutma | mercek ya da scatter beklentisi | kapaklar sonuna kadar açık, göz bebeği iğne, parmaklar durur ve rayı sıkar (3 px aşağı), ter damlası alından süzülür |
| 4 | Ucuz kurtuldu | kazanç yok ya da mercekten geçmedi | kendini beğenmiş yarım kapak (%45), göz bebeği yana kayar, kaş bir ucundan kalkar, parmaklar hızlı tıkırdatır |
| 5 | Küçük kazanç | mercek dışı kazanç | tek yavaş kırpma, kaş 4 px yukarı, burun bir kez inip çıkar |
| 6 | Ödeme acısı | mercekten geçen kazanç | göz akı 1,12 büyür, göz bebeği iğne, kanlı katman belirir, kaş sıçrar, damar işareti çıkar; ≥ ×50'de gözyaşı süzülür |
| 7 | Açgözlülük | 2 BONUS görünür | göz bebeği fiş biçimi, kulaklar dikilir, baş 6 px yükselir |
| 8 | Çöküş | büyük kazanç kademeleri | kademe başına baş 8 px daha aşağı siner, gözyaşı; en üst kademede kapaklar sıkıca kapanır, sol el rayı döver |
| 9 | Kepenk | bonusa giriş / çıkış | baş vitrinin arkasına dalar (y +%10), sağ el kordonu çeker; bonus sahnesinde yeniden yükselir |
| 10 | Dürtülme | oyuncu göze dokunur | sert kırpma, göz bebeği dokunulan yere bakar, kısa kaş çatma |
| 11 | Uyuklama | 15 sn boşta | üst kapak yavaşça iner, baş 4 px düşer, irkilerek açılır |

### 6d. Arka planın yaşayan öğeleri (hedef: 4 sn'de kıpırdamayan blok ≤ %12, bar hariç)

1. **Tavan vantilatörünün gölgesi:** arka duvarın tamamında yavaş dönen sert kenarlı kanat gölgeleri (büyük alan, tek katman).
2. **Pembe neon üç top:** nefes alan parlaklık + 4–8 sn'de bir bozuk tüp titremesi; duvara düşen sert kenarlı ışık lekesi de titrer.
3. **Parmaklıklı pencere:** geçen arabanın far şeritleri duvarda ve devin omzunda kayar (6–10 sn'de bir), camda yağmur çizgileri.
4. **Çelik kasa:** kadran tık tık ilerler, aralık kapıdan altın parıltı nabız atar; kazançta kapı 4 px esner.
5. **Sarkıt lamba + pervane:** lamba ≤ 2° salınır, ışık konisi onunla kayar, tek pervane lambanın çevresinde dolanır.
6. **Tezgâh ve yazar kasa (alt şerit dahil):** fiş milindeki kâğıtlar vantilatörle çırpınır; yazar kasanın bayrakları kazançta
   fırlar; tezgâh önündeki pirinç rayda parlama bandı gezer (bar bölgesinin altı da yaşar).
Hareket az ve doğru olsun: ters dönen kanat, kopuk gölge "janky" yazılır (Sweet Seal dersi). Ölçüm `motion.js` + `olcum.py` ile.

## 7. Ses olay listesi

Olay başına 3–5 çekim; art arda aynı çekim çalmaz; küçük perde/seviye oynaması. Kazançların altında alçak gövde katmanı
(150–300 Hz üst sesli), oda yankısı role göre. Tavan 5.500 kredi; başlamadan kalan kredi okunur. Kulakla dinleme raporda ayrı yazılır.

| Olay | Çekim | Karakter |
|---|---:|---|
| spin başı | 4 | kısa pirinç mandal + kumaş hışırtısı |
| lup kayması | 4 | teleskopik pirinç "zzzip", sonunda cam tık |
| etiket dönmesi (değer) | 5 | karton şak; değer kademesine göre perde yükselir |
| makara duruşu | 5 | ağır kadife üstüne mücevher "tok", makara başına ayrı |
| harf inişi | 3 | ince zincir şıngırtısı |
| para / diş / yüzük / cam göz inişi | 3'er | kâğıt hışırtısı · altın "tın" · kristal çınlama · cam bilye tıkı |
| WILD inişi | 3 | neon cızırtısı + trafo vınlaması |
| BONUS inişi (1., 2., 3.) | 3×3 | damga "güm" + zımba; her inişte yarım ton yukarı |
| scatter beklentisi | 3 | saat tik takı hızlanır + alçak uğultu |
| mercek beklentisi | 3 | dev nefes çeker, cam vınlaması |
| hat kazancı küçük / orta | 4 / 4 | bozuk para şıkırtısı + yazar kasa zili |
| çarpan uçuşu + çarpma | 4 | ip kopması "pıt", vınlama, damga çarpması |
| tutar sayımı | 4 parça | yazar kasa tuşları, değişen parçalardan kurulur (döngü değil) |
| dev: homurtu / inleme / iç çekme / "hıh" | 5 / 4 / 3 / 4 | kalın, karikatür, sözsüz |
| parmak tıkırtısı | 4 | metal raya tırnak |
| kepenk iniş / kalkış / kilit | 3 / 3 / 3 | oluklu sac gürültüsü, zincir, asma kilit |
| I.O.U. pusulası saplanması | 4 | kâğıt + metal mil "çınk" |
| fiyat etiketi yapışması (Tag Sale) | 4 | çıt + yapışkan |
| defter artışı (Paid in Full) | 4 | mekanik sayaç tıkırtısı, perde yükselir |
| büyük kazanç 1 / 2 / 3 | 3 / 3 / 3 | çekmece fırlar + bando vurgusu; kademe kademe dolgun |
| toplam fişi | 3 | yazıcı cızırtısı + yırtma |
| arayüz (düğme, menü, onay) | kit | BunsGame kitinden |
| ortam | 2 döngü | gece dükkânı: vantilatör, neon vızıltısı, uzak trafik, yağmur |

Müzik katmanları: **base** tembel, sinsi bir gece cazı-funk döngüsü (kontrbas yürüyüşü, fırça davul, kısık trompet, ucuz org);
**bonus** (I.O.U. ve Tag Sale) aynı tema hızlanmış, bas öne, el çırpma, bariton saksofon riff'i; **gizli bonus** büyük bando
"soygun" aranjmanı, timpani ve nefesli vurguları. Katmanlar aynı ton ve tempoda üretilir ki çapraz geçiş pürüzsüz olsun.

## 8. Görsel üretim planı ve sonucu (K4, 26 Kasım 2026; sanat yönetmeni ajan, şef notlarına göre güncellendi)

Model `openai/gpt-5.4-image-2`, quality=high. **9 sayfa üretildi, hepsi ilk üretimde kullanıldı** (yeniden üretim yok). Şeffaf zemin
desteklenmiyor (`background=transparent` → HTTP 400, ücret 0): sayfalar düz anahtar renkte (macenta; eşya sayfası yeşil) üretilip
`art/kes.py` ile ayıklanıyor (kenar pikselleri renk ayrıştırmalı; kapalı delikler de şeffaf). Kesim bağlı parçalara göre
(`grid_cut`, `point_cut`), düz ızgara kesimi yok. Hat: `python art/build.py` (kes → semboller → çerçeve → sahne → atlaslar →
`art/parcalar.json` → kanıtlar → mağaza görselleri). Harcama `art/gen/spend.jsonl`.

| # | Sayfa (ham dosya `art/gen/raw/`) | Oran | Referans | İçerik |
|---|---|---|---|---|
| 1 | `s1_semboller` | 3:2 | K2 tahta kırpımı (yalnız semboller) | 10 J Q K A (altın döküm + kesme taş yüzlü kolye harfleri), tomar, cam göz, altın diş, yüzük, WILD, BONUS, boş fiyat etiketi |
| 2 | `s2_parcalar` | 3:2 | sayfa 1 | lastiksiz tomar, lastik, tek banknot, boş göz küresi, iris, göz bebeği, kanlı küre, taşsız yüzük halkası, taş, Q göz kapağı, 6 ışın, I.O.U. pusulası |
| 3 | `s3_maskot_bas` | 3:2 | K2 maskot kırpımı | baş tabanı (göz yuvası delik), 2 kulak, göz akı, kanlı göz, iris, göz bebeği, fiş göz bebeği, üst/alt kapak, kaş, burun, ter, gözyaşı, damar |
| 4 | `s4_maskot_el` | 3:2 | K2 maskot kırpımı | omuzlar, sağ kol (yumruk + manşet + kol, tek parça), lup halkası, sol el gövdesi, 4 parmak, 3 teleskop borusu, cam hilali, ip, kordon |
| 5 | `s5_cerceve` | 16:9 | yok | vitrin çerçevesi (içi düz koyu), ince pirinç demir, asma kilit, kepenk dokusu |
| 6 | `s6_arkaplan` | 16:9 | yok | arka plan levhası: düz mor duvar, lamba ışığı konisi, pembe neon lekesi, pencere, tezgâh + pirinç ray |
| 7 | `s7_esyalar` | 16:9 | yok | yazar kasa, fiş mili, kasa (kapalı / açık + altın), neon üç top, sarkıt lamba, bayrak dizisi, defter tabelası, pervane |
| 8 | `s8_logo` | 16:9 | K2 logo kırpımı | logo + 8 boyanmış başlık (BIG DEAL, HUGE DEAL, DAYLIGHT ROBBERY, FINAL OFFER, I.O.U. SPINS, TAG SALE, PAID IN FULL, MYSTERY TICKET) |
| 9 | `s9_efekt` | 16:9 | yok | 12 efekt dokusu: pırıltı, patlama yıldızı, mürekkep, toz, para, konfeti, ışın, halka, kıvılcım, fırça izi, taş, damla |

Üretilmeyenler (karar: ajan): bonus sahne farkları (katman tonlaması, `parcalar.json` → `bonus_sahneleri`), bonus giriş kartı resimleri
(mevcut parçalardan: fiş mili / etiket yelpazesi / açık kasa), boyanmış rakamlar (kit atlası), dikey arka plan levhası (duvar ve
tezgâh katmanları kodla dizilir; henüz dizilmedi), devin tam yüzlü başlık kartı (şef notu: ağız görünmesin).

### Oyun düzeni (kodla; §3'teki ölçülerin yerine geçer; karar: ajan)
| Öğe | Değer (1280×720) | Gerekçe |
|---|---|---|
| Hücre alanı | x 355–925, y 146–602 (kare 114 px, 5×4) | şef notu 1 |
| Çerçeve (dış) | x 328–952, y 109–626; bant yan 27, üst 37, alt 24 px | çizilen çerçevenin oranı; `GORSEL-KURALLAR` yan kalınlık kuralına §3'teki 22 px'ten yakın. Baş + vitrin bloğu 0–626 = %86,9 Y |
| Göz | merkez (640, 58), yuva çapı 84 px; baş 282 px, kulaklarla ~390 px | üst bant kalınlaşınca baş dilimi 109 px'e indi |
| Mercek | dış çap 132, iç delik ~102 px; dinlenme hücresi 3. sütun 2. satır | |
| Tezgâh | üst kenar y 595 (vitrin tezgâhın üstünde durur); ön yüz ekran altına kadar | duvar katmanı dikeyde 1,21× uzatıldı |
| Sol el | el gövdesi tahtanın **arkasında**, 4 parmak çerçevenin **önünde**; el omuz kapağının önünde durur | manşet kesiği kopuk görünmesin |
| Sağ kol | yumruk + manşet + kol tek katı parça, ekranın sağ kenarından girer (K2'deki gibi), satıra göre dikey kayar | |
| Duvar rengi | K2'deki hardal/mercan yerine **mor** (#9A72F5) + sarı ışık konisi + pembe leke | K2'de tek sıcak ton payı %58 (eşik ≤ %40); yeni düzende %36 |

Ölçüm (K4, `orkestra/referans/bizim-fark-olcum.py`, `orkestra/kanit/BG6-duzen.jpg`): koyu piksel %5,7 (≤ 15), canlı piksel %57,6 (≥ 12),
tek sıcak ton %36 (≤ 40), sahne parlaklığı 69,9 / tahta 46,3, tahta dışı boş siyah %0. Sembol doluluğu medyan %90,2
(en düşük %87,9; aynı cetvelle oyun düzeninde %85). Ayrıntı `art/qa/k4_olcum.json`.

Mağaza kutucuğu (3:4) ve kapağı (16:9) mevcut katmanlardan kodla kuruldu (`store/`, arka plan ve şeffaf ön plan ayrı dosyalar;
yazı, harf, çarpan yok). Toplam üretilen sayfa 9 + K2'nin 2 karesi.

## 9. Riskler ve bilinmeyenler

- **Matematik (26 Kasım 2026'da ölçüldü, §5):** mercek 1–3. makaraya alındı, mercekten kazanç geçen spin %27,7. Düşük volatilite ile
  "×500 görünür" hedefi gerçekten çekişiyor: ana oyunda ×250+ etiketi 687 spinde 1 görünür (taslaktaki 200'de 1 değil); karşılığında
  std. sapma 7,70. Volatilite "orta-düşük"; daha düşüğü için büyük etiketleri ya da gizli bonusu seyreltmek gerekir (ölçülmedi).
- **Final Offer (ölçüldü):** hiç ödemeyen alım %0 (2. ve 3. makara tam WILD); en düşük alım 16×, medyan 53,2×, alımların %23,2'si fiyatını çıkarır.
- **Tag Sale / Paid in Full kuyruğu (ölçüldü):** Tag Sale maks. kazanç 154.428 alımda 1; Paid in Full'da %2,3 (43'te 1); Mystery'de
  P(≥5.000×) %0,42 (sıkı sınır %1'in içinde).
- **Tema özgünlüğü:** dizinde 5 rehinci adlı oyun var (Hells Pawnshop, Midnight Pawn…). Ad çakışmıyor; fark tek gözlü dev + lup
  mekaniği. Bu oyunların ekranlarına bakılmadı (benzerlik denetimi yapılmadı).
- **Maskotun yalnızca üst yüzü görünür:** ifade göz, kapak, kaş ve parmaklara kalıyor; "karakter az" bulunabilir. Karşılığı:
  11 durum, başlık kartlarında tam yüz. K3 diliminde sahibin gözüyle denetlenmeli.
- **Tahta yüksekliği %68** kuralın (%72–80) altında (§3'te gerekçe ve seçenek).
- **Dikey ekranda sağ el** yarı kırpık; lup çubuğu kısa kalır. K3'te dikey kare ayrıca çekilmeli.
- **Lup hücreyi örter:** mercek altındaki sembol 1,2× büyütülmüş çizilecek; çubuk aynı satırdaki sağ hücrelerin üstünden
  geçer (10 px). Okunurluk gerçek sahnede denetlenmedi.
- **Cam göz sembolü** bazı oyunculara itici gelebilir (kara mizah); yedeği altın kol saati (ton çakışması çözülerek).
- **Şeffaf zemin:** modelin `background=transparent` desteği bu oyunda denenmedi; olmazsa düz anahtar renk + kesim.
- **Ses:** hiçbir ses üretilmedi, dinlenmedi. **Kit:** yeni Buns barının dikey yüksekliği bilinmiyor (§3 dikey bar bölgesi buna bağlı).
- **K2 karesi tasarım ölçülerinden sapıyor:** model vitrini %64 genişlikte ve kare olmayan hücrelerle (≈ 145×112 px) çizdi;
  semboller hücrenin enine ~%70'ini dolduruyor. Oyunda tahta kodla kare 114 px hücreyle kurulacağı için aralar kapanır, ama bu
  henüz gerçek sahnede gösterilmedi (K3 dilimi).

## 10. K2 sonucu (25 Kasım 2026)
- İki üretim (v1, v2), toplam **0,285 $** (`art/gen/spend.jsonl`; tavan 0,45 $). Seçilen **v1** → `K2-stil-karesi.jpg` (1280×720).
- v2 sembolleri daha dolu çizdi ama maskota üçüncü el ekledi; atıldı (kanıt `qa/k2_v2_1280.jpg`).
- 9 maddelik denetim, istem ve farklar `K2-BRIEF.md`; karşılaştırma `orkestra/k2/BG6-karsilastirma.jpg`
  (üstte K2, altta Deal with the Devil ve Midas Squares).
- Referansın gerisinde kalan yerler: sembol doluluğu (referansta komşular değiyor, bizde enine boşluk var); arka plan referanstan
  kalabalık ve koyu-sıcak (turuncu duvar, raf siluetleri; kural "tahtadan parlak ve sade" diyordu, parlak ama sade değil); alt
  şerit koyu; harf sembolleri Paperclip'in temaya gömülü harflerine göre daha "standart" (kolye halkası dışında tema taşımıyor).
- Doğrulanmadı: 60 px sembol okunurluğu (ayrı kontrol sayfası yapılmadı), dikey 9:16 karesi (üretilmedi), sahibin onayı.
- Araçlar: `tools/k2_compare.py` (kare + karşılaştırma), `tools/k2_measure.py` (kaba panel ölçümü).
