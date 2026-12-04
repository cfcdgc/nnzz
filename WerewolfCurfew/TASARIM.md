# Werewolf Curfew — tasarım (AW27, AsteraWorks)

Kod AW27 · slug `werewolf-curfew` · port P=8820 (8820–8829) · sürüm 0.2.0 · marka aw. Durum (2 Aralık 2026): **K2 onaylandı, matematik bitti
(`math/DURUM.md`), sanat ve ses bitti, birleştirme yapıldı** (sahne `game/sahne-oyun.js`, oyun `game/oyun.js`; notlar `NOTLAR.md`, yükleme `YUKLEME-TR.md`), testler yeşil, paket `release/v0.1.0/`;
Studio'ya yüklenmedi.
Kurallar ve sayılar matematiğin: `math/OLAYLAR.md`, `math/report.json`. Aşağıdaki §2 K1 taslağıdır; çelişkide matematik geçerli.

## 0. Kararlar tablosu
| Tarih | Kim | Karar | Gerekçe |
|---|---|---|---|
| 2 Ara 2026 | şef (K1) | Werewolf Curfew; Hat ailesi, 6×5, 40 sabit hat; pençe wild çarpanı + ay evresi çarpanı | K1 §2 AW27-A önerildi, şef 6'lı seti kabul etti (`orkestra/k1-2aralik/K1.md`) |
| 2 Ara 2026 | şef | Köy meydanı / han kapısı okunmalı (orman kulübesi değil, Bonelegs'e benzemesin); kurt iki ayaklı kurt adam (Hellfetch'in köpeğine benzemesin) | görev brifi |
| 2 Ara 2026 | ajan (K2) | Hikâye: köylüler kurt adamı **hanın içine** kilitleyip kapıyı barikatlamış; kurt adam eski hancıdır (çizgili gece takkesi, yırtık ekose gömlek) | "Tahta kapıdır, kurt arkasında" fikri böylece mantıklı ve komik; tavırlı + mizah (AW dili) |
| 2 Ara 2026 | ajan (K2) | Kurt adam kapı çerçevesinin **sağ üst köşesini kırıp başını çıkarır**, sağ kolu sağ kapı direğini delip pençesiyle meşeye kazır; gövdesi görünmez | maskot tahtaya fiziksel değer ve iş yapar; Hellfetch'in "tahtanın üstünden sarkan baş" düzeninden farklı; montaj: delik kenarı kıymıkları kesim çizgisini örter |
| 2 Ara 2026 | ajan (K2) | Ay penceresi: kapı üstündeki taş lentoda yuvarlak cam, çevresinde beş evre çivisi (yeni → hilal → yarım → şişkin → dolunay) | çarpan nesnenin parçası; oyuncu evreyi pencereden okur |
| 2 Ara 2026 | ajan (K2) | Semboller: düşük tombul meşe tabela harfleri (10 mavi, J yeşil, Q mor, K kırmızı, A sarı, demir çivili); yüksek beş tek nesne: gümüş kurşun (buz mavisi), kırmızı başlık (kırmızı), korkmuş kuzu (beyaz), meşale (turuncu), kurtboğan (mor); WILD = amber madalyondan çıkan kurt pençesi; BONUS = uluyan kurt silüetli dolunay | ayrı ana renk + siluet; temanın malzemesi (han tabelası, köy eşyası) |
| 2 Ara 2026 | ajan (K2) | Önerilen değer sırası (matematik ajanı değiştirebilir): H1 gümüş kurşun · H2 kırmızı başlık · H3 kuzu · H4 meşale · H5 kurtboğan | kurşun kurt adam avının simgesi; kurtboğan en sık (mor, Q ile ton yakın ama siluet farklı) |
| 2 Ara 2026 | ajan (K2) | Oyunda hücre kare (~91–100 px); kapı iç alanı ızgaradan geniş kalırsa iki yanda düz kalas payı | K2 karesinin iç alanı 650×476 (kare değil); ölçüm kare hücrede yapıldı (`art/k2/k2-dizilim.png`) |
| 2 Ara 2026 | matematik | Ay: dark ×1 · new ×1 · crescent ×2 · half ×5 · gibbous ×10 · full ×25 (+ blood ×100 yalnız Unhinged); her kazanan hat bir evre; tabanda spin karanlık başlar | `SEF-NOTLARI.md` matematik bölümü |
| 2 Ara 2026 | şef | Maskot montajı zorunlu düzeltme: baş gövdeye bağlı, kıymıklar boynun önünde, omuzlar kapının arkasında, `hole_rim` kolun önünde | Vampire Teller "not assembled properly" riski |
| 2 Ara 2026 | ajan (birleştirme) | Tam gövde görseli üretildi (0,059 $), gövde çerçevenin arkasında, baş/yele gövdenin çocuğu; boşta nefes + kulak/kol, tepkilerde tahtaya pençe/uluma (≥ 60 tasarım px) | koordinatör notu "yalnız yüz değişiyor = Poor animations"; ölçüm `qa/kanit/maskot-hareket.json` |
| 2 Ara 2026 | ajan (birleştirme) | Unhinged'de kapı büyümez: 6 satır aynı ızgara yüksekliğine (hücre 73,3 tasarım px); 50 hat; ay penceresinin solunda "300x" taban yazısı | tahta + çerçeve ≥ %74 Y her iki satır sayısında korunur |
| 2 Ara 2026 | ajan (birleştirme) | Hat resimleri kurallarda SVG (40 / 50 hat); overtime kitin retrigger kancasıyla (+1) | kitte hat bloğu ve ayrı kanca yok |
| 2 Ara 2026 | ajan (birleştirme) | Boşta logo nefesi, lentoda ay ışığı, sol direkte fener ışığı | boşta hiç kıpırdamayan blok %13,1 → %10,2 (hedef ≤ %12) |
| 2 Ara 2026 gece | şef (düzeltme turu) + ajan | v0.2.0 ön yüz: kurt tek parça yeniden boyandı (2 kol, 2 el, havada parça yok); her bonusa kendi tam ekran giriş sahnesi; hatlar spin bitince ~1,5 sn'de söner; Mystery karartması ≤ %35. Matematik bu turda Mystery 2 sütun kuralı için ayrı ajanda değişti | sahip: "üç kollu, yapıştırılmış yaratık", "bonus kartı amatör", "hatlar ekranda kalıyor" (`orkestra/k2-2aralik/DUZELTME-2aralik-gece.md`) |

