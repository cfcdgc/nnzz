// Rough pre-measure for the design doc only (NOT the release math). node on-olcum.js
// 6x6 cluster + tumble, uniform random refill, measures hit rate, chain length and symbols stuck to the ball.
const C = 6, R = Number(process.env.ROWS||6);
const SYMS = ['10','J','Q','K','A','DIE','DRINK','CASH','GEM','W','S','N'];
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function run(label, weights, MIN, N, seed, CL){ CL=CL||0;
  const rng = mulberry(seed); const tot = weights.reduce((a,b)=>a+b,0);
  const pick0 = ()=>{let x=rng()*tot;for(let i=0;i<weights.length;i++){x-=weights[i];if(x<0)return i}return 0};
  // clumped fill: with probability CL a new cell copies the pay symbol directly below/after it in the same column (stacked strips)
  const fillCol=(n,below)=>{const out=[];let prev=below;for(let i=0;i<n;i++){let v;if(prev!=null&&prev<9&&rng()<CL)v=prev;else v=pick0();out.unshift(v);prev=v}return out};
  let hits=0, tumSum=0, colSum=0; const colHist={}; let sc3=0, nug=0; const perSpin=[];
  for(let n=0;n<N;n++){
    const b=[];for(let c=0;c<C;c++)b.push(fillCol(R,null));
    let s=0;for(let c=0;c<C;c++)for(let r=0;r<R;r++){if(b[c][r]===10)s++;}
    if(s>=3)sc3++;
    let tumbles=0, collected=0;
    for(;;){
      const kill=new Set();
      for(let sym=0;sym<9;sym++){
        const seen=new Set();
        for(let c=0;c<C;c++)for(let r=0;r<R;r++){
          const k=c*R+r; if(seen.has(k)||b[c][r]!==sym)continue;
          const comp=[];const st=[[c,r]];const loc=new Set([k]);
          while(st.length){const [x,y]=st.pop();comp.push(x*R+y);if(b[x][y]===sym)seen.add(x*R+y);
            for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=x+dx,v=y+dy;if(u<0||v<0||u>=C||v>=R)continue;const kk=u*R+v;if(loc.has(kk))continue;if(b[u][v]===sym||b[u][v]===9){loc.add(kk);st.push([u,v])}}}
          if(comp.length>=MIN)comp.forEach(x=>kill.add(x));
        }
      }
      if(!kill.size)break;
      tumbles++; collected+=kill.size;
      for(let c=0;c<C;c++){const keep=[];for(let r=0;r<R;r++)if(!kill.has(c*R+r))keep.push(b[c][r]);const fresh=fillCol(R-keep.length,keep.length?keep[0]:null);b[c]=fresh.concat(keep)}
    }
    if(tumbles){hits++;tumSum+=tumbles;colSum+=collected;}
    perSpin.push(collected);
  }
  const q=t=>perSpin.filter(x=>x>=t).length/N;
  // 8-spin persistent total
  let bon=[];for(let i=0;i+8<=perSpin.length;i+=8){let t=0;for(let j=0;j<8;j++)t+=perSpin[i+j];bon.push(t)}
  bon.sort((a,b)=>a-b);const pc=p=>bon[Math.floor(bon.length*p)];
  console.log(label,'min',MIN,'clump',CL,'| hit',(hits/N*100).toFixed(1)+'%','| avg tumbles/win',(tumSum/hits).toFixed(2),'| avg stuck/win',(colSum/hits).toFixed(1),
   '| P(stuck>=10)',(q(10)*100).toFixed(1)+'%','>=20',(q(20)*100).toFixed(2)+'%','>=40',(q(40)*100).toFixed(3)+'%','>=60',(q(60)*100).toFixed(4)+'%',
   '| 3+SC',(sc3/N*100).toFixed(2)+'%','| 8-spin stuck p10/p50/p90/p99',pc(.1),pc(.5),pc(.9),pc(.99));
}
//            10  J  Q  K  A DIE DRINK CASH GEM  W   S    N
const base = [13,13,12,12,11, 9,  8,   7,   5,  2.2,1.4,0];
const bonus= [13,13,12,12,11, 9,  8,   7,   5,  3.0,1.0,0];
const rem2 = [ 0, 0,12,12,11, 9,  8,   7,   5,  3.0,1.0,0];
const N=100000;
if (process.env.QUICK) { for (const cl of [0.25,0.3,0.35]) run('base 9 sym',base,5,N,1,cl); run('bonus 7 sym (10,J removed)',rem2,5,N,4,0.3); run('bonus 6 sym (10,J,Q removed)',[0,0,0,12,11,9,8,7,5,3,1,0],5,N,5,0.3); }
else {
for (const cl of [0,0.3,0.45]) { run('base 9 sym',base,5,N,1,cl); run('base 9 sym',base,4,N,2,cl); }
run('bonus 9 sym',bonus,5,N,3,0.45);
run('bonus 7 sym (10,J removed)',rem2,5,N,4,0.45);
const rem3=[0,0,0,12,11,9,8,7,5,3,1,0]; run('bonus 6 sym (10,J,Q removed)',rem3,5,N,5,0.45);
}
