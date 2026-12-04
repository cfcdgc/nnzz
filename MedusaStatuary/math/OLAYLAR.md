# Medusa Statuary — olay sözlüğü (kitap = `{ id, payoutMultiplier, events }`)

Motor `engine.js` (tarayıcıda `window.Motor`, Node'da `require`). Tutarlar **yüzde birlik × bahis** (100 = 1×, 1.000.000 = 10.000× = maks.).
Tahta `board[c][r]`: **6 sütun × 5 satır**, `r = 0` en üst satır. Hücre `[c, r]`.
Sembol kimlikleri (sanat adı): `L1` 10 · `L2` J · `L3` Q · `L4` K · `L5` A · `H4` GRAPES · `H3` MIRROR · `H2` LYRE · `H1` HELMET (en değerli) ·
`W` WILD (taçlı zümrüt yılan) · `S` BONUS (yılan gözlü madalyon). Taş heykel ayrı bir sembol **değil**: `plinths[c][r] > 0` olan hücredeki
sembolün taşlaşmış hâlidir (sembolü aynı kalır, taş WILD hâlâ WILD'dır), kaidesinde `plinths[c][r]` çarpanı yazar.
Kaide merdiveni `Motor.LADDER` = x2 x3 x5 x10 x25 x50 x100 x250 x500 x1000.

Olaylar kitapta yazıldıkları sırayla oynatılır; **`finalWin` her zaman son olay.**

## Kural özeti (sahne bunu oynatır)
- **Ödeme (dizi):** 5 satır (6 hücre) + 6 sütun (5 hücre) = 11 hat. Hat, yan yana 3/4/5/6 aynı sembolden **bir** diziyi öder (dizi hattın
  herhangi bir yerinden başlayabilir); bir hücre hem satırında hem sütununda ödeyebilir. WILD her normal sembolün yerine geçer; yalnız
  WILD'dan oluşan dizi HELMET gibi öder. BONUS ödemez ve diziyi böler.
- **Taşlaşma:** bir dizi yalnız **en az bir yeni düşmüş (taş olmayan) sembol** içeriyorsa öder; kazancı = ödeme × **içindeki heykellerin
  kaide çarpanlarının toplamı** (heykel yoksa ×1). Kazançtan sonra Medusa bakar: ödeyen **her dizinin yeni sembollerinden biri** taş heykele
  döner (kaidesine yeni çarpan yazılır), ödeyen dizilerdeki eski heykeller merdivende **bir basamak** (Unveiled'da iki) çıkar.
  Sonra taş olmayan her hücre yeniden döner (respin).
- **Taban oyunu:** respinler, her respin en az bir yeni heykel yaptıkça sürer; yeni heykel yapmayan ilk respin turu bitirir, heykeller
  dağılır. BONUS yalnız ücretli spinde düşer (sütun başına en çok bir), turun respinleri boyunca yerinde durur: 3 = Stone Garden,
  4 = Gorgon Glare, 5–6 = Unveiled (gizli, satılmaz).
- **Bonuslar (tut-ve-yeniden-çevir, heykeller bonus boyu kalır, bonusta BONUS düşmez):** sayaç (Stone Garden / Gorgon Glare 3, Unveiled 4)
  her respinde 1 azalır, yeni heykel yapan her respinde başa döner; sayaç biterse ya da dönecek hücre kalmazsa bonus biter.
  Stone Garden: 2 taş WILD (ayrı sütunlarda) ile açılır. Gorgon Glare: bir sütun (2.–5. sütunlardan biri) baştan sona taş WILD ile açılır.
  Unveiled: orta satır (r = 2) 6 taş WILD ile açılır, heykeller iki basamak çıkar, **en az 300× öder** (altında kalırsa sonda 300×'e tamamlanır).
- **One Glance (tek spin):** ücretli spinde bir satırın tamamı (r = 1, 2 ya da 3) WILD düşer, bu yüzden her alım öder; respinler taban
  kuralıyla oynar (BONUS yok).
- **Mystery Stare:** tek spin; düşen BONUS sayısı sonucu belirler (2 = bonus yok; 3/4/5 = Stone Garden / Gorgon Glare / Unveiled).
  Paylar kesin: %25 / %33 / %34 / %8. **Her Mystery spininde (boş dahil) 1. ve 2. sütunda birer BONUS iner** (`bonusPerCol[0]` =
  `bonusPerCol[1]` = 1; sahip kuralı 2 Ara 2026). Boşta üçüncü gelmez; bonuslarda kalan BONUS'lar 3.–6. sütunlara düşer.

## Olaylar
| Olay | Alanlar | Ne zaman / sahne ne yapar |
|---|---|---|
| `mystery` | `kind` (`none` `garden` `glare` `unveiled`), `index`, `shares` [0,25 0,33 0,34 0,08] | Yalnız Mystery Stare, ilk olay. **Kart yok, `hooks.mystery` çağrılmaz**, sahne `kind`'a bakmaz: sonucu ilk `reveal`'ın BONUS'ları gösterir |
| `glance` | `row` (1/2/3) | Yalnız One Glance, ilk olay. Medusa'nın bakışı bu satırı WILD'a çevirir (ilk `reveal`'da o satır hep `W`) |
| `reveal` | `gameType` (`basegame`/`freegame`), `step` (0 = ücretli spin / bonusun ilk dönüşü, 1.. respin), `board[6][5]`, `plinths[6][5]` (0 = taş değil, >0 = heykel ve kaide çarpanı), yalnız tabanda `step 0`: `bonus` [[c,r]…], `bonusPerCol[6]` (0/1); yalnız bonusta: `left` (bu dönüşten sonra kalan respin) | Her dönüş. `plinths > 0` hücreler **dönmez** (heykel). Tabanda `step ≥ 1`'de BONUS hücreleri de dönmez. **Mystery/alım gerilimi:** `bonusPerCol` soldan sağa sayılır; ekranda 2 BONUS görününce kalan sütunlar yavaşlar (yalnız görünen 2 BONUS'a bağlı) |
| `win` | `lines` [{ `line` (0–4 satır, 5–10 sütun), `sym`, `n`, `pay`, `mult`, `win`, `cells` [[c,r]…], `stone` [c,r] }], `spinWin`, `paid`, `total` | Dönüşün kazançlı dizileri (aynı anda öder). `pay` = ödeme tablosu (çarpansız, yüzde birlik), `mult` = dizideki heykel kaidelerinin **toplamı** (heykelsiz 1), `win = pay × mult`. `stone` = bu dizide taşa dönecek yeni sembol. `paid` = maks. kazanç kırpması sonrası ödenen, `total` = turun o ana kadarki toplamı |
| `petrify` | `cells` [{ `c`, `r`, `sym`, `mult` }] (yeni heykeller), `climbs` [{ `c`, `r`, `from`, `to` }] (merdivende çıkan eski heykeller) | `win`'den hemen sonra: Medusa bakar, yeni heykeller taşlaşır, kaideler yazılır / çıkar. Maks. kazançta gelmez |
| `spinEnd` | `win`, `steps` | Taban turunun (ücretli spin + respinler) kazancı > 0 ise sonunda. Heykeller dağılır |
| `trigger` | `kind`, `name`, `cells` [[c,r]…] | 3+ BONUS: tur bitti, bonus başlıyor (BONUS'lar parlar) |
| `fsTrigger` | `kind` (`garden` `glare` `unveiled`), `name` (`Stone Garden` `Gorgon Glare` `Unveiled`), `respins`, `statues` [{ `c`,`r`,`sym`:'W',`mult` }], `climb` | Bonus girişi (kitin giriş kartı). Tahta boş başlar; `statues` açılış taş WILD'ları |
| `floor` | `kind` ('unveiled'), `from`, `to` (30000) | Yalnız Unveiled, sonda: bonus 300×'in altında kaldıysa 300×'e tamamlanır (kuralda yazılı, ekranda dürüst gösterilir) |
| `wincap` | `win` (1.000.000) | 10.000×'e ulaşıldı: tur orada biter (bonus içindeyse ardından `fsEnd`) |
| `fsEnd` | `kind`, `name`, `win` (bonusun toplamı, tamamlama dahil), `steps`, `statues` (son hâl) | Bonus bitti (kitin toplam kartı) |
| `finalWin` | `win` (= `payoutMultiplier`) | Her kitabın son olayı |

Sıra örnekleri:
- Taban, kazançsız: `reveal(step 0) → finalWin`.
- Taban, kazançlı: `reveal(0) → win → petrify → reveal(1) → win → petrify → reveal(2) → spinEnd → finalWin` (son respin kazanmadı).
- Bonuslu taban: `reveal(0, bonus 3) → [win → petrify → reveal …] → (spinEnd) → trigger → fsTrigger → reveal(freegame, left 2) → … → fsEnd → finalWin`.
- Satın alınan Stone Garden / Gorgon Glare: tabanla aynı; ücretli spin 3 / 4 BONUS gösterir (kendi kazancını öder), sonra bonus.
- One Glance: `glance → reveal(0, WILD satırı) → win → petrify → reveal(1) … → spinEnd → finalWin`.
- Mystery: `mystery → reveal(0, BONUS 2 / 3 / 4 / 5; ilk ikisi hep 1. ve 2. sütunda) → … → (trigger → fsTrigger → … → (floor) → fsEnd) → finalWin`.

Notlar (sahne için):
- **Ekrandaki büyük çarpan** `win.lines[].mult`: dizideki kaidelerin toplamı (ör. x25 + x50 + x100 = x175). Kaideler her an okunur olmalı;
  `petrify.climbs` ile kaide sayısı değişir (tek çarpan animasyonu, aynı çarpan iki kez gösterilmez).
- Gerilim yalnız görünen duruma bağlı (BONUS sayısı, kalan respin `left`). Yapay "az kaldı" yok.
- Kurallar sayfası: ödeme tablosu `Motor.T.pay` (3/4/5/6'lı; sütunlar 5 hücre), merdiven `Motor.LADDER`, bonus açılışları `Motor.T.bonus`,
  Mystery payları `Motor.MYSTERY.p`, mod adları/fiyatları `Motor.MODES`; RTP/isabet/maks. `window.OYUN_PAKET.report` (demo-pack.js).
- Mod kimlikleri (index.json, oyun, replay aynı): `base` (Base game), `hiss` (Hiss, 3×, BONUS sık), `glance` (One Glance, 100×),
  `garden` (Stone Garden, 100×), `glare` (Gorgon Glare, 300×), `mystery` (Mystery Stare, 300×). Unveiled satılmaz.
