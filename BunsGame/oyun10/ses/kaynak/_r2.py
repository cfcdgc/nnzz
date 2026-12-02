# round 2 (after ses-master): extra takes for events whose takes were rejected (too peaky = add body; too bright = warmer)
R2 = {
 'spin_start': ["A deck of playing cards riffled once on a felt table with a soft full papery whoosh and a light tap at the end, close-up."],
 'reel_stop': ["A heavy wooden card shoe set down on a felt table: one soft deep woody thud with a short warm body, close-up.",
   "A thick leather card wallet dropped flat on a felt table: one warm muffled thump, close-up.",
   "A small wooden box closed firmly on felt: one dull warm thock with a little body, close-up.",
   "A stack of heavy clay poker chips set down on thick felt: one muffled round thud, warm and low, close-up."],
 'anticipation_end': ["A heavy wooden dice cup slammed upside down on felt: one firm warm thump with a short hollow body, close-up."],
 'land_letter': ["A heavy clay poker chip set down on thick green felt: one soft warm muffled tock, close-up.",
   "A small wooden block set down on a felt table: one soft dull warm knock, close-up.",
   "A clay poker chip dropped on a leather table: one soft round muffled thud, close-up."],
 'land_clam': ["A big seashell set down on a felt table: one hollow warm clack with a short body, close-up."],
 'land_chips': ["A stack of clay poker chips plonked on thick felt: one muffled warm clatter and thump, close-up."],
 'land_pistol': ["A heavy small iron pistol set down on a felt table: one dull warm metallic thunk, close-up.",
   "A brass object set down hard on a wooden table covered with felt: one muffled metallic clunk with body, close-up."],
 'land_cash': ["A thick heavy bundle of paper banknotes slapped down loudly on a wooden table: one loud full papery thwack, close-up.",
   "A big brick of paper money dropped on a wooden desk: one loud heavy papery slap, close-up.",
   "A ledger book full of banknotes dropped flat on a table: one loud full papery whump, close-up."],
 'dice_land': ["Two big dice shaken in a leather cup and slammed on a felt table: a full warm rattle ending in a thump, close-up.",
   "Two wooden dice rolled across a felt table: a soft rolling rumble and a warm knock as they stop, close-up.",
   "Two heavy dice thrown on a wooden backgammon board: a warm clattering roll and stop, close-up."],
 'card_flip': ["A large playing card flipped over on felt: one soft full papery flap with a light thump, close-up.",
   "A stiff card turned face up on a felt table: one warm papery whap, close-up."],
 'mult_stamp': ["A heavy brass stamp pressed down hard on a wooden desk: one full loud thump with a warm metallic ring, close-up.",
   "A big gold coin slammed down flat on a felt table: one loud full thud with a warm ringing clink, close-up."],
 'win_small': ["A few heavy clay poker chips stacked on felt: a short warm muffled clatter, close-up."],
 'win_big': ["A big pile of heavy clay poker chips pushed into a wooden tray with a warm low bell ding: full and mellow, close-up.",
   "A heavy sack of coins dumped on a wooden table with a warm brass bell: full, mellow, close-up."],
 'count_tick': ["One heavy clay poker chip set on a stack: one soft warm tock, close-up.",
   "One wooden bead clicked on an abacus: one soft warm tick, close-up.",
   "One brass coin set on a felt pad: one soft muted clink, close-up."],
 'count_end': ["A brass cash register drawer closed with a warm low bell ding: mellow and full, close-up.",
   "A heavy stack of chips squared up with a warm thump and one low mellow bell, close-up.",
   "A big old brass hotel desk bell struck once softly with a warm low ring and a thump, close-up."],
 'sym_clam': ["A big seashell opening slowly with a creak, then a warm glassy chime that rings out for a moment, close-up.",
   "An oyster shell cracked open with a full wet crunch and a soft warm music-box tinkle that sustains, close-up.",
   "A wooden jewellery box opening with a warm creak and a sustained soft celesta chime, close-up."],
 'sym_chips': ["A stack of heavy poker chips toppled onto thick felt: a warm full clattering spill, close-up."],
 'sym_pistol': ["A small antique pistol fired with a full warm muffled pop and a short smoky whoosh, close-up.",
   "A cork shot out of a toy popgun with a full round pop and a short airy whoosh after it, close-up.",
   "A tiny cannon firing a confetti puff: a round warm boom-pop with a short tail, close-up."],
 'sym_cash': ["A thick wad of banknotes fanned out with the thumb: a full warm papery flutter with body, close-up.",
   "A bundle of paper money slapped into an open hand twice and fanned: a full papery whap and flutter, close-up.",
   "Paper money counted through a hand, warm and close: a soft full riffle of bills, close-up."],
 'retrigger': ["Two dice rattled in a leather cup and slammed down on felt, then a warm brass bell rings twice, full, close-up."],
 'bonus_card': ["A card flipped onto a felt table with a full whoosh and a warm brass and banjo sting: full, punchy."],
 'bigwin_1': ["A cash register ka-ching, a warm cascade of chips into a wooden tray and a cheerful low brass sting: full and warm."],
}
for k, extra in R2.items():
    e = ev[k]; e['t'] = list(e['t']) + extra; e['n'] = len(e['t'])
    if k in ('reel_stop', 'land_letter'): e['s'] = max(e['s'], 0.6)
# round 3: the pistol win needs body (every short pop was rejected as a spike)
ev['sym_pistol']['t'] += ["A comic cartoon pop-gun shot: a round full pop followed by a soft sustained whistling ricochet and a puff of air, one second, close-up.",
  "A cork popping out of a big bottle with a full round pop and a fizzy foamy hiss that fades, close-up.",
  "A small toy cannon going off: a warm round boom with a short rumbling tail, close-up."]
ev['sym_pistol']['n'] = len(ev['sym_pistol']['t']); ev['sym_pistol']['s'] = 1.0
# round 4: the cash landing needs a body (papery slaps were spikes or too faint)
ev['land_cash']['t'] += ["A heavy leather wallet stuffed with banknotes dropped on a felt card table: a short full soft thump with a papery rustle, close-up.",
  "A stack of banknotes and a small coin pouch landing on a felt table: a short warm thud with a light rustle, close-up.",
  "A thick paper envelope full of money tossed onto a padded table: one round soft whump, close-up."]
ev['land_cash']['n'] = len(ev['land_cash']['t']); ev['land_cash']['s'] = 0.6
