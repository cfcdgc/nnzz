"""Writes art/ART-MANIFEST.md from the files on disk + the notes below. python manifest.py"""
import os, json, glob
from PIL import Image
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); A = os.path.normpath(os.path.join(HERE, '..', 'game', 'assets', 'art'))
rig = json.load(open(os.path.join(HERE, 'qa', 'rig.json')))

def size(rel):
    im = Image.open(os.path.join(A, rel)); return im.size
def kb(rel): return os.path.getsize(os.path.join(A, rel)) // 1024
def bc(rel):  # bottom-centre of the opaque pixels
    a = np.array(Image.open(os.path.join(A, rel)).convert('RGBA'))[..., 3] > 40
    ys, xs = np.where(a); y = ys.max(); band = ys >= y - max(8, int(0.08 * a.shape[0])); return int((xs[band].min() + xs[band].max()) / 2), int(y)

# name: (what, facing, pivot text or None -> bottom-centre computed, stage size at 1280x720)
D = {
 # bull rig
 'bull/bull-body.webp': ('Boğa gövdesi (kafa, bacak, kuyruk yok); sağ üstte boyun kütüğü kafanın altında kalır', 'sağa', 'rig', 'rig ×0,33'),
 'bull/bull-head-determined.webp': ('Kafa: kararlı (koşu varsayılanı), boyun + tasma + çan dahil', 'sağa', 'rig', 'rig ×0,33'),
 'bull/bull-head-dazed.webp': ('Kafa: sersem (spiral göz, dil dışarı, alında şişlik)', 'sağa', 'rig', 'rig ×0,33'),
 'bull/bull-head-joy.webp': ('Kafa: sevinçli (gözler kapalı, kocaman gülüş)', 'sağa', 'rig', 'rig ×0,33'),
 'bull/bull-head-furious.webp': ('Kafa: öfkeli, burnundan buhar fışkırır (Raging / vazo anı)', 'sağa', 'rig', 'rig ×0,33'),
 'bull/bull-head-steam.webp': ('Kafa: kararlı + küçük buhar (parça sayfasının kafası; koşuda dönüşümlü)', 'sağa', 'rig', 'rig ×0,33'),
 'bull/bull-leg-near-front.webp': ('Yakın ön bacak; üst ucu ~170 px gövde altına girer', 'aşağı', 'rig', 'rig ×0,33'),
 'bull/bull-leg-far-front.webp': ('Uzak ön bacak (bir ton koyu)', 'aşağı', 'rig', 'rig ×0,33'),
 'bull/bull-leg-near-hind.webp': ('Yakın arka bacak (kalın but)', 'aşağı', 'rig', 'rig ×0,33'),
 'bull/bull-leg-far-hind.webp': ('Uzak arka bacak (bir ton koyu)', 'aşağı', 'rig', 'rig ×0,33'),
 'bull/bull-tail.webp': ('Kuyruk; kök sağ uçta (gövdenin arkasına girer), püskül solda', 'sola sarkar', 'rig', 'rig ×0,33'),
 'bull/bull-pose-slip.webp': ('Tek parça poz: muz kabuğunda kayma (kabuk ayağın altında, resmin parçası)', 'sağa', 'center', '~190 yük. (×0,33)'),
 'bull/bull-pose-dazed.webp': ('Tek parça poz: yerde oturmuş sersem, başında yıldız halkası (duruş sonu)', 'sağa', None, '~185 yük. (×0,33)'),
 'bull/bull-pose-victory.webp': ('Tek parça poz: arka ayakları üstünde zafer, kafa geride, buhar (taht)', 'sağa', None, '~205 yük. (×0,33)'),
 # aunt
 'aunt/aunt-block.webp': ('Teyze yolu keser: süpürge başın üstünde, bağırır', 'sola', None, '~265 yük. (×0,5)'),
 'aunt/aunt-flung.webp': ('Teyze savrulur (boğa geçti): havada döner, gözlük kaymış; komik', 'sola', 'center', '~265 yük. (×0,5)'),
 'aunt/aunt-stop.webp': ('Teyze durdurur: süpürge dik yere dikili, eli belde, sert bakış', 'sola', None, '~205 yük. (×0,5)'),
 'aunt/aunt-idle.webp': ('Teyze boşta: hafif süpürür, huysuz', 'sola', None, '~205 yük. (×0,5)'),
 # world
 'world/wall-teacups.jpg': ('Duvar şeridi, Teacups (zümrüt + altın damask, bal rengi ahşap lambri)', 'cephe', 'tile', 'yük. 476 (×0,62), y=0'),
 'world/wall-plates.jpg': ('Duvar şeridi, Plates (krem + kobalt delft deseni, beyaz lambri)', 'cephe', 'tile', 'yük. 476 (×0,62), y=0'),
 'world/wall-vases.jpg': ('Duvar şeridi, Vases (koyu yeşil + kobalt chinoiserie, ceviz lambri)', 'cephe', 'tile', 'yük. 476 (×0,62), y=0'),
 'world/wall-imperial.jpg': ('Duvar şeridi, Imperial Hall (kırmızı lake + altın ejderha, siyah-altın lambri)', 'cephe', 'tile', 'yük. 476 (×0,62), y=0'),
 'world/floor.jpg': ('Zemin şeridi: damalı mermer, 24 karo/2048 px, 8 sıra (uzak sıra üstte, koyu); eğik kesme ile döşenir', 'üstten eğik', 'tile', 'yük. 310 (×0,9), üst kenar y≈440'),
 'world/shelf-teacups.webp': ('Raf birimi, Teacups: 3 açık raf, boş', 'cephe', None, 'yük. ~350 (×0,62), alt = y≈470'),
 'world/rack-plates.webp': ('Raf birimi, Plates: 2 kat oluklu tabak askısı, boş', 'cephe', None, 'yük. ~345 (×0,62)'),
 'world/pedestal-vases.webp': ('Raf birimi, Vases: 3 yükseklikte kaide, boş', 'cephe', None, 'yük. ~245 (×0,62)'),
 'world/cabinet-imperial.webp': ('Raf birimi, Imperial: kırmızı-altın vitrin, 2 açık bölme, boş', 'cephe', None, 'yük. ~370 (×0,62)'),
 'world/arch-teacups.webp': ('Bölüm kemeri: Teacups girişi; tabela boş (yazı kodla)', 'cephe', None, 'yük. ~560 (×0,62)'),
 'world/arch-plates.webp': ('Bölüm kemeri: Plates girişi; tabela boş', 'cephe', None, 'yük. ~560 (×0,62)'),
 'world/arch-vases.webp': ('Bölüm kemeri: Vases girişi; tabela boş (koyu, yazı açık renk)', 'cephe', None, 'yük. ~560 (×0,62)'),
 'world/arch-imperial.webp': ('Bölüm kemeri: Imperial Hall girişi (ay kapısı, ejderhalı); tabela boş', 'cephe', None, 'yük. ~560 (×0,62)'),
 'world/throne-room.webp': ('Taht odası son parçası (kendi zemini ve duvarı var); sol 160 px saydamlaşır, imparatorluk şeridinin üstüne biner', 'cephe', 'throne', 'yük. 720 (×0,833)'),
 'world/fg-palm.webp': ('Ön plan, bulanık: saksıda palmiye', 'cephe', None, '~520 yük. (×1,0), paralaks ~1,3'),
 'world/fg-case.webp': ('Ön plan, bulanık: cam vitrin köşesi', 'cephe', None, '~520 yük. (×1,0), paralaks ~1,3'),
 'world/fg-flowers.webp': ('Ön plan, bulanık: çiçekli yer vazosu', 'cephe', None, '~520 yük. (×1,0), paralaks ~1,3'),
 # props
 'props/golden-vase.webp': ('Altın vazo (katlayıcı ×2/×3/×5); parıltılar resmin parçası', 'cephe', None, '~125 yük. (×0,3)'),
 'props/cracked-plate.webp': ('Ucuz kırık tabak (×0,5); dik duran, çatlak', 'cephe', None, '~95 yük. (×0,25)'),
 'props/banana-peel.webp': ('Muz kabuğu (yerde)', 'yan', None, '~50 yük. (×0,22)'),
 'props/red-cape.webp': ('Kırmızı pelerin (Stampede canı); üstte tahta sopa, sopadan tutulur', 'sağa dalgalanır', 'cape', '~150 yük. (×0,4)'),
 'props/coin-blank.webp': ('Boş çarpan sikkesi (rakam kodla üstüne)', 'cephe', 'center', '~80 çap (×0,2)'),
 'props/chandelier.webp': ('Avize; zincirin tepesinden sallanır', 'cephe', 'top', '~230 yük. (×0,55), y=0'),
 'props/ming-vase.webp': ('Büyük Ming Vazosu (taht); ayak tabanı düz çizgi (ham sayfanın alt kenarı, bkz. kusurlar)', 'cephe', None, '~360 yük. (×0,40)'),
}
ITEM = {
 'item-teacup': 'Fincan + tabak (Teacups)', 'item-teapot': 'Demlik, ağzı sağda (Teacups)', 'item-sugarbowl': 'Kapaklı şekerlik (Teacups)',
 'item-creamer': 'Sütlük (Teacups)', 'item-plate': 'Dik duran süs tabağı (Plates; askıya)', 'item-platestack': '5 tabaklık yığın (Plates)',
 'item-platter': 'Oval servis tabağı, dik (Plates)', 'item-tureen': 'Kapaklı çorba kâsesi (Plates)',
 'item-vase-baluster': 'Ejderhalı uzun vazo (Vases)', 'item-gingerjar': 'Kapaklı küp (Vases)', 'item-bottlevase': 'İnce uzun boyunlu vazo (Vases)',
 'item-gourdvase': 'Su kabağı vazo (Vases)', 'item-imperial-vase': 'Kırmızı-altın ejderhalı vazo (Imperial)', 'item-templejar': 'Aslan kulplu tapınak küpü (Imperial)',
 'item-incense': 'Kobalt-altın üç ayaklı buhurdan (Imperial)', 'item-lion': 'Beyaz-altın bekçi aslan biblosu (Imperial)',
}
for k, v in ITEM.items(): D['items/' + k + '.webp'] = (v, 'cephe', None, 'fincan ~45, vazo ~110 yük. (×0,33)')
for n, t in [('face-calm', 'Calm boğa yüzü'), ('face-angry', 'Angry boğa yüzü'), ('face-raging', 'Raging boğa yüzü (alevli, buharlı)'),
             ('icon-teacup', 'İlerleme ikonu: fincan'), ('icon-plate', 'İlerleme ikonu: tabak'), ('icon-vase', 'İlerleme ikonu: vazo'),
             ('icon-crown', 'İlerleme ikonu: taç (Imperial)'), ('icon-bull', 'İlerleme ikonu: boğa kafası (ilerleyen imleç)')]:
    D['ui/' + n + '.webp'] = (t, 'cephe', 'center', 'bar 56–72 px / çubuk 32–44 px')
