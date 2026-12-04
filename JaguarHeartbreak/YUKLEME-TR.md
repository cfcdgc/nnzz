# Jaguar Heartbreak — yükleme notu (AsteraWorks, AW29)

> **Durum (2 Aralık 2026):** oyun oynanabilir, matematik doğrulandı, paket hazır (`release/v0.1.0/`, düzeltme turu `release/v0.2.0/`).
> **Studio'ya yüklenmedi, incelemeye gönderilmedi, commit edilmedi** (sahibin kuralı: önce sahip Studio'da kendisi oynar).

> **v0.3.5 (3 Aralık 2026, denetim 9):** yalnız ön yüz. Telefonda büyük kazançta jaguarın tabanları levhanın üst kenarında (ölçülüyor, gizli ayak alanı 0). Serpent toplamında başlık yılanın solunda. Paket `release/v0.3.5/`, math v0.2.0 ile aynı.
>
> **v0.3.4 (3 Aralık 2026, denetim 8):** yalnız ön yüz. Telefonda toplam sahnesinde yılanın kuyruk ucu pencerede ve barın üstünde (ölçülüyor). 1920'de jaguar levha çerçevesinden daha uzak. Paket `release/v0.3.4/`, math v0.2.0 ile aynı.
>
> **v0.3.3 (3 Aralık 2026, denetim 7):** yalnız ön yüz. Serpent ve MAX toplamında iki ayak tepe bloğunun üstünde; gölge bloğa kırpılı. Telefonda kart üstünde sıçrama yok. 1920'de jaguar levha çerçevesinden uzak. Paket `release/v0.3.3/`, math v0.2.0 ile aynı.
>
> **v0.3.2 (3 Aralık 2026, denetim 6):** yalnız ön yüz. Telefonda büyük kazançta jaguar kart levhasının üstünde, tahtada değil. Yatayda levhadan uzak. Konfeti ve kükreme parlaması jaguarın arkasında. MAX/Serpent toplamında ayaklar taşta, temas gölgesi var. Paket `release/v0.3.2/`, math v0.2.0 ile aynı.
>
> **v0.3.1 (3 Aralık 2026, denetim 5):** yalnız ön yüz; MAX toplam sahnesinde jaguar tapınak tepesinde, güneş diski kalktı. Paket `release/v0.3.1/`, math v0.2.0 / v0.3.0 ile aynı.
>
> **v0.3.0 (3 Aralık 2026, denetim 3–4 turları): Front v3.**
> - Matematik aynı (v0.2.0 ile bayt bayt).
> - Kit ui-core 0.3.6. Bonus toplamı oyunun kendi sahnesi; sahne ekrandayken bar boş.
> - Maskotun kuyruğu tek parça. Yılanın tek boynu var. Telefonda yılan sağdan giriyor.
> - Telefonda big win sırasında maskot kartın altında.
> - Başlıklar jaguarın ayaklarının altında.
> - Paket `release/v0.3.0/` (kit ui-core 0.3.6; math klasörü v0.2.0 ile bayt bayt aynı).
>
> **v0.2.0 (2 Aralık 2026 gece, düzeltme turu): Front v2.**
> - Bu turun ön yüz işi matematiğe dokunmadı.
> - Aynı gece ayrı bir matematik ajanı sahibin yeni Mystery kuralını uyguladı: her alım spininde makara 1–2 BONUS. Yalnız Mystery yeniden derlendi (`math/MYSTERY-2SUTUN.md`).
>   - Değişen dosyalar: `books_mystery.jsonl.zst` ve `lookUpTable_mystery_0.csv`.
>   - Diğer modlar ve `index.json` bayt bayt aynı.
>   - Studio'da matematik de yeniden yüklenmeli (yalnız Mystery dosyaları farklı).
> - Paket `release/v0.2.0/`.
> - Kit ui-core 0.3.1.
> - Her bonusun kendi tam ekran giriş sahnesi var: boyanmış başlık ve rakamlar, jaguar rol alıyor.
> - Kazanç hatları ve karartma spin bitiminden ~2 sn içinde kalkıyor.
> - Maskotun ön kolu ve sad pozu düzeltildi.
> - Mystery karartması en fazla %35.
>
> Kanıtlar:
> - `orkestra/kanit03/AW29-*.jpg`
> - görsel denetim çekimleri `orkestra/kanit03/AW29-kirpim-v5/`
> - anatomi `qa/kanit/anatomi.md`

