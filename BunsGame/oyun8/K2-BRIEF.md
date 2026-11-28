# BG22 Vampire Teller — K2 stil karesi brifi

Amaç: matematikten önce şefe/sahibe gösterilecek **tek** tam ekran kare (1280×720): tahta + gerçek boyda semboller + logo + maskot +
arka plan. Bahis barı yok (kitten gelir); alt şerit sahne (karo zemin). İstem bu oyunun tek cümlelik fikrinden **sıfırdan** yazıldı;
ortak şablon, `docs/yontem-denemesi/` ve Eye Owe You isteminden cümle alınmadı. Referans görsel verilmedi (karakter sızması dersi).

- Tek cümle: kan bankasının gece veznedarı tombul vampir yarasa, tahtanın tepesindeki borudan sarkıp pipetle kan-sikke mevduatlarını
  içer; göbeği şişer ve göbek çarpan sayacıdır.
- Model `openai/gpt-5.4-image-2`, `quality=high`, `aspect=16:9` (çıktı 1536×864 → LANCZOS 1280×720 JPEG).
- Betik `art/gen/gen.mjs` (oyun7'den kopya; anahtar yalnız `C:\Users\cifci\.asteraworks\openrouter.env`, ortam değişkeni
  `env -u OPENROUTER_API_KEY` ile düşürüldü; istekte Referer/X-Title yok), `CAP=0.58`, defter `art/gen/spend.jsonl`.
- İstem: `art/gen/prompts/k2_v1.txt` (tam metin). Ham çıktı `art/gen/raw/k2_v1.png`.
- Seçilen kare: **k2_v1** (tek deneme) → `K2-stil-karesi.jpg`; kıyas `K2-kiyas.jpg` (kare + Uppercut Vampire 1000 + Paperclip Deal
  with the Devil). Kopyalar `orkestra/kanit27/BG22-K2.jpg`, `BG22-K2-kiyas.jpg`. Denetim `K2-DENETIM.md`.

## İstemin iskeleti (neden böyle)
1. Stil: kalın mürekkep konturlu cel, düz doygun renk, tek sert gölge + tek sert ışık, az yarım ton; gradyan/airbrush/3B yok (Buns dili).
2. "Şakayı tek bakışta gör" paragrafı: fikir ilk sırada, böylece model maskotu süs değil olayın öznesi yapar.
3. Tahta: soğutmalı kan bankası kasası (çerçeve = nesne), içi tek düz koyu petrol panel, 5×4 kare hücre, nesne hücrenin ~%90'ı;
   başlıkta 3 damla lamba (tut-ve-çevir sayacı = mekanik göstergesi çerçevenin üstünde).
4. Semboller: her biri tek nesne, ayrı ana renk ve siluet (kırmızı sikke, altın kadeh, turuncu ay, krem sarımsak, kahve kazık, kobalt
   şişe, turkuaz ayna); 4 sikkede "kilitli" buz halkası. Hücre listesi satır satır verildi.
5. Maskot: borudan sarkar, kanat-elleriyle çerçeveyi tutar, pipet bir sikkeye girer, göbekte "x5" etiketi (çarpan).
6. Yazı kuralı: yalnız başlık, BONUS, x5. Harf harf tarif yok.
7. Palet notu: buz camgöbeği / nane, kırmızı, altın-turuncu vurgu, koyu petrol tahta; **mor yok** (dalgadaki üç oyun mora düşmüştü).

## Sonuç (k2_v1)
Yarasa tam baş aşağı değil: ayakları borudan tutuyor, gövdesi tahtanın üst kenarına yan yatmış, kanat-elleri çerçeveyi kavrıyor,
pipet 1. satır 3. sütundaki sikkede. "Borudan sarkıp tahtaya yaslanan şişko yarasa" fikri okunuyor; ikinci deneme yapılmadı
(karar: ajan — kare §6'yı geçiyor; baş aşağı poz oyunda kesme parça düzeninde istenirse kurulabilir, kredi harcamaya değmez).
Bilinen K2–oyun farkı: model hücreleri yatık çizdi (125×108 px), tahta %58 G; oyunda tahta kodla kare hücreyle (~116 px)
dizilir, genişlik ~%49 G'ye iner, tahta+çerçeve ≥ %74 Y (ayrıntı `TASARIM.md` §5).

## Harcama
| Çağrı | $ |
|---|---:|
| k2_v1 | 0,142344 |
| **Toplam** | **0,142344** (aşama tavanı 0,60; oyun tavanı 2,30) |
