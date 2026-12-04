# Krampus Hamper — yükleme notu (AW35, AsteraWorks)

> **Durum (4 Aralık 2026):** oyun uçtan uca oynanıyor, matematik doğrulandı, paket `release/v1.0.0/`.
> **Studio'ya yüklenmedi, incelemeye gönderilmedi, commit edilmedi.** Sahip önce Studio'da kendisi oynayıp karar verir.

## Oyun
Tahta, Krampus'un kan kırmızısı hasır sepetinin ön yüzü (buz mağarası, çalınmış hediye yığınları). Krampus sepetin sağında durur,
sol pençesiyle sepetin duvarını kavrar; kenara bağlı parşömen **kapak etiketi** toplama çarpanıdır.
- 8×6 küme + tumble: 5+ komşu aynı sembol öder (yatay/dikey). Wild yok.
- **The Hamper (toplayıcı):** yanan kömürler (değer ×bahis, rakamla yazılı) ve sepet sembolü (×t etiketi). Spin sonunda tahtada sepet
  varsa kömürler sepete uçar; ödeme = kömürlerin toplamı × sepet etiketlerinin toplamı. Sepetsiz kömürler söner.
- Bonuslar: **Krampusnacht** (3 çan, 10 spin, etiket ×1'den) · **Black Sleigh** (4 çan, 8 spin, ×10'dan) · **The Long Night** (5+ çan ya da
  Mystery; satılmaz; 8×7, iki etiket ×3·×3, ödeme M1×M2, en az 300× = overtime). Bonusta her spin toplama, her toplamadan sonra etiket +1;
  3+ çan +5 spin (en çok 30).
- **One Lash** tek spin (100×, kitte `1 SPIN` etiketi): tam 8 kömür + 1 sepet, toplama garantili.
- **Mystery Hamper** kartsız: sonuç yalnız satın alma spininde düşen çan sayısı (1. ve 2. sütunda birer çan, kalanlar yavaşlar); ortada
  levha yok. Paylar tam %25 bonus yok · %33 Krampusnacht · %34 Black Sleigh · %8 The Long Night (kurallarda yazılı).
- Mod adları oyunda, replay kartında ve `publish/index.json`'da aynı: base · ante "Naughty List" · lash "One Lash" · night "Krampusnacht" ·
  sleigh "Black Sleigh" · mystery "Mystery Hamper"; gizli "The Long Night".

## Matematik
`node math/verify.js` → "All checks passed." (`math/validation.json`). Sayılar yalnız `math/report.json`'dan. Motor Aşama B'de değişmedi.

| Mod | Fiyat | RTP | İsabet | Maks. kazanç | Maks. kazanç sıklığı |
|---|---:|---:|---:|---:|---:|
| base (Base game) | 1× | %96,22 | 1/1,54 | 25.000× | 1/9.683.989 |
| ante (Naughty List) | 3× | %96,22 | 1/1,53 | 25.000× | 1/1.406.036 |
| lash (One Lash) | 100× | %96,22 | 1/1 | 25.000× | 1/43.486 |
| night (Krampusnacht) | 100× | %96,22 | 1/1 | 25.000× | 1/31.270 |
| sleigh (Black Sleigh) | 300× | %96,22 | 1/1 | 25.000× | 1/48.531 |
| mystery (Mystery Hamper) | 300× | %96,22 | 1/1,11 | 25.000× | 1/29.335 |

- Ana oyunda Krampusnacht 1/274, Black Sleigh 1/9.787, The Long Night 1/104.993; Naughty List'te 1/46,6, 1/1.668, 1/16.971.
- The Hamper toplaması taban spinlerin %8,0'ı. Base maks. kazanç 1/9,68M, 1/10M sınırına yakın (şef notu 4).
- Volatilite (Studio formülü, `math/oynaklik.json`): base std 22,05.
- Risk (yerel hesap): P(≥5.000×) en çok Mystery %0,41 (sıkı %1 içinde); P(≥10.000×) en çok Mystery %0,06; %1 CVaR maliyet cinsinden en çok
  62 (ante); ETL>40× en çok 0,44.

## Paket
`python tools/package-release.py --kuru` (bütün kapılar yeşil), sonra gerçek koşu → `release/v1.0.0/`:
- ön yüz `KrampusHamper-v1.0.0-frontend.zip` (466 dosya, 9,9 MB; zip 8,7 MB) — yalnız tam davranış koşusunda yüklenen dosyalar;
  kullanılmayan 2 dosya (`KITLER.json`, `ui/SURUM.json`, kit sürüm kayıtları) pakete girmez.
