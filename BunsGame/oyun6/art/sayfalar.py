"""Sheet specs for the BG6 art build: which sprite sits where on each generated sheet.
Grid sheets list names in reading order; free-layout sheets give seed points (sheet pixels) that pick connected parts."""

GRID = {
    # sheet: (cols, rows, key tolerance, [names])
    's1_semboller': (4, 3, 70, ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1', 'W', 'S', 'X1']),
    's2_parcalar': (4, 3, 70, ['tomar_govde', 'lastik', 'banknot', 'goz_kure', 'goz_iris', 'goz_bebek', 'goz_kanli', 'yuzuk_halka',
                               'yuzuk_tas', 'q_kapak', 'isin6', 'iou_pusula']),
    's9_efekt': (4, 3, 70, ['pirilti4', 'patlama8', 'murekkep', 'toz', 'para', 'konfeti', 'isin', 'halka',
                            'kivilcim', 'firca', 'tas', 'damla']),
}

SEED = {
    's3_maskot_bas': {
        'bas': (514, 300), 'kulakL': (1094, 240), 'kulakR': (1344, 240), 'kapak_ust': (1254, 550), 'kapak_alt': (1254, 700),
        'goz_aki': (168, 680), 'goz_kanli': (444, 680), 'iris': (670, 690), 'bebek': (820, 690), 'bebek_fis': (944, 690),
        'kas': (364, 910), 'burun': (928, 880), 'ter': (1154, 900), 'gozyasi': (1254, 890), 'damar': (1404, 890),
    },
    's4_maskot_el': {
        'omuz': (300, 200), 'kolR': (600, 496), 'lup_halka': (1310, 466), 'elL': (200, 836),
        'parmak1': (450, 826), 'parmak2': (570, 826), 'parmak3': (690, 826), 'parmak4': (810, 826),
        'tup1': (1070, 726), 'tup2': (1050, 836), 'tup3': (1036, 920), 'cam_hilal': (1316, 746), 'ip': (1310, 886), 'kordon': (1460, 816),
    },
    's5_cerceve': {'cerceve': (500, 400), 'demir': (1064, 400), 'kilit': (1290, 200), 'kepenk': (1310, 600)},
}
# titles: two stacked lines each; seeds are given per line (sheet pixels, 1536x864)
SEED['s8_logo'] = {
    'logo': [(340, 500), (300, 140), (330, 60)],
    't_big_deal': [(906, 100), (906, 180)], 't_huge_deal': [(900, 300), (900, 380)],
    't_daylight_robbery': [(890, 500), (890, 570)], 't_final_offer': [(880, 690), (880, 770)],
    't_iou_spins': [(1300, 100), (1300, 180)], 't_tag_sale': [(1290, 300), (1290, 380)],
    't_paid_in_full': [(1290, 500), (1290, 570)], 't_mystery_ticket': [(1290, 690), (1290, 770)],
}
SEED['s7_esyalar'] = {
    'yazarkasa': (180, 250), 'fis_mili': (460, 260), 'kasa_kapali': (740, 260), 'kasa_acik': (1075, 260), 'neon': (1395, 250),
    'lamba': (160, 610), 'bayraklar': (550, 640), 'defter': (980, 620), 'pervane': (1340, 620),
}
KEYTOL = {'s7_esyalar': 90, 's3_maskot_bas': 70, 's4_maskot_el': 70, 's5_cerceve': 70, 's8_logo': 70}
