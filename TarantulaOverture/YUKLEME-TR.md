# Tarantula Overture — yükleme notu (AW44, AsteraWorks)

> **Durum (4 Aralık 2026): v1.0.0 = Math v1 + Front v1, paket `release/v1.0.0/`.** Kit ui-core 0.4.0 + aw skin.
> **4 Ara onaya gönderildi** (`astera-works/tarantula-overture`, Math v1 + Front v1 = bu paket; yeni karşılama kartı Studio oynatıcısında
> görüldü; Only on Stake, %10 Profit Share). Kapak gradyanı `#9e2a5e` (`store/KAPAK.md`'deki `#661B3A` Studio'nun "koyu renk kullanma"
> uyarısına takıldı), başlık genişliği 2. Kod `oyunlar/2aralik` dalında.
> Tasarım `TASARIM.md`, kararlar ve "karar: ajan" listesi `SEF-NOTLARI.md`, şef tabakası `qa/SEF-TABAKA.jpg`.

## Oyun
Terk edilmiş bir operanın sahnesi. Tahta proscenium'a gerilmiş dev bir örümcek ağıdır (7×6); örümcek kraliçe (belden yukarısı opera divası,
aşağısı tarantula) kemerin tepesinde oturur, sekiz bacağıyla çerçeveyi tutar, ipek ipi arp teli gibi çekip ağı titretir.
- **İpek yol:** 1. sütundaki her sembol aynı sembol ya da WILD taşıyan komşu hücrelerden (yukarı/aşağı/sol/sağ) yol örer; 4. sütuna ya da
  ötesine ulaşan yol en uzak sütuna göre öder (4/5/6/7), sembol başına tek yol. 10 ödeyen sembol (10 J Q K A, Glasses, Rose, Vial, Mask,
  Chandelier); WILD yalnız 2–7. sütun; COCOON sütun başına en çok bir, ödemez.
- **Çiy damlaları** ağın düğümlerinde (×2 … ×100): dört hücresinden en az ikisi yoldaysa damla yola katılır ve çarpar.
- **The Queen's Pluck (imza olay):** taban spinlerin %12,06'sında kraliçe ipi çeker, 1–3 damla düşer. İlk 30 sn'de kesin görünür: oyun
  açıldıktan ~3 sn sonra kraliçe boşta damlasız bir pluck yapar (`checks acilis`).
- **The Queen's Drop** (bonus): kemerin ortasındaki taçlı damla sayacı perdenin başlangıç değeriyle yanar, hiç sıfırlanmaz; katılan her
  damla önce ona eklenir, sonra spinin bütün yolları × Queen's Drop öder.
- **Three Acts (ek bonus, yalnız alımda):** aynı fiyatla üç perde: Aria (15 spin, ×1'den, çok küçük damla), Duet (10 spin, ×2'den),
  Finale (6 spin, ×5'ten, az ama iri damlalar ağda kalır). Doğal 3 COCOON ve Mystery'deki 3 COCOON her zaman Duet.
- **Black Opera** (4 COCOON ya da alım 300×): 10 spin, ×5'ten, damlalar kalır ve her spin büyür. **Opening Night** (5 COCOON ya da Mystery %8,
  satılmaz): 12 spin, ×10'dan, yollar iki yönden okunur, tur en az 300× (ENCORE). **One Bite** tek spin: kraliçe bütün ağı çeker, ×20'den.
- **Mystery Cocoon** kartsız: 1. ve 2. sütunda birer COCOON, 3–7. sütunlar tek tek iner; sonucu yalnız COCOON sayısı söyler. Paylar tam
  %25 bonus yok · %33 Duet · %34 Black Opera · %8 Opening Night (kurallarda yazılı). Opening Night sonucu fiyatın altında ödemez.
- Mod adları oyunda, replay kartında ve `publish/index.json`'da aynı: base "Base game" · ante "Silk Thread" · bite "One Bite" · aria "Aria" ·
  duet "Duet" · finale "Finale" · black "Black Opera" · mystery "Mystery Cocoon"; gizli "Opening Night".

## Matematik
`node math/verify.js` → "All checks passed." (`math/validation.json`). Sayılar yalnız `math/report.json`'dan.

