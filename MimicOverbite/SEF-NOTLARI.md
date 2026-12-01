# Şef notları — AW21 Mimic Overbite (27 Kasım 2026)

## K1: A seçeneği kabul (karar: şef)
Ağzını açmış hazine sandığı canavarı; kapaktaki 7 diş her sütunun çarpanı. Mekanik ailesi: **Küme (komşu küme) + tumble + sütun
diş çarpanı**. Tekrar yasağı denetimi: AW'nin son 3 mekaniği Hat / Yol / 5×5 bulmaca → Küme serbest. HYÖ-T ★ ailesi ("8+ her yerde öder,
düşen çarpan sembolleri toplanır") değil: ödeme komşuluk ister, çarpan düşen sembol değil sabit sütun dişidir. Boogie Bolt (7×7 küme +
karo çarpanı) en yakın oyunumuz; fark: çarpan tahtanın üstündeki dişlerde, maskot tahtanın kendisi ve ısırarak çarpanı büyütür.

## K2: kabul (karar: şef, `gorsel-kurallar.md` §6 ile)
`K2-stil-karesi.jpg` (k2_v3) 8/8. Gördüğüm: dolgun hacimli stilize boyama, sandık = çerçeve, gözler kapakta, dişler sütunların tam
üstünde (altın dişte x2/x5), WILD altın takma diş, BONUS kilit rozeti, net ayrı renkli düşükler ve yüksekler; arka plan zindan,
tahtadan parlak ve sade.
Oyunda uyulacaklar:
1. **Bar bölgesi (Underdog dersi):** dil ve yerdeki altınlar bara çarpmasın. Tahtanın altı kalın sandık tabanı; bar bunun altında/üstüne
   binerek, koyu sakin taş zeminde durur. Dil tabanın önünden yana sarkabilir ama bar levhasının arkasına/altına girmez.
2. Tahta + çerçeve ≥ %74 Y (karede %89,7); hücre kare; logo sol üst ~%20 G.
3. Arka plan camgöbeği baskınlığı soldurulsun (canlı piksellerde tek ton kutusu %67 → ≤ %48), ışık huzmeleri yavaş yaşasın.
4. Diş = çarpan her an okunur (boyalı rakam atlası, kodla); altın dişe dönüşüm ve büyüme animasyonun kalbi.
5. Kapak hareketi: menteşede tek parça dönüş, öngerilim → ısırık → sekme → oturma; dil ağırlıklı ve gecikmeli takip. Kopan/kayan parça yok.
6. Mor: sandık moru ile mor kurukafa sembolü aynı tonda olmasın (kurukafa başka renge).

## v0.3.0 (29 Kasım 2026): 28 Kasım reddi üzerine hareket düzeltmesi (AW21 ajanı, `orkestra/ORTAK-29kasim.md`)
Kararlar (karar: ajan):
- **Arka plan:** titreşen meşale/sis/yan toz kaldırıldı; yerine fener (sarkaç, zincirin ucunda), büyük ve yavaş zincirler + duvar gölgeleri,
  gezinen ay huzmesi + geçen bulut, zincir/fener paralaksı, 6–12 sn'de bir yarasa. Gerekçe: hakem titreşimi "durağan" saydı; büyük, yavaş,
  okunur ve temaya ait hareket istendi. Yeni sanat tek istekle (fener + yarasa gövdesi + iki kanat, 0,178 $).
- **Yarasa sessiz:** ElevenLabs'te 3 ifade, 8 çekim (112 kredi) denendi, master yalnız 1 çekimi geçirdi (diğerleri 150 Hz altı gümbürtü ya da
  7 kHz üstü cızırtı). Tek çekimli "land" olayı `ses-denetim`'de kırmızı ve 6–12 sn'de bir aynı örnek tekrar ederdi; olay paketten çıkarıldı,
  ham çekimler `ses/kaynak/ham`'da duruyor.
- **Ortam döngüsü kapatıldı:** `ambience` (rüzgâr + su şırıltısı) ölçümde gürültü yatağı (düzlük 0,127, seviye sapması 4,5 dB). Vampire Teller'in
  "constant hissing sound" retine aynı tür ses yol açtı; oyun artık sürekli ortam yatağı çalmıyor (dosya pakette kalır, çağrılmaz).
- **Sandığın bütün gövdesi** (kapak + tahta + duvarlar) ayağından zıplar/ezilir: tahta ve gövde kuklanın parçaları arasına konduğu için kuklanın
  `$root`'u onları taşımıyor; sahne kuklanın `view`'ini ayak noktası etrafında ölçekler (bükme yok, tek parça). Ezilme en çok %4, zıplama en çok 20 px yukarı (bara inmez).
- **Boşta hâller** kuklanın `fidgets`'i yerine sahnenin zamanlayıcısıyla: tur sürerken ve bonusta esneme/tıklatma oynamasın diye.
- **Logo hatası** (v0.2.x'te de vardı): logo parıltısı logoyu maske yapıyordu, kit `tarama` bitince maskeyi bırakmadığı için logo boşta ekrandan
  kayboluyordu. Oyun tarafında kopya maskeyle çözüldü. Kitte de düzeltilmeli (`efekt.js` `tarama`: dış maske verildiyse bitince `v.mask = null`);
  kit dosyasına yazmadım (görev sınırı), şefe raporda.

## 1 Aralık 2026: sosyal mod kazanç tablosu denetimi
Underdog Issue ("The win table is missing in Social Mode") üzerine yayındaki/son paket sahte RGS'te USD ve XGC+social ile karşılaştırıldı: Game Info'nun 6 bölümü ve Symbol Wins tablosu (sembol, resim, satır, tutar) iki modda aynı, TAMAM; paket değişmedi. `tools/checks.js` `social` grubuna kalıcı karşılaştırma denetimi eklendi (geçti). Kanıt: orkestra/kanit30/sosyal-tablo-*.jpg. karar: ajan (oyun kodu bozuk değil, sürüm yükseltilmedi).
