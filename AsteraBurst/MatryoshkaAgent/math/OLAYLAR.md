# Matryoshka Agent — olay sözleşmesi (matematik → sahne)

Kaynak: `engine.js` (kökte ve `game/engine.js`, bayt bayt aynı). Kitap `{ id, payoutMultiplier, events }`; **bütün tutarlar taban bahsin
1/100'ü** (`150` = ×1,5). Bir kitap olayları **oynanacak sırayla** verir; sahne sırayı değiştirmez, ileriye bakıp "az kaldı" göstermez
(gerilim yalnız ekranda o ana kadar açılmış duruma bağlı). Son olay her zaman `finalWin`.

## Modlar (8)
| Mod | Bedel | Ne oynanır |
|---|---:|---|
| `base` | 1 | masada 1 bebek |
| `x5` | 5 | 5 bebek (tek sıra) |
| `x10` | 10 | 10 bebek (iki sıra × 5) |
| `base_ante` / `x5_ante` / `x10_ante` | 1,5 / 7,5 / 15 | aynı, **Double Agents** açık: siyah bebek daha sık (değer tabloları aynı) |
| `safehouse` | 100 | doğrudan bir Safehouse özel turu (masa yok) |
| `deepcover` | 300 | doğrudan bir Deep Cover özel turu (masa yok) |
Red Square satılmaz: masadan ya da Safehouse/Deep Cover içinden doğal gelir.

## Olaylar

### `masa` — kapalı bebekler masaya dizilir (bir grubun başı)
`{ type:'masa', gameType, dosya, bebekler:[{ i, yuz, siyah, altin }], sira }`
- `gameType`: `'basegame'` (masa turu) | `'safehouse'` | `'deepcover'` | `'redsquare'` (özel turun 8 bebeği).
- `dosya`: masa turunda `null`; özel turda **başlangıç DOSYA çarpanı** (Safehouse 1, Deep Cover 3, Red Square 3).
- `bebekler[i]`: dışarıdan görünen kimlik. `yuz` = `'general' | 'balerin' | 'sifreci' | 'kozmonot'` (sıradan bebek, yalnız görsel) ya da
  `'siyah'` (çift ajan) ya da `'altin'` (altın bebek). `siyah`/`altin` aynı bilginin bayrağı. Katman sayısı burada **yok** (açılınca belli olur).
