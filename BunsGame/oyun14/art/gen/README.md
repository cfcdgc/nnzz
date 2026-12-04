# art/gen — oyunun boyanmış görselleri (şablon: boş)

Şablonda hiç görsel yok: semboller, maskot ve arka plan kodla çizilen yer tutucular (`game/assets/semboller/*.json` içindeki `ph`
şekilleri). Gerçek oyunda bu klasör doldurulur.

- `gen.mjs` — OpenRouter görsel API'si (`BunsGame/oyun5/art/gen.mjs` kopyası). Anahtar yalnızca `~/.asteraworks/openrouter.env`
  dosyasından çalışırken okunur, asla yazdırılmaz. Her çağrı `spend.jsonl`'e yazılır; `CAP` (varsayılan **2,60 $** = oyun başına tavan,
  K2 dahil) aşılınca çalışmaz.
  `node art/gen/gen.mjs <ad> openai/gpt-5.4-image-2 art/gen/istem/<ad>.txt aspect=16:9 quality=high`
- **OpenAI doğrudan (1 Aralık 2026):** model adı önek almadan yazılırsa (`gpt-image-2.6-sunburst`, `gpt-image-2.6-flare`, `gpt-image-2`)
  çağrı doğrudan OpenAI'ya gider; anahtar `~/.asteraworks/openai.env` (`OPENAI_API_KEY=`). `refs=` verilirse `/v1/images/edits`.
  `aspect=16:9` → 1536×864, `3:4` → 1152×1536 (serbest boy; `size=1280x720` gibi elle de verilir, kenarlar 16'nın katı).
  Şeffaf zemin (`background=transparent`) bu yolda çalışıyor. OpenAI ücreti değil jeton sayısını döndürür: araç ücreti
  `PRICES` tablosundan hesaplar, satıra `"costEst": true` yazar (sunburst fiyatı OpenRouter faturasından; diğerleri bilerek yüksek).
  Aynı `spend.jsonl` ve aynı `CAP` iki sağlayıcıda geçerli. `saglayici=openai|openrouter` ile zorlanabilir.
  `node art/gen/gen.mjs <ad> gpt-image-2.6-sunburst art/gen/istem/<ad>.txt aspect=16:9 quality=medium format=webp`
- `istem/` — her sayfanın istemi (bir dosya = bir çağrı). **Ortak istem şablonu yasak**: her oyunun istemi kendi tek cümlelik fikrinden ve
  `orkestra/GORSEL-KURALLAR.md`'den yazılır. Bir kelimeyi harf harf tarif etme (logo yanlış yazılır).
- `raw/` — API'nin döndürdüğü ham görseller. Kesme (bağlı parçalara göre, düz sütun çizgisiyle değil) ayrı betikle yapılır, çıktı
  `game/assets/art/`'a gider ve `game/sahne-oyun.js` içindeki `S.doku.yukle({ dosyalar, atlaslar })` listesine yazılır.
- Yerleşim kodla dizilir (tahta, semboller, maskot, arka plan ayrı sayfalardan); sembol doluluğu oyun düzeninde ölçülür (≥ %84).
- Kullanılmayan görsel pakete girmez (`tools/package-release.py` yalnızca oyunun yüklediği dosyaları paketler).
