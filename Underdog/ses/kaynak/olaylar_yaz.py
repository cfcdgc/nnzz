"""Writes ses/OLAYLAR.md from game/assets/ses/manifest.json and the binding notes below (Underdog, AW17).
    python ses/kaynak/olaylar_yaz.py        (run from the game folder)
The table is rebuilt from the manifest so take counts and lengths never drift from the pack."""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MAN = json.load(open(os.path.join(ROOT, 'game', 'assets', 'ses', 'manifest.json'), encoding='utf-8'))

# name -> (TASARIM section 7 row, when: engine event / animation event, call, tier note)
BIND = {
 'spin_start':       ('Spin başı', 'Spin düğmesi / `Sahne.Tahta` `spin_start` kancası (çekirdek kendisi çağırır)', "cal", '–'),
 'reel_spin':        ('Makara dönüşü (döngü)', 'makaralar dönmeye başlayınca `Ses.dongu`, son makara durunca `Ses.dur(ad, 0.12)`', 'dongu', '–'),
 'reel_stop':        ('Makara duruşu', '`Sahne.Tahta` `reel_stop {reel}` kancası; her makarada `semis: reel` (0..4) ver: her makara bir perde yukarı', 'cal', '–'),
 'land_high':        ('Sembol inişi (yüksek)', 'duran makarada H1–H4 varsa makara başına en çok 1 kez (tahta olayı `indi`); turbo/slam\'de çalma', 'cal', '–'),
 'land_bone':        ('Kemik inişi', '`reveal`: tahtada `B<n>` olan makara durunca, kemik başına 1 (klip `bone.land`)', 'cal', '–'),
 'land_bonus_1':     ('BONUS inişi 1', '`reveal`: o spinde duran **1.** `S` sembolü', 'cal', 'tier 1'),
 'land_bonus_2':     ('BONUS inişi 2', '`reveal`: **2.** `S` (ardından beklenti başlar)', 'cal', 'tier 2'),
 'land_bonus_3':     ('BONUS inişi 3', '`reveal`: **3., 4., 5.** `S` (4. için `semis: 2`, 5. için `semis: 4`)', 'cal', 'tier 3'),
 'wild_stamp':       ('WILD basılması', '`bones` olayında her `grab` sonunda hücre WILD olurken (klip `wild.stamp`); doğal WILD inişinde de', 'cal', '–'),
 'transform':        ('WILD basılması', '`Sahne.Tahta` `transform` kancası (takma ad → `wild_stamp`)', 'cal', '–'),
 'bone_grab_snarl':  ('Kemik kapma: Snarl', '`bones.grabs[i].head == 0`: ısırık anı (klip `snarl.grab`, çene kapanırken)', 'cal', '–'),
 'bone_grab_chomp':  ('Kemik kapma: Chomp', '`bones.grabs[i].head == 1`: yalama başında (klip `chomp.grab`)', 'cal', '–'),
 'bone_grab_snooze': ('Kemik kapma: Snooze', '`bones.grabs[i].head == 2`: esneme başında (klip `snooze.grab`)', 'cal', '–'),
 'dog_gulp':         ('Yutkunma', 'kapmadan ~220 ms sonra, baş yukarı dönünce (klip `*.gulp`); hemen ardından `tag_up_*`', 'cal', '–'),
 'tag_up_1':         ('Künye büyümesi', '`bones.grabs[i].tag` < 10 (Off the Leash: < 4)', 'cal', 'kademe 1; `tier: 0`'),
 'tag_up_2':         ('Künye büyümesi', 'künye 10–49 (Off the Leash: 4–6)', 'cal', 'kademe 2; `tier: 1`'),
 'tag_up_3':         ('Künye büyümesi', 'künye 50–249 (Off the Leash: 7–9)', 'cal', 'kademe 3; `tier: 2`'),
 'tag_up_4':         ('Künye büyümesi', 'künye ≥ 250 (Off the Leash: ≥ 10); müziği kısar', 'cal', 'kademe 4; `tier: 4`'),
 'bone_giant':       ('Dev kemik (×250/×500)', '`reveal`: `B250` / `B500` tahtaya inerken (`land_bone` yerine)', 'cal', '`tier: 3`'),
 'tag_fly':          ('Künyenin sayaca uçuşu', '`win`: her künye kopyası şeride **vardığında** (uçuş başına 1; 90 ms arayla en çok 3)', 'cal', '–'),
 'mult_stamp':       ('Çarpan toplamı damgası', '`win`: sonuç çarpanı şeride damgalanırken (`parts[i].mult`)', 'cal', '`tier`: mult < 10 → 0, < 50 → 1, < 250 → 2, ≥ 250 → 3'),
 'tag_lost':         ('Boşa giden künye', 'ana oyunda `bones` var, `win` yok: spin sonunda künye boşalırken (klip `*.tag_lost`)', 'cal', '–'),
 'win_low_1':        ('Küçük kazanç (düşükler, ortak aile)', '`win.wins[i]`: `sym` L1–L5 ve `n == 3`; sembol kazanç oyunu başlarken, kazanç başına 1', 'cal', '`tier: 0`'),
 'win_low_2':        ('Küçük kazanç (düşükler)', '`sym` L1–L5 ve `n == 4`', 'cal', '`tier: 0`'),
 'win_low_3':        ('Küçük kazanç (düşükler)', '`sym` L1–L5 ve `n == 5`', 'cal', '`tier: 1`'),
 'win_lantern':      ('Yüksek sembol kazancı: ruh feneri', '`win.wins[i].sym == H4`', 'cal', '`tier: n - 3`'),
 'win_lyre':         ('Yüksek sembol kazancı: lir', '`sym == H3` (tellerin çekilmesiyle)', 'cal', '`tier: n - 3`'),
 'win_purse':        ('Yüksek sembol kazancı: kese', '`sym == H2` (sikkeler fışkırırken)', 'cal', '`tier: n - 3`'),
 'win_helmet':       ('Yüksek sembol kazancı: miğfer', '`sym == H1` ve yalnız WILD yolu (yeni diş izi açılırken)', 'cal', '`tier: n - 3`'),
 'win_small':        ('Küçük kazanç (spin toplamı)', '`win.spinWin` < 1× bahis: tutar şeritte belirirken', 'cal', '`tier: 0`'),
 'win':              ('Küçük kazanç', '`Sahne.Tahta` `win` kancası (takma ad → `win_small`); oyun `win_small/mid/big` çağırıyorsa bu kancayı sustur', 'cal', '–'),
 'win_mid':          ('Orta kazanç', '`win.spinWin` 1×–5×', 'cal', '`tier: 1`'),
 'win_big':          ('Orta kazanç (üst)', '`win.spinWin` 5×–20× (20× ve üstü `bigwin_*`); müziği kısar', 'cal', '`tier: 2`'),
 'bark_snarl':       ('Kazanç havlaması: Snarl', '`win`: kazanç 2. makaradan geçiyorsa (her kazançta `heads >= 2`), klip `snarl.bark`', 'cal', '–'),
 'bark_chomp':       ('Kazanç havlaması: Chomp', '`win`: klip `chomp.bark` (Snarl\'dan 70 ms sonra)', 'cal', '–'),
 'bark_snooze':      ('Kazanç havlaması: Snooze', '`win`: `heads == 3` olan kazançta, klip `snooze.bark` (150–250 ms geç)', 'cal', '–'),
 'woof_snarl':       ('Dokunma "vuf"u', 'Snarl\'a dokunma/tıklama (takma ad → `bark_snarl`, 0,7 seviye)', 'cal', '–'),
 'woof_chomp':       ('Dokunma "vuf"u', 'Chomp\'a dokunma (takma ad → `bark_chomp`)', 'cal', '–'),
 'woof_snooze':      ('Dokunma "vuf"u', 'Snooze\'a dokunma (takma ad → `bark_snooze`)', 'cal', '–'),
 'count_tick':       ('Kazanç sayımı', 'tutar sayarken `const s = Ses.sayim("count_tick")`, her adımda `s.tik()` (en az 45 ms arayla); seri kendiliğinden yükselir', 'sayim', '–'),
 'count_end':        ('Sayım bitişi', 'sayım bitince ya da dokunuşla atlanınca (`s.bitir()` ile birlikte)', 'cal', '`tier`: kazanç kademesi'),
 'bigwin_big':       ('BIG (≥ 20×)', '`finalWin` / spin kazancı ≥ 20× bahis: tabela inerken', 'cal', '`tier: 2`'),
 'bigwin_mega':      ('MEGA (≥ 50×)', 'sayım 50×\'i geçerken', 'cal', '`tier: 3`'),
 'bigwin_epic':      ('EPIC (≥ 100×)', 'sayım 100×\'ü geçerken', 'cal', '`tier: 4`'),
 'bigwin_max':       ('MAX (≥ 500× ve `wincap`)', 'sayım 500×\'ü geçerken; `wincap` olayında da', 'cal', '`tier: 4`'),
 'anticipation':     ('Scatter beklentisi (döngü)', '2 `S` durmuşken kalan makaralar için: `Ses.dongu("anticipation")`; `Sahne.Tahta` `anticipation` kancasını buna bağla (ikinci çağrı yeniden başlatmaz)', 'dongu', '–'),
 'anticipation_end': ('Beklenti çözülmesi', 'son beklentili makara durunca: `Ses.dur("anticipation", 0.08)` + bu ses (`Sahne.Tahta` `anticipation_end`); 3. `S` geldiyse `land_bonus_3` bunun üstüne çalar', 'cal', '–'),
 'dog_sniff':        ('Scatter koklaması', '1. `S` inince Chomp, 2. `S` inince üç baş (klip `*.sniff`); beklenti boyunca 1,2 sn\'de bir', 'cal', '–'),
 'bonus_trigger':    ('Bonus tetiklemesi', '`trigger` olayı: üç baş ulurken', 'cal', '`tier: 3`'),
 'gate_open':        ('Kapı kanatlarının açılması', '`fsTrigger`: tahta ortadan ayrılırken (geçişin başı); `Ses.muzik("bonus")` bununla başlar', 'cal', '`tier: 3`'),
 'bonus_dinner':     ('Bonus imzası: Dinner Bell', '`fsTrigger.kind == "dinner"`: başlık kartı açılırken', 'cal', '`tier: 2`'),
 'bonus_frenzy':     ('Bonus imzası: Feeding Frenzy', '`fsTrigger.kind == "frenzy"`: patiler lentoyu döverken', 'cal', '`tier: 3`'),
 'bonus_leash':      ('Bonus imzası: Off the Leash (zincirin kopması)', '`fsTrigger.kind == "leash"`: zincir halkası kırılırken; `Ses.muzik("gizli")`', 'cal', '`tier: 4`'),
 'bonus_bite':       ('Bonus imzası: One Big Bite', '`fsTrigger.kind == "bite"`: tek spinden önce', 'cal', '`tier: 3`'),
 'bonus_total':      ('Bonus toplam ekranı', '`fsEnd`: kapı kapanıp toplam tabelası gelirken', 'cal', '`tier`: toplamın kademesi'),
 'bonus_out':        ('Bonustan çıkış (silkinme)', 'toplam ekranı kapanınca, köpek silkinirken; `Ses.muzik("base")`', 'cal', '–'),
 'add_spins':        ('+4 spin', '`addSpins` (`add > 0`)', 'cal', '`tier: 1`'),
 'paw_swat':         ('Pati tokadı (Feeding Frenzy)', '`bones.grabs[i].c == 0` ya da `4`: pati kemiği başa iterken (klip `paw.swat`)', 'cal', '–'),
 'mystery_open':     ('Mystery açılışı', '`mystery` olayı: sandık düşüp çekiştirilirken', 'cal', '`tier: 2`'),
 'mystery_none':     ('Mystery sonuç kartı: boş', '`mystery.kind == "none"`: EMPTY kartı', 'cal', '`tier: 0`'),
 'mystery_dinner':   ('Mystery sonuç kartı: Dinner Bell', '`mystery.kind == "dinner"` (takma ad → `bonus_dinner`)', 'cal', '–'),
 'mystery_frenzy':   ('Mystery sonuç kartı: Feeding Frenzy', '`mystery.kind == "frenzy"` (takma ad → `bonus_frenzy`)', 'cal', '–'),
 'mystery_leash':    ('Mystery sonuç kartı: Off the Leash', '`mystery.kind == "leash"` (takma ad → `bonus_leash`)', 'cal', '–'),
 'dog_snore':        ('Uzun boşta numarası: horlama', '≥ 12 sn giriş yokken Snooze uyurken (klip `snooze.sleep`); spin başlayınca tutamaçla `stop(0.1)`', 'cal', '–'),
 'idle_headbutt':    ('Uzun boşta numarası: kafa tokuşması', 'Snarl, Snooze\'u kafa atıp uyandırırken (klip `snarl.headbutt`)', 'cal', '–'),
 'chain_rattle':     ('Zincir', 'köpeğin sert hamlelerinde (kemik kapma, bonus tetikleme, silkinme) en çok 0,5 sn\'de bir', 'cal', '–'),
 'cave_drip':        ('Mağara damlası', 'ortamın üstüne rastgele 2,5–7 sn\'de bir; her çalışta `semis` −3..+3 ve `pan` −0,6..0,6', 'cal', '–'),
 'amb_cave':         ('Ortam yatağı (döngü)', 'oyun açılınca `Ses.ortam("amb_cave")`; bonuslarda da aynı yatak', 'ortam', '–'),
}
PRIO = {1: '1 (her spin; ilk yükleme)', 2: '2 (sık; arkadan iner)', 3: '3 (nadir; tembel çözülür)'}