- `sira`: açılış sırası (bebek dizini listesi; şimdilik hep `0..n-1`: soldan sağa, x10'da üst sıra sonra alt sıra).
- Yerleşim: masa turunda `x1` tek dev bebek, `x5` tek sıra, `x10` iki sıra (K2 kararı). Özel turda 8 bebek.

### `bebek` — bir bebek katman katman açılır
`{ type:'bebek', gameType, i, yuz, siyah, altin, katmanlar:[{ k, deger, levha, dosya }], ciftAjan, mikrofilm, toplam, dosya, odeme, kazanc }`
- `katmanlar`: dıştan içe, `k` = 1…6. Her katman açılınca altından bir levha çıkar: `deger` (1/100 bahis; `0` = boş levha),
  `levha` = `'bos' | 'mavi' (< ×1) | 'mor' (×1–×4,99) | 'altin' (≥ ×5)` (levha malzemesi, `art/parca/levha1_mavi|levha2_mor|levha3_altin`).
  Rakam levhanın üstüne atlasla yazılır (TASARIM: ≥ 28 px).
- `dosya` (katman içinde): özel turda **o katman açıldıktan sonraki DOSYA çarpanı** (her katman +1); masa turunda `null`.
  Sahne sayaç rozetini her katmanda bir artırır.
- `ciftAjan`: bebeğin çarpanı (sıradan/altın 1; siyah 2, 3 ya da 5). Bebek açıldıktan sonra gösterilir.
- `mikrofilm`: `true` ise **en içteki katmandan** kırmızı mikrofilm çıkar (son katman açıldıktan sonra).
- `toplam`: levhaların toplamı. `dosya` (bebek düzeyinde): bu bebeğin son katmanından sonraki DOSYA (masa turunda `null`).
- `odeme` = `toplam × ciftAjan` (masa) ya da `toplam × ciftAjan × dosya` (özel tur). Sahne bunu "×toplam × ×çarpan = kazanç" diye gösterir.
- `kazanc`: turun o ana kadarki **canlı toplamı** (maks. kazançta 1.000.000'da durur). Ekrandaki canlı toplam çarpan bu alandan.

### `tetik` — mikrofilm özel turu açar
`{ type:'tetik', kind, gameType, kaynak, bebekler }`
- Masa bittikten sonra (masada mikrofilm varsa) ya da bir Safehouse/Deep Cover bittikten sonra (içinde 6 katmanlı altın bebek mikrofilm verdiyse).
- `kind`: `'safehouse' | 'deepcover' | 'redsquare'`. Kural: mikrofilmin çıktığı bebek 1–4 katman → Safehouse, 5–6 katman → Deep Cover,
  **altın + 6 katman** → Red Square. Birden çok mikrofilmde en güçlüsü oynanır.
- `gameType`: tetiğin geldiği yer (`'basegame'` ya da `'safehouse'`/`'deepcover'`). `kaynak`: kararı veren bebeğin `i`'si.
  `bebekler`: o gruptaki mikrofilmli bütün bebeklerin `i`'leri (hepsi parlar, `kaynak` öne çıkar).

### `ozelBasla` / `ozelBitti` — özel turun kapıları
`{ type:'ozelBasla', kind, bebek: 8, dosya }` → hemen ardından o turun `masa` olayı ve 8 `bebek` olayı →
`{ type:'ozelBitti', kind, win, dosya }` (`win` = bu özel turun kazancı, `dosya` = son DOSYA).
Her özel turun kendi açılış resmi/ışığı (Safehouse: güvenli ev; Deep Cover: daha karanlık, başlangıç ×3; Red Square: altın, en büyük).

### `wincap` — maks. kazanç
`{ type:'wincap', win: 1000000 }`: canlı toplam 10.000×'e ulaştığı `bebek` olayının hemen ardından gelir; tur orada durur
(kalan bebekler açılmaz, sıradaki özel tur oynanmaz). Ardından (özel turdaysa) `ozelBitti`, sonra `finalWin`.

### `finalWin`
`{ type:'finalWin', win }` = `payoutMultiplier`. Her kitabın son olayı.

## Sıra şablonları
- Masa turu, özel tur yok: `masa(basegame)` → `bebek` × n → `finalWin`.
- Masa + özel tur: `masa` → `bebek` × n → `tetik(kind, basegame)` → `ozelBasla` → `masa(kind)` → `bebek` × 8 → `ozelBitti` → `finalWin`.
- Zincir (özel tur içinden Red Square): … `ozelBitti(safehouse|deepcover)` → `tetik(redsquare, gameType: safehouse|deepcover)` →
  `ozelBasla(redsquare)` → `masa(redsquare)` → `bebek` × 8 → `ozelBitti(redsquare)` → `finalWin`.
- Satın alınan tur (`safehouse` / `deepcover` modu): `ozelBasla` → `masa(kind)` → `bebek` × 8 → `ozelBitti` → (zincir) → `finalWin`.

## Örnek kitaplar
Kimlikler `game/demo-pack.js` → `OYUN_PAKET.ornekler[mod]` içinde de var (her mod için ilk örnek). Oynatmak: `Motor.playRound(mod, id)`.

Tam bir `base` kitabı (id 24: siyah çift ajan, 3 katman, iki boş levha + ×0,1, ×3 → ×0,3):
```json
{"id":24,"payoutMultiplier":30,"events":[
 {"type":"masa","gameType":"basegame","dosya":null,"bebekler":[{"i":0,"yuz":"siyah","siyah":true,"altin":false}],"sira":[0]},
 {"type":"bebek","gameType":"basegame","i":0,"yuz":"siyah","siyah":true,"altin":false,
  "katmanlar":[{"k":1,"deger":0,"levha":"bos","dosya":null},{"k":2,"deger":0,"levha":"bos","dosya":null},{"k":3,"deger":10,"levha":"mavi","dosya":null}],
  "ciftAjan":3,"mikrofilm":false,"toplam":10,"dosya":null,"odeme":30,"kazanc":30},
 {"type":"finalWin","win":30}]}
```
Satın alınan Safehouse'un başı (id 1): `ozelBasla{kind:'safehouse',bebek:8,dosya:1}` → `masa{gameType:'safehouse',dosya:1,...}` →
ilk bebek siyah, 1 katman ×0,1, katman açılınca DOSYA 2, ×3 → `odeme` 0,1 × 3 × 2 = ×0,6 (60).

| Mod | id | Ne | Olay sırası (`bebek` olayları atlandı) |
|---|---|---|---|
| `base` | 2 | kayıp | masa > finalWin |
| `base` | 1 | küçük kazanç (< bedel) | masa > finalWin |
| `base` | 24 | siyah çift ajan (×3) | masa > finalWin |
| `base` | 127 | altın bebek (masa) | masa > finalWin |
| `base` | 10000001 | Safehouse (masadan) | masa > tetik:safehouse > ozelBasla > masa > ozelBitti > finalWin |
| `base` | 10000941 | ≥ 1.000× | Safehouse turu |
| `base` | 30000001 | Deep Cover (masadan, 5–6 katman) | masa > tetik:deepcover > ozelBasla > masa > ozelBitti > finalWin |
| `base` | 50000001 | Red Square (masadan, altın 6 katman), ×2.790,5 | masa > tetik:redsquare > ozelBasla:redsquare > masa > ozelBitti > finalWin |
| `base` | 20000001 | Safehouse → Red Square zinciri | … ozelBitti:safehouse > tetik:redsquare@safehouse > ozelBasla:redsquare > … |
| `base` | 40000001 | Deep Cover → Red Square zinciri | aynı biçim |
| `base` | 20000045 | **maks. kazanç 10.000×** | … tetik:redsquare@safehouse > ozelBasla:redsquare > masa > **wincap** > ozelBitti > finalWin |
| `x10` | 7 | 10 bebek, ×12,2, özel tur yok | masa > finalWin |
| `x10` | 10000123 | iki mikrofilm, en güçlüsü (Safehouse) oynanır, ×48,2 | masa > tetik:safehouse > ozelBasla > masa > ozelBitti > finalWin |
| `x10` | 20000008 | maks. kazanç | Safehouse → Red Square → wincap |
| `safehouse` | 1 | satın alınan Safehouse | ozelBasla > masa > ozelBitti > finalWin |
| `safehouse` | 2767 | ≥ 1.000× | aynı |
| `safehouse` | 10000001 | Safehouse → Red Square, ×2.619,8 | ozelBasla > masa > ozelBitti > tetik:redsquare@safehouse > ozelBasla:redsquare > masa > ozelBitti > finalWin |
| `safehouse` | 10000083 | maks. kazanç | aynı + wincap |
| `deepcover` | 1 | satın alınan Deep Cover | ozelBasla > masa > ozelBitti > finalWin |
| `deepcover` | 4 | ×4.342,7 (Deep Cover'ın kendi kuyruğu, ×100 levha) | aynı |
| `deepcover` | 113 | maks. kazanç (Deep Cover'ın içinde) | ozelBasla > masa > wincap > ozelBitti > finalWin |
| `deepcover` | 10000001 | Deep Cover → Red Square | … tetik:redsquare@deepcover … |

Ante modlarının (`base_ante`, `x5_ante`, `x10_ante`) olayları aynıdır; örnek kimlikler `OYUN_PAKET.ornekler`'de.
