# Mimic Overbite (AW21) — çalışma notları (27 Kasım 2026, sahne/ses/test/paket ajanı)

## Komutlar
| Ne | Komut |
|---|---|
| Sanatı oyuna kes | `python art/tools/oyun_hazirla.py` (art/out → game/assets; kapak yassıltma, duvar/kiriş kesimi, dil 1,45×) |
| Sembol ve sandık klipleri | `node game/anim/uret-semboller.js` · `node game/anim/uret-maskot.js` (elle JSON yazma; üreteçleri düzelt) |
| Klip denetimi | `node ../../studio-kit/kits/sahne/kanit/klip-denetim.js game/assets/semboller/*.json game/assets/maskot.json` |
| Hızlı bakış | `node tools/bak.js [--boyut 1280x720,720x1280] [--id <id> --mod <mod>] [--js "..."] [--adim ms,...]` → `qa/bak/` |
| Kanıt kareleri | `node tools/kareler.js [bosta kazanc isirik buyuk bonus mystery gizli dikey alim altsent maskot]` → `orkestra/kanit27/AW21-*.jpg` |
| v0.2.0 kareleri | `node tools/kareler.js v020disler v020bonus v020mystery v020bosta v020zincir` → `orkestra/kanit27/AW21-v020-*.jpg` (birleştirme `tools/kare-birlestir.py`; zincir açıları `qa/v020/zincir.json`) |
| Tek mod derleme | `node ../../orkestra/sira.js aw21 -- node math/run.js --modes mystery --merge` (diğer modların dosyaları, raporu, demo kimlikleri aynı kalır) sonra `node math/verify.js` |
| Testler | `node tools/checks.js [grup]` (gruplar: kurulum acilis yer kurallar tur dis bonus gizli mystery tac skip slam turbo otomatik alim ante replay social buyuk maks boyut hata temizlik) · `node tools/ui-olcum.js aw` · `node tools/kanit.js` |
| Ses | istem: `python ses/kaynak/yaz-istem.py` + `tur2-istem.py` + `tur3-istem.py` + `tur4-istem.py` + `tur5-alias.py`; üret `node ../../studio-kit/kits/ses/araclar/ses-uret.js --istem ses/kaynak/istem.json --tavan 4200 --oran 10`; master `python .../ses-master.py --istem ses/kaynak/istem.json --cikti game/assets/ses [--muzik]`; denetim `python .../ses-denetim.py game/assets/ses` |
| Mağaza | `python art/tools/magaza.py` → `store/` |
| Paket | `python tools/package-release.py --kuru` sonra `python tools/package-release.py` |
`tools/checks.js` şablondan `tools/checks-yama.py` ile bu oyunun kurallarına çevrildi (tek seferlik; yeniden koşulursa "already patched").

## Yerleşim (1280×720, sandık yerel birimi = tasarım pikseli, köken tahta merkezi)
Hücre 76 · ızgara 532×456 (y −228…228) · dişler kapağın 29 px altına sarkar · kapak 610×100 (y −357…−257; ekranda −10…90) ·
taban kirişi 21 px · çerçeve ekranda 0…596, bar 603'te başlar (7 px nefes). Dikey: logo üstte ortada (%62 G), sandık altında, ölçek
~1,10 (hücre ~83). Open Wide 7/8 satırda sandık `606/(606+ek)` ölçeğiyle küçülür (bar üstünde kalır; `checks gizli`).

## Ses
- Harcama (defter `tools/ses-harcama.jsonl`): efekt tur 1 1.721 + tur 2 502 + tur 3 194 + tur 4 44 + müzik 1.440 = **3.901 / 4.200 kredi**.
  Başlarken hesapta 10.617 kredi kalmıştı (paylaşımlı).
- Denetim: **kırmızı 0, sarı 18** (`game/assets/ses/denetim/ses-denetim.md`). Sarılar: çekim sayısı 2 olan seyrek olaylar (tooth_gold,
  sym_potion, sym_lock) ve 1 olan crown_drop; vuruş sayısı farkı (drop_out, bite_lift, chain_creak); seviye farkı 3,3–3,7 dB (lock_land_1,
  jaw_open, fs_spin); döngüler hedefin altında (anticipation −7 dB, count_loop −5 dB; döngü sakin kalsın diye bırakıldı); süre farkları
  (count_tick, sym_lock, chest_burp). karar: ajan — tavan doldu, sarılar oynanışta tekrar/boşluk yaratmıyor.
- Takma adlar (karar: ajan): `lock_land_2` = `lock_land_1` +3, `sum_stamp` = `count_end` +2, `sym_wild` = `sym_skull` +4, `sym_low` = `pop` +3.
- **Sesleri kimse kulakla dinlemedi.** Dinleme sayfası `game/assets/ses/denetim/dinle.html`.

## v0.2.0 (28 Kasım 2026)
- Kit ui-core **0.2.4** (`node tools/kit-kur.js aw --ikinci yok`): sayım ortası 2 ondalık, son değer tam. `checks sayim` grubu (yeni):
  0,10 bahiste 34,45× ($3.445) büyük kazanç kartı ve bar WIN sayımı.
- `checks mystery` / `gizli` kartsız Mystery'ye göre yeniden yazıldı (kart hiç açılmaz, `hooks.mystery` yok, sahnede sayılan kilit =
  kitaptaki, 2 kilitte beklenti, bonus kartı doğru bonusu adlandırır).
- `checks yer`: zemin bandı (`zeminKoyu`, `zeminKoyuAlt`) barın altında durması gereken arka plan olduğundan "bara değen" denetiminden muaf.
- Boşta 4 sn durağan blok (bar dışı) **%7,3** (v0.1.0 %3,7; şart ≤ %12): alt bant koyulaşınca sisin o bölgedeki hareketi örtüldü.
- Social mod: "buy" kelimesi oyun metinlerinde yasak (Mystery cümlesi buna göre).
- Testler: checks tam 128/0 FAIL, ui-olcum aw 820/820, kanıt 6/6, ses kırmızı 0; paket `release/v0.2.0/` (özet `orkestra/kanit27/AW21-v020.md`).

## Bilinen sınırlar / doğrulanmayan
- Hakem paneli koşulmadı; gerçek telefon/GPU kare hızı ölçülmedi; Studio'ya yüklenmedi.
- Boşta hareket payı 3★ medyanından yüksek (olcum: ekranın %43'ü hareketli; Uppercut medyanı %3,5): şefin "4 sn durağan ≤ %12"
  şartı için meşale titreşimi, sis, toz eklendi. İki ölçü birbirine ters düşüyor; seçilen şefin şartı.
- Kapak %80 yassı (göz delikleri basık elips): kod çizimi; sanat yeniden üretilmedi (görsel harcama 0 $).
