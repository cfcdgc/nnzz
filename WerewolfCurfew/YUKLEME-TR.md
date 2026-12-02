# Werewolf Curfew — yükleme notu (AW27, AsteraWorks)

> **Durum (2 Aralık 2026):** oyun uçtan uca oynanıyor, matematik doğrulandı, paket `release/v0.1.0/`.
> **Studio'ya yüklenmedi, incelemeye gönderilmedi, commit edilmedi.** Sahip önce Studio'da kendisi oynayıp karar verir.

## Oyun
Sokağa çıkma yasağı gecesi, köy meydanındaki hanın barikatlı meşe kapısı. Köylüler kurt adamı (eski hancı: çizgili gece takkesi, yırtık
ekose gömlek) hanın içine kilitlemiş. Tahta bu kapıdır: kurt adam çerçevenin sağ üst köşesini kırıp başını çıkarır, kolunu sağ direkten
geçirip kazanan hatları kapıya kazır. Kapının üstündeki yuvarlak ay penceresi spinin çarpanıdır.
- 6×5, 40 sabit hat. Her kazanan hat ayı bir evre doldurur: dark ×1 · new ×1 · crescent ×2 · half ×5 · gibbous ×10 · full ×25.
  Spinin hat toplamı ayın vardığı evreyle çarpılır; ana oyunda her spin karanlık başlar.