FX = {'shard': 'Porselen kıymığı (beyaz-kobalt, altın kenar)', 'splinter': 'Ahşap kıymık (raf)', 'goldshard': 'Altın kıymık (altın vazo)',
      'dust': 'Toz bulutu', 'spark': 'Parıltı (1 yıldız, 2 yumuşak ışık, 3 artı, 4 küçük patlama)'}
for f in sorted(glob.glob(os.path.join(A, 'fx', '*.webp'))):
    n = os.path.basename(f)[:-5]; D['fx/' + n + '.webp'] = (FX[n.split('-')[0]], 'serbest', 'center', '12–60 px, kodla döner/uçar')

GJ = json.load(open(os.path.join(HERE, 'qa', 'gallop.json')))
GD = {1: 'toplanma: dört bacak gövde altında', 2: 'itiş: arka bacaklar iter, ön bacaklar kalkar', 3: 'uzanma: ön ileri, arka geri, gövde uzun',
      4: 'uçuş: toynaklar yerden kesik, bacaklar toplu', 5: 'ön iniş: bir ön toynak yere vurur', 6: 'toparlanma: ön bacaklar iter, arka bacaklar altına gelir, kuyruk havada'}
for i in range(1, 7): D[f'bull-gallop/gallop-{i}.webp'] = (f'Dörtnala karesi {i}/6: {GD[i]}', 'sağa', 'gallop', '×0,8 (boğa ~240 yük.)')
D['bull-gallop/bull-paw.webp'] = ('Hücum öncesi toprak eşeleme (koşu başı): kafa eğik, buhar', 'sağa', 'gallop', '×0,8')
D['bull-gallop/bull-brake.webp'] = ('Fren / kayma (kırık tabak ×0,5): ön bacaklar kilitli, arka çökmüş, şaşkın', 'sağa', 'gallop', '×0,8')
D['bull-gallop/bull-headbutt.webp'] = ('Kafa atma (raf kırarken): gövde öne atılmış, boynuzlar önde, büyük buhar', 'sağa', 'gallop', '×0,8')

