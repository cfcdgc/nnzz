"""Writes ses/kaynak/istem.json for Ogre Tenderizer (AW37) from the Werewolf Curfew pack's event parameters (roles, caps, gaps,
levels, series) with this game's own prompts. Run: python ses/kaynak/istem_yap.py"""
import json, os, copy
HERE = os.path.dirname(os.path.abspath(__file__))
W = json.load(open(os.path.join(HERE, '..', '..', '..', 'WerewolfCurfew', 'ses', 'kaynak', 'istem.json'), encoding='utf-8'))
WE = W['events']
d = copy.deepcopy({k: v for k, v in W.items() if k not in ('events', 'music')})
d['note'] = ("Ogre Tenderizer (AW37) game sound pack. A giant ogre's mint-tiled butcher smokehouse in a snowy mountain pass; the board is "
             "his iron meat rail with six chains and hooks, he slings cleavers onto the hooks, slices the winning lines and throws prime "
             "cuts onto a brass dial scale. Dark-epic with humour, AW room. UI sounds from the AW kit (ui_*). No ambience bed.")
d['pack'] = 'ogre-tenderizer'


def ev(base, t, **kw):
    e = copy.deepcopy(WE[base]) if base else {}
    e.pop('alias', None)
    e['t'] = t
    e['n'] = kw.pop('n', len(t))
    e.update(kw)
    return e


E = {}
E['reel_start'] = ev('reel_start', [
    'Heavy iron meat hooks and chains rattling once along an iron rail, loud and close: a quick metallic rattle and clank.',
    'A big iron trolley wheel rolling a short way along an iron rail with chains swinging, loud and close: a quick rumble and clink.',
    'A bunch of iron meat hooks shaken once on a rail, loud and close: a short jangling clank.',
    'A heavy iron chain dragged a short way over an iron bar, loud and close: a quick rattle.'])
E['reel_stop'] = ev('reel_stop', [
    'A heavy cut of meat on an iron hook swinging to a stop against a chain, loud and close: one firm meaty thud with a short chain clink.',
    'A big ham hung onto an iron hook, loud and close: a firm soft thud and a short iron clink.',
    'A heavy slab of meat dropped onto a wooden butcher block, loud and close: one firm meaty thump.',
    'A thick string of sausages slapped onto a wooden counter, loud and close: a firm floppy thud.',
    'A heavy iron hook dropped onto a wooden block, loud and close: a firm thud and short metal clink.'])
E['bonus_land_1'] = ev('bonus_land_1', [
    'A heavy brass scale weight set down on a brass weighing pan, loud and close: one clear ringing brass dong.',
    'A big brass weight dropped onto a brass pan, close: a full bright brass clang ringing for a moment.',
    'A heavy brass weight placed on a brass scale, close: one warm ringing bell-like dong.'])
for i, s in ((2, 4), (3, 7)):
    E['bonus_land_%d' % i] = copy.deepcopy(WE['bonus_land_%d' % i]); E['bonus_land_%d' % i]['alias'] = {'of': 'bonus_land_1', 'semis': s, 'vol': 1 + 0.05 * (i - 1)}
E['anticipation'] = ev('anticipation', [
    'A tense trembling tremolo of low violins and violas on one held minor chord in the middle register, clearly audible, getting no louder, constant and even, clean orchestral recording.'])
E['cleaver_thunk'] = ev('claw_strike', [
    'A heavy steel cleaver chopped hard into a thick wooden butcher block, loud and close: one deep meaty thunk.',
    'A big butcher cleaver slammed into a wooden chopping block, loud and close: a hard woody chunk with a short metal ring.',
    'A heavy cleaver thrown into a thick wooden post, loud and close: a firm thunk and a short quiver.',
    'A butcher cleaver chopping through a thick bone onto a block, loud and close: one hard crunchy chop.'])
E['cleaver_ring'] = ev('moon_up', [
    'A big steel cleaver blade ringing after a hard strike, close and clear: a bright metallic shing that rings out.',
    'A large steel knife blade struck against a sharpening steel, close: a long bright metallic ring.',
    'A heavy steel blade quivering after being stuck into wood, close: a ringing metallic twang.'], role='multiplier', s=0.9)
E['cleaver_whoosh'] = ev('claw_slash', [
    'A heavy cleaver swung fast through the air, loud and close: one deep whoosh.',
    'A big butcher knife thrown spinning through the air, close: a fast whirring whoosh.',
    'A heavy steel blade swung hard, close: a quick swoosh.'], role='land', s=0.5)
