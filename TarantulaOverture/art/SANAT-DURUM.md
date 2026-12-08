DURUM: bitti
ara teslim: semboller (12 + 4 damla + parçalar), çerçeve + tahta zemini, arka plan katmanları (yatay + dikey), logo hazır — 4 Ara.

# AW44 Tarantula Overture — sanat durumu

Üretim: `python art/tools/build.py [sym frame bg logo bonus giris fx olcum]` ve `python art/tools/maskot.py` (ağır işler
`orkestra/sira.js` ile). Bütün sayılar `art/out/layout.json`. Kararlar: `SEF-NOTLARI.md` → "Aşama B sanat".

## Ölçüler (1280×720)
| Ölçü | Değer | Not |
|---|---|---|
| Sembol doluluğu (uzun kenar, 256 tuval) | 0,867–0,871 | hedef %86–88; damlalar 160/200 tuvalde 0,90 |
| Tahta grubu (kraliçe + çerçeve) dikey | y 6–628 = %86,4 Y | çerçeve altı 628, bar üstü 634 — bara girmiyor |
| Çerçeve genişliği | %52,8 G | opak kutu x 302–978, y 43–628; açıklık 368–912 × 148–616 |
| Tahta zemini parlaklığı | V 35,8 | mor kadife, kodla |
| Arka plan (çerçeve dışı) | V 155,2 | ×0,80 karartma + 1,6 px bulanık |
| bg / tahta zemini | 4,33 | |
| bg / sembollü tahta (V 93,8) | 1,65 | K2 stil karesi 1,69 |
| Perde saçağı açıklıkta | %1,2 | |

## Dosyalar (`game/assets/art/`)
- `sym/` 12 sembol + DROP, DROP_VIOLET, DROP_RED, QUEEN_DROP; `sym/c/` animasyon parçaları (pivot/konum/z: `layout.sym`)
- `board/frame.webp` (ön katman, açıklık saydam), `board/backdrop.webp`
- `bg/` far_land 1920×1080, far_port 1080×1920, curtain_L/R, chandelier, footlights, spider_hang
- `logo/logo.webp` (1000 px), `logo_512.webp`
- `bonus/` silk, bite, aria, duet, finale, black, mystery, opening (384)
- `giris/` title_aria, title_duet, title_finale, title_black, title_opening, title_bite, title_fs, title_encore, playbill
- `fx/` glow, spark, silk_tuft, petal, ring, beam (kodla)
- `maskot/` 18 doku + `game/assets/maskot.json` (19 parça, `pendant` slotu dahil); yerleşim `layout.maskot`

## Kukla
Klipler: idle, spin, pluck (olay `fx pluck`), anticipate (döngü), react_small, react_big, sad, bonus. Katmanlar: nefes, göz kırpma,
bakış. `pluckTip` = handPluck (12,9, 47,25).
Eklem denetimi (yalıtılmış sayfa `qa/kukla-deneme/`, `art/tools/kukla_deneme.py`): 0 kırmızı, 4 sarı (kabul gerekçesi
SEF-NOTLARI'nda); kanıt `qa/eklem/eklem.txt`, `qa/eklem/eklem-tabaka.jpg`.

## Harcama
Bu iş: 0,657 $ (10 üretim). Defter toplamı (`art/gen/spend.jsonl`, K2 dahil): 0,935 $.

## Doğrulanmayanlar
- Kukla şefin sahnesinde henüz denenmedi (sahne şablon halinde); eklem denetimi yalıtılmış sayfada (`qa/kukla-deneme/`).
- Sembol klip JSON'ları şefte; parçaların hareketli hali görülmedi.
- Dikey yerleşimde çerçeve/kraliçe ölçüsü ölçülmedi.
