# Fare Kral — montaj planı (K2, 2 Aralık 2026)

Kaynak resim: `maskot-tam.png` (1024×1536, şeffaf; `art/gen/raw/maskot_v1.png`). Oyundaki poz: kral ızgaranın **sağ direğinin
arkasında** durur, sol pençesi sağ üst köşeye kanca gibi takılı (pençe çerçevenin **önünde**, gövde **arkasında** çizilir);
sağ eliyle sikke fırlatır; kuyruğu kalçasının arkasından çıkar, direğin dışından aşağı iner ve sağ altta çete fareleriyle düğüm olur.
Mesh bükme yok; parçalar kesilir, eklem kenarları kostüm/gövde kenarının **altında** kalır (Vampire Teller dersi).

## 1. Kesilecek parçalar (alttan üste çizim sırası; sıra hiç değişmez)
| # | Parça | Eklem / pivot | Neyin altında kalır |
|---|---|---|---|
| 1 | Kuyruk (3 parça: kök, orta, uç; altın halkalar eklem yerinde) | kök kalçanın arkasında | gövde + pelerinin altında; segment birleşimleri altın halkanın altında |
| 2 | Sağ bacak, sol bacak | kalça | kürklü göbek alt kenarının altında |
| 3 | Gövde (göbek + göğüs) | kök | — |
| 4 | Pelerin arka parçası (sağ/sol kanat ayrı, rüzgârda yavaş salınım) | omuz | kürk yakanın altında |
| 5 | Sağ kol (üst kol + ön kol/el ayrı; sikke ayrı sprite) | omuz, dirsek | omuz kürk yakanın altında; dirsek pelerin kenarının altında |
| 6 | Sol kol (kalkık; üst kol + ön kol + kanca pençe) | omuz, dirsek | omuz kürk yakanın altında |
| 7 | Altın zincir (2 parça, yaylı sarkma) | boyun | — (yakanın üstünde, gövdeyle birlikte) |
| 8 | Kürk yaka | boyun | — (omuz eklemlerini örter) |
| 9 | Baş (kafa + kulaklar ayrı: yırtık kulak küpeyle sallanır) | boyun | yaka kenarının altında |
| 10 | Taç (kaşık + gazoz kapağı) | başın üstü | — (yaylı gecikmeyle başı izler) |
| 11 | Yüz katmanları: göz (kırmızı parlama), kaş, ağız/altın diş, bıyık | baş | — (göz kırpma ve ağız yalnız `tex` takası) |
| 12 | Çete fareleri × 4 (+ bonus için fazladan pozlar): her fare tek parça + ayrı kuyruk | kuyruk düğüme girer | kuyruk ucu düğümün **altında** |
| 13 | Düğüm (tek parça, her yeni farede bir boy büyür) + pirinç künye (çarpan yazısı canlı, boyanmış rakam) | — | — |
Yüzü örten nesne yok (sikke yüzün dışında, sağda); kopuk uzuv yok (her kol omuzda yakanın altına girer).

## 2. Tepkiler (her hareket her karede hesaplanır, ease + overshoot; `tex` takası yalnız göz/ağız)
- **Boşta:** göğüs nefesi (3,5 sn), pelerin ve kuyruk ucu yavaş salınım, 4–7 sn'de bir göz kırpma, ara sıra sikkeyi baş parmakla
  fırlatıp yakalama (sikke yay çizer, el öngerilimle iner), bakışı en büyük sembole kayar. Çete fareleri düğümde hafifçe sallanır.
- **Spin:** kanca pençe ızgarayı sıkar (parmaklar kapanır), gövde öne eğilir, taç gecikmeyle sallanır.
- **Küçük kazanç:** pençeyle kazanan kümeyi "çeker" (kol öngerilim → aşağı çekiş → oturma), sırıtış genişler.
- **Tumble / çarpan +1:** yeni çete faresi tahtanın kenarından kayıp düğüme atlar, düğüm bir boy şişer (squash & stretch), künye
  çarpılıp döner, yeni sayı damga gibi oturur; kral kuyruğunu çekip düğümü sıkar.
- **Büyük kazanç:** iki eliyle sikke yağmuru savurur, başını geri atıp güler (altın dişler parlar), pelerin geniş açılır.
- **Bonus girişi:** logar kapakları kalkar, kral direğe tırmanıp tahtanın üstüne çıkar, taç havaya zıplar ve iner.
- **Spin sonu (çarpan dağılır):** çete fareleri düğümden çözülüp kaçar (her biri ayrı yöne), kral omuz silker.

## 3. Riskler
- 4–8 farenin kuyruğu düğüme girer: her kuyruk ucu düğümün altında olmalı; düğüm büyüdükçe uçlar görünmez (montaj testi gerekir).
- Kralın gövdesi direğin arkasında: dizilimde direk gövdenin ~%25'ini örtüyor; oyunda kral biraz daha sola, pelerin direğin önüne
  taşabilir (karar sahne aşamasında, tam boy kontrolle).
- Gearwhisker (teneke kurmalı fare) ile karışmaması için: tüylü, canlı, tehditkâr; oyuncak parçası, anahtar, metal yok.
