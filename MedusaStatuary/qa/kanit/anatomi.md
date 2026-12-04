# Medusa anatomi sayımı (2 Aralık 2026 gecesi, DUZELTME §5)

Kaynak: gerçek oyunun 1280×720 kareleri, `node tools/kanit03.js --yalniz maskot` → `qa/kanit/kanit03/maskot/*.jpg`;
Medusa kutusu 1:1 kırpılıp gözle sayıldı (idle ve react_big tam boy, diğerleri ×0,5). Levha: `orkestra/kanit03/AW31-maskot.jpg`.

| Poz | Kol | El | Bağlı mı | Havada kopuk parça | Yılanlar | Gövde nerede biter |
|---|---|---|---|---|---|---|
| idle | 2 | 2 | ikisi de omuzda; sağ kol (izleyenin solu) çerçevenin sağ üst köşesine uzanır, işaret parmağı köşede; sol el belde | yok | 12, hepsi başın tepesinden çıkar | etek altında yılan kuyruğuna geçer; kuyruk sola, çerçeve sütununun arkasına girer, tahtanın arkasından sağ altta kıvrılıp altın halkayla biter |
| spin | 2 | 2 | ikisi de omuzda, uzanan el köşede | yok | 12, başa bağlı | aynı (kuyruk etekten) |
| anticipate | 2 | 2 | ikisi de omuzda | yok | 12, başa bağlı | aynı |
| petrify | 2 | 2 | ikisi de omuzda; iki yılan (00, 08) aşağı-sola uzanır, kökleri başta kalır | yok | 12, başa bağlı | aynı |
| react_small | 2 | 2 | ikisi de omuzda | yok | 12, başa bağlı | aynı |
| react_big | 2 | 2 | ikisi de omuzda; uzanan kol başın yanında havada, el bilekten bağlı | yok | 12, dışa açılır, başa bağlı | gövde ~15 px yükselir, kuyruk etekten kopmaz |
| sad | 2 | 2 | ikisi de omuzda | yok | 12, başa bağlı | aynı |
| bonus | 2 | 2 | ikisi de omuzda; uzanan kol tahtanın sağ üst hücresini gösterir | yok | 12, başa bağlı | aynı |
| multiplier | 2 | 2 | ikisi de omuzda | yok | 12, başa bağlı | aynı |

Bonus giriş ve toplam sahneleri ve telefon (ikinci Medusa kuklası, `sahne-oyun.js` §6–7): 2 kol / 2 el, ikisi de omuzda; sütun yok. Uzun kuyruk gizli,
yerine kuyruk ucu (`maskot/tailEnd`, 3 Ara: Medusa'nın kendi kuyruk boyasından, dikişsiz) etekten sola uzanıp yukarı kıvrılır; kesik uç yok, havada parça yok; 12 yılan başa bağlı. Yatayda kuyruk sütunda maskelenir (gökyüzü boşluğu yok).
Üç girişin 3'er karesinde (`orkestra/kanit03/AW31-giris-*.jpg`) kopuk parça görülmedi.

Şefin ilk bakışı: **iki kol, ikisi de bağlı; kuyruk gövdeden (etekten) çıkıyor** — her pozda doğru. Yılanlar başa bağlı, havada parça yok.