E['line_slice'] = ev('claw_slash', [
    'A big butcher knife sliced fast across a cutting board, loud and close: a quick sharp swish and a steel shing.',
    'A long carving knife drawn fast across a sharpening steel, loud and close: one bright scraping shing.',
    'A cleaver sliced fast through a slab of meat onto a board, loud and close: a quick wet swish and a knock.',
    'A big knife slicing through a ham in one stroke, close: a quick sharp slice and a soft thud.'])
E['spin_bang'] = ev('reel_start', [
    'A heavy wooden mallet banging once on an iron rail, loud and close: one hard clang with a short ring.',
    'A big meat tenderizer hammer striking an iron beam, loud and close: one hard metallic bang.',
    'A heavy iron mallet hitting an iron bar, close: a firm clank.'], role='reel', s=0.5, p=1)
E['weigh_drop'] = ev('reel_stop', [
    'A slab of raw meat dropped onto a brass weighing pan, loud and close: a juicy slap and a short brass ring.',
    'A small ham thrown onto a brass scale pan, close: a soft meaty thud and a brass clink.',
    'A pork chop slapped onto a metal tray, loud and close: one wet slap with a short metallic ring.',
    'A fat sausage dropped onto a brass dish, close: a soft floppy slap and a bright clink.'], s=0.5)
E['needle_tick'] = ev('count_tick', [
    'A brass weighing scale needle swinging and ticking once, close-up: one small mechanical click with a spring twang.',
    'An old brass dial scale clicking once, close-up: one crisp metallic tick.',
    'A small brass ratchet clicking one notch, close-up: one firm click.'])
E['level_up'] = ev('moon_mult', [
    'A brass weighing pan clanking down hard and a bright brass shop bell ringing with a rising brass chord, close and clear.',
    'A big brass bell rung once with a triumphant short tuba and accordion chord, close and clear.',
    'A brass scale slamming down with a ringing bell and a quick rising xylophone run, close and clear.'])
E['feast_gong'] = ev('max_win', [
    'A huge brass gong struck once with a deep ringing swell and a big hearty monster belly laugh, no words, clear.'], n=1, s=2.5)
E['letter_drop'] = ev('splinter', [
    'A wooden sign letter falling off an iron hook and clattering on a stone floor, loud and close: a woody clatter and bounce.',
    'A painted wooden block dropped onto stone and bouncing twice, close: a hollow woody clack clack.',
    'A small wooden board slipping off a nail and clattering down, close: a woody rattle.'])
E['scale_jump'] = ev('moon_mult', [
    'The back of a heavy cleaver slammed onto a brass weighing pan, then a spring boing and a needle whirring up, close and clear.',
    'A heavy brass scale hit hard: a big clang, a springy boing and a fast rising whirr, close and clear.'], n=2, s=1.4)
E['prime_cut'] = ev('moon_up', [
    'A small sparkling magical chime with a soft bright shimmer, close and clear.',
    'A quick bright glockenspiel twinkle of two notes, close and clear.',
    'A tiny prize bell ding with a sparkling shimmer, close and clear.'], role='land', s=0.6)
E['win_small'] = ev('win_small', [
    'A short cheeky tuba and pizzicato string flourish of three notes with a bright xylophone note on top, close and clear.',
    'A short playful accordion and pizzicato flourish ending on a bright note, close and clear.',
    'A short bouncy oompah tuba and woodblock flourish of three notes, close and clear.'])
E['win_mid'] = ev('win_mid', [
    'A rising cheeky accordion and xylophone flourish ending on a bright chord with a cymbal tap, close and clear.',
    'A short jolly oompah brass flourish with tuba and trumpet ending on a bright chord, close and clear.',
    'A rising pizzicato strings and glockenspiel run ending on a bright major chord, close and clear.'])
E['win_big'] = ev('win_big', [
    'A short triumphant oompah brass fanfare with tuba, trumpets and timpani ending on a big chord, close and clear.',
    'A short jolly orchestral fanfare with brass, accordion and a cymbal crash, close and clear.',
    'A big comic brass fanfare with tuba and timpani hits ending on a bright chord, close and clear.'])
E['sym_low'] = ev('sym_low', [
    'A short bright xylophone chord over a firm wooden knock, ringing for half a second, close and clear.',
    'A wooden sign swinging on an iron S-hook with a bright marimba note, close and clear.',
    'A short bright plucked harp chord over a firm woody knock, close and clear.',
    'A bright glockenspiel note over a small iron hook clink, close and clear.'])
