# Werewolf Curfew — yükleme notu (AW27, AsteraWorks)

> **Durum (3 Aralık 2026): v0.2.1 = Front v2.1, Math v2 (v0.2.0 ile bayt bayt aynı), paket `release/v0.2.1/`.** v0.2.1 yalnız ön yüz:
> 3. bağımsız denetimin 2 kırmızısı (Y6 maks toplamda ay altı koyu leke, Y7 telefonda Unhinged kurdunun kulağı kenarda) ve 2 sarısı.
> Studio'da v0.2.0 matematiği yüklendiyse Math yeniden yüklenmez; yüklenmediyse v0.2.1 math klasörü aynı dosyalardır. Matematik değişti: Mystery Moon 2 sütun
> (matematik ajanı, `math/DURUM.md`): isabet 1/1,219, maks. kazanç 1/1.335, RTP %96,22; diğer modlar aynı. Front v2: yeni maskot,
> bonus giriş sahneleri, bonus toplam sahnesi (kit 0.3.6), hat sönmesi, Mystery karartması, bağımsız görsel denetimin 20 + 7 kırmızısı.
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
| mystery (Mystery Moon) | 300× | %96,22 | 1/1,219 | 10.000× | 1/1.335 |

- Ana oyunda Curfew Bell 1/298, Full Moon 1/8.001, Unhinged 1/76.954; Howl'da 1/48, 1/1.299, 1/16.656.
- Full Moon turlarının ~%0,08'i 0 öder (12 spin hiç hat yok); toplam kartı bunu temiz "$0.00" gösterir (`checks sifir`).
- Risk (yerel hesap; Studio formülü yayınlanmadı): P(≥5.000×) Full Moon %0,38, Mystery %0,43 (sıkı %1 içinde); P(≥10.000×) Full %0,09,
  Mystery %0,08; %1 CVaR maliyet cinsinden en çok 65 (base).

## v0.2.1 (3 Aralık, 3. denetim)
- **Y6:** toplam tutarının arkasındaki koyu yumuşak havuz kaldırıldı (MAX WIN ile satır uzayınca koyu çekirdeği ayın altında/üstünde
  leke gibi duruyordu); tutarın gölgesi kitin boyalı rakamlarının kendi konturu.
- **Y7:** telefonda Unhinged giriş kurdu: bütün figür sığmıyorsa baş + takke + kulaklar pencere kenarından ≥ ~11 CSS px içeride kalacak
  kadar küçülür ve yatayda sınırlanır. Ölçüm (`kanit03.js kirpim3`, boyalı pikseller): dokun karesinde baş sol 25 / sağ 114 px, figür
  sol 17 / sağ 21 px; 2 sn duruşta başın en küçük kenar payı 49 px.
- **Sarı:** büyük kazanç kartında tabela ve askı kolu 0,35 sn'de yumuşak söner / geri gelir; ay ışığı huzmeleri bulutların arkasında,
  biraz daha parlak.
- Testler: checks 174/174, kanit 6/6 (hareket barsız durgun blok %12,0, sınır ≤ %12), ui-olcum değişmedi (kit aynı), `--kuru` + paket.
  Hedefli kırpım: `orkestra/kanit03/AW27-kirpim-v3/` (11 kare + LISTE.txt, kenar ölçümleri LISTE'de).

## Paket
- **v0.2.0 hazır: `release/v0.2.0/`** (3 Aralık 05:40; ön yüz 473 dosya 10,7 MB, matematik 13 dosya 250,7 MB, mağaza 9 dosya).
  Zipler: `WerewolfCurfew-v0.2.0-frontend.zip`, `-math.zip`, `-store-art.zip`. Kit ui-core 0.3.6 + skin aw 3.2.2.
- **Math da yüklenmeli:** `publish/` v0.1.0'dan farklı (`books_mystery.jsonl.zst`, `lookUpTable_mystery_0.csv`; diğer 11 dosya
  bayt bayt aynı). Studio'da Math v2 + Front v2.
- v0.1.0 `release/v0.1.0/` (eski).

## Testler (3 Aralık 2026, kit ui-core 0.3.6 + skin aw 3.2.2, başsız Edge, sahte RGS, sessiz, tek tarayıcı)
- `node tools/checks.js` tam koşu: **174/174 geçti** (`qa/checks/ozet.txt`). Bu turda test aracına iki başsız tarayıcı düzeltmesi:
  düşen pencere boyutu komutu en çok 3 kez yeniden gönderilir; kart ölçümünde iki resim bayt bayt aynı gelirse çift yeniden çekilir
  (ölçüt aynı).
- `node tools/ui-olcum.js aw`: 820 kontrol, 0 hata (10 boyut, kit 0.3.6).
- `node tools/kanit.js`: denetim, şerit, maskot, geçiş, hareket, ölçüm **hepsi geçti**. Hareket: barsız durgun blok **%11,8**
  (hedef ≤ %12; önce %13,5): gökyüzünün üstünde iki ince yüksek bulut, bir ay ışığı huzmesi sokağın üstüne (16:9 x 520 → 330),
  fener közleri 1,6 → 2,6/sn.
- Kanıt: `orkestra/kanit03/AW27-kirpim-v2/{1920x990,390x844}/` + `LISTE.txt` (**114 kare**, 2. bağımsız denetimin 7 kırmızısının
  düzeltmesinden sonra; aynı düzen). Eski set `AW27-kirpim/`.
- Ses denetimi (`qa/ses/ozet.json`) oyun sesleri değişmediği için yeniden koşulmadı; paket kapısı kabul etti (iki paket "sarı", kırmızı yok).
  `sign_creak` artık çalmıyor (tabela sabit), dosyaları pakette.
- Engine 51 madde öz denetimi `qa/AI-REVIEW.md`: 40 PASS, 0 FAIL, 0 AT RISK, 2 NEEDS A HUMAN (217 içerik, 253 benzer adlar).

## Denenmeyenler
- Gerçek Studio RGS'i (yalnız kitin sahte RGS'i), gerçek telefon, Safari/Firefox.
- Seslerin kulakla dinlenmesi (ses denetimi yalnız ölçü: iki paket "sarı", kırmızı yok).
- Ekran kartlı, görünür bir tarayıcıda kare hızı (ölçüm yazılım çizimli başsız Edge'de).
- Mağaza kutucuğu ve kapağı Studio editöründe kurulmadı (`store/`).
