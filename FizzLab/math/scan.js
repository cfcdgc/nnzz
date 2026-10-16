const E=require('../engine.js');
const modes=process.argv[2]?process.argv[2].split(','):Object.keys(E.MODES);
const N=+process.argv[3]||20000;
for(const m of modes){
  const t0=Date.now();let s=0,h=0,mx=0,fs=0,big=0,cap=0;const kinds={};
  for(let i=1;i<=N;i++){const b=E.playRound(m,i);s+=b.payoutMultiplier;if(b.payoutMultiplier>0)h++;mx=Math.max(mx,b.payoutMultiplier);
    const t=b.events.find(e=>e.type==='fsTrigger');if(t){fs++;kinds[t.kind]=(kinds[t.kind]||0)+1}
    if(b.payoutMultiplier>=E.WINCAP)cap++;}
  const cost=E.MODES[m].cost;
  console.log(m.padEnd(8),'natRTP',(s/N/100/cost*100).toFixed(1)+'%','EV',(s/N/100).toFixed(2)+'x','hit',(h/N).toFixed(3),'max',(mx/100)+'x','fs 1/'+(fs?(N/fs).toFixed(0):'-'),JSON.stringify(kinds),'cap',cap,((Date.now()-t0)/1000).toFixed(1)+'s');
}