## Oyun
Basamaklı piramit cephesi tahta (6 makara, 5-6-7-7-6-5 satır, 44.100 yol, soldan 3+ bitişik makara). Tepede obsidyen güneş diski:
kazanan yoldaki her kalp diskin bir halkasını yakar (×2 / ×5 / ×10 / ×25 / ×100), bütün halkalar yanınca çekirdek ×200–×500.
Spin kazancı (yollar × ödeme × disk) bahsin 0,01 katına aşağı yuvarlanır; ödeme birimi bahsin binde biri (0,004×–0,300× / yol).
Jaguar savaşçı maskot kazançta kalbini tahtaya fırlatır, büyük kazançta sıçrar, çarpanda kükrer. Ayrıntı ve kararlar `TASARIM.md`, `SEF-NOTLARI.md`.

- **War Drums** 3× (aç/kapa ante): BONUS ~5 kat sık.
- **Obsidian Strike** 100× (aç/kapa, tek spin): disk ×10'dan, 1. makara tam WILD, kazanana kadar yeniden döner (her alım öder).
- **Fifth Sun** 100× (3 BONUS / alım): 8 FS, disk hiç sönmez.
- **Feathered Serpent** 300× (4 BONUS / alım): 8 FS, yılan her spinde 1–2 hücreyi WILD yapar.
- **Night of the Jaguar** (5+ BONUS ya da Mystery, satın alınamaz): 12 FS, düz 7×6 tahta (117.649 yol), disk ×10'dan, en az 300×.
- **Mystery Sun** 300× (aç/kapa): bir spin; düşen BONUS sayısı sonucu verir, tam %25 boş / %33 Fifth / %34 Serpent / %8 Night.
  Kart ve levha yok; 2 BONUS ekrandayken kalan makaralar yavaşlar.

## Matematik (`math/report.json`, `node math/verify.js` → "All checks passed.")
| Mod | Fiyat | RTP | İsabet | Maks. kazanç | Maks. kazanç sıklığı |
|---|---:|---:|---:|---:|---:|
| base | 1× | %96,22 | 1/2,81 | 10.000× | 1/3.843.630 |
| ante (War Drums) | 3× | %96,22 | 1/2,74 | 10.000× | 1/452.536 |
| strike (Obsidian Strike) | 100× | %96,22 | 1/1 | 10.000× | 1/2.985 |
| fifth (Fifth Sun) | 100× | %96,22 | 1/1 | 10.000× | 1/45.229 |
| serpent (Feathered Serpent) | 300× | %96,22 | 1/1 | 10.000× | 1/2.000 |
| mystery (Mystery Sun) | 300× | %96,22 | 1/1,19 | 10.000× | 1/1.101 |

- Maks. kazanç her modda doğal turla. Taban std 19,7 (AW yüksek oynaklık).
- Mystery gizli sonuç (Night): en az 300× = fiyat, p10 540×, medyan 1.474×, fiyat altı %0.
- Risk (yerel hesap): P(≥5.000×) en çok Mystery %0,60, P(≥10.000×) en çok Mystery %0,09; `report.json` `checks` hepsi true.

## Paket
`python tools/package-release.py` → `release/v0.1.0/`: ön yüz 414 dosya 9,0 MB (zip 7,8 MB), matematik 13 dosya 270,8 MB
(zip 246,4 MB), mağaza görselleri 11 dosya 15,3 MB; ayrıntı `manifest.json`. Kullanılmayan 28 kaynak (maskot parça görselleri, atlasta) pakete girmez.
Paket kapıları: math doğrulandı, `checks` tam koşu 0 FAIL ve oyun dosyalarından yeni, ui-olcum geçti, kanıt geçti, ses denetimi kırmızı 0,
`index.html` dış kaynak yüklemez.

## Studio'da yapılacaklar (sahibin sözüyle)
1. Oyun oluştur (`jaguar-heartbreak`), matematik zip'i (Math) ve ön yüz zip'i (Front end) yükle, ikisini yayınla.
2. Play Game ile birkaç spin; bir alım ve Mystery.
3. Kapak/kutucuk katmanları `store/` (kapak kuralları `kapak-tiklanma.md`).
4. Gönderimden önce `qa/AI-REVIEW.md` "Kişinin bakacakları" listesi.

## Doğrulanmadı
Sesler kulakla dinlenmedi; gerçek telefon, Safari/Firefox, Studio RGS'i ve ekran kartlı fps denenmedi; yılanın ağız noktası görselden tahmin.