SHELF = {
 'world/shelf-teacups.webp': 'raf üst yüzeyleri y≈230, 347, 459 (iç genişlik x 60–320); eşyanın alt ortası bu çizgilere oturur',
 'world/rack-plates.webp': 'tabak rayları y≈263 ve 417 (x 50–315); tabaklar dik durur',
 'world/pedestal-vases.webp': 'kaide üstleri: sol (66, 73), orta (179, 6), sağ (290, 139)',
 'world/cabinet-imperial.webp': 'bölme tabanları y≈317 ve 477 (x 72–332)',
}
ARCH = {  # opening (transparent) x range and top y, blank plaque box (x0,y0,x1,y1) for text
 'world/arch-teacups.webp': ((166, 496, 286), (125, 105, 535, 200)),
 'world/arch-plates.webp': ((164, 492, 293), (105, 115, 535, 215)),
 'world/arch-vases.webp': ((174, 469, 336), (180, 150, 480, 250)),
 'world/arch-imperial.webp': ((180, 500, 317), (185, 130, 500, 220)),
}

files = sorted(glob.glob(os.path.join(A, '*', '*.*')))
mine = [os.path.relpath(f, A).replace('\\', '/') for f in files if '/rig/' not in f.replace('\\', '/')]
missing = [r for r in mine if r not in D]
assert not missing, missing
tot = sum(os.path.getsize(os.path.join(A, r)) for r in mine)

