# AW27 Werewolf Curfew — K2 denetimi (2 Aralık 2026)

Ölçüm: `python orkestra/referans/bizim-fark-olcum.py <kare> ox0 oy0 ox1 oy1 ix0 iy0 ix1 iy1 6 5` (1280×720).
- `k2-dizilim.png`: dış kutu 223,0–1047,634 · ızgara 366,123–912,578 (kare hücre 91 px, sembol kutusu 80 px = %88).
- `k2-kare.png` (model çıktısı `k2_v2`, olduğu gibi): dış kutu 205,0–1065,662 · iç alan 314,128–964,604 (hücre 108×95).

## (a) HEDEF-TARZ §3 eski tarz belirtileri
| Belirti | Durum |
|---|---|
| Maskot tahtanın yanında durur, dokunmaz, iş yapmaz | **yok**: kurt adam çerçevenin sağ üst köşesini kırıp çıkıyor, eli sağ kapı direğini delip meşeye kazıyor |
| Yarı gerçekçi / yağlı boya / gerçek insan (oyun ekranı) | **yok**: dolgun hacimli karikatür boyama, ince koyu kontur (kapak muaf; kapak yarı gerçekçi) |
| Altın-kahve tek ton, koyu ciddi hava, her hücre ayrı çerçevede | **yok**: sıcak ton payı %22; gece mavisi baskın; hücre kutusu yok, yalnız kalas aralıkları |
| İnce serifli aynı altın harfler | **yok**: tombul meşe tabela harfleri, beş ayrı doygun renk |
| "Logo sol üst + tahta + sağda yarım boy maskot" kalıbı tek başına | **yok** (sınırda): maskot sağda ama çerçevenin parçası, gövdesi kapının arkasında, eli iş yapıyor; fikir kapıda (barikat + ay penceresi) |
| Tahta süslü kapı ama iş görmüyor | **yok**: kapı = barikat (kurt içeride), ay penceresi çarpan, kazıma = kazanan hat |
Kıyas: `kiyas-eski-yeni.jpg`'nin yanında alt iki sıraya (hedef) ait görünüyor (kontrol sayfası `orkestra/kanit02/AW27-k2.jpg`).

## (b) gorsel-kurallar §6 sekiz madde
| # | Madde | Dizilim | K2 karesi | Sonuç |
|---|---|---|---|---|
| 1 | Tek cümle okunuyor, maskot tahtaya değip iş yapıyor | evet | evet | geçti |
| 2 | Tahta + çerçeve Y ≥ %80; siyah/boş şerit %0 | **%88,1** (üst %0, alt %88,1); boş siyah %0,0; alt %16 boş siyah %0,0 | %91,9 (eşik bar şeridine 26 px giriyor) | geçti (oyunda dizilim ölçüsü) |
| 3 | Sembol doluluğu ≥ %84; tek nesne, ayrı renk/siluet; 60 px okunur | **%86** (uzun kenar ortancası); kaplama %46; 25 altı hücre 0/30; 60 px şerit `semboller-tahta.png` altında, 12'si gözle ayrılıyor | %100 (iç alan kare değil, ölçü anlamsız; gözle ~%88) | geçti |
| 4 | Koyu ≤ %15, canlı ≥ %12, tek ton ≤ %40 | koyu **%4,0** · canlı **%32,3** · sıcak (10–50°) **%22** · en büyük ton kutusu %49 (gece mavisi) | %8,5 · %36,5 · %25 · %41 | geçti (en büyük ton kutusu mavi; bilgi) |
| 5 | Arka plan tahtadan parlak, az ayrıntılı | zemin V 67,0 / tahta V 43,1 = **1,55×**; ayrıntı oranı 0,76 | 67,0 / 53,4 = 1,25×; 0,67 | geçti (dizilim); karede tahta, sembol parlaklığıyla 1,25× |
| 6 | Karikatür; fotoğraf gerçekçiliği yok; AI kusuru yok | — | logo yazımı doğru ("WEREWOLF CURFEW"); el 4 parmak + başparmak, tırnaklar çerçevede; anlamsız yazı yok; fazladan uzuv yok | geçti; kurşun K2'de kesik (sayfadaki tam kurşun kullanılacak) |
| 7 | OYUNLAR.md ve bu dalgadan farklı | aşağıda (c) | | geçti |
| 8 | Model yerleşimi tutmazsa kodla dizilim | `k2-dizilim.png` (`art/gen/k2_dizilim.py`, ek görsel çağrısı yok) | | yapıldı |
Ek ölçüler: tahta genişliği **%64,4 G** (taş söveler + barikat kalasları dahil; referans %40–58) → oyunda söveler inceltilebilir; merkez x %49,6.

## (c) Fark
Bu dalga: Jaguar (piramit, obsidyen-yeşim), Genie (pirinç lamba, turkuaz-macenta), Octopus (bordo çuha masa), Medusa (taş kaide), Rat (dökme demir ızgara);
bizimki gece mavisi-gümüş köy hanı kapısı + iki ayaklı kurt adam. OYUNLAR.md'de en yakın Hellfetch (yeraltı kapısı + üç başlı mor köpek, Yol, baş tahtanın
üstünden sarkar): ortam (köy meydanı/han), tür (gri-mavi kurt adam, gece takkeli hancı), mekanik (Hat + ay evresi) ve yerleşim (köşeyi kırıp çıkan baş + direği delen kol) farklı. Bonelegs'ten farkı: orman/kulübe yok, taş köy evleri ve kilise kulesi.

## (d) Harcama (`art/gen/spend.jsonl`, OpenAI doğrudan, `gpt-image-2.6-sunburst`, tahmini)
| Çağrı | Ayar | $ |
|---|---|---:|
| k2_v1 | 16:9 medium | 0,0360 |
| k2_v2 | 16:9 high, ref k2_v1 | 0,0506 |
| semboller_v1 | 4:3 high, şeffaf, ref sembol kırpması (karaktersiz) | 0,0618 |
| maskot_v1 | 2:3 high, şeffaf, ref kurt kırpması | 0,0504 |
| kapak_v1 | 3:4 high | 0,0508 |
| **Toplam** | tavan 0,45 $ | **0,2497** |
