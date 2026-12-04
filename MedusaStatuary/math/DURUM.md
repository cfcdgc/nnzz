DURUM: bitti

# AW31 Medusa Statuary — matematik durumu (2 Aralık 2026)

Kaynak: `math/report.json` (run.js), `math/validation.json` + `math/verify.log` ("All checks passed."), `math/mystery-taban.log`.
`publish/` 299,1 MB (285 MiB, 13 dosya). Harcama 0 $. `engine.js` = `game/engine.js` (bayt bayt), `game/demo-pack.js` yazıldı.

## Ödeme kuralı
6×5 tahta, 5 satır + 6 sütun = 11 hat; hat başına en iyi tek 3/4/5/6'lı yan yana dizi (WILD yerine geçer). Dizi en az bir yeni
sembol içermeli; kazanç = ödeme × dizideki kaide çarpanlarının toplamı. Her ödeyen dizinin bir yeni sembolü taş heykel olur (kaide x2…x1000),
eski heykeller bir basamak çıkar; yeni heykel oldukça respin. 3/4/5–6 BONUS = Stone Garden / Gorgon Glare / Unveiled (gizli, satılmaz).

## Modlar (hepsi yayın ağırlıklarıyla, kesin)
| Mod (id) | Ad | Fiyat | RTP | İsabet | Std (× fiyat) | Maks. | Maks. sıklık | Doğal RTP | Eğme λ |
|---|---|---|---|---|---|---|---|---|---|
| base | Base game | 1× | %96,22 | 1/2,08 | 17,95 | 10.000× | 1/2.587.224 | %93,77 | 0,011 |
| hiss | Hiss | 3× | %96,22 | 1/2,08 | 45,83 | 10.000× | 1/368.036 | %95,54 | 0,005 |
| glance | One Glance | 100× | %96,22 | 1/1 (hep öder) | 271,79 | 10.000× | 1/5.390 | %97,43 | −0,012 |
| garden | Stone Garden | 100× | %96,22 | 1/1,004 | 220,19 | 10.000× | 1/14.685 | %96,37 | −0,002 |
| glare | Gorgon Glare | 300× | %96,22 | 1/1,001 | 534,79 | 10.000× | 1/1.261 | %95,08 | 0,017 |
| mystery | Mystery Stare | 300× | %96,22 | 1/1,17 | 676,57 | 10.000× | 1/2.895 | %95,76 | 0,012 |
Std sütunu run.js'in `sd` değeri (bahis başına; base için `risk.stdDevPerCost` ile aynı). Maks. kazanç her modda doğal turlarla bulundu
(base 371, hiss 386, glance 117, garden 103, glare 226, mystery 355 tur). Risk: P≥5000× en çok %0,21 (glare), P≥10000× en çok %0,079.
Büyük kazançların heykel payı: kazancın %93–99,5'i kaide çarpanlı dizilerden (`bigWins.statueShareOfWin`).

## Mystery Stare (300×, kart yok, sonuç = ücretli spindeki BONUS sayısı)
| Sonuç | Pay | Ort. | Min | p10 | Medyan | Fiyat altı |
|---|---|---|---|---|---|---|
| none (tam 2 BONUS, 1.–2. sütun) | %25 | 0,3× | 0 | 0 | 0 | %100 |
| Stone Garden (3) | %33 | 96,9× | 0 | 11,3× | 51,8× | %95,1 |
| Gorgon Glare (4) | %34 | 287,5× | 0 | 34,3× | 148,8× | %73,8 |
| **Unveiled (5)** | %8 | 1985,4× | **300×** | **960,0×** | 1786,3× | **%0** |
Taban ölçümü: `node studio-kit/orkestra/araclar/mystery-taban.js publish 300` → yukarıdaki satırlar (birebir; `math/mystery-taban.log`).
Üst sonuç her turda ≥ fiyat (Unveiled kuralda yazılı 300× tabanı, `floor` olayı), p10 960× ≥ 450× hedefi.
2 Ara: Mystery spininde 1. ve 2. sütunda hep BONUS (sahip kuralı); tablo yalnız Mystery için yeniden üretildi (`math/MYSTERY-2SUTUN.md`).

## Doğrulanmadı
- Stake Studio yüklemesi / gerçek RGS, Studio'nun risk ve volatilite hesabı (yerel tahmin).
- Sahnenin olayları oynatması (OLAYLAR.md sözleşmesi; sahne ajanında).
- `publish/` 300 MB sınırına yakın (299,1 MB); motor değişirse boyut yeniden ölçülmeli.

Mystery 2 sütun: bitti (2 Ara 2026; her Mystery spininde 1.–2. sütunda BONUS, boş = tam 2; RTP %96,22, Unveiled min 300× p10 960×; ayrıntı `math/MYSTERY-2SUTUN.md`; diğer modların dosyaları SHA ile aynı)