L = []
w = L.append
w('# Porcelain Panic: sanat manifestosu (ART-MANIFEST)')
w('')
w('Sanat ajanı, 1–2 Aralık 2026 gecesi. Bütün görseller K2 stil karesinden (`art/raw/k2-stil.jpg`) referansla `gpt-image-2.6-sunburst` ile üretildi,')
w('`art/build.py` bağlı bileşenlere göre kesti (düz sütun kesimi yok). Yeniden kurmak: `cd art && python build.py cut && python build.py strips &&')
w('python assemble.py && python mock.py && python checksheet.py && python manifest.py`. Ham sayfalar `art/raw/`, istemler `art/prompts/`.')
w('')
w(f'**Toplam:** {len(mine)} dosya, {tot/1024/1024:.2f} MB (`game/assets/art/`, `rig/` hariç). Koordinatlar dosyanın kendi pikselidir (sol üst 0,0).')
w('"Sahne boyu" önerisi 1280×720 sahne içindir (kontrol montajında kullanılan ölçek); birleştirme ajanı değiştirebilir.')
w('')
w('> `game/assets/art/rig/` (kafalardan ayrılmış çan + `zil.json`) bu ajanın değil, birleştirme ajanının; manifest onu kapsamaz, dokunulmadı.')
w('')
w('## Kontrol resimleri (`art/qa/`)')
w('- `montage-bull.png` / `montage-bull-small.jpg`: kesme parçalardan kodsuz (PIL) birleştirilmiş boğa, 5 kafa ile; sarı halkalar eklem noktaları. Sağ alt: sahne boyunda (380 px).')
w('- `mock-scene-teacups.jpg`, `mock-scene-imperial.jpg`, `mock-throne.jpg`: önerilen ölçeklerle kurulmuş sahne denemesi (duvar + zemin + raf + eşya + avize + kemer + boğa + teyze + ön plan; taht + Ming).')
w('- `check-all.jpg`: kesilen her sprite kontrast zeminde (yeşil/mor), adıyla. `check-strips.jpg`: her şerit iki kez yan yana (dikiş kontrolü).')
w('- `shelf-grid.jpg`, `arch-grid.jpg`: raf yüzeyi ve kemer tabelası ölçümü için ızgara. `rig.json`: boğa kuklası (aşağıdaki tablo bundan).')
w('')
w('## A. Boğa kuklası (`bull/`): sağa bakar')
w('')
w(f'Gövde uzayı: `bull-body` sol üstü = (0,0); toynak tabanı y = {rig["ground_y"]}. `pos` = parçanın sol üstü gövde uzayında, `pivot` = parçanın kendi pikselinde dönme noktası.')
w('Çizim sırası (arkadan öne): ' + ' → '.join(rig['order']).replace('bull-head-determined', 'kafa (beşinden biri)') + '.')
w('**Bütün bacaklar gövdenin ARKASINDA** çizilir; üst uçları gövde siluetinin altında kalır, eklem görünmez. Kafa en önde, boyun kütüğünü örter.')
w('Koşu: bacaklar `pivot` çevresinde ±25–35° salınır (çapraz çiftler: yakın ön + uzak arka / uzak ön + yakın arka), gövde dikeyde 6–10 px zıplar,')
w('kafa pivot çevresinde ±4° sallanır, kuyruk pivot çevresinde ±15° savrulur. Gövde bükülmez/esnetilmez (ders: ağ bükme yok).')
w('')
w('| Parça | Dosya boyu (px) | pos (gövde uzayı) | pivot (parça px) |')
w('|---|---|---|---|')
for k, v in rig['parts'].items():
    w(f'| `bull/{k}.webp` | {v["size"][0]}×{v["size"][1]} | {v["pos"][0]}, {v["pos"][1]} | {v["pivot"][0]}, {v["pivot"][1]} |')