- Pençe WILD (yalnız 2–6. makara): kurt adam spin başında kapıya pençe geçirir, değer ×2/×3/×5 (Curfew Bell'de nadiren ×10); bir hattaki
  pençeler çarpılır. Full Moon'da pençeler yapışkan. Sahne pençe değerlerini olaylardan (`reveal.claws`, `sticky`) okur.
- Bonuslar: **Curfew Bell** (3 BONUS, 12 spin, ay sıfırlanmaz) · **Full Moon** (4 BONUS, 12 spin, ay hep ×25, pençeler yapışkan) ·
  **Unhinged** (5 BONUS ya da Mystery; satılmaz; kapı menteşeden sökülür, 6×6, 50 hat, 15 spin, ilk kazanan hatla kanlı ay ×100;
  her zaman en az 300× öder, altında kalırsa ek spin = overtime).
- **One Bad Night** tek spin: tam 3 pençe, ay dolunay ×25, kazanan hat garanti.
- **Mystery Moon** kartsız: sonuç yalnızca satın alma spininde düşen BONUS sayısıdır. İlk iki makarada 2 BONUS, kalan makaralar yavaş
  durur; ortada kazanç levhası yok. Paylar tam %25 bonus yok · %33 Curfew Bell · %34 Full Moon · %8 Unhinged (kurallarda yazılı).
- Mod adları oyunda, replay kartında ve `publish/index.json`'da aynı: base · ante "Howl" · night "One Bad Night" · bell "Curfew Bell" ·
  full "Full Moon" · mystery "Mystery Moon"; gizli Unhinged.

## Matematik
`node math/verify.js` → "All checks passed." (`math/validation.json`, tam doğrulama). Sayılar yalnız `math/report.json`'dan.

| Mod | Fiyat | RTP | İsabet | Maks. kazanç | Maks. kazanç sıklığı |
|---|---:|---:|---:|---:|---:|
| base (Base game) | 1× | %96,22 | 1/2,59 | 10.000× | 1/5.692.923 |
| ante (Howl) | 3× | %96,22 | 1/2,53 | 10.000× | 1/957.183 |
| night (One Bad Night) | 100× | %96,22 | 1/1 | 10.000× | 1/271.991 |
| bell (Curfew Bell) | 100× | %96,22 | 1/1 | 10.000× | 1/965.792 |
| full (Full Moon) | 300× | %96,22 | 1/1,001 | 10.000× | 1/1.147 |
| mystery (Mystery Moon) | 300× | %96,22 | 1/1,18 | 10.000× | 1/1.292 |

- Ana oyunda Curfew Bell 1/298, Full Moon 1/8.001, Unhinged 1/76.954; Howl'da 1/48, 1/1.299, 1/16.656.
- Full Moon turlarının ~%0,08'i 0 öder (12 spin hiç hat yok); toplam kartı bunu temiz "$0.00" gösterir (`checks sifir`).
- Risk (yerel hesap; Studio formülü yayınlanmadı): P(≥5.000×) Full Moon %0,38, Mystery %0,43 (sıkı %1 içinde); P(≥10.000×) Full %0,09,
  Mystery %0,08; %1 CVaR maliyet cinsinden en çok 65 (base).

## Paket
`python tools/package-release.py --kuru` (bütün kapılar yeşil), sonra gerçek koşu → `release/v0.1.0/`:
- ön yüz `WerewolfCurfew-v0.1.0-frontend.zip` (444 dosya, 9,6 MB; zip 8,4 MB) — yalnız tam davranış koşusunda yüklenen dosyalar;
  kullanılmayan 9 dosya (üreteç betikleri, eski `shoulders.webp`, `fx/bell|hole_rim|nail.webp` …) pakete girmez.
- matematik `WerewolfCurfew-v0.1.0-math.zip` (13 dosya, 250,8 MB; zip 233,4 MB), `verify.log` "All checks passed."
- mağaza `WerewolfCurfew-v0.1.0-store-art.zip` (9 dosya, 15,7 MB): 3:4 ve 16:9 için ayrı arka plan + şeffaf ön plan, yazısız.

## Testler (2 Aralık 2026, başsız Edge, sahte RGS, sessiz)
- `node tools/checks.js` tam koşu: **171/171 geçti** (`qa/checks/checks.json`); sosyal tarama `Kabuk.sosyalTara()` temiz (1601 metin +
  gizli DOM), sosyal Game Info normal sayfayla bölüm bölüm aynı (6 bölüm, 10 sembol, 40 satır); para: bakiye/bahis 2 ondalık kesik,
  kazanç tam (`$0.305`, `$2.525`), BTC 6 ondalık (`12.345678 BTC` / `0.001000 BTC`).
- `node tools/ui-olcum.js aw`: 10 boyut, 820 kontrol, 0 hata.
- `node tools/kanit.js`: denetim, şerit, maskot, geçiş, hareket (boşta hiç kıpırdamayan blok, bar hariç %10,2), ölçüm: hepsi geçti.
- `node tools/kanit02.js`: `orkestra/kanit02/AW27-{maskot,tam,bosta,kazanc,mystery}.jpg` (her kare düz renk denetimli); maskot hareketi `qa/kanit/maskot-hareket.json`
  (boşta boyun nefesi 12,7 px y, kulak 38 px, el 26 px; tepkiler 64–159 tasarım px; 30 fps'te tek karede erişimin en çok %47'si, pençe %44).
  Örtme: dinlenmede sembol yüzlerinin en çok %1,5'i; pençe darbesinde bir yüz %25'ten fazla 433 ms örtülür (≤ 500 ms).
- Kare hızı 1280×720 (`qa/kanit/olcum.md`): boşta 59,4 fps (p95 18,4 ms), büyük kazanç 57,3 fps (p95 20,9 ms); başsız Edge, yazılım çizimi,
  AMD Ryzen 7 260. Tahta + çerçeve 16:9'da ekran yüksekliğinin %83,1'i, çerçeve barın üstünde biter.
- Ses denetimi (`node tools/ses-denetim.js`): oyun paketi 110 dosya, arayüz 35 dosya, ikisi de "sarı", kırmızı yok, kod 0.
- Engine 51 madde öz denetimi `qa/AI-REVIEW.md`: 40 PASS, 0 FAIL, 0 AT RISK, 2 NEEDS A HUMAN (217 içerik, 253 benzer adlar).

## Denenmeyenler
- Gerçek Studio RGS'i (yalnız kitin sahte RGS'i), gerçek telefon, Safari/Firefox.
- Seslerin kulakla dinlenmesi (ses denetimi yalnız ölçü: iki paket "sarı", kırmızı yok).
- Ekran kartlı, görünür bir tarayıcıda kare hızı (ölçüm yazılım çizimli başsız Edge'de).
- Mağaza kutucuğu ve kapağı Studio editöründe kurulmadı (`store/`).