- matematik `KrampusHamper-v1.0.0-math.zip` (13 dosya, 199,2 MB; zip 190,3 MB), `verify.log` "All checks passed."
- mağaza `KrampusHamper-v1.0.0-store-art.zip` (9 dosya, 15,7 MB): 3:4 ve 16:9 için ayrı parlak arka plan (buz + sıcak kor/kırmızı) +
  şeffaf ön plan, yazısız.

## Testler (4 Aralık 2026, başsız Edge, sahte RGS, sessiz)
- `node tools/checks.js` tam koşu: **172/172 geçti** (`qa/checks/checks.json`); sosyal tarama `Kabuk.sosyalTara()` temiz (1743 metin +
  gizli DOM), sosyal Game Info normal sayfayla bölüm bölüm aynı (6 bölüm, 10 sembol, 80 satır); para: bakiye/bahis 2 ondalık kesik
  (`$999.99`, RGS 999.995), kazanç tam (`$0.095`, `$4.215`), BTC 6 ondalık (`12.345678 BTC` / `0.001000 BTC`).
- `node tools/ui-olcum.js aw`: 10 boyut, 820 kontrol, 0 hata. Kit `kabuk-test popout` (400×225, 640×360 dahil; alım, onay, ayarlar,
  kurallar, replay): 112/112.
- `node tools/kanit.js`: denetim (klip ihlali 0), şerit, maskot, geçiş, hareket, ölçüm: 6/6. Boşta hiç kıpırdamayan blok, bar hariç
  **%8,0** (`qa/kanit/hareket.txt`); bar bölgesi koyu (parlaklık 39,9).
- `eklem-denetim` (Krampus kuklası, 131 poz): kırmızı 0, sarı 1 (`qa/eklem/`; karar `SEF-NOTLARI.md`). Çan kolu bonus girişinde ve büyük
  kazançta omuz kürkünün altından çıkar; çan sağ boynuzun önünde, el tepede ekran içinde, çan parıltısı Krampus'un arkasında
  (bütün uç pozlara oyunda tam boy bakıldı, `qa/SEF-TABAKA.jpg` üst sıra).
- `ses-cakisma --senaryo taban,mystery,mystery-slam,bonus,buyuk`: 5 senaryoda ihlal yok (`qa/ses-cakisma.json`); beklenti döngüsü
  düşüş bitince, `slam()` ve `skip()`'te 0,08 sn'de kapanır.
- Kare hızı 1280×720, ekran kartıyla (`node tools/olcum-fps.js --gpu`, başsız Edge, Radeon 780M, makine başka testlerle doluyken):
  boşta 163,9 fps (p95 6,3 ms), büyük kazanç 156,4 fps (p95 6,6 ms). Tahta + çerçeve 16:9'da ekran yüksekliğinin %79,3'ü, bara girmez.
- Engine 51 madde öz denetimi `qa/AI-REVIEW.md`: 40 PASS, 0 FAIL, 0 AT RISK, 2 NEEDS A HUMAN (217 içerik, 253 benzer adlar).
  Studio 52 madde: `qa/STUDIO-52.md` (36 hazır, 6 kişi, 0 risk).
- Karşılama ekranı: üç kart da tek büyük resim (sepet, BONUS çanı "3 Bonuses", ay "Max win"); tam boy kareler `qa/giris/` (1280×720, 390×844, 400×225).
- Şef tabakası `qa/SEF-TABAKA.jpg` (karşılama, boşta, toplama, ek spin, bonus girişi, büyük kazanç, maskot tam boy, alım, telefon, popout, kapak).

## Denenmeyenler
- Gerçek Studio RGS'i (yalnız kitin sahte RGS'i), gerçek telefon, Safari/Firefox.
- Seslerin kulakla dinlenmesi (`ses-cakisma` yalnız ölçü).
- Görünür bir tarayıcıda kare hızı.
- Mağaza kutucuğu ve kapağı Studio editöründe kurulmadı (`store/`).
- Ses harcaması 3.385 kredi: oyun başı tavan sonradan 2.700'e indi; sesler tavan inmeden üretilmişti, yeni ses üretilmedi.