w('')
w('Kafalar sol-alt köşeden hizalı (her kafanın kendi `pos`u var), böylece kafa takası zıplamaz. Önerilen sahne ölçeği ×0,33: boğa kuyrukla ~375 px geniş, ~250 px yüksek.')
w('')

def table(prefix, title, extra=None):
    w(f'## {title}')
    w('')
    w('| Dosya | Boyut (px) | KB | Ne | Baktığı yön | Pivot / eklem (px) | Sahne boyu |')
    w('|---|---|---|---|---|---|---|')
    for r in mine:
        if not r.startswith(prefix): continue
        what, face, piv, stage = D[r]
        W_, H_ = size(r)
        if piv is None: p = 'taban ortası (%d, %d)' % bc(r)
        elif piv == 'rig': p = 'rig tablosu'
        elif piv == 'center': p = 'merkez (%d, %d)' % (W_ // 2, H_ // 2)
        elif piv == 'top': p = 'zincir tepesi (192, 2)'
        elif piv == 'tile': p = 'yatay döşenir, sol=sağ dikişsiz'
        elif piv == 'gallop':
            k = os.path.basename(r)[:-5]; g = GJ['gallop'].get(k) or GJ['actions'][k]; p = f'yer çizgisi y={g["ground_y"]} (tuval {g["w"]}×{g["h"]}), x hizası ortak'
        elif piv == 'throne': p = 'Ming kaidesinin üst ortası (768, 606)'
        elif piv == 'cape': p = 'sopanın ortası (%d, %d)' % (W_ // 2, 25)
        else: p = piv
        if r in SHELF: p += '; ' + SHELF[r]
        if r in ARCH:
            (o0, o1, ot), pb = ARCH[r]
            p += f'; boş açıklık x {o0}–{o1}, tepe y {ot}; boş tabela kutusu {pb[0]},{pb[1]}–{pb[2]},{pb[3]}'
        w(f'| `{r}` | {W_}×{H_} | {kb(r)} | {what} | {face} | {p} | {stage} |')
    w('')

table('bull/bull-pose', 'A2. Boğa tek parça pozları')
w('## A3. Tek parça dörtnala döngüsü ve hareket pozları (`bull-gallop/`): K2 boğasından, sağa bakar')
w('')
w('Kesme parçalı kuklaya (A) seçenek: K2 içindeki hücum eden boğanın kırpıntısı referans verilerek tek sayfada üretildi (6 kare 3×2, sonra 3 poz ayrı sayfada).')
w('Bütün kareler **aynı tuvalde** (döngü 570×322, pozlar 548×344), **aynı ölçekte** (pozlar alanla eşlendi: ×0,901), toynak tabanı **tuvalin alt kenarından 8 px yukarıda**,')
w('yatayda baş+sırt (üst %45) ağırlık merkezine göre hizalı: kareler arası yalnız bacaklar, gövde eğimi, kulak ve kuyruk değişir.')
w('**Kare sırası:** gallop-1 → 2 → 3 → 4 → 5 → 6 → (1). **Önerilen hız:** 12 kare/sn (calm/angry), 15–16 kare/sn (raging, Stampede, hızlı mod); 12 kare/sn altına inme.')
w('Kod: kare 4 (uçuş) sırasında boğayı 6–10 px yukarı kaldırmak dörtnala hissini artırır; kafa kareler arasında birkaç px iner çıkar (doğal başlık sallanması).')
w('Geçişler: koşu başı `bull-paw` (0,4–0,6 sn, hafif ileri geri sallama) → döngü; kırık tabak `bull-brake` (kayarak 0,3 sn) → döngü; raf `bull-headbutt` (çarpma anında 2–4 kare boyunca) → döngü.')
w('Kontrol şeridi: `qa/gallop-strip.jpg` (6 kare + bütün karelerin üst üste soluk görüntüsü + 3 poz, kontrast zeminde).')
w('')
table('bull-gallop/', 'A3 dosyaları')
table('aunt/', 'B. Teyze (`aunt/`): sola, boğaya bakar')
table('world/', 'C. Dünya (`world/`)')
table('items/', 'C2. Raftaki porselen eşyalar (`items/`), her biri ayrı sprite, kırılınca kodla parçalanır')
table('props/', 'C3. Özel nesneler (`props/`)')
table('fx/', 'C4. Parçacıklar (`fx/`)')
table('ui/', 'D. Arayüz ikonları (`ui/`)')

w('## Bölüm → varlık eşlemesi')
w('| Bölüm (`s`) | Duvar | Raf birimi | Eşyalar | Kemer |')
w('|---|---|---|---|---|')
w('| 0 teacups | wall-teacups | shelf-teacups | teacup, teapot, sugarbowl, creamer | arch-teacups |')
w('| 1 plates | wall-plates | rack-plates | plate, platestack, platter, tureen | arch-plates |')
w('| 2 vases | wall-vases | pedestal-vases | vase-baluster, gingerjar, bottlevase, gourdvase | arch-vases |')
w('| 3 imperial | wall-imperial | cabinet-imperial | imperial-vase, templejar, incense, lion | arch-imperial |')
w('| taht | throne-room (sonda) | — | ming-vase kaidede | — |')
w('Altın vazo, kırık tabak ve muz kabuğu her bölümde aynı (`props/`).')
w('')
w('## E. Mağaza katmanları (`art/store/`, oyuna girmez)')
for n in ['store-bg-169.jpg', 'store-bg-34.jpg', 'store-fg-169.png', 'store-fg-34.png']:
    im = Image.open(os.path.join(HERE, 'store', n))
    w(f'- `art/store/{n}`: {im.width}×{im.height}, {os.path.getsize(os.path.join(HERE, "store", n))//1024} KB. ' +
      {'store-bg-169.jpg': '16:9 kapak arka planı: parlak dükkân koridoru, sonda altın kemer; yazısız.',
       'store-bg-34.jpg': '3:4 kutucuk arka planı: dikey koridor, avize, altın ışık; yazısız.',
       'store-fg-169.png': '16:9 şeffaf ön plan: boğa porselen patlamasından fırlıyor, altın vazo, sağda teyze süpürgeyle; yazı/çarpan yok.',
       'store-fg-34.png': '3:4 şeffaf ön plan: boğa izleyiciye koşuyor (3/4 önden), arkada teyze; alt ve sol kenarda çerçeveye taşar (kasıtlı).'}[n])
w('')
w('## Bilinen kusurlar')
w('- Gövde (`bull-body`) sırt kamburu zayıf, biraz "patates" silüeti; kafa ve bacaklarla birlikte doğru okunuyor (montaj) ama yandan çok sade.')
w('- Bacaklar düz çizildi (diz kırılması yok); koşu yalnız döndürmeyle, toynak yere sürtünmez. Kare takası yok.')
w('- Kafa takımı ayrı sayfadan üretildi, ölçek 493/458 ile parça sayfasına eşitlendi; renk tonu çok az farklı (montajda göze batmıyor).')
w('- `ming-vase` ham sayfada alt kenara değiyordu: ayak tabanı düz bir çizgi (kaideye oturduğunda doğal), birkaç piksel kesik olabilir.')
w('- Şeritler model çıktısının periyoduyla kesildi + 48 px çapraz geçiş; imparatorluk şeridi tek periyot (866 px), tekrar daha sık görünür.')
w('- Zemin üstten çekilmiş doku + eğik kesme (gerçek perspektif değil); uzak sıra koyulaştırıldı. Duvar alt kenarıyla zemin üst kenarı ~36 px bindirilmeli.')
w('- Taht odasının kendi zemini var; imparatorluk şeridinden sonra sol kenar saydamlığıyla biner, zemin dama boyu tam eşleşmez.')
w('- Raf yüzeyi ve kemer tabelası koordinatları ızgaradan gözle ölçüldü (±10 px).')
w('- `aunt-flung` etrafındaki hareket çizgileri ve `bull-pose-dazed` yıldızları resmin parçası (ayrı oynamaz).')
w('- `bull-gallop`: kareler yerel ~300 px boyda; ×0,8 üstünde büyütülürse yumuşar. Bütün kareler tabana hizalı, uçuş karesi kendiliğinden yükselmez (kodla kaldır).')
w('- `bull-gallop`: kafa kareler arasında birkaç px kayar (üst üste görüntüde görülüyor); 12 kare/sn hızda başlık sallanması gibi okunur, ölçülmedi.')
w('- Teyze pozlarının tam "sola" bakışı değişken: block/idle yarı cephe-sola; sahnede ayna gerekmiyor.')
open(os.path.join(HERE, 'ART-MANIFEST.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')
print('ART-MANIFEST.md', len(mine), 'files', round(tot / 1024 / 1024, 2), 'MB')
