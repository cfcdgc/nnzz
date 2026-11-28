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

## v0.2.1 (28 Kasım 2026): kit ui-core 0.2.5 (sahibin iki hatası)
- Hatalar: (1) Mystery Chest açıkken bar BET $1.00 yazıyordu (gerçek spin $300.00); (2) bonus giriş/toplam kartı açılınca bar şeridi
  karartılmıyordu (altta renk farkı), sikkeler kartın önünden geçiyor gibiydi. Kök ikisinde de kitte; `node tools/kit-kur.js aw --ikinci yok` → ui-core **0.2.5**.
- Oyun tarafı: BET'i ya da karartmayı ezen kod yok; sahne tek tuvalde kökün altında (`#sahne` z'siz). Alt zemin bandı (`zeminKoyu`) sahne
  zemini olarak kaldı, yorumu güncellendi (karar: ajan: v0.2.0 görünümü ve boşta ölçüsü bu banda bağlı; kart altında artık kit karartıyor).
- `checks.js` yeni gruplar (`tools/checks.js bet kart`): `bet`: her aç/kapa mod (ante 3×, Gold Crown 100×, Mystery 300×) iki taban bahiste
  (1,00 ve 0,20) BET açılınca taban × maliyet, spinden sonra aynı, oyun isteği taban bahisle, kapatınca taban. `kart`: bonus giriş, bonus toplam,
  büyük kazanç kartı × 1280×720, 720×1280, 390×844; sahne karesi dondurulur, kartlı ve kartsız (an + `::after` karartması gizli) iki kare
  karşılaştırılır: bar şeridinin karartma oranı üstündeki bantla aynı (fark ≤ 0,12), şeritte karartılmamış piksel ≤ %3, kart dışında kartlıyken
  daha parlak piksel yok (sahne efektleri karartmanın altında); DOM: kitin `fx` tuvali açık anın içinde ve kartın altında, kökün üstünde oyun öğesi yok.
- Önce/sonra: kit 0.2.4 ile aynı gruplar 27 kontrolde **15 FAIL** (şerit oranı 1,00 / üst bant 0,40; BET $1.00) (`qa/v021-once-kart.log`);
  0.2.5 ile şerit 0,42–0,57 / üst 0,40–0,54, açık piksel 0–%0,03, BET $3.00 / $100.00 / $300.00 (0,20'de $0.60 / $20.00 / $60.00).
- Testler: `checks.js` tam **155 kontrol, 0 FAIL** (`qa/v021/checks.log`), `ui-olcum aw` **820/820**, `kanit.js` **6/6** (boşta 3,9 sn durağan
  blok bar dışı %7,3), ses denetimi oyun + UI sarı, **kırmızı 0**. Paket `--kuru` yeşil, sonra `release/v0.2.1/` (ön yüz 439 dosya 8,3 MB;
  matematik 13 dosya v0.2.0 ile SHA-256 bayt bayt aynı; motor/matematik dokunulmadı).
- Kareler: `orkestra/kanit27/AW21-v021-mystery-bet.jpg` (taban $1.00 / Mystery açık $300.00 / kapalı $1.00, bar 1:1),
  `AW21-v021-bonus-giris.jpg` (bonus kartı üç boyutta; bar şeridi kartın karartmasının altında).
- Doğrulanmayan: gerçek telefon/Studio; kitin `fx` parçacıklarının kartın arkasından geçişi yalnız DOM sırasıyla (piksel ölçümü fx'i gizler).