## 1. Tek cümlelik fikir
Tahta, sokağa çıkma yasağında köylülerin kurt adamı içine kilitleyip barikatladığı hanın meşe kapısıdır; kurt adam kapının köşesini kırıp
başını çıkarır, pençesini kapı direğinden geçirip her kazanan hattı kapıya kazır ve kapının üstündeki yuvarlak ay penceresinde ay bir evre dolar.

## 2. Kurallar (K1'den; ayrıntı ve sayılar matematik aşamasında)
- 6×5, 40 sabit hat. Kazanan hat kalaslara pençeyle kazınır.
- Pençe wild: kurt adam spin başında 0–3 hücreye pençe geçirir (×2/×3/×5, aynı hatta çarpılır).
- Ay penceresi: yeni ay ×1 → hilal ×2 → yarım ×5 → şişkin ×10 → dolunay ×25; her kazanan hat bir evre; spin toplamını çarpar; tabanda spin sonu sıfırlanır.
- Modlar (AW düzeni): Ante **Howl** 3× · tek spin **One Bad Night** 100× · normal **Curfew Bell** ~100× · süper **Full Moon** ~300× ·
  Mystery **Mystery Moon** 300× · gizli **Unhinged** (satılmaz; kapı menteşeden sökülür, 6×6, 50 hat, kanlı ay ×100). RTP %96,15–96,30, maks. 10.000×.

## 3. Görsel (K2)
Teslimler `art/k2/`; istemler `art/gen/istem/`; ham çıktılar `art/gen/raw/`; dizilim betiği `art/gen/k2_dizilim.py`; denetim `art/k2/K2-DENETIM.md`.
Palet: gece mavisi + ay gümüşü + meşe kahvesi; sıcak turuncu yalnız fener, meşale sembolü ve kurdun gözü.
