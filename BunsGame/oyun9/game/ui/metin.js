/* ui-core — player-facing text of the shared UI kit (brand independent).
   Every word the kit itself shows lives here: English, Turkish and the social (sweepstakes, stake.us) overlay.
   A skin never carries text. A game adds its own keys (feature names, rule texts) with Arayuz.metin.ekle().
   Layering is the same as kits/rgs/strings.js: social overlay (English only) -> language -> English; a missing key
   never shows the raw key. Values may carry <b>..</b> and <br>: our own constant markup.
   findRestricted() lists the stake.us restricted phrases found in a text (tests, new copy); socialTexts() every social text.                      */
(function (root) {
  'use strict';

  const en = {
    // bar
    'bar.balance': 'BALANCE', 'bar.bet': 'BET', 'bar.win': 'WIN', 'bar.total': 'BONUS WIN', 'bar.fs': 'SPINS',
    'bar.buy': 'BUY<br>BONUS', 'bar.on': 'ON', 'bar.replay': 'REPLAY', 'bar.rtp': 'RTP {v}', 'bar.session': 'TIME {v}', 'bar.net': 'NET {v}',
    'aria.spin': 'Spin', 'aria.stop': 'Stop', 'aria.menu': 'Settings and game info', 'aria.sound': 'Sound on or off', 'aria.auto': 'Autoplay',
    'aria.turbo': 'Speed', 'aria.betDn': 'Lower bet', 'aria.betUp': 'Raise bet', 'aria.bet': 'Choose your bet', 'aria.buy': 'Open features',
    'aria.featOff': '{name} is on ({cost} per spin). Tap to switch it off.', 'aria.skip': 'Skip the bonus', 'aria.close': 'Close',
    // 0.3.0 (Burst): the player's choice (count 1 / 5 / 10 or risk LOW / MEDIUM / HIGH), the action word on the play button, the round's
    // total, the session's best win, the live total multiplier; shown only to a game that gives oyun.secim / oyun.eylem / oyun.enIyi / oyun.canli
    'bar.play': 'PLAY', 'bar.totalBet': 'TOTAL', 'bar.best': 'BEST', 'bar.canli': 'TOTAL', 'aria.secimGroup': 'Round choice', 'aria.secimNext': '{x}. Tap for the next choice.',
    'rules.keys.secim': 'Picks the choice for the next round. TOTAL shows the full amount of that round.',
    'speed.0': 'Normal', 'speed.1': 'Turbo', 'speed.2': 'Super turbo',
    // feature menu
    'buy.title': 'Features', 'buy.sub': 'Prices follow your bet.', 'buy.buy': 'BUY', 'buy.on': 'TURN ON', 'buy.off': 'TURN OFF',
    'buy.low': 'BALANCE TOO LOW', 'buy.active': 'ON', 'buy.kind.buy': 'One purchase', 'buy.kind.toggle': 'Stays on',
    'vol.label': 'Volatility', 'vol.1': 'Low', 'vol.2': 'Medium', 'vol.3': 'High', 'vol.4': 'Very high', 'vol.5': 'Extreme',
    // confirmation
    'cf.buy': 'Buy this feature?', 'cf.activate': 'Turn this feature on?', 'cf.cancel': 'Cancel', 'cf.confirm': 'Confirm',
    'cf.cost': 'Price', 'cf.perSpin': 'Price per spin', 'cf.after': 'Balance after',
    'cf.sticky': 'It stays on for every spin until you switch it off with one tap.',
    // replay card (Engine review: six rows before the replay starts)
    'rp.title': 'REPLAY', 'rp.play': 'Start Replay', 'rp.again': 'Play Again', 'rp.mode': 'Mode', 'rp.bet': 'Base Bet',
    'rp.cost': 'Cost Multiplier', 'rp.real': 'Total Bet Cost', 'rp.pm': 'Payout Multiplier', 'rp.win': 'Total Win',
    'rp.note': 'This is a replay of a previous bet round. No bets will be placed.',
    // settings
    'set.title': 'Settings', 'set.sound': 'Sound', 'set.music': 'Music', 'set.sfx': 'Game sounds', 'set.turbo': 'Speed',
    'set.quick': 'Quick spin', 'set.lang': 'Language', 'set.rules': 'Game info', 'set.on': 'On', 'set.off': 'Off',
    // game info / rules
    'rules.title': 'Game Info', 'rules.tab.how': 'How to win', 'rules.tab.pay': 'Paytable', 'rules.tab.feat': 'Features',
    'rules.tab.modes': 'Modes', 'rules.tab.keys': 'Controls', 'rules.tab.gen': 'General',
    'rules.paysAt': 'Wins shown for your bet of <b>{bet}</b>.', 'rules.mode': 'Mode', 'rules.cost': 'Cost', 'rules.rtp': 'RTP',
    'rules.max': 'Max win', 'rules.costX': '{x}× bet', 'rules.maxX': '{x}×',
    'rules.maxwin': 'The maximum win is <b>{max}×</b> the bet. A round that reaches it ends at once.',
    'rules.version': 'Version {v}',
    'rules.keys.spin': 'Plays one round. During a spin it stops the reels at once.',
    'rules.keys.bet': 'Lower or raise the bet. Tap the amount to pick a level.',
    'rules.keys.auto': 'Opens autoplay: pick the number of spins, then start. Tap again to stop.',
    'rules.keys.turbo': 'Switches between normal, turbo and super turbo speed.',
    'rules.keys.buy': 'Opens the features. A feature that stays on is switched off with one tap here.',
    'rules.keys.skip': 'In a bonus: goes straight to the bonus result.',
    'rules.keys.menu': 'Opens the settings and this page.',
    'rules.keys.sound': 'Switches all sound on or off.',
    'rules.disc': 'Malfunction voids all wins and plays. A consistent internet connection is required. In the event of a disconnection, reload the game to finish any uncompleted rounds. The expected return is calculated over many plays. The game display is not representative of any physical device and is for illustrative purposes only. Winnings are settled according to the amount received from the Remote Game Server and not from events within the web browser. TM and © 2026 Engine.',
    // intro
    'intro.loading': 'Loading', 'intro.continue': 'PRESS TO CONTINUE',
    'intro.maxWin': 'MAX WIN', 'intro.bonusCount': '{n} BONUSES', 'intro.bonusOne': 'BONUS GAME',      // 0.4.0: the kit's own intro cards (oyun.giris)
    // moments
    'win.big': 'BIG WIN', 'win.mega': 'MEGA WIN', 'win.epic': 'EPIC WIN', 'win.max': 'MAX WIN', 'win.total': 'TOTAL WIN',
    'win.tap': 'Tap to continue', 'win.x': '{x}×',
    'bonus.spins': 'FREE SPINS', 'bonus.start': 'START', 'bonus.continue': 'CONTINUE',
    'my.title': 'Mystery Bonus', 'my.blank': 'No bonus', 'my.share': '{p}%', 'my.result': 'You got: <b>{name}</b>', 'my.wait': 'Opening…', 'my.roll': 'Choosing…',
    // autoplay and bet picker
    'auto.title': 'Autoplay', 'auto.pick': 'Number of spins', 'auto.stopBonus': 'Stop when a bonus starts', 'auto.go': 'Start autoplay',
    'auto.inf': '∞', 'bet.choose': 'Choose your bet',
    // notices and errors
    'bal.low': 'Balance too low for this bet.', 'fatal.title': 'Connection problem', 'fatal.reload': 'Reload',
    'err.ERR_VAL': 'The game server did not accept this request. Please reload the game.',
    'err.ERR_IPB': 'Your balance is too low for this bet.',
    'err.ERR_GLE': 'A limit set on your account has been reached.',
    'err.ERR_ACT': 'The game server is busy. Please try again in a moment.',
    'err.ERR_GEN': 'Something went wrong on the game server. Please try again.',
    'err.ERR_IS': 'This session has expired. Please reopen the game.',
    'err.ERR_ATE': 'Session authentication failed. Please reopen the game.',
    'err.ERR_LOC': 'The game is not available in your location.',
    'err.PAUSED': 'New rounds are paused for maintenance. Please try again later.',
    'err.RATE_LIMIT': 'Too many requests. Please wait a moment and try again.',
    'err.BAD_REQUEST': 'The game server did not accept this request. Please reload the game.',
    'err.NOT_FOUND': 'This round could not be found.',
    'err.NETWORK': 'Cannot reach the game server. Check your connection and reload the game.',
    'err.TIMEOUT': 'The game server did not respond. Check your connection and reload the game.',
    'err.BAD_RESPONSE': 'The game server sent an unexpected response. Please reload the game.',
    'err.HTTP': 'Something went wrong on the game server. Please try again.',
    'err.unknown': 'Something went wrong. Please reload the game.',
    'err.webgl': 'This device or browser cannot show the game (WebGL is off or not supported).',
    'err.round': 'The round could not be shown. Its result is settled and shown in the win field.',
    'fatal.launch': 'This game link is not valid. Please reopen the game from the lobby.',
    // shell (kabuk.js) notices
    'fatal.session': 'Session ended', 'resume': 'Finishing your last round', 'load.connecting': 'Connecting to the game server', 'rp.loading': 'Loading the round',
    'auto.stopNext': 'Autoplay stops after this spin', 'auto.stopLow': 'Autoplay stopped: balance too low',
    'mode.on': '{name} on: {cost} per spin', 'mode.off': '{name} off', 'mode.offLow': '{name} switched off: balance too low', 'mode.base': 'Base game',
    'bonus.more': '+{n} free spins', 'bet.max': 'This feature is not available at this bet.',
    'demo.refill': 'Demo balance used up. It has been reset to {amount}.',
  };

  // Turkish (never used in social mode). Feature names stay as the game gives them.
  const tr = {
    'bar.balance': 'BAKİYE', 'bar.bet': 'BAHİS', 'bar.win': 'KAZANÇ', 'bar.total': 'BONUS KAZANCI', 'bar.fs': 'SPİN',
    'bar.buy': 'BONUS<br>AL', 'bar.on': 'AÇIK', 'bar.replay': 'TEKRAR',
    'aria.spin': 'Çevir', 'aria.stop': 'Durdur', 'aria.menu': 'Ayarlar ve oyun bilgisi', 'aria.sound': 'Sesi aç ya da kapat', 'aria.auto': 'Otomatik oyun',
    'aria.turbo': 'Hız', 'aria.betDn': 'Bahsi azalt', 'aria.betUp': 'Bahsi artır', 'aria.bet': 'Bahsinizi seçin', 'aria.buy': 'Özellikleri aç',
    'aria.featOff': '{name} açık (spin başına {cost}). Kapatmak için dokunun.', 'aria.skip': 'Bonusu geç', 'aria.close': 'Kapat',
    'bar.play': 'OYNA', 'bar.totalBet': 'TOPLAM', 'bar.best': 'EN İYİ', 'bar.canli': 'TOPLAM', 'aria.secimGroup': 'Tur seçimi', 'aria.secimNext': '{x}. Sonraki seçim için dokunun.',
    'rules.keys.secim': 'Bir sonraki turun seçimini yapar. Toplam o turun bedelini gösterir.',
    'speed.0': 'Normal', 'speed.1': 'Turbo', 'speed.2': 'Süper turbo',
    'buy.title': 'Özellikler', 'buy.sub': 'Fiyatlar bahsinize göredir.', 'buy.buy': 'SATIN AL', 'buy.on': 'AÇ', 'buy.off': 'KAPAT',
    'buy.low': 'BAKİYE YETERSİZ', 'buy.active': 'AÇIK', 'buy.kind.buy': 'Tek alım', 'buy.kind.toggle': 'Açık kalır',
    'vol.label': 'Oynaklık', 'vol.1': 'Düşük', 'vol.2': 'Orta', 'vol.3': 'Yüksek', 'vol.4': 'Çok yüksek', 'vol.5': 'En yüksek',
    'cf.buy': 'Bu özellik satın alınsın mı?', 'cf.activate': 'Bu özellik açılsın mı?', 'cf.cancel': 'Vazgeç', 'cf.confirm': 'Onayla',
    'cf.cost': 'Fiyat', 'cf.perSpin': 'Spin başına fiyat', 'cf.after': 'İşlem sonrası bakiye',
    'cf.sticky': 'Tek dokunuşla kapatana kadar her spinde açık kalır.',
    'rp.title': 'TEKRAR', 'rp.play': 'Tekrarı Başlat', 'rp.again': 'Yeniden Oynat', 'rp.mode': 'Mod', 'rp.bet': 'Temel Bahis',
    'rp.cost': 'Maliyet Çarpanı', 'rp.real': 'Toplam Bahis', 'rp.pm': 'Ödeme Çarpanı', 'rp.win': 'Toplam Kazanç',
    'rp.note': 'Bu, daha önce oynanmış bir turun tekrarıdır. Bahis alınmaz.',
    'set.title': 'Ayarlar', 'set.sound': 'Ses', 'set.music': 'Müzik', 'set.sfx': 'Oyun sesleri', 'set.turbo': 'Hız',
    'set.quick': 'Hızlı spin', 'set.lang': 'Dil', 'set.rules': 'Oyun bilgisi', 'set.on': 'Açık', 'set.off': 'Kapalı',
    'rules.title': 'Oyun Bilgisi', 'rules.tab.how': 'Nasıl kazanılır', 'rules.tab.pay': 'Ödemeler', 'rules.tab.feat': 'Özellikler',
    'rules.tab.modes': 'Modlar', 'rules.tab.keys': 'Tuşlar', 'rules.tab.gen': 'Genel',
    'rules.paysAt': 'Kazançlar <b>{bet}</b> bahsinize göre gösterilir.', 'rules.mode': 'Mod', 'rules.cost': 'Fiyat', 'rules.rtp': 'RTP',
    'rules.max': 'Maks. kazanç', 'rules.costX': '{x}× bahis', 'rules.maxX': '{x}×',
    'rules.maxwin': 'En yüksek kazanç bahsin <b>{max}×</b> katıdır. Buna ulaşan tur hemen biter.',
    'rules.version': 'Sürüm {v}',
    'rules.keys.spin': 'Bir tur oynatır. Spin sürerken makaraları hemen durdurur.',
    'rules.keys.bet': 'Bahsi azaltır ya da artırır. Tutara dokunup seviye seçilir.',
    'rules.keys.auto': 'Otomatik oyunu açar: spin sayısını seçip başlatın. Durdurmak için yeniden dokunun.',
    'rules.keys.turbo': 'Normal, turbo ve süper turbo hız arasında geçer.',
    'rules.keys.buy': 'Özellikleri açar. Açık kalan özellik buradan tek dokunuşla kapatılır.',
    'rules.keys.skip': 'Bonusta: doğrudan bonus sonucuna gider.',
    'rules.keys.menu': 'Ayarları ve bu sayfayı açar.',
    'rules.keys.sound': 'Bütün sesi açar ya da kapatır.',
    'rules.disc': 'Arıza bütün kazançları ve oyunları geçersiz kılar. Kesintisiz internet bağlantısı gerekir; bağlantı koparsa açık turu tamamlamak için oyunu yeniden yükleyin. Beklenen dönüş çok büyük sayıda tur üzerinden hesaplanır. Oyun görüntüsü yalnızca bir canlandırmadır ve fiziksel bir cihazı temsil etmez. Kazançlar tarayıcıda olanlardan değil, Uzak Oyun Sunucusunun döndürdüğü tutarlardan ödenir. TM ve © 2026 Engine.',
    'intro.loading': 'Yükleniyor', 'intro.continue': 'DEVAM ETMEK İÇİN DOKUNUN', 'intro.maxWin': 'MAKS. KAZANÇ', 'intro.bonusCount': '{n} BONUS', 'intro.bonusOne': 'BONUS OYUNU',
    'win.big': 'BÜYÜK KAZANÇ', 'win.mega': 'MEGA KAZANÇ', 'win.epic': 'EFSANE KAZANÇ', 'win.max': 'MAKS. KAZANÇ', 'win.total': 'TOPLAM KAZANÇ',
    'win.tap': 'Devam için dokunun',
    'bonus.spins': 'BEDAVA SPİN', 'bonus.start': 'BAŞLA', 'bonus.continue': 'DEVAM',
    'my.title': 'Mystery Bonus', 'my.blank': 'Bonus yok', 'my.result': 'Çıkan: <b>{name}</b>', 'my.wait': 'Açılıyor…', 'my.roll': 'Seçiliyor…',
    'auto.title': 'Otomatik oyun', 'auto.pick': 'Spin sayısı', 'auto.stopBonus': 'Bonus başlayınca dur', 'auto.go': 'Başlat',
    'bet.choose': 'Bahsinizi seçin',
    'bal.low': 'Bu bahis için bakiye yetersiz.', 'fatal.title': 'Bağlantı sorunu', 'fatal.reload': 'Yeniden yükle',
    'err.unknown': 'Bir sorun oluştu. Lütfen oyunu yeniden yükleyin.',
    'err.ERR_IPB': 'Bu bahis için bakiyeniz yetersiz.',
    'err.NETWORK': 'Oyun sunucusuna ulaşılamıyor. Bağlantınızı kontrol edip oyunu yeniden yükleyin.',
    'fatal.session': 'Oturum sona erdi', 'resume': 'Son turunuz tamamlanıyor', 'load.connecting': 'Oyun sunucusuna bağlanılıyor', 'rp.loading': 'Tur yükleniyor',
    'auto.stopNext': 'Otomatik oyun bu spinden sonra duracak', 'auto.stopLow': 'Otomatik oyun durdu: bakiye yetersiz',
    'mode.on': '{name} açık: spin başına {cost}', 'mode.off': '{name} kapalı', 'mode.offLow': '{name} kapatıldı: bakiye yetersiz', 'mode.base': 'Ana oyun',
    'bonus.more': '+{n} bedava spin', 'bet.max': 'Bu özellik bu bahiste kullanılamaz.',
    'demo.refill': 'Deneme bakiyesi bitti. {amount} olarak yenilendi.',
  };

  // social overlay (stake.us): every English string that would use a restricted phrase
  const social = {
    'bar.bet': 'PLAY', 'bar.buy': 'GET<br>BONUS', 'intro.maxWin': 'MAX WIN', 'intro.bonusCount': '{n} FEATURES', 'intro.bonusOne': 'FEATURE GAME',
    'aria.betDn': 'Lower play amount', 'aria.betUp': 'Raise play amount', 'aria.bet': 'Choose your play amount',
    'buy.sub': 'Amounts follow your play amount.', 'buy.buy': 'PLAY', 'buy.kind.buy': 'One play',
    'cf.buy': 'Play this feature?', 'cf.cost': 'Amount', 'cf.perSpin': 'Amount per spin',
    'rp.bet': 'Base Play', 'rp.cost': 'Feature Multiplier', 'rp.real': 'Total Play Worth', 'rp.pm': 'Final Multiplier',
    'rp.note': 'This is a replay of a previous round. Nothing will be played.',
    'rules.tab.pay': 'Symbol wins', 'rules.paysAt': 'Wins shown for your play amount of <b>{bet}</b>.', 'rules.cost': 'Amount',
    'rules.costX': '{x}× play amount', 'rules.maxwin': 'The maximum win is <b>{max}×</b> the play amount. A round that reaches it ends at once.',
    'rules.keys.bet': 'Lower or raise the play amount. Tap the amount to pick a level.',
    'bet.choose': 'Choose your play amount', 'bal.low': 'Balance too low for this play.',
    'err.ERR_IPB': 'Your balance is too low for this play.',
    'bet.max': 'This feature is not available at this play amount.',
  };

  /* 0.3.0: the Burst layer (Arayuz.kur({ burst: true }); the shell sets it for a game with oyun.secim / oyun.burst). A Burst game has
     rounds, not spins, reels or free spins (BURST-YOL-HARITASI §4.7): every kit text that says so is replaced here, per language and social. */
  const burst = {
    en: { 'bar.fs': 'LEFT', 'bar.total': 'TOTAL', 'bar.buy': 'FEATURES', 'buy.buy': 'PLAY {price}', 'buy.kind.buy': 'One round', 'cf.buy': 'Play this feature?', 'aria.spin': 'Play', 'aria.featOff': '{name} is on ({cost} per round). Tap to switch it off.', 'cf.perSpin': 'Price per round',
      'cf.sticky': 'It stays on for every round until you switch it off with one tap.', 'set.quick': 'Quick play',
      'rules.keys.spin': 'Plays one round. During a round it shows the result at once.', 'rules.keys.auto': 'Opens autoplay: pick the number of rounds, then start. Tap again to stop.',
      'rules.keys.skip': 'In a special round: goes straight to its result.', 'rules.tab.pay': 'Win values',
      'bonus.spins': 'ROUNDS', 'auto.pick': 'Number of rounds', 'auto.stopBonus': 'Stop when a special round starts', 'auto.stopNext': 'Autoplay stops after this round',
      'mode.on': '{name} on: {cost} per round', 'bonus.more': '+{n} more' },
    tr: { 'bar.fs': 'KALAN', 'bar.total': 'TOPLAM', 'bar.buy': 'ÖZEL<br>TURLAR', 'buy.buy': 'OYNA {price}', 'buy.kind.buy': 'Tek tur', 'cf.buy': 'Bu özellik oynansın mı?', 'aria.spin': 'Oyna', 'aria.featOff': '{name} açık (tur başına {cost}). Kapatmak için dokunun.', 'cf.perSpin': 'Tur başına fiyat',
      'cf.sticky': 'Tek dokunuşla kapatana kadar her turda açık kalır.', 'set.quick': 'Hızlı oyun',
      'rules.keys.spin': 'Bir tur oynatır. Tur sürerken sonucu hemen gösterir.', 'rules.keys.auto': 'Otomatik oyunu açar: tur sayısını seçip başlatın. Durdurmak için yeniden dokunun.',
      'rules.keys.skip': 'Özel turda: doğrudan sonuca geçer.', 'rules.tab.pay': 'Kazanç değerleri',
      'bonus.spins': 'TUR', 'auto.pick': 'Tur sayısı', 'auto.stopBonus': 'Özel tur başlayınca dur', 'auto.stopNext': 'Otomatik oyun bu turdan sonra duracak',
      'mode.on': '{name} açık: tur başına {cost}', 'bonus.more': '+{n} daha' },
    social: { 'cf.perSpin': 'Amount per round', 'rules.tab.pay': 'Win values', 'bar.buy': 'FEATURES', 'buy.buy': 'PLAY {price}' },
  };

  const DICTS = { en, tr };
  const extra = { en: {}, tr: {}, social: {} };

  /* restricted phrase -> suggested replacement: the Stake Engine jurisdiction list for social mode (stake.us), in full
     (studio.engine.io/docs/approval-guidelines/jurisdiction-requirements, as copied in orkestra/ORTAK-30kasim.md), plus what a
     reviewer flagged beyond it ("cost" / "costs": Eye Owe You, 30 Nov 2026) and the plain inflections of the listed words
     (buys, purchased, credits, payouts...). Matched as whole words (an apostrophe or a slash may sit inside), any case,
     any run of spaces. Same list in kits/rgs/strings.js.                                                                    */
  const STAKE = {
    'at the cost of': 'for', "be awarded to player's accounts": "appear in player's accounts", 'bet': 'play', 'bet/s': 'play/s',
    'betting': 'play / playing', 'bets': 'plays', 'bonus buy': 'bonus / feature', 'bought': 'instantly triggered', 'buy': 'play',
    'buy bonus': 'get bonus', 'cash': 'coins', 'cost of': 'can be played for', 'credit': 'balance', 'currency': 'token',
    'deposit': 'get coins', 'fund': 'balance', 'gamble': 'play', 'money': 'coins', 'paid': 'won', 'paid out': 'win', 'pay': 'win',
    'pay out': 'win / won', 'payer': 'winner', 'pays': 'wins', 'pays out': 'won', 'place your bets': 'come and play / join in the game',
    'purchase': 'play', 'rebet': 'respin', 'stake': 'play amount', 'total bet': 'total play', 'wager': 'play', 'withdraw': 'redeem',
    'win feature': 'play feature',
  };
  const EK = {
    'cost': 'can be played for', 'costs': 'can be played for', 'pay table': 'win table', 'paytable': 'win table', 'paytables': 'win tables',
    'buys': 'plays', 'buying': 'playing', 'purchases': 'plays', 'purchased': 'instantly triggered', 'purchasing': 'playing',
    'credits': 'balance', 'credited': 'added to the balance', 'funds': 'balance', 'funded': 'topped up', 'funding': 'balance',
    'gambling': 'playing', 'gambles': 'plays', 'wagers': 'plays', 'wagering': 'playing', 'wagered': 'played', 'deposits': 'get coins',
    'withdrawal': 'redemption', 'withdrawals': 'redemptions', 'paying': 'winning', 'payers': 'winners', 'payout': 'win', 'payouts': 'wins',
    'stakes': 'play amounts', 'cashout': 'redeem', 'currencies': 'tokens', 'rebets': 'respins',
  };
  const RESTRICTED = Object.assign({}, STAKE, EK);
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/'/g, "['’]").replace(/ /g, '\\s+');
  const RX = new RegExp('(?<![A-Za-z])(' + Object.keys(RESTRICTED).sort((a, b) => b.length - a.length).map(esc).join('|') + ')(?![A-Za-z])', 'gi');
  // the phrases of the list found in a text (markup and {placeholders} left out), lower case, in order
  function findRestricted(text) {
    return [...String(text === undefined || text === null ? '' : text).replace(/<[^>]+>/g, ' ').replace(/\{\w+\}/g, ' ').replace(/&nbsp;/g, ' ').matchAll(RX)]
      .map(m => m[1].toLowerCase().replace(/\s+/g, ' ').replace(/’/g, "'"));
  }
  // every text the social layer shows, key -> text: the kit's own keys and the game's (metin.social over metin.en)
  function socialTexts() {
    const t = create({ social: true }), tb = create({ social: true, burst: true }), out = {};
    for (const k of new Set([].concat(Object.keys(en), Object.keys(social), Object.keys(extra.en), Object.keys(extra.social)))) out[k] = t(k);
    for (const k of new Set([].concat(Object.keys(burst.en), Object.keys(burst.social)))) out['burst:' + k] = tb(k);      // 0.3.0: the Burst layer too
    return out;
  }

  // a game adds its own keys: ekle({ en: {...}, tr: {...}, social: {...} }); kit keys cannot be replaced
  function ekle(dicts) {
    for (const k of Object.keys(dicts || {})) {
      if (!extra[k]) extra[k] = {};
      for (const key of Object.keys(dicts[k])) {
        if (Object.prototype.hasOwnProperty.call(en, key)) { console.warn('[Arayuz.metin] kit key cannot be replaced: ' + key); continue; }
        extra[k][key] = dicts[k][key];
      }
    }
  }

  function create(opts) {
    const o = opts || {};
    const isSocial = !!(o.social || (o.jurisdiction && o.jurisdiction.socialCasino));   // social mode is English only
    const lang = !isSocial && (DICTS[o.lang] || extra[o.lang]) ? o.lang : 'en';
    const B = o.burst ? burst : null;
    const layers = [isSocial && B ? B.social : null, isSocial ? social : null, isSocial ? extra.social : null, B ? B[lang] : null, DICTS[lang], extra[lang], B ? B.en : null, en, extra.en].filter(Boolean);
    function t(key, vars) {
      let s;
      for (const d of layers) if (Object.prototype.hasOwnProperty.call(d, key)) { s = d[key]; break; }
      if (s === undefined) s = '';          // never show a raw key on screen
      return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : '')) : s;
    }
    t.lang = lang; t.social = isSocial; t.burst = !!o.burst;
    t.has = key => layers.some(d => Object.prototype.hasOwnProperty.call(d, key));
    t.error = err => t(err && err.code && t.has('err.' + err.code) ? 'err.' + err.code : 'err.unknown');
    return t;
  }

  const API = { create, ekle, findRestricted, socialTexts, RESTRICTED, STAKE, DICTS, LANGS: Object.keys(DICTS), social, en, burst };
  const A = root.Arayuz || (root.Arayuz = {});
  A.metin = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
