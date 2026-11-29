# Mimic Overbite (AW21) — tasarım

Durum (29 Kasım 2026): **v0.3.0** (28 Kasım reddi "Low quality assets": arka plan, sembol kazançları, karakter animasyonu; ses yatağı kapandı). Ayrıntı en altta "v0.3.0". Önceki: Durum (28 Kasım 2026): **v0.2.0** (sahibin 28 Kasım sözleri: diş rakamları, alt zemin, kartsız Mystery, sallanan zincirler; kit ui-core 0.2.4). v0.1.0: 27 Kasım. Ayrıntı aşağıda "v0.2.0" ve `NOTLAR.md`.
> **Sayılar için tek kaynak `math/MATEMATIK.md`** (diş merdiveni ×1→×500, Gold Fillings 6 spin ×5'ten 2 basamak, kilit 3/4/5+ = Feeding Time / Gold Fillings / Open Wide, Open Wide 6→7 satır, yeniden tetiklemede +1, en çok 8). Aşağıdaki "Mekanik (taslak)" ve "Bonuslar" bölümleri K1 taslağıdır; çelişkide MATEMATIK.md geçerli.
Marka AsteraWorks, kit v3 "Mühür" (`node tools/kit-kur.js aw`), port aralığı 8700–8709. Konsept seçenekleri `K1.md`, stil karesi
`K2-stil-karesi.jpg`, istemler `K2-BRIEF.md`, denetim `K2-DENETIM.md`.

## Tek cümle
Tahta, zindanda ağzını açmış bir hazine sandığı canavarının (mimic) ağzıdır; üst çenesindeki her **azı dişi** altındaki sütunun
çarpanıdır ve sandık o sütunda kazanan kümeyi **ısırdıkça** dişi altın kaplanıp büyür.

## Mekanik (taslak; sayılar matematikte ölçülecek)
- **Tahta:** 7 sütun × 6 satır, kare hücre (oyunda ~78–80 px, tahta+çerçeve ≥ %80 Y, ≈ %48–51 G).
- **Ödeme:** 5+ yatay/dikey komşu aynı sembol (Küme) + tumble. WILD (altın takma diş) her kümeye katılır. BONUS = asma kilit (scatter).
- **Diş çarpanları:** kapağın kenarında 7 azı dişi, her biri bir sütunun üstünde; merdiven ×1 (kemik) → ×2 → ×3 → ×5 → ×10 → ×25 →
  ×50 → ×100 (altın taç). Kazanan küme kalkarken dokunduğu her sütunun dişi bir basamak çıkar.
  **Küme kazancı = taban ödeme × (kümenin dokunduğu sütunların diş değerlerinin toplamı).** Taban oyunda dişler spin sonunda ×1'e döner.
- **Küçük taban × büyük çarpan:** ödeme tablosu düşük (5'li küme ~0,1–0,5×), çarpan toplamı bonusta ×250–×500'e çıkar.
- RTP her modda %96,15–96,30, maks. 10.000× her modda doğal turda (AW kuralı).
- Dürüstlük: diş basamakları yalnızca görünen kazançtan gelir; yapay "az kaldı" yok.

## Bonuslar (AW düzeni; payları matematik belirler)
| Kart | Fiyat | Kural |
|---|---:|---|
| Extra Bait (Ante) | 3× | Aç/kapa; asma kilit sıklaşır, bonus ~5–7 kat sık. |
| Gold Crown (tek spin) | 100× | Aç/kapa; 7 diş rastgele ×2–×100 altın taçla başlar; en az bir küme garanti (ödemeyen alım %0); nadir ×250/×500 taç → 10.000× doğal. |
| Feeding Time (normal) | ~100× | 10 bedava spin; dişler sıfırlanmaz. |
| Gold Fillings (süper) | ~300× | 10 bedava spin; dişler ×5'ten başlar, her ısırıkta iki basamak. |
| Mystery Chest | 300× | **v0.2.0: kart yok.** Satın alma spininde düşen kilit sayısı bonusu belirler (3/4/5+); boş sonuç doğal 0–2 kilit. Paylar 25/33/34/8 kurallarda ve alım kartında. |
| **Open Wide** (gizli) | satılmaz | Doğal 4+ kilit ya da Mystery. Her yeniden tetiklemede çene bir satır daha açılır (7×6 → 7×8), dişler kalır. |

## Palet (K2'den)
Arka plan soğuk camgöbeği-mavi zindan (sisli, bulanık, tahtadan parlak; üretimde soldurulup ay ışığı mavi-mora kaydırılacak) ·
sandık koyu erik-mor cilalı ahşap + bakır yeşili (oksitli) bant + pirinç perçin · dil sıcak pembe · gözler limon sarısı ·
tahta zemini koyu erik-bordo (siyah değil) · altın yalnız vurgu: altın dişler, WILD, logo, birkaç sikke.
Semboller: kadeh yakut kırmızı, iksir zümrüt yeşil, safir kraliyet mavisi, kristal kafatası ametist mor; 10 gök mavisi, J limon yeşili,
Q macenta, K turuncu-kırmızı, A güneş sarısı (üretimde J ve 10 tonları yüksek sembollerden biraz daha ayrıştırılacak).

## Maskotun işi
Sandık **tahtanın kendisi**: kapak = üst çene + çarpan dişleri, gövde = çerçeve, alt dudak + dil = alt kenar. Her kazançta kümeyi ısırır
(dişi büyütür), gözleriyle kazanan kümeyi izler, bonus kilidi düşünce gözleri büyür, büyük kazançta altını dille yalar ve geğirip püskürtür.

## Animasyon planı ("Poor animations" en sık ret nedenimiz)
1. **Isırık (her kazanç):** kapak menteşeden 6–8° kalkar (öngerilim, ease-in) → küme sütunlarının üstüne çatırdayarak iner (hızlı) →
   sekip oturur (iki küçük sekme, ease-out) + toz/salya sıçraması. Kapak tek parça, yalnızca dönme + hafif ezilme; gövde bükülmez.
2. **Diş basamağı:** diş parlar, altın kaplama aşağıdan yukarı akar (maske), rakam sayarak değişir; ×100'de taç düşer ve oturur.
3. **Sembol kazançları (her biri kendi hikâyesi):** kadeh devrilip şarap dökülür; iksir mantarı fırlar, köpük taşar; safir döner,
   yüzeylerinde ışık kayar; kristal kafatası çene takırdatır; harfler sıkışıp çiğnenir; WILD takma diş kurulur ve takırdar; kilit
   anahtar deliğinden ışık saçar, açılır.
4. **Gözler:** boşta yavaş göz kırpma ve bakış kayması (sakin), kazançta kümeye kilitlenir, bonus gerilimi anında büyür.
5. **Dil:** zincir parçalı (kemik/bükme yok), boşta yavaş sarkma; büyük kazançta sikkeleri yalayıp geri çekilir.
6. **Geçişler:** bonus girişi = sandık geğirir, ekrana altın püskürür, kit giriş kartı; Gold Fillings'te dişler sırayla altın kaplanır;
   Open Wide'da çene sonuna kadar açılır ve tahta aşağı doğru uzar. Tumble: semboller ağırlıklı düşer, oturur.
7. **Boşta:** sahne sakin ama canlı: ay ışığı huzmesinde yavaş toz, zincirlerin hafif salınımı, gözlerin kırpması; titreşen parçacık sisi yok. (v0.3.0: büyük yavaş hareket: fener sarkacı, gezinen huzme, bulut gölgesi, yarasalar; bkz. en alt.)

## Kararlar
| Konu | Karar | Kim |
|---|---|---|
| Konsept, ad (Mimic Overbite), mekanik ailesi (Küme + diş çarpanı) | `K1.md` seçenek A | ajan (şef onaylar ya da değiştirir) |
| Tahta 7×6, diş merdiveni, bonus adları ve kuralları | taslak | ajan |
| K2 seçimi k2_v3 | `K2-DENETIM.md` 8/8 | ajan |
| Klasör adı `asteraworks/MimicOverbite` | AW21'den taşındı | ajan |
| Matematik sayıları (merdiven ×500'e, Gold Fillings 6 spin, 5+ kilit = Open Wide) | `math/MATEMATIK.md` | matematik ajanı, şef kabul |
| Hücre 76 px, çerçeve %82,8 Y, çerçeve barın 7 px üstünde biter | kapak kodla %80'e yassıltıldı, duvarlar kalasa kırpıldı, taban kirişin alt kavsine indirildi (`art/tools/oyun_hazirla.py`); kapağın üst 10 px'i (kubbe kenarı) ekran dışında | ajan |
| Açılış düşüşü makara sunumu (`Tahta.don`), tumble düşme sunumu | 2+ kilit beklentisi yalnız makara sunumunda var (ekrandaki duruma bağlı) | ajan |
| Isırık = kapak iner (dişler üst satıra girer), kazanan küme ısırıkta yenir (pop) | `bite` olayı `tumble`'ın `removed` hücrelerini çarpma anında patlatır | ajan |
| Diş: ×10'dan altın (kökten uca maskeyle), ×100'den taç, her basamakta %1,5 büyür | rakam koyu boyalı (kitin rakam atlası, ton 0x3a1406) | ajan |
| Dil: dinlenmede ağzın üstünde, kapağın arkasında, ağız maskesiyle kırpılı; olaylarda kayarak çıkar | dil hiç sarkmaz, belirip kaybolmaz | ajan (SEF) |
| Ses: `sum_stamp`, `sym_wild`, `sym_low` takma ad (`count_end` +2, `sym_skull` +4, `pop` +3 yarım ton) | 4 üretim turunda master kapısından geçen 3 çekim çıkmadı; tavan 4.200'ün 3.901'i harcanmıştı | ajan |
| Boşta hareket: kasa duvarında iki meşale titreşimi, iki sis bandı, ışık huzmesinde toz, logo parıltısı, sandık nefesi | bar dışı 4 sn durağan blok %3,7 (hedef ≤ %12) | ajan |

## Oyunda (v0.1.0)
- **Sahne** `game/sahne-oyun.js`: sandık tek kukla (`game/assets/maskot.json`, üreteci `game/anim/uret-maskot.js`): kapak (üst çene) + 7 diş yuvası + gözler (bebek, kapak) + menteşeler + 3 halkalı dil (yaylı); zemin, tahta ve gövde parçaların arasına (`Kukla.araya`). Durumlar: idle (nefes, göz kırpma, etrafa bakma, arada dil ucu), spin, bite/bite_L/bite_R, lick, react_small, react_big, anticipate, bonus, sad.
- **Semboller** `game/assets/semboller/*.json` (üreteci `game/anim/uret-semboller.js`): her biri kendi land/idle/win hikâyesi (10 çiğnenir, J yay gibi sıçrar, Q jöle + delikten ışık, K damga, A boy atar + ışık sütunu, kadeh dolar taşar, iksir mantarı fırlar köpük, safir yüzeylerden ışık, kafatası çene takırdar, WILD üst damak takırdar, BONUS kilidi açılır); klip denetimi ihlal 0.
- **Küme kazancı:** küme çerçevesi + sembol klibi; kümenin sütunlarından dişlere enerji, dişlerden etikete "×toplam" damgası, etiket taban tutardan kazanca sayar.
- **Bonuslar:** her bonus kendi rengiyle iris + amblem + ton katmanı + müzik (Open Wide `hidden`); Gold Fillings'te dişler sırayla altınlanır; Open Wide'da alt çene satır satır iner, sandık bar üstünde kalacak kadar küçülür.
- **Ses** `game/assets/ses/` (50 olay, 238 dosya, 3 müzik), istemler `ses/kaynak/`.

## v0.2.0 (28 Kasım 2026, sahibin sözleri)
| İstek (sahip) | Yapılan | Kanıt |
|---|---|---|
| "x'ler bi karanlık sanki" (diş çarpanları okunmuyor) | Rakam kitin boyalı altın atlası, **boyasız** (eski koyu kahve ton 0x3a1406 kalktı); 8 yönlü koyu kontur kopyası (2,6 px, 0x140605) + gölge (1,8/2,6 px, %60); yükseklik 29 (eskisi 22), uzun değer dişin genişliğine (50) sığdırılır (`disRakam`, `sahne-oyun.js`). | `orkestra/kanit27/AW21-v020-disler.jpg` (1:1 ve 2×, 1280×720'de diş ~62–70 px) |
| Open Wide kartında "renk olarak altlar beyaz" | Arka planın alt bandı (sandığın ayağının ~70 px üstünden ekranın altına) koyu sakin taş: tonlu dikey geçiş + düz koyu dolgu (0x17111d, %68: kart açıkken kitin karartmadığı bar şeridinde zemin, karartılmış duvarla aynı koyulukta), sis şeritlerinin ve parıltıların üstünde, altın yığınlarının altında (`arka.on`, `arkaCiz`). Kod; yeni görsel yok. | `AW21-v020-bonus-giris.jpg` (dikey ve yatay, v0.1.0 bandı kapalı / v0.2.0 yan yana + parlaklık ölçümü) |
| Mystery'de kart dizisi olmasın, heyecan spinde | `hooks.mystery` çağrılmaz, sahne `mystery.kind`'a bakmaz; sandık kıkırdar, satın alma spini oynar, kilitler sütun sütun iner, 2 kilit ekrandayken kalan sütunlar beklentiyle yavaşlar (yalnız duran sütunlar sayılır), 3/4/5 kilit kitin bonus giriş kartını açar. Boş sonuçta kilit sayısı motorda tabanın doğal 0–2 dağılımı (eskiden hep 0). | `AW21-v020-mystery-spin.jpg`, `math/MATEMATIK.md` v0.2.0 |
| Zincirler sallansın (doğru fizik) | Zincir 6 iç içe halka parçası (her biri üsttekinin ayağına asılı: kopamaz), üst bağlantı ekran dışında sabit. Üst parça sarkaç (periyot 3,3 / 3,8 sn, faz farkı 2,1 rad), alttakiler sönümlü yayla gecikmeli izler (takip hareketi). Isırık, büyük kazanç kademesi, çene açılması ve maks. kazanç sarkaca itki verir (mevcut salınım yönünde), sönümle söner. | `AW21-v020-zincir.jpg`, `qa/v020/zincir.json` |

Kararlar (karar: ajan): Mystery olayı kitapta kaldı (veri; sahne sonucu ondan okumaz, gerilim yalnız düşen kilitlerden). Open Wide sonucu her zaman
tam 5 kilit (5–7 değil): kural "5+" ve yalnız boş sonuç istendi; motor değişikliği en küçük tutuldu. Uzun diş değerleri ("x500") küçük
değerlerden biraz küçük yazılır (dişe sığdırma), küçük değerler en büyük boyda.

## v0.3.0 (29 Kasım 2026): 28 Kasım reddi ("Low quality assets")
Hakem yorumu: "The background is too static. The symbol win animations could be improved. Character animations could be improved."
v0.2.x'te boşta ekranın %43'ü titreşen meşale/sis/tozla hareket ediyordu ve yine durağan sayıldı: küçük titreşim hareket sayılmıyor.
| Başlık | Yapılan (kod: `game/sahne-oyun.js`, `game/anim/uret-semboller.js`, `game/anim/uret-maskot.js`) |
|---|---|
| Arka plan | Meşale titreşimi (2 + 2 yan ışık), iki sis şeridi, iki yan toz yayıcısı **kaldırıldı**. Yerine büyük, yavaş, okunur hareket: (1) sağ zincirin ucunda **demir fener** (yeni sanat `bg/lantern`): ağır sarkaç, zincirden gecikmeli (ayrı yay), sıcak ışık havuzu fenerle birlikte duvarda sallanır, mum ışığı yavaş nefes alır (titreme yok); (2) zincirler daha büyük ve yavaş sallanır (7,5° / 5,6°, periyot 4,6 / 5,4 sn) ve duvara **gölge** düşürür (aynı halkalar, koyu, 1,15× açı); (3) yüksek pencereden gelen **ay huzmesi yavaşça gezinir** (±6°, 17 sn) ve yanında ikinci soluk huzme; her 23 sn'de bir ayın önünden **bulut geçer**: huzme söner, büyük yumuşak bulut gölgesi kubbenin üstünden kayar; (4) kamera kayması yavaş ve geniş (22/10 px, 24/29 sn; eski hızlı 0,93 sn bileşen kalktı), zincir ve fener plakadan 1,6× fazla kayar (**paralaks**); (dikeyde zincirler daha yukarıdan sarkar: fener logonun yanında, sandığın üstünde sallanır) (5) her 6–12 sn'de bir **yarasa** (yeni sanat: gövde + iki kanat, omuzdan menteşeli, kanat kökü gövdenin altında) sandığın arkasından çıkıp yan duvar boyunca uçar ya da sandığın arkasına girer; dört rota sırayla; büyük kazançta 3–4, bonus girişinde 3 yarasa birden fırlar. Ay huzmesinde yalnız birkaç yavaş toz zerresi kaldı. |
| Sembol kazançları | Her sembolün kazancı daha uzun (1,16–1,38 sn) ve büyük bir hikâye; hepsinde sembolün **kendi resminin ekosu** (renkli, eylem anında arkasından büyüyerek söner) + ışık süpürmesi. 10: iki kez çiğnenir, dönerek (dikey eksende tam tur) zıplar, tozla iner · J: derin kurulur, eğilerek yükseğe zıplar, iki kez seker, halka · Q: jöle gibi ezilir, deliğinden ışık patlar, zıplar, titreyerek oturur · K: eğilerek dimdik kalkar, sertçe damgalar (sarsıntı, toz, şok halkası) · A: ışık sütununda uzar, tepesinde yıldız, ezilerek iner · kadeh: çöker, şarap taşar (4 damla), dolu kadeh gibi yalpalar · iksir: şişe sarsılır, mantar fırlar, köpük taşar (5 kabarcık) · safir: ışığı içine çeker, yükselir, dikey eksende döner, yüzeylerden ışık saçar · kafatası: yükselir, başını sallar, çenesi takırdar, gözleri parlar · WILD: takma diş takırdar, sallanır, ağzından sikke saçar; **inişi** altın halka + parıltı + çift takırtı · BONUS: kilit açılır, anahtar deliğinden ışık + halka; **inişi** turkuaz halka + parlama. Klip denetimi ihlal 0. Akış, zamanlama, turbo/hızlı spin aynı (klipler oyun saatinde). |
| Karakter | Sandık bütün parçalarıyla oynar: **dişler** kendi başına (spin ve gerilimde takırdama, ısırıkta çarpma anında köklerine gömülüp sırayla geri yaylanma, boşta parmak tıklatır gibi dalga, üzgünken sarkma); **gözler** (bebek büyür/küçülür, kapaklar yarı kapanır: memnun, uykulu, üzgün; göz gezdirme); **bütün sandık** (tahta ve gövdeyle birlikte) ayağından çömelir, zıplar, ezilerek iner (spin, küçük/büyük kazanç, bonus, üzgün, esneme; her ısırıkta ezilme) ve her ısırıkta **alt çene** kapağı karşılamak için yukarı vurur; **boşta** 5–9 sn'de bir küçük bir hal (dil ucu, diş tıklatma, koklama, etrafa bakma, esneme; tur sürerken asla); diş altına/taca dönünce memnun kısılma + gözler o dişe. Taçlar artık kendi dişini izler (dişler oynadığı için). Montaj: kapak tek parça, dişler kapak yuvasında, dil halkaları üst üste; gövde bükülmez (bütün sandık ayağından tek parça ölçeklenir). |
| Ses | Sürekli ortam döngüsü (`ambience`: "steady hollow wind ... trickle of water", düzlük 0,127, seviye sapması 4,5 dB = **gürültü yatağı**) artık **hiç çalmıyor**; ortam sesleri tek tek olaylar: zincir büyük itkide gıcırdar, yarasa kanat çırpar (`bat_flutter`, yeni). Ölçüm `tools/hisirti.py`. |
| Logo | Hata düzeltmesi: logo parıltısı logonun kendisini maske yaptığı için ilk parıltıdan sonra logo boşta ekrandan kayboluyordu (kit `tarama` maskeyi bırakmıyor); artık logonun kopyası maske. |
