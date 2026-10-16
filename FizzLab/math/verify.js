#!/usr/bin/env node
'use strict';
// Validate the actual compressed books and integer lookup weights independently of the builder.
const fs=require('fs'),path=require('path'),zlib=require('zlib'),readline=require('readline'),crypto=require('crypto');
const E=require('../engine.js'),ROOT=path.join(__dirname,'..'),OUT=path.join(ROOT,'publish');
const args=process.argv.slice(2),only=args.includes('--modes')?args[args.indexOf('--modes')+1].split(','):null;
const U64=(1n<<64n)-1n;
const build=JSON.parse(fs.readFileSync(path.join(ROOT,'math/report.json'),'utf8'));
const index=JSON.parse(fs.readFileSync(path.join(OUT,'index.json'),'utf8'));
const result={checkedAt:new Date().toISOString(),fullVerification:!only,engineSha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT,'engine.js'))).digest('hex'),modes:{},errors:[]};
const pct=(n,d)=>Number(n*100000000n/d)/1000000;
(async()=>{
for(const m of index.modes){
 if(only&&!only.includes(m.name))continue;
 const errors=[],check=(ok,message)=>{if(!ok&&errors.length<30)errors.push(message);};
 check(!!E.MODES[m.name]&&m.cost===E.MODES[m.name].cost,'mode/cost mismatch');
 for(const k of ['events','weights'])check(typeof m[k]==='string'&&path.basename(m[k])===m[k],'invalid index path '+k);
 if(errors.length){result.modes[m.name]={passed:false,errors};continue;}
 const csvText=fs.readFileSync(path.join(OUT,m.weights),'utf8').trim();
 const rows=csvText.split('\n').map((l,i)=>{
  const p=l.trim().split(',');
  check(p.length===3&&p.every(x=>/^\d+$/.test(x)),'invalid CSV row '+i);
  return{id:Number(p[0]),weight:BigInt(p[1]),payout:Number(p[2])};
 });
 const ids=new Set();let W=0n,WP=0n,capW=0n,hitW=0n;
 for(const r of rows){
  check(Number.isSafeInteger(r.id)&&!ids.has(r.id),'duplicate/invalid id '+r.id);ids.add(r.id);
  check(r.weight>0n&&r.weight<=U64,'weight outside uint64 '+r.id);
  check(Number.isSafeInteger(r.payout)&&r.payout>=0&&r.payout<=E.WINCAP,'invalid payout '+r.id);
  W+=r.weight;WP+=r.weight*BigInt(r.payout);if(r.payout===E.WINCAP)capW+=r.weight;if(r.payout)hitW+=r.weight;
 }
 check(W<=U64,'total weight exceeds uint64');
 check(WP*10n>=W*BigInt(m.cost)*960n&&WP*10n<=W*BigInt(m.cost)*967n,'RTP outside 96.0–96.7%');
 check(capW>0n&&capW*10000000n>=W,'max win unavailable or rarer than 1 in 10M');
 const rtp=Number(WP*1000000n/(W*BigInt(m.cost)))/1000000;
 check(Math.abs(rtp-build.modes[m.name].rtp)<0.0006,'report RTP mismatch'); // report rounds to 3 decimals
 if(m.name==='base')check(hitW*20n>=W,'base hit rate below 1 in 20');
 const kinds={},examples={};let n=0,engineSamples=0;
 const rl=readline.createInterface({input:fs.createReadStream(path.join(OUT,m.events)).pipe(zlib.createZstdDecompress()),crlfDelay:Infinity});
 for await(const line of rl){
  if(!line)continue;
  const b=JSON.parse(line),r=rows[n];
  check(!!r&&b.id===r.id&&b.payoutMultiplier===r.payout,'book/CSV/order mismatch at '+n);
  check(Array.isArray(b.events)&&b.events.at(-1)?.type==='finalWin'&&b.events.at(-1).win===b.payoutMultiplier,'finalWin mismatch '+b.id);
  if(!r){n++;continue;}
  if(n%1000===0||b.id>build.sims){engineSamples++;check(JSON.stringify(E.playRound(m.name,b.id))===line,'book differs from deterministic engine '+b.id);}
  let kind=null,stage=0,meter=0,left=0,spinWin=0,upgraded=false,labMult=0;
  const capped=b.events.some(e=>e.type==='wincap');
  for(const e of b.events){
   if(e.type==='reveal')spinWin=0;
   if(e.type==='clusterWin'||e.type==='orbs')spinWin=e.spinWin;
   if(e.type==='fsTrigger'){
    kind=e.kind;stage=e.stage;meter=e.meter;left=e.spins;labMult=0;
    check(!!E.FS[kind]&&stage===E.FS[kind].stage&&left===E.FS[kind].spins&&meter===E.STAGE_THRESHOLDS[stage],'bonus entry mismatch '+b.id);
   }
   if(e.type==='meter'){check(e.value===meter+e.added&&e.value<=E.STAGE_THRESHOLDS[4]&&e.added>=0,'meter mismatch '+b.id);meter=e.value;}
   if(e.type==='stageUp'){
    upgraded=true;stage++;
    check(stage===e.stage&&meter>=E.STAGE_THRESHOLDS[stage]&&e.addSpins===E.STAGE_SPINS[stage],'upgrade mismatch '+b.id);
    check(e.removed===(stage<=3?E.REG[stage-1]:null)&&JSON.stringify(e.orbs)===JSON.stringify(E.ORBS[stage]),'upgrade reward mismatch '+b.id);left+=e.addSpins;
   }
   if(e.type==='fsSpin'){left--;check(left===e.left&&left>=0,'spin count mismatch '+b.id);}
   if(e.type==='retrigger')left+=e.add;
   if(e.type==='labStore'){check(kind==='hidden'&&stage<4&&e.total===labMult+e.add,'Lab store mismatch '+b.id);labMult=e.total;}
   if(e.type==='orbs'){
    const add=e.orbs.reduce((a,o)=>a+o[2],0);
    // Hidden Lab at the top stage: the stored multiplier carries over; otherwise a spin uses only its own orbs
    if(e.carry!==undefined){check(kind==='hidden'&&stage===4&&e.carry===labMult&&e.sum===labMult+add,'Hidden Lab multiplier mismatch '+b.id);labMult=e.sum;}
    else check(e.sum===add,'orb sum mismatch '+b.id);
   }
   if(e.type==='fsEnd'){
    check(e.stage===stage&&(capped||left===0),'bonus end mismatch '+b.id);
    const s=kinds[kind]||(kinds[kind]={weight:0n,win:0n,up:0n,stages:[0n,0n,0n,0n,0n]});
    s.weight+=r.weight;s.win+=r.weight*BigInt(e.win);s.stages[e.stage]+=r.weight;if(upgraded)s.up+=r.weight;
    const ex=examples[kind]||(examples[kind]={});if(!upgraded&&!ex.noUpgrade)ex.noUpgrade=b.id;if(upgraded&&!ex.upgrade)ex.upgrade=b.id;if(e.stage===4&&!ex.topStage)ex.topStage=b.id;
   }
  }
  if(!examples.loss&&!b.payoutMultiplier)examples.loss=b.id;
  if(!examples.win&&b.payoutMultiplier>0&&b.payoutMultiplier<2000)examples.win=b.id;
  if(!examples.maxWin&&b.payoutMultiplier===E.WINCAP)examples.maxWin=b.id;
  n++;
 }
 check(n===rows.length,'book and CSV row counts differ');
 const bonuses={};
 for(const [kind,s]of Object.entries(kinds)){
  const meanWinX=Number(s.win*10000n/(s.weight*100n))/10000,upgradePct=pct(s.up,s.weight),endStagePct=s.stages.map(w=>pct(w,s.weight));
  bonuses[kind]={meanWinX,upgradePct,endStagePct};
  if(kind!=='hidden')check(upgradePct<50,'most '+kind+' bonuses upgrade');
  else if(m.name==='mystery')check(endStagePct[4]>=50,'Hidden mostly misses the top stage');
  const expected=build.modes[m.name].bonuses[kind];
  check(!!expected&&Math.abs(expected.meanWinX-meanWinX)<0.001&&Math.abs(expected.upgradePct-upgradePct)<0.001,'bonus report mismatch '+kind);
 }
 if(m.name==='mystery'){
  const shares=[W-Object.values(kinds).reduce((s,k)=>s+k.weight,0n),...['lab','super','hidden'].map(k=>kinds[k].weight)];
  shares.forEach((w,k)=>check(Math.abs(pct(w,W)-E.MYSTERY_ODDS[k]*100)<0.001,'Mystery odds mismatch '+k));
  check(bonuses.hidden.meanWinX>=2.5*bonuses.super.meanWinX,'Hidden must pay well above Super in Mystery');
 }
 result.modes[m.name]={passed:!errors.length,books:n,engineSamples,rtp,hitPct:pct(hitW,W),maxWin:E.WINCAP/100,maxWinOneIn:Number(W/capW),bonuses,examples,errors};
 console.log(m.name.padEnd(8)+' books '+n+'  rtp '+rtp.toFixed(6)+'%  engine samples '+engineSamples+'  '+(errors.length?'FAIL '+errors.join('; '):'ok'));
}
if(!only&&index.modes.length!==Object.keys(E.MODES).length)result.errors.push('not all modes published');
const rtps=Object.values(result.modes).map(m=>m.rtp);
if(Math.max(...rtps)-Math.min(...rtps)>0.5)result.errors.push('RTP spread exceeds 0.5%');
result.passed=!result.errors.length&&Object.values(result.modes).every(m=>m.passed);
fs.writeFileSync(path.join(ROOT,'math/validation.json'),JSON.stringify(result,null,2));
console.log(result.passed?'All checks passed.':'Some checks failed.');
process.exitCode=result.passed?0:1;
})().catch(e=>{console.error(e);process.exitCode=1});
