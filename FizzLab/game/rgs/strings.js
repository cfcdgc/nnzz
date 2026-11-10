/* AsteraWorks RGS layer — player-facing text
   One dictionary per language plus a social (sweepstakes) overlay. With social=true every string
   comes from the overlay first (English only, as Engine requires), so restricted gambling words never
   reach the screen on stake.us. Unknown languages fall back to English; a missing key falls back to
   English and never shows the raw key. Values may carry <b>…</b>: they are our own constant markup.
   findRestricted() lists restricted phrases in a text, for tests and for checking new copy.         */
(function (root) {
  'use strict';

  const en = {
    'rail.fs': "FS",
    'rail.labMult': "LAB MULT",
    'lab.live': 'STAYS · EVERY WIN', 'lab.stored': 'STORED · STAGE 5',
    'rail.aria': "Fizz Rail: stage {stage}. {have} of {need} burst symbols to the next stage, which adds {n} free spins.",
    'win.tap': "Tap anywhere to continue",
    'chip.surge': "LAST SPIN <b>+{n} BIG ORBS</b>", 'fs.stormGo': "ORB STORM!", 'rail.labLocked': "AT STAGE 5", 'rail.topGoal': "AT STAGE 5", 'pop.labStore': "LAB +{n}", 'pop.labUnlock': "LAB ×{n} UNLOCKED!", 'pop.labAll': "ALL STORED ORBS ADD UP!", 'pop.labEvery': "IT MULTIPLIES EVERY WIN FROM NOW ON", 'pop.surge': "FINAL SURGE!", 'pop.soCloseMax': "SO CLOSE! MAX",
    'skip.btn': "SKIP", 'skip.title': "Skip the bonus?", 'skip.desc': "The bonus finishes instantly and you get its win.", 'skip.no': "Keep playing", 'skip.yes': "Skip",
    'chip.hidden': "ORBS <b>STORED</b> · <b>UNLOCK AT STAGE 5</b>",
    'load.connecting': 'Connecting to the game server',
    // errors and session
    'err.ERR_VAL': 'The game server did not accept this request. Please reload the game.',
    'err.ERR_IPB': 'Your balance is too low for this bet.',
    'err.ERR_GLE': 'A limit set on your account has been reached.',
    'err.ERR_ACT': 'The game server is busy. Please try again in a moment.',
    'err.ERR_GEN': 'Something went wrong on the game server. Please try again.',
    'err.PAUSED': 'New rounds are paused for maintenance. Please try again later.',
    'err.RATE_LIMIT': 'Too many requests. Please wait a moment and try again.',
    'err.BAD_REQUEST': 'The game server did not accept this request. Please reload the game.',
    'err.NOT_FOUND': 'This round could not be found.',
    'err.NETWORK': 'Cannot reach the game server. Check your connection and reload the game.',
    'err.TIMEOUT': 'The game server did not respond. Check your connection and reload the game.',
    'err.BAD_RESPONSE': 'The game server sent an unexpected response. Please reload the game.',
    'err.HTTP': 'Something went wrong on the game server. Please try again.',
    'err.unknown': 'Something went wrong. Please reload the game.',
    'fatal.title': 'Connection problem',
    'fatal.launch': 'This game link is not valid. Please reopen the game from the lobby.',
    'fatal.notReady': 'Live play is not available in this build yet.',
    'fatal.reload': 'Reload',
    'bal.low': 'Balance too low for this bet.',
    'demo.refill': 'Demo balance spent. It has been reset to {amount}.',
    'auto.stopLow': 'Autoplay stopped: balance too low',
    'auto.stopNext': 'Autoplay stops after this spin',
    'resume': 'Finishing your unfinished round',
    // splash, loader, welcome
    'splash.tag': 'Game studio', 'splash.skip': 'TAP TO SKIP', 'lockup.by': 'A game by',
    'load.1': 'Lighting the burner', 'load.2': 'Mixing potions', 'load.3': 'Polishing orbs', 'load.4': 'Counting gummies', 'load.5': 'Ready',
    'intro.title': 'WELCOME TO THE LAB', 'intro.go': 'ENTER THE LAB',
    'intro.f1.t': 'ORBS UP TO 1000X', 'intro.f1.p': 'Orbs add up and multiply <b>every winning spin</b>.',
    'intro.f2.t': 'FREE SPINS · 5 STAGES', 'intro.f2.p': 'Bursts fill the Fizz Rail: <b>bigger orbs</b> and <b>extra spins</b> at every stage.',
    'intro.f3.t': 'WIN UP TO 25,000X', 'intro.f3.p': 'Land <b>M</b>, <b>A</b> and <b>X</b> in one spin for the <b>MAX WIN</b>.',
    'jar.1.t': 'CLUSTER BURSTS', 'jar.1.p': 'Land <b>8+</b> of a kind anywhere. They burst and new ones tumble in.',
    'jar.2.t': 'FIZZ ORBS', 'jar.2.p': "Orbs up to <b>1000×</b> add up and multiply <b>every winning spin</b>.",
    'jar.3.t': "M · A · X", 'jar.3.p': "Land <b>M</b>, <b>A</b> and <b>X</b> on the grid in one spin for the <b>MAX WIN</b>.",
    'jar.hid.t': 'HIDDEN LAB', 'jar.hid.p': "<b>5 Bonus</b> unlock the secret lab, also found by the Mystery Bonus. Every orb joins a <b>Lab multiplier</b> that keeps growing.", 'door.sign': 'HIDDEN LAB',
    'jar.4.t': 'FIZZ RAIL', 'jar.4.p': "Burst symbols build toward rarer upgrades: <b>bigger orbs</b> and <b>extra spins</b>. The rail shows the next reward.",
    // board, rail, bar
    'board.idle': '8+ MATCHES WIN',
    'marq': 'WIN UP TO <b>{max}×</b> · 8+ ANYWHERE PAYS · 3 BONUS OPEN <b>FREE SPINS</b> · BURSTS FILL THE RAIL · ORBS ADD UP · ',
    'notes.title': 'LAB NOTES',
    'notes.1': '<b>8+</b> anywhere pays, then tumbles', 'notes.2': "Orbs <b>add up</b> and multiply <b>every win</b>",
    'notes.3': "<b>M + A + X</b> in one spin = <b>MAX WIN</b>", 'notes.4': '<b>3 &amp; 4</b> Bonus open free spins', 'notes.5': '<b>5</b> Bonus<br><b class="nw">HIDDEN LAB</b>',
    'rail.stage': 'STAGE', 'rail.full': 'FULL POWER', 'rail.max': 'MAX WIN', 'rail.stuck': 'STUCK ORBS', 'rail.spins': 'SPINS',
    'bar.balance': 'BALANCE', 'bar.bet': 'BET', 'bar.left': 'SPINS LEFT', 'bar.rtp': 'RTP', 'bar.session': 'SESSION', 'bar.net': 'NET',
    'auto.title': 'Autoplay spins', 'auto.stopBonus': 'Stop on bonus', 'auto.stopBonusD': 'Autoplay stops when a bonus starts', 'auto.start': 'START AUTOPLAY', 'auto.stopBonusT': 'Autoplay stopped: bonus started', 'vol.title': 'Sound', 'vol.music': 'Music', 'vol.sfx': 'Game sounds', 'vol.mute': 'Mute', 'vol.unmute': 'Unmute', 'bet.choose': 'Choose your bet',
    'speed.0': 'Normal speed', 'speed.1': 'Turbo', 'speed.2': 'Super Turbo',
    'aria.spin': 'Spin', 'aria.stopAuto': 'Stop autoplay', 'aria.menu': 'Rules and paytable', 'aria.sound': 'Sound volume',
    'aria.auto': 'Autoplay', 'aria.autoInf': 'Autoplay until stopped', 'aria.speed': 'Speed', 'aria.betDn': 'Lower bet', 'aria.betUp': 'Raise bet', 'aria.buy': 'Open features',
    'aria.featOff': 'Turn off feature', 'aria.close': 'Close',
    // wins and bonus screens
    'win.nice': 'NICE WIN', 'win.great': 'GREAT WIN', 'win.sweet': 'SWEET WIN',
    'win.big': 'BIG WIN', 'win.mega': 'MEGA WIN', 'win.epic': 'EPIC WIN', 'win.youWon': 'YOU WON', 'win.total': 'TOTAL WIN',
    'win.collect': 'COLLECT', 'win.max': 'MAX WIN', 'win.reached': '{x}× REACHED',
    'pop.soClose': 'SO CLOSE!', 'pop.soCloseX': 'SO CLOSE! {v}x', 'pop.soCloseFuse': 'SO CLOSE! {a}/{b}', 'pop.charged': 'CHARGED!',
    'pop.ignition': 'IGNITION!', 'pop.spins': '+{n} SPINS', 'pop.chain': 'CHAIN ×{n}', 'pop.almost': 'ALMOST! +{n} FS', 'pop.short': '{n} BURSTS SHORT OF +{s} FS', 'pop.bonusAway': '1 BONUS AWAY!', 'pop.bonusN': '{n} BONUS!',
    'fs.free': 'FREE SPINS', 'fs.storm': 'STORM SPINS', 'fs.start': 'START',
    'chip.orbs': 'ORBS <b>{a}–{b}×</b>', 'chip.stage': 'STARTS ON <b>STAGE {n}</b>', 'chip.retrig': '3 BONUS <b>+3 SPINS</b>',
    'chip.stormStart': "START ORBS <b>{n}</b>", 'chip.sticks': 'EVERY ORB <b>STICKS</b>', 'chip.multAll': 'ORBS MULTIPLY <b>EVERY WIN</b>',
    'lvl.boiled': 'THE FIZZ RAIL BOILED OVER', 'lvl.removed': 'REMOVED', 'lvl.upgrade': 'ORB UPGRADE', 'lvl.spins': "+{n} FREE SPINS", 'lvl.stage': 'STAGE {n}',
    'kind.lab': 'LAB BONUS', 'kind.super': 'SUPER LAB BONUS', 'kind.hidden': 'HIDDEN LAB', 'kind.storm': 'ORB STORM',
    // features
    'buy.title': 'Buy Features', 'buy.sub': 'Pick a shortcut into the lab. Prices follow your bet.', 'buy.bet': 'Bet', 'buy.badge': 'BUY FEATURE',
    'buy.activate': 'ACTIVATE', 'buy.deactivate': 'DEACTIVATE', 'buy.buy': 'BUY', 'buy.lowBalance': 'LOW BALANCE', 'buy.notEnough': 'Not enough balance',
    'buy.active': 'ACTIVE', 'per.spin': 'spin', 'per.storm': 'storm', 'vol.of': 'Volatility {n} of 5',
    'cf.buy': 'Confirm purchase', 'cf.activate': 'Activate feature', 'cf.cancel': 'Cancel', 'cf.confirm': 'Confirm', 'cf.go': 'Activate',
    'mode.on': '{name} on: {cost} per spin', 'mode.off': '{name} off', 'feat.on': '{short} ON',
    'feat.catalyst.kind': 'Ante · every spin', 'feat.catalyst.desc': 'Bonus symbols land more often: free spins come about 4.5× as often on every spin.',
    'feat.storm.kind': 'Feature · every spin', 'feat.storm.desc': "A {spins}-spin storm from {start} orb ({a}–{b}×). Every orb sticks. Last spin: +{n} big orbs ({c}–{d}×).",
    'feat.lab.kind': '3 Bonus', 'feat.lab.desc': '{spins} free spins from stage 1.',
    'feat.super.kind': '4 Bonus', 'feat.super.desc': '{spins} free spins that start on stage 2.',
    'feat.mystery.kind': 'Mystery spin', 'feat.mystery.desc': "Always 2 Bonus, then up to 3 more: {none}% No bonus · {lab}% Lab · {super}% Super · {hidden}% Hidden",
    // rules
    'rules.title': 'Fizz Lab · Rules', 'rules.paysAt': 'Pays at {bet} bet · cluster sizes 8–9 / 10–11 / 12+',
    'rules.cluster.h': 'Cluster pays', 'rules.cluster.p': '8 or more of the same symbol anywhere on the 6×5 grid pay. Winning symbols burst, the rest fall and new ones drop in, until no win is left or the spin reaches 14 tumbles. Symbols still on the grid after the 14th tumble do not pay.',
    'rules.orbs.h': 'Fizz Orbs', 'rules.orbs.p': "Orbs on the grid when a paying spin ends add together and multiply that spin's total win. Every orb counts, whatever its value. On a spin with no win, orbs pay nothing and fizzle out. Base game orbs: 2× to 1000×.",
    'rules.orbVals': 'All orb values. Base game: {base}. Free spins by stage: {fs}.',
    'rules.gold.h': "MAX letters", 'rules.gold.p': "M, A and X are golden letter symbols. They don't burst or pay on their own and stay on the grid through tumbles. They always land in order: M first, then A, then X. If all three are on the grid at the same time during a spin, the spin pays the max win of {max}× bet and the round ends. The tracker on the frame lights each letter on the grid. They are rare in the base game and land more often in Hidden Lab.",
    'rules.fs.h': 'Free spins', 'rules.fs.p': "3 Bonus open Lab Bonus ({lab} spins). 4 open Super Lab Bonus ({sup} spins from stage 2). 5 open Hidden Lab ({hid} spins from stage {hs}), which can also come from the Mystery Bonus. In Hidden Lab the rail fills faster, orbs are 5× to 15×, and every orb on a winning spin is stored in the Lab multiplier. Below stage 5 a winning spin is multiplied by its own orbs; from stage 5 on, every win is multiplied by the whole stored Lab multiplier, which keeps growing. The round maximum still applies. 3 or more Bonus during free spins add 3 spins.",
    'rules.rail.h': 'Fizz Rail', 'rules.rail.p': "Only burst symbols in free spins fill the rail. Starting at each stage, the next upgrade needs {steps} additional symbols respectively. Stages 2–5 add {rewards} free spins respectively and raise orb values. Stages 2, 3 and 4 also remove the lowest remaining symbol; stage 5 removes none. Progress carries between spins within the bonus. An upgrade is not guaranteed. The medallion at the end of each chamber shows the free spins that stage adds.",
    'rules.modes.h': 'Features', 'rules.base.n': 'Base game', 'rules.base.d': 'One spin at your bet.', 'rules.costX': '{x}× bet.',
    'rules.ui.h': 'Controls',
    'rules.ui.p': "<b>Spin</b> (or the space bar) plays one round when no menu is open. <b>− / +</b> change the bet; tap the amount to pick a level. <b>Autoplay</b> opens the autoplay panel: pick 10 to 1000 spins or ∞ (until you stop it), optionally turn on Stop on bonus, then press Start Autoplay; press Spin or Autoplay again to stop. <b>Speed</b> switches normal, turbo and super turbo. <b>Speaker</b> opens the sound panel with separate <b>Music</b> and <b>Game sounds</b> sliders (0% silences that channel); <b>Mute / Unmute</b> silences or restores all audio. <b>Menu</b> opens these rules. <b>Buy Feature</b> opens the features. An activated feature shows its price for the next spin; its feature button turns it off. Mystery stays selected after its round until you turn it off. In feature confirmations, <b>Confirm / Activate</b> accepts the displayed price and <b>Cancel</b> returns. <b>×</b> closes a panel; <b>Escape</b> closes menus. Bonus <b>Start</b> begins the spins. <b>Collect</b> or a tap anywhere closes the result. The first tap during a win count reveals its total; tap again to continue. Tap an upgrade screen to continue. In replays, <b>Play</b> starts the recorded round and <b>Play Again</b> repeats it. Tap the loading splash to skip it; <b>Enter the Lab</b> closes the introduction. Connection errors offer <b>Reload</b>. During a spin, tap the game or press Space to finish it quickly. In bonus rounds, <b>Skip</b> asks for confirmation, then finishes the bonus instantly and shows its win.",
    'rules.rtp.h': 'RTP & max win', 'rules.rtp.p': 'Max win {max}× bet in every mode. Return to player by mode:',
    'rules.disc.h': 'Disclaimer',
    'rules.disc.p': "Malfunction voids all wins and plays. A stable internet connection is needed; if you are disconnected, reload the game to finish any unfinished round. The expected return is calculated over a large number of plays. The game display is for illustration only and does not represent any physical device. Wins are settled according to the amounts received from the Remote Game Server, not according to events in the web browser. TM and © 2026 Engine.",
    'rules.last': 'Last round: {mode} #{id}',
    // replay
    'rp.title': 'REPLAY', 'rp.play': 'PLAY', 'rp.again': 'PLAY AGAIN', 'rp.bet': 'BET', 'rp.mode': 'MODE', 'rp.cost': 'COST MULTIPLIER',
    'rp.real': 'REAL COST', 'rp.win': 'WIN', 'rp.loading': 'Loading the round',
  };

  // Turkish
  const tr = {
    'rail.fs': "FS",
    'rail.labMult': "LAB ÇARPANI",
    'lab.live': 'KALICI · HER KAZANÇ', 'lab.stored': 'BİRİKİYOR · 5. AŞAMA',
    'rail.aria': "Fizz Rayı: {stage}. aşama. Sonraki aşamaya {need} patlamanın {have} tanesi tamam; o aşama {n} bedava dönüş ekler.",
    'win.tap': "Devam etmek için herhangi bir yere dokun",
    'chip.surge': "SON DÖNÜŞ <b>+{n} BÜYÜK ORB</b>", 'fs.stormGo': "ORB STORM!", 'rail.labLocked': "5. AŞAMADA", 'rail.topGoal': "5. AŞAMADA", 'pop.labStore': "LAB +{n}", 'pop.labUnlock': "LAB ×{n} AÇILDI!", 'pop.labAll': "BİRİKEN TÜM ORB'LAR TOPLANDI!", 'pop.labEvery': "ARTIK HER KAZANCI ÇARPIYOR", 'pop.surge': "SON DALGA!", 'pop.soCloseMax': "ÇOK YAKINDI! MAX",
    'skip.btn': "GEÇ", 'skip.title': "Bonus geçilsin mi?", 'skip.desc': "Bonus anında biter ve kazancını alırsın.", 'skip.no': "Oynamaya devam", 'skip.yes': "Geç",
    'chip.hidden': "ORB'LAR <b>BİRİKİR</b> · <b>5. AŞAMADA AÇILIR</b>",
    'load.connecting': 'Oyun sunucusuna bağlanılıyor',
    'err.ERR_VAL': 'Oyun sunucusu bu isteği kabul etmedi. Lütfen oyunu yeniden yükle.',
    'err.ERR_IPB': 'Bakiyen bu bahis için yetersiz.',
    'err.ERR_GLE': 'Hesabına konan bir limite ulaşıldı.',
    'err.ERR_ACT': 'Oyun sunucusu meşgul. Lütfen biraz sonra tekrar dene.',
    'err.ERR_GEN': 'Oyun sunucusunda bir sorun oluştu. Lütfen tekrar dene.',
    'err.PAUSED': 'Bakım nedeniyle yeni turlar durduruldu. Lütfen daha sonra tekrar dene.',
    'err.RATE_LIMIT': 'Çok fazla istek gönderildi. Lütfen biraz bekleyip tekrar dene.',
    'err.BAD_REQUEST': 'Oyun sunucusu bu isteği kabul etmedi. Lütfen oyunu yeniden yükle.',
    'err.NOT_FOUND': 'Bu tur bulunamadı.',
    'err.NETWORK': 'Oyun sunucusuna ulaşılamıyor. Bağlantını kontrol edip oyunu yeniden yükle.',
    'err.TIMEOUT': 'Oyun sunucusu yanıt vermedi. Bağlantını kontrol edip oyunu yeniden yükle.',
    'err.BAD_RESPONSE': 'Oyun sunucusundan beklenmeyen bir yanıt geldi. Lütfen oyunu yeniden yükle.',
    'err.HTTP': 'Oyun sunucusunda bir sorun oluştu. Lütfen tekrar dene.',
    'err.unknown': 'Bir sorun oluştu. Lütfen oyunu yeniden yükle.',
    'fatal.title': 'Bağlantı sorunu', 'fatal.launch': 'Bu oyun bağlantısı geçerli değil. Lütfen oyunu lobiden yeniden aç.',
    'fatal.notReady': 'Canlı oyun bu sürümde henüz yok.', 'fatal.reload': 'Yeniden yükle',
    'bal.low': 'Bakiyen bu bahis için yetersiz.', 'demo.refill': 'Demo bakiyesi bitti. {amount} olarak sıfırlandı.',
    'auto.stopLow': 'Otomatik oyun durdu: bakiye yetersiz', 'auto.stopNext': 'Otomatik oyun bu dönüşten sonra duracak',
    'resume': 'Yarım kalan turun tamamlanıyor',
    'splash.tag': 'Oyun stüdyosu', 'splash.skip': 'GEÇMEK İÇİN DOKUN', 'lockup.by': 'Yapımcı',
    'load.1': 'Ocak yakılıyor', 'load.2': 'İksirler karıştırılıyor', 'load.3': "Orb'lar parlatılıyor", 'load.4': 'Jelibonlar sayılıyor', 'load.5': 'Hazır',
    'intro.title': 'LABORATUVARA HOŞ GELDİN', 'intro.go': 'LABORATUVARA GİR',
    'intro.f1.t': "1000X'E KADAR ORB", 'intro.f1.p': 'Orblar toplanır ve <b>kazanan her dönüşü</b> çarpar.',
    'intro.f2.t': 'BEDAVA DÖNÜŞ · 5 AŞAMA', 'intro.f2.p': 'Patlamalar Fizz Rayını doldurur: her aşamada <b>daha büyük orblar</b> ve <b>ek dönüşler</b>.',
    'intro.f3.t': "25.000X'E KADAR KAZANÇ", 'intro.f3.p': 'Tek dönüşte <b>M</b>, <b>A</b> ve <b>X</b> gelirse <b>MAKS. KAZANÇ</b>.',
    'jar.1.t': 'KÜME PATLAMASI', 'jar.1.p': 'Aynı sembolden her yerde <b>8+</b> yakala. Patlarlar, yenileri düşer.',
    'jar.2.t': "FIZZ ORB'LAR", 'jar.2.p': "<b>1000×</b>'e kadar orb'lar toplanır ve <b>kazanan her dönüşü</b> çarpar.",
    'jar.3.t': "M · A · X", 'jar.3.p': "Bir dönüşte tahtaya <b>M</b>, <b>A</b> ve <b>X</b> gelirse <b>MAKS. KAZANÇ</b>.",
    'jar.hid.t': 'GİZLİ LAB', 'jar.hid.p': "<b>5 Bonus</b> gizli laboratuvarı açar; Mystery Bonus da onu bulabilir. Her orb, büyümeye devam eden <b>Lab çarpanına</b> katılır.", 'door.sign': 'GİZLİ LAB',
    'jar.4.t': 'FIZZ RAYI', 'jar.4.p': "Patlayan semboller daha seyrek yükselişler getirir: <b>daha büyük orblar</b> ve <b>ek dönüşler</b>. Sıradaki ödül rayda görünür.",
    'board.idle': '8+ EŞLEŞME KAZANIR',
    'marq': '<b>{max}×</b> KAZANMA ŞANSI · HER YERDE 8+ KAZANDIRIR · 3 BONUS <b>BEDAVA DÖNÜŞ</b> AÇAR · PATLAMALAR RAYI DOLDURUR · ORB\'LAR TOPLANIR · ',
    'notes.title': 'LAB NOTLARI',
    'notes.1': 'Her yerde <b>8+</b> kazandırır, sonra yenileri düşer', 'notes.2': "Orb'lar <b>toplanır</b> ve <b>her kazancı</b> çarpar",
    'notes.3': "Bir dönüşte <b>M + A + X</b> = <b>MAKS. KAZANÇ</b>", 'notes.4': '<b>3 &amp; 4</b> Bonus bedava dönüş açar', 'notes.5': '<b>5</b> Bonus<br><b class="nw">GİZLİ LAB</b>',
    'rail.stage': 'AŞAMA', 'rail.full': 'TAM GÜÇ', 'rail.max': 'MAKS. KAZANÇ', 'rail.stuck': 'YAPIŞAN ORB', 'rail.spins': 'DÖNÜŞ',
    'bar.balance': 'BAKİYE', 'bar.bet': 'BAHİS', 'bar.left': 'KALAN DÖNÜŞ', 'bar.rtp': 'RTP', 'bar.session': 'OTURUM', 'bar.net': 'NET',
    'auto.title': 'Otomatik oyun', 'auto.stopBonus': 'Bonusta dur', 'auto.stopBonusD': 'Bonus başlayınca otomatik oyun durur', 'auto.start': 'OTOMATİK OYUNU BAŞLAT', 'auto.stopBonusT': 'Otomatik oyun durdu: bonus başladı', 'vol.title': 'Ses', 'vol.music': 'Müzik', 'vol.sfx': 'Oyun sesleri', 'vol.mute': 'Sessiz', 'vol.unmute': 'Sesi aç', 'bet.choose': 'Bahsini seç',
    'speed.0': 'Normal hız', 'speed.1': 'Turbo', 'speed.2': 'Süper Turbo',
    'aria.spin': 'Dönüş', 'aria.stopAuto': 'Otomatik oyunu durdur', 'aria.menu': 'Kurallar ve ödeme tablosu', 'aria.sound': 'Ses seviyesi',
    'aria.auto': 'Otomatik oyun', 'aria.autoInf': 'Durdurulana kadar otomatik oyun', 'aria.speed': 'Hız', 'aria.betDn': 'Bahsi düşür', 'aria.betUp': 'Bahsi artır', 'aria.buy': 'Özellikleri aç',
    'aria.featOff': 'Özelliği kapat', 'aria.close': 'Kapat',
    'win.nice': 'GÜZEL KAZANÇ', 'win.great': 'HARİKA KAZANÇ', 'win.sweet': 'SÜPER KAZANÇ',
    'win.big': 'BÜYÜK KAZANÇ', 'win.mega': 'MEGA KAZANÇ', 'win.epic': 'EPİK KAZANÇ', 'win.youWon': 'KAZANDIN', 'win.total': 'TOPLAM KAZANÇ',
    'win.collect': 'TOPLA', 'win.max': 'MAKS. KAZANÇ', 'win.reached': '{x}× ULAŞILDI',
    'pop.soClose': 'ÇOK YAKINDI!', 'pop.soCloseX': 'ÇOK YAKINDI! {v}x', 'pop.soCloseFuse': 'ÇOK YAKINDI! {a}/{b}', 'pop.charged': 'ŞARJ OLDU!',
    'pop.ignition': 'ATEŞLENDİ!', 'pop.spins': '+{n} DÖNÜŞ', 'pop.chain': 'ZİNCİR ×{n}', 'pop.almost': 'AZ KALDI! +{n} FS', 'pop.short': '+{s} FS İÇİN {n} PATLAMA EKSİKTİ', 'pop.bonusAway': '1 BONUS EKSİKTİ!', 'pop.bonusN': '{n} BONUS!',
    'fs.free': 'BEDAVA DÖNÜŞ', 'fs.storm': 'STORM DÖNÜŞÜ', 'fs.start': 'BAŞLA',
    'chip.orbs': 'ORB <b>{a}–{b}×</b>', 'chip.stage': '<b>{n}. AŞAMADAN</b> BAŞLAR', 'chip.retrig': '3 BONUS <b>+3 DÖNÜŞ</b>',
    'chip.stormStart': "BAŞLANGIÇ ORB <b>{n}</b>", 'chip.sticks': 'HER ORB <b>YAPIŞIR</b>', 'chip.multAll': "ORB'LAR <b>HER KAZANCI</b> ÇARPAR",
    'lvl.boiled': 'FIZZ RAYI TAŞTI', 'lvl.removed': 'ÇIKARILDI', 'lvl.upgrade': 'ORB YÜKSELTMESİ', 'lvl.spins': "+{n} BEDAVA DÖNÜŞ", 'lvl.stage': '{n}. AŞAMA',
    'kind.lab': 'LAB BONUS', 'kind.super': 'SUPER LAB BONUS', 'kind.hidden': 'HIDDEN LAB', 'kind.storm': 'ORB STORM',
    'buy.title': 'Özellik Satın Al', 'buy.sub': 'Laboratuvara kestirmeden gir. Fiyatlar bahsine göre değişir.', 'buy.bet': 'Bahis', 'buy.badge': 'ÖZELLİK AL',
    'buy.activate': 'AÇ', 'buy.deactivate': 'KAPAT', 'buy.buy': 'SATIN AL', 'buy.lowBalance': 'BAKİYE YETERSİZ', 'buy.notEnough': 'Bakiye yetersiz',
    'buy.active': 'AÇIK', 'per.spin': 'dönüş', 'per.storm': 'storm', 'vol.of': 'Oynaklık 5 üzerinden {n}',
    'cf.buy': 'Satın almayı onayla', 'cf.activate': 'Özelliği aç', 'cf.cancel': 'Vazgeç', 'cf.confirm': 'Onayla', 'cf.go': 'Aç',
    'mode.on': '{name} açık: dönüş başına {cost}', 'mode.off': '{name} kapandı', 'feat.on': '{short} AÇIK',
    'feat.catalyst.kind': 'Ante · her dönüş', 'feat.catalyst.desc': 'Bonus sembolleri daha sık düşer: bedava dönüşler her dönüşte yaklaşık 4,5 kat daha sık gelir.',
    'feat.storm.kind': 'Özellik · her dönüş', 'feat.storm.desc': "{start} orb ({a}–{b}×) ile başlayan {spins} dönüşlük fırtına. Her orb yapışır. Son dönüş: +{n} büyük orb ({c}–{d}×).",
    'feat.lab.kind': '3 Bonus', 'feat.lab.desc': '1. aşamadan {spins} bedava dönüş.',
    'feat.super.kind': '4 Bonus', 'feat.super.desc': '2. aşamadan başlayan {spins} bedava dönüş.',
    'feat.mystery.kind': 'Gizemli dönüş', 'feat.mystery.desc': "Her zaman 2 Bonus, sonra 3 taneye kadar ek: %{none} Bonus yok · %{lab} Lab · %{super} Super · %{hidden} Hidden",
    'rules.title': 'Fizz Lab · Kurallar', 'rules.paysAt': '{bet} bahiste ödemeler · küme boyutu 8–9 / 10–11 / 12+',
    'rules.cluster.h': 'Küme ödemeleri', 'rules.cluster.p': "6×5 tahtada herhangi bir yerde aynı sembolden 8 veya daha fazlası kazandırır. Kazanan semboller patlar, kalanlar düşer ve yenileri gelir; kazanç kalmayana ya da dönüş 14 tumble'a ulaşana kadar devam eder. 14. tumble'dan sonra tahtada kalan semboller ödeme yapmaz.",
    'rules.orbs.h': "Fizz Orb'lar", 'rules.orbs.p': "Kazandıran bir dönüş bittiğinde tahtadaki orb'lar toplanır ve o dönüşün toplam kazancını çarpar. Değeri ne olursa olsun her orb sayılır. Kazanç olmayan dönüşte orb'lar ödeme yapmaz ve söner. Base oyunda orb'lar 2× ile 1000× arasıdır.",
    'rules.orbVals': 'Bütün orb değerleri. Base oyun: {base}. Bedava dönüşlerde aşamaya göre: {fs}.',
    'rules.gold.h': "MAX harfleri", 'rules.gold.p': "M, A ve X altın harf sembolleridir. Kendi başlarına patlamaz ve ödeme yapmazlar, tumble'lar boyunca tahtada kalırlar. Her zaman sırayla gelirler: önce M, sonra A, en son X. Bir dönüş sırasında üçü aynı anda tahtadaysa dönüş bahsin {max}× katı olan maksimum kazancı öder ve tur biter. Çerçevedeki gösterge tahtadaki her harfi yakar. Base oyunda nadirdir, Hidden Lab'de daha sık düşer.",
    'rules.fs.h': 'Bedava dönüşler', 'rules.fs.p': "3 Bonus Lab Bonus açar ({lab} dönüş). 4 Bonus Super Lab Bonus açar (2. aşamadan {sup} dönüş). 5 Bonus Hidden Lab açar ({hs}. aşamadan {hid} dönüş); Mystery Bonus içinden de gelebilir. Hidden Lab'de ray daha hızlı dolar, orb'lar 5× ile 15× arasıdır ve kazanan dönüşteki her orb Lab çarpanında biriktirilir. 5. aşamadan önce kazanan dönüş kendi orb'larıyla çarpılır; 5. aşamadan itibaren her kazanç büyümeye devam eden Lab çarpanının tamamıyla çarpılır. Tur maksimumu değişmez. Bedava dönüşlerde 3 veya daha fazla Bonus +3 dönüş ekler.",
    'rules.rail.h': 'Fizz Rayı', 'rules.rail.p': "Ray yalnızca bedava dönüşlerde patlayan sembollerle dolar. Her aşamadan sonraki yükseliş için sırasıyla {steps} ek sembol gerekir. 2–5. aşamalar sırasıyla {rewards} bedava dönüş ve daha büyük orb değerleri verir. 2, 3 ve 4. aşamalarda kalan en düşük sembol çıkar; 5. aşamada sembol çıkarılmaz. İlerleme bonus boyunca korunur. Yükselme garanti değildir. Her bölmenin sonundaki madalyon o aşamanın eklediği bedava dönüşü gösterir.",
    'rules.modes.h': 'Özellikler', 'rules.base.n': 'Base oyun', 'rules.base.d': 'Bahsinle bir dönüş.', 'rules.costX': 'Bahsin {x} katı.',
    'rules.ui.h': 'Kontroller',
    'rules.ui.p': "<b>Dönüş</b> (veya boşluk tuşu), menü açık değilken bir tur oynatır. <b>− / +</b> bahsi değiştirir; tutara dokunarak bir seviye seçebilirsin. <b>Otomatik oyun</b> otomatik oyun panelini açar: 10–1000 dönüş ya da ∞ (durdurana kadar) seç, istersen Bonusta dur'u aç, sonra Otomatik oyunu başlat'a bas; durdurmak için Dönüş veya Otomatik oyun düğmesine tekrar bas. <b>Hız</b> normal, turbo ve süper turbo arasında geçer. <b>Hoparlör</b> ayrı <b>Müzik</b> ve <b>Oyun sesleri</b> kaydırıcıları olan ses panelini açar (%0 o kanalı susturur); <b>Sessiz / Sesi aç</b> bütün sesleri kapatır veya geri açar. <b>Menü</b> bu kuralları açar. <b>Özellik Al</b> özellikleri açar; etkin özellik sonraki dönüşün fiyatını gösterir ve özellik düğmesiyle kapatılır. Mystery turdan sonra da kapatana kadar seçili kalır. Onay penceresinde <b>Onayla / Aç</b> gösterilen fiyatı kabul eder; <b>Vazgeç</b> geri döner. <b>×</b> paneli, <b>Escape</b> menüleri kapatır. Bonusta <b>Başla</b> dönüşleri başlatır. <b>Topla</b> veya ekranda herhangi bir yere dokunmak sonucu kapatır. Kazanç sayılırken ilk dokunuş toplamı gösterir; tekrar dokunarak devam edebilirsin. Aşama ekranına dokunarak ilerleyebilirsin. Tekrarda <b>Oynat</b> kaydı başlatır, <b>Tekrar Oynat</b> aynı turu tekrarlar. Açılışı geçmek için ekrana dokun; <b>Laboratuvara Gir</b> tanıtımı kapatır. Bağlantı hatasında <b>Yeniden yükle</b> oyunu yeniden açar. Dönüş sürerken oyuna dokunmak veya boşluk tuşu o dönüşü hızlıca bitirir. Bonuslarda <b>Geç</b> önce onay ister, sonra bonusu anında bitirip kazancını gösterir.",
    'rules.rtp.h': 'RTP ve maks. kazanç', 'rules.rtp.p': 'Her modda maksimum kazanç bahsin {max}× katıdır. Modlara göre oyuncuya dönüş oranı:',
    'rules.disc.h': 'Sorumluluk reddi',
    'rules.disc.p': "Arıza durumunda bütün kazançlar ve oyunlar geçersizdir. Kesintisiz bir internet bağlantısı gerekir; bağlantın koparsa yarım kalan turu tamamlamak için oyunu yeniden yükle. Beklenen geri dönüş çok sayıda oyun üzerinden hesaplanır. Oyun görüntüsü yalnızca temsilidir, fiziksel bir cihazı göstermez. Kazançlar web tarayıcısındaki olaylara göre değil, Uzak Oyun Sunucusu'ndan (RGS) gelen tutarlara göre ödenir. TM and © 2026 Engine.",
    'rules.last': 'Son tur: {mode} #{id}',
    'rp.title': 'TEKRAR İZLE', 'rp.play': 'OYNAT', 'rp.again': 'TEKRAR OYNAT', 'rp.bet': 'BAHİS', 'rp.mode': 'MOD', 'rp.cost': 'MALİYET ÇARPANI',
    'rp.real': 'GERÇEK MALİYET', 'rp.win': 'KAZANÇ', 'rp.loading': 'Tur yükleniyor',
  };

  // social overlay (stake.us): every English string that uses a restricted phrase
  const social = {
    'aria.menu': 'Rules and symbol wins',
    'err.ERR_IPB': 'Your balance is too low for this play.',
    'bal.low': 'Balance too low for this play.',
    'marq': 'WIN UP TO <b>{max}×</b> · 8+ ANYWHERE WINS · 3 BONUS OPEN <b>FREE SPINS</b> · BURSTS FILL THE RAIL · ORBS ADD UP · ',
    'notes.1': '<b>8+</b> anywhere wins, then tumbles',
    'bar.bet': 'PLAY', 'bet.choose': 'Choose your play amount', 'aria.betDn': 'Lower play amount', 'aria.betUp': 'Raise play amount',
    'buy.title': 'Features', 'buy.sub': 'Pick a shortcut into the lab. Prices follow your play amount.', 'buy.bet': 'Play', 'buy.badge': 'FEATURES',
    'buy.buy': 'PLAY', 'cf.buy': 'Confirm', 'aria.buy': 'Open features',
    'rules.paysAt': 'Wins at {bet} play amount · cluster sizes 8–9 / 10–11 / 12+',
    'rules.cluster.h': 'Cluster wins', 'rules.cluster.p': '8 or more of the same symbol anywhere on the 6×5 grid win. Winning symbols burst, the rest fall and new ones drop in, until no win is left or the spin reaches 14 tumbles. Symbols still on the grid after the 14th tumble do not win.',
    'rules.orbs.p': "Orbs on the grid when a winning spin ends add together and multiply that spin's total win. Every orb counts, whatever its value. On a spin with no win, orbs win nothing and fizzle out. Base game orbs: 2× to 1000×.",
    'jar.3.p': "Land <b>M</b>, <b>A</b> and <b>X</b> on the grid in one spin for the <b>MAX WIN</b>.",
    'rules.gold.p': "M, A and X are golden letter symbols. They don't burst or win on their own and stay on the grid through tumbles. They always land in order: M first, then A, then X. If all three are on the grid at the same time during a spin, the spin wins the max win of {max}× play amount and the round ends. The tracker on the frame lights each letter on the grid. They are rare in the base game and land more often in Hidden Lab.",
    'rules.base.d': 'One spin at your play amount.', 'rules.costX': '{x}× play amount.',
    'rules.ui.p': "<b>Spin</b> (or the space bar) plays one round when no menu is open. <b>− / +</b> change the play amount; tap it to pick a level. <b>Autoplay</b> opens the autoplay panel: pick 10 to 1000 spins or ∞ (until you stop it), optionally turn on Stop on bonus, then press Start Autoplay; press Spin or Autoplay again to stop. <b>Speed</b> switches normal, turbo and super turbo. <b>Speaker</b> opens the sound panel with separate <b>Music</b> and <b>Game sounds</b> sliders (0% silences that channel); <b>Mute / Unmute</b> silences or restores all audio. <b>Menu</b> opens these rules. <b>Features</b> opens the features. An activated feature shows its price for the next spin; its feature button turns it off. Mystery stays selected after its round until you turn it off. In feature confirmations, <b>Confirm / Activate</b> accepts the displayed price and <b>Cancel</b> returns. <b>×</b> closes a panel; <b>Escape</b> closes menus. Bonus <b>Start</b> begins the spins. <b>Collect</b> or a tap anywhere closes the result. The first tap during a win count reveals its total; tap again to continue. Tap an upgrade screen to continue. In replays, <b>Play</b> starts the recorded round and <b>Play Again</b> repeats it. Tap the loading splash to skip it; <b>Enter the Lab</b> closes the introduction. Connection errors offer <b>Reload</b>. During a spin, tap the game or press Space to finish it quickly. In bonus rounds, <b>Skip</b> asks for confirmation, then finishes the bonus instantly and shows its win.",
    'rules.rtp.p': 'Max win {max}× play amount in every mode. Return to player by mode:',
    'rp.bet': 'PLAY AMOUNT', 'rp.cost': 'MULTIPLIER', 'rp.real': 'TOTAL',
    'mode.on': '{name} on: {cost} per spin',
  };

  const DICTS = { en, tr };
  const LANGS = Object.keys(DICTS);

  // restricted phrase -> suggested replacement (Engine jurisdiction requirements, stake.us)
  const RESTRICTED = {
    'at the cost of': 'for', "be awarded to player's accounts": "appear in player's accounts", 'bet': 'play',
    'bet/s': 'play/s', 'betting': 'play / playing', 'bets': 'plays', 'bonus buy': 'bonus / feature',
    'bought': 'instantly triggered', 'buy': 'play', 'buy bonus': 'get bonus', 'cash': 'coins', 'cost of': 'can be played for',
    'credit': 'balance', 'currency': 'token', 'deposit': 'get coins', 'fund': 'balance', 'gamble': 'play', 'money': 'coins',
    'paid': 'won', 'paid out': 'win', 'pay': 'win', 'pay table': 'win table', 'paytable': 'win table', 'pay out': 'win / won', 'payer': 'winner', 'pays': 'wins',
    'pays out': 'won', 'place your bets': 'come and play / join in the game', 'purchase': 'play', 'rebet': 'respin',
    'stake': 'play amount', 'total bet': 'total play', 'wager': 'play', 'withdraw': 'redeem', 'win feature': 'play feature',
  };
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/'/g, "['’]").replace(/ /g, '\\s+');
  const PHRASES = Object.keys(RESTRICTED).sort((a, b) => b.length - a.length);
  const RX = new RegExp('(?<![A-Za-z])(' + PHRASES.map(esc).join('|') + ')(?![A-Za-z])', 'gi');

  // every restricted phrase found in text (whole words, any case)
  function findRestricted(text) {
    return [...String(text).replace(/<[^>]+>/g, ' ').matchAll(RX)].map(m => m[1].toLowerCase());
  }

  function create(opts) {
    const o = opts || {};
    // social mode is English only (Engine jurisdiction rules)
    const isSocial = !!(o.social || (o.jurisdiction && o.jurisdiction.socialCasino));
    const lang = !isSocial && DICTS[o.lang] ? o.lang : 'en';
    const layers = [isSocial ? social : null, DICTS[lang], en].filter(Boolean);
    function t(key, vars) {
      let s;
      for (const d of layers) if (Object.prototype.hasOwnProperty.call(d, key)) { s = d[key]; break; }
      if (s === undefined) s = '';          // never show a raw key on screen
      return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : '')) : s;
    }
    t.lang = lang; t.social = isSocial;
    t.has = key => layers.some(d => Object.prototype.hasOwnProperty.call(d, key));
    t.error = err => t(err && err.code && t.has('err.' + err.code) ? 'err.' + err.code : 'err.unknown');
    return t;
  }

  const API = { create, findRestricted, RESTRICTED, DICTS, LANGS, social };
  const AW = root.AW || (root.AW = {});
  AW.strings = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