E['sym_ham'] = ev('sym_bullet', [
    'A big ham slapped with a hand, loud and close: a firm juicy smack with a short meaty wobble.',
    'A whole cured ham dropped onto a wooden block, loud and close: a deep soft thud.',
    'A heavy ham patted twice, close: two firm meaty pats.'])
E['sym_sausage'] = ev('sym_hood', [
    'A string of sausages snapped like a whip, loud and close: a quick floppy crack.',
    'A coil of sausages flopping onto a wooden table, close: a soft springy slap and wobble.',
    'A fat sausage link stretched and released, close: a rubbery boing.'])
E['sym_goose'] = ev('sym_lamb', [
    'A sizzling glazed roast goose on a hot pan, close: a short juicy sizzle and crackle.',
    'A comic cartoon goose honk, short and wobbly, loud and close.',
    'Hot fat crackling and sizzling for a moment, close: a quick crisp sizzle.'])
E['sym_keg'] = ev('sym_torch', [
    'A small wooden keg bung popped out with a puff of steam, loud and close: a pop and a soft hiss.',
    'A cork popped from a wooden cask with a quick steamy whoosh, close.',
    'A small wooden barrel knocked once and puffing a cloud of smoke, close: a hollow knock and a short puff.'])
E['sym_wild'] = ev('sym_wild', [
    'A heavy steel cleaver pulled out of a wooden block with a ringing shing, loud and close.',
    'A big cleaver sharpened with one long stroke on a steel, close: a bright ringing scrape.',
    'A huge cleaver chopped into wood with a deep thunk and a ringing blade, close.'])
for k in ('count_tick', 'count_loop', 'count_end'):
    E[k] = copy.deepcopy(WE[k])
E['count_tick']['t'] = ['A single small brass coin set down on a wooden counter, close-up: one firm bright click.',
                        'A small iron weight set down on a brass tray, close-up: one firm click.',
                        'One wooden butcher token set down on a counter, close-up: one firm click.']
E['count_loop']['t'] = ['A cash register drawer of brass coins jingling with a bright music box playing a fast repeating run of notes, clearly audible, constant and even, clean recording.']
E['count_end']['t'] = ['An old brass shop cash register ringing its bell with a firm drawer slam, loud and close.',
                       'A heavy cleaver slammed into a block with a bright shop bell ring, loud and close.',
                       'A brass shop bell rung once over a firm wooden counter knock, loud and close.']
E['bigwin_big'] = ev('bigwin_big', [
    'A jolly triumphant orchestral fanfare with oompah brass, tuba, timpani and a ringing shop bell, ending with a short hearty monster laugh, no words.',
    'A big comic orchestral fanfare with brass, accordion, timpani and a cymbal crash, ending with a short monster chuckle, no words.'])
E['bigwin_mega'] = ev('bigwin_mega', [
    'A bigger triumphant orchestral fanfare with timpani rolls, oompah brass, a wordless male choir and ringing bells.',
    'A grand jolly orchestral fanfare with tuba, trumpets, timpani, wordless choir and a big cymbal crash.'])
E['bigwin_epic'] = ev('bigwin_epic', [
    'An epic triumphant orchestral victory fanfare with timpani, full wordless choir, brass, ringing bells and a huge cymbal crash.',
    'An epic comic orchestral victory fanfare with oompah brass, timpani rolls, full wordless choir and a huge gong.'])
E['max_win'] = ev('max_win', ['A colossal triumphant orchestral finale with wordless choir, brass, timpani, a huge gong and ringing bells, then a hearty monster belly laugh, no words.'])
E['bonus_trigger'] = ev('bonus_trigger', [
    'A big orchestral hit with timpani and brass, then three heavy brass weights ringing one after another.',
    'A big orchestral hit with low brass and timpani and a ringing brass bell, then a short monster growl, no words.'])
E['bonus_intro'] = ev('bonus_intro', [
    'A rising orchestral swell of low strings and timpani roll building to a big jolly brass chord with a ringing shop bell.',
    'A building orchestral swell with tuba, accordion and timpani roll rising to a big bright chord.'])
E['bonus_outro'] = ev('bonus_outro', ['A heavy cleaver set down on a wooden block, then a satisfied monster grunt and a soft ending brass chord, no words.'])
E['total_card'] = ev('total_card', [
    'A triumphant orchestral chord with oompah brass, timpani and a ringing shop bell, close and clear.',
    'A jolly brass and accordion chord with a cymbal swell and a bright bell, close and clear.'])