def main():
    ev = MAN['events']; L = []
    L.append('# Underdog (AW17) — ses olayları (sahne ajanı için bağlama listesi)')
    L.append('')
    L.append('Bu dosya `ses/kaynak/olaylar_yaz.py` ile `game/assets/ses/manifest.json`\'dan üretilir (elle düzenleme: betikteki `BIND`).')
    L.append('**Sesleri kimse dinlemedi**; ölçüm raporu `game/assets/ses/denetim/ses-denetim.md`, dinleme sayfası `game/assets/ses/denetim/dinle.html`.')
    L.append('')
    L.append('## Bağlama')
    L.append('```js')
    L.append("Ses.kur({ packs: [{ base: 'assets/kit/ses/' },   // AW arayüz takımı (ui_*), kits/asteraworks-ui/ses kopyası")
    L.append("                  { base: 'assets/ses/' }],       // bu paket")
    L.append("          key: 'underdog' });")
    L.append("Sahne.sfx.bagla((ad, o) => Ses.cal(ad, o));        // klip `sfx` olayları ve tahta kancaları buradan geçer")
    L.append("Ses.ortam('amb_cave'); Ses.muzik('base');")
    L.append('```')
    L.append('- Olay adları İngilizce ve küçük harf; klip `sfx` olaylarında **aynı ad** kullanılır (`[0.19, "sfx", "bone_grab_snarl"]`).')
    L.append('- `Sahne.Tahta` çekirdeğinin kendi çağırdığı adlar pakette var: `spin_start`, `reel_stop`, `anticipation`, `anticipation_end`, `win`, `transform`.')
    L.append('  Çekirdeğin `drop_land`, `drop_out`, `pop` kancaları bu oyunda yok (tumble yok); paket bu adları tanımaz, motor sessiz geçer.')
    L.append('- Döngüler (`reel_spin`, `anticipation`) `Ses.cal` ile değil `Ses.dongu` / `Ses.dur` ile; `Sahne.sfx` bağlayıcısında bu iki adı ayır.')
    L.append('- Üç başın her biri kendi grubunda tek ağızdır (`head_snarl`, `head_chomp`, `head_snooze`: aynı başın yeni sesi eskisini 50 ms\'de keser);')
    L.append('  üç baş aynı anda ses verebilir. Grup dışı köpek sesleri (`dog_gulp`, `dog_sniff`, `tag_lost`, `bonus_out`) ortak `voice` grubunda, en çok 3.')
    L.append('- `tier` (0–4) kazanç gövdesinin boyudur; tablodaki değeri çağrıya ver (`Ses.cal("mult_stamp", { tier: 2 })`).')
    L.append('- Bonusa girmeden önce: `Ses.isit(["gate_open", "bonus_dinner", "bonus_frenzy", "bonus_leash", "bonus_total", "music:bonus"])`.')
    L.append('- Müzik: `Ses.muzik("base")` ana oyun · `Ses.muzik("bonus")` Dinner Bell, Feeding Frenzy, One Big Bite · `Ses.muzik("gizli")` Off the Leash')
    L.append('  (**ayrı parça yok**, `bonus` takma adı; karar: ajan, kredi). `duck` yazan olaylar müziği kendisi kısar.')
    L.append('- Arayüz sesleri (`ui_*`) kitten gelir; bu pakette yok.')
    L.append('')
    L.append('## Olaylar')
    L.append('| Olay | TASARIM §7 satırı | Ne zaman (motor olayı / animasyon olayı) | Çağrı | Rol | Öncelik | `tier` | Çekim | Süre sn | Döngü | Not |')
    L.append('|---|---|---|---|---|---|---|---:|---|---|---|')
    miss = [n for n in ev if n not in BIND]
    for n, e in ev.items():
        b = BIND.get(n, ('?', '?', 'cal', '–'))
        al = e.get('alias')
        durs = e.get('dur') or []
        dur = (f"{min(durs):.2f}–{max(durs):.2f}" if len(durs) > 1 and max(durs) - min(durs) > 0.005 else (f"{durs[0]:.2f}" if durs else ''))
        note = []
        if al:
            note.append(f"takma ad → `{al['of']}`" + (f", seviye {al['vol']}" if 'vol' in al else ''))
        for k in ('group', 'duck', 'series', 'tonal', 'cap', 'gap', 'cool', 'vol', 'send', 'body'):
            if k in e and not (k == 'vol' and e[k] == 1):
                note.append(f"{k} {json.dumps(e[k], separators=(',', ':'))}")
        call = {'cal': '`Ses.cal`', 'dongu': '`Ses.dongu` / `Ses.dur`', 'sayim': '`Ses.sayim`', 'ortam': '`Ses.ortam`'}[b[2]]
        L.append(f"| `{n}` | {b[0]} | {b[1]} | {call} | {e['role']} | {PRIO.get(e.get('p', 2), e.get('p'))} | {b[3]} | {len(e.get('files', []))} | {dur} | {'evet' if e.get('loop') else 'hayır'} | {'; '.join(note)} |")
    L.append('')
    L.append('## Müzik')
    L.append('| Katman | Dosya | Döngü sn | BPM | Ne zaman |')
    L.append('|---|---|---:|---:|---|')
    when = {'base': 'ana oyun (açılıştan itibaren)', 'bonus': 'Dinner Bell, Feeding Frenzy, One Big Bite (`gate_open` ile başlar, `bonus_out` ile biter)', 'hidden': 'Off the Leash (`Ses.muzik("gizli")`)'}
    for t, v in MAN.get('music', {}).items():
        if 'alias' in v:
            L.append(f"| `{t}` | takma ad → `{v['alias']}` | | | {when.get(t, '')} |")
        else:
            L.append(f"| `{t}` | `{v['file']}` | {v['dur']:.2f} | {v.get('bpm', '')} | {when.get(t, '')} |")
    L.append('')
    L.append('## TASARIM §7\'den sapmalar (karar: ajan, gerekçe kredi tavanı 5.000)')
    L.append('- Kazanç havlaması kazanç seslerinden ayrıldı: `win_small/mid/big` yalnız çalgı, havlama `bark_*` ile başın klibinden gelir (tek havlama örneği her kazançta tekrar etmesin).')
    L.append('- Yutkunma ve künye büyümesi iki olay: `dog_gulp` + `tag_up_1..4` (kademe büyüdükçe çan büyür ve parlaklaşır; görev tarifi).')
    L.append('- Dokunma "vuf"ları ve Mystery\'nin bonuslu üç sonuç kartı takma addır (yeni dosya yok).')
    L.append('- Baş başına çekimler 3 (4 değil); BIG ve MEGA 2, EPIC ve MAX 1 çekim; bonus imzaları 1 çekim; uzun boşta numaralarından "zincir çiğneme" yok.')
    L.append('- Gizli bonusun ayrı müziği yok (`hidden` = `bonus`).')
    L.append('- Ek olaylar: `chain_rattle`, `cave_drip` (ortam döngüsünün tekrarını kırmak için rastgele tek atış), `add_spins`, `bonus_bite`, `bonus_out`.')
    if miss:
        L.append('')
        L.append('**BIND tablosunda olmayan olaylar:** ' + ', '.join(miss))
    out = os.path.join(ROOT, 'ses', 'OLAYLAR.md')
    with open(out, 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(L) + '\n')
    print('wrote', out, len(ev), 'events', ('; NOT BOUND: ' + ', '.join(miss)) if miss else '')
    gone = [n for n in BIND if n not in ev]
    if gone:
        print('in BIND but not in the manifest:', ', '.join(gone))


if __name__ == '__main__':
    main()