| Mod | Fiyat | RTP | İsabet | Maks. kazanç | Maks. kazanç sıklığı |
|---|---:|---:|---:|---:|---:|
| base (Base game) | 1× | %96,22 | 1/2,52 | 25.000× | 1/7.093.907 |
| ante (Silk Thread) | 3× | %96,22 | 1/2,47 | 25.000× | 1/1.241.396 |
| bite (One Bite) | 100× | %96,22 | 1/1 | 25.000× | 1/19.262 |
| aria (Aria) | 100× | %96,22 | 1/1 | 25.000× | 1/131.813 |
| duet (Duet) | 100× | %96,22 | 1/1 | 25.000× | 1/103.526 |
| finale (Finale) | 100× | %96,22 | 1/1,002 | 25.000× | 1/27.055 |
| black (Black Opera) | 300× | %96,22 | 1/1 | 25.000× | 1/26.409 |
| mystery (Mystery Cocoon) | 300× | %96,22 | 1/1,21 | 25.000× | 1/54.294 |

- Tabanda bonus 1/282 spin (Duet 1/294 · Black Opera 1/7.891 · Opening Night 1/76.504); Silk Thread'de 1/47.
- Studio "Volatility" (taban lookup std) 30,08 → High beklenir. Risk (yerel hesap): P(≥5.000×) en çok Mystery %0,54, P(≥10.000×) %0,08;
  ETL>40× en çok 0,56 (ante); bütün `report.checks` true.

## Paket
`python tools/package-release.py` → `release/v1.0.0/` (bütün kapılar yeşil):
- `TarantulaOverture-v1.0.0-frontend.zip` (Front end, 476 dosya, 11,0 MB; dışarıda kalan yalnız `KITLER.json`, `ui/SURUM.json`),
- `TarantulaOverture-v1.0.0-math.zip` (Math, 17 dosya, 186,1 MB: `index.json` + 8 mod × kitap + lookup),
- `TarantulaOverture-v1.0.0-store-art.zip` (`store/`: 3:4 ve 16:9 parlak arka plan + şeffaf ön plan, önizlemeler).
Klasörler `frontend/`, `math/`, `store-art/` aynı içerik; `manifest.json` dosya özetleri.

## Testler (4 Aralık 2026, başsız Edge, kitin sahte RGS'i, sessiz)
- `node math/verify.js`: All checks passed. `node tools/checks.js` tam koşu: **126 kontrol, 0 FAIL** (`qa/checks/checks.json`).
- `ui-olcum aw`: 10 boyut, 820 ölçü, 0 hata. Kit `kabuk-test popout` (400×225, 640×360): 112/112.
- `kanit.js` 6/6 (denetim, şerit 24, maskot 8 durum, geçiş, hareket, ölçüm). Boşta durağan blok (bar dışı, en kötü 1 sn) **%11,96**.
- `eklem-denetim`: spider_queen 79 poz, **0 kırmızı**, 4 sarı (`qa/eklem/`). `klip-denetim`: ihlal yok.
- `ses-cakisma` taban, mystery, mystery-slam, bonus, buyuk: **ihlal yok** (`qa/ses/cakisma.json`). `ses-denetim`: sarı, 0 kırmızı.
- Kare hızı (başsız Edge, GPU): boşta 159,9 fps (p95 6,5 ms), büyük kazançta 159,1 fps; yazılım çizimiyle 33–35 fps.
- Tahta + çerçeve 16:9'da yüksekliğin %76,2'si, bara girmez. Social tarama temiz, SC/GC'de "$" yok, para gösterimi 9 para birimi.
- `qa/AI-REVIEW.md`: 40 PASS, 0 FAIL, 2 kişi bakışı (217, 253). `qa/STUDIO-52.md`: 42 madde, 36 hazır, 6 kişi, 0 risk.
- Şef tabakası `qa/SEF-TABAKA.jpg`.

## Harcama
Görsel 1,161 USD (tavan 1,85). Ses ElevenLabs defteri 2.144 / 2.700 kredi (kural 30; müzik kısmı tahmin).

## Denenmeyenler
- Gerçek Studio RGS'i (yalnız kitin sahte RGS'i), gerçek telefon, Safari/Firefox.
- Seslerin kulakla dinlenmesi (ses denetimi yalnız ölçü); bonus müziğindeki sözsüz soprano sesinde söz çıkmadığı doğrulanmadı.
- Görünür, gerçek bir tarayıcıda kare hızı (ölçüm başsız Edge'de).
- Mağaza kutucuğu ve kapağı Studio editöründe kurulmadı (`store/`, `store/KAPAK.md`).