E['mystery_card'] = ev('mystery_card', ['A mysterious harp glissando and a celesta reveal chord with a short drum hit, close and clear.'])
E['bonus_card'] = ev('bonus_card', [
    'A heavy wooden shop door flung open with a bright brass chord and a shop bell jingling, close and clear.',
    'A bright brass fanfare chord with a jingling shop bell, close and clear.'])
E['fs_spin'] = ev('fs_spin', [
    'A big iron meat hook swung once along a rail with a short airy whoosh, loud and close.',
    'One heavy iron chain swinging with a quick whoosh and clink, loud and close.',
    'A heavy cleaver tapped once on an iron rail with a short airy whoosh, close.'])
E['retrigger'] = ev('retrigger', [
    'Three brass scale weights ringing one after another with a short jolly brass chord, close and clear.',
    'A bright brass bell strike and a quick rising tuba flourish, close and clear.'])
E['expand'] = ev('door_rip', [
    'Heavy iron chains rattling and dropping a long way, then a big iron rail clanking into place with a deep boom.'], n=1)
E['laugh'] = ev('howl', [
    'A huge cartoon ogre laughing a deep hearty belly laugh, loud and close, no words.',
    'A big monster giving a booming jolly laugh, short, loud and close, no words.',
    'A giant laughing a deep rumbling ho-ho-ho, close, no words.'], s=1.6)
E['grunt'] = ev('growl', [
    'A huge cartoon ogre grunting with effort, one short deep grunt, close-up, no words.',
    'A big monster giving a pleased deep rumbling hum, short, close-up, no words.',
    'A giant growling hungrily, a short deep throaty rumble, close-up, no words.'])
E['chuckle'] = ev('chuckle', [
    'A big cartoon ogre chuckling slyly, a short deep raspy chuckle, close-up, no words.',
    'A giant monster snickering mischievously, short, close-up, no words.',
    'A deep gravelly cartoon chuckle, short, close-up, no words.'])
E['sniff'] = ev('huff', [
    'A big monster sniffing food loudly through its nose twice, close-up, no words.',
    'A huge creature taking a long greedy sniff, close-up, no words.'])
E['huff'] = ev('huff', [
    'A big monster snorting through its nose in disappointment, one short huff, close-up, no words.',
    'A huge creature giving a grumpy sigh, short, close-up, no words.'])
E['roar'] = ev('door_rip', [
    'A huge cartoon ogre roaring with joy, a big booming roar, loud and close, no words.',
    'A giant monster bellowing a triumphant roar, loud and close, no words.'], role='voice', s=1.6)
E['chain_creak'] = ev('sign_creak', [
    'A heavy iron meat hook swinging slowly on a chain, one long squeaky creak.',
    'An iron chain with a heavy ham swinging, a slow creak and clink.',
    'A rusty iron hook rocking on a rail, one long creak.'])
d['events'] = E
d['music'] = {
    'base': {'t': 'Instrumental cheeky dark comic folk groove at 112 BPM in 4/4, minor key: a fat oompah tuba bass on every beat, a stomping kick and a meat-cleaver-like woodblock clap on the backbeat, a sly accordion melody, plucked double bass and pizzicato strings, a little glockenspiel. A grinning ogre butcher at work in his smokehouse, steady level from the first bar to the last, no intro, no outro, no fade, no vocals.',
             'ms': 40000, 'bpm': 112, 'beats': 4, 'maxLoop': 45},
    'bonus': {'t': 'Instrumental fast jolly dark folk market romp at 140 BPM in 4/4, minor key: driving oompah tuba and stomping drums, a fast accordion and fiddle melody, pizzicato strings, glockenspiel runs and a brass bell on the first beat of every second bar. A busy noisy butcher market day, exciting and comic, steady level from the first bar to the last, no intro, no outro, no fade, no vocals.',
              'ms': 30000, 'bpm': 140, 'beats': 4, 'maxLoop': 35},
    'hidden': {'t': 'Instrumental grand warm feasting theme at 124 BPM in 4/4, major key: a wordless male choir chanting, big drums, tuba and trombones, a jolly fiddle and accordion melody, ringing bells on the first beat of every bar. A giant ogre banquet, golden, triumphant and greedy, steady level from the first bar to the last, no intro, no outro, no fade, no vocals with words.',
               'ms': 18000, 'bpm': 124, 'beats': 4, 'maxLoop': 22},
}
json.dump(d, open(os.path.join(HERE, 'istem.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
n = sum(e.get('n', 0) for e in E.values() if 'alias' not in e)
sec = sum(e.get('n', 0) * e.get('s', 1) for e in E.values() if 'alias' not in e)
print('events', len(E), 'takes', n, 'secs', round(sec, 1))
