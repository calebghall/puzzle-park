/* node tests/squirrel-core.test.js
   Checks the Squirrel Tricks core: reproducibility (golden hashes), the card rules replay, the step engine against the
   exhaustive solver (every deduction valid, every published puzzle solvable by logic and unique), saved-daily packing and
   the weekly ramp. Update GOLDEN only on purpose: changing the generator changes every code and daily. */
const assert=require('assert'),crypto=require('crypto');
global.window=global;global.location={search:''};global.document={};
const PZ=(()=>{require('../js/common.js');return window.PZ})();
const core=require('../js/squirrel-core.js');
const {LEVELS,rng,deckOf,dealPlay,validGame,squirrelMake,mkState,nextMove,applyMove,solveSquirrelTricks,pack,unpack,buildDaily,WEEK}=core;
const hashP=p=>crypto.createHash('sha1').update(JSON.stringify({sol:p.sol,s:[...p.clues.starters],w:p.clues.rowWinners,r:p.clues.rowWinRank,u:p.clues.rowWinSuit,cs:p.clues.colSuits,ct:p.clues.colTricks})).digest('hex').slice(0,12);
const quick=process.argv.includes('--quick');
let n=0;const ok=(c,m)=>{assert(c,m);n++};

/* the helpers copied into the core must match common.js */
{const a=core.rng(12345),b=PZ.rng(12345);for(let i=0;i<50;i++)ok(a()===b(),'rng drifted from common.js')}

/* golden puzzles: (level, want, seed) */
const GOLDEN={};
const CASES=[[0,0,101],[0,1,202],[0,2,303],[1,0,404],[1,1,505],[1,2,606],[2,1,707],[2,2,808]];
if(process.argv.includes('--print')){for(const [li,w,s] of CASES)GOLDEN[`${li}-${w}-${s}`]=hashP(squirrelMake(LEVELS[li],rng(s),w,0));console.log(JSON.stringify(GOLDEN,null,1));process.exit()}
const EXPECT=require('./squirrel-golden.json');
for(const [li,w,s] of CASES)ok(hashP(squirrelMake(LEVELS[li],rng(s),w,0))===EXPECT[`${li}-${w}-${s}`],`golden ${li}-${w}-${s}`);

/* every generated puzzle: legal game, walk fills the grid, exhaustive solver agrees it is unique */
for(const L of LEVELS){
  const count=quick?4:L.n===4?20:8;
  for(let s=1;s<=count;s++){
    const P=squirrelMake(L,rng(s*104729),null,s%6*2);
    ok(P&&validGame(P.D,P.sol),'game replay');
    ok(core.walk(P).stuck===null,'walk must fill the grid');
    ok(P.tiers[4]===undefined||!P.tiers[4],'no reveal tier');
    const r=solveSquirrelTricks(P.D,P.clues,2,5e6);
    ok(!r.aborted&&r.sols.length===1&&r.sols[0].every((row,i)=>row.every((v,c)=>v===P.sol[i][c])),`unique ${L.name} ${s}`);
    const back=unpack(JSON.parse(JSON.stringify(pack(P,LEVELS.indexOf(L)))),LEVELS.indexOf(L));
    ok(back&&hashP(back)===hashP(P)&&back.diff===P.diff,'pack/unpack');
  }
}

/* soundness: on random clue subsets (not only generated ones) no deduction may contradict the real solution */
function stress(L,seed){
  const r=rng(seed),D=deckOf(L.n,L.doe),{sol,winners}=dealPlay(D,r),k=L.n;
  const cnt=[...Array(k)].map((_,c)=>{const a=[0,0,0,0];for(let t=0;t<k;t++){const s=core.suitOf(D,sol[t][c]);if(s>=0)a[s]++}return a});
  const trk=[...Array(k)].map((_,c)=>winners.filter(x=>x===c).length);
  const cl={starters:new Map(),rowWinners:winners.map(w=>r()<.6?w:null),rowWinRank:Array(k).fill(null),rowWinSuit:Array(k).fill(null),colSuits:cnt.map(a=>a.map(v=>r()<.6?v:null)),colTricks:trk.map(v=>r()<.5?v:null)};
  for(let t=0;t<k;t++)if(cl.rowWinners[t]==null){const wc=sol[t][winners[t]],q=r();if(q<.3&&core.rankOf(D,wc)<99)cl.rowWinRank[t]=core.rankOf(D,wc);else if(q<.6)cl.rowWinSuit[t]=core.suitOf(D,wc)}
  for(let i=Math.floor(r()*k*k*.7);i>0;i--){const idx=Math.floor(r()*k*k);cl.starters.set(idx,sol[Math.floor(idx/k)][idx%k])}
  const st=mkState({D,n:k,L,sol,winners,clues:cl});
  for(let g=0;g<100;g++){
    const m=nextMove(st);if(!m)break;
    ok(m.tier!==5,'rules broke on a true puzzle');if(m.tier===4)break;
    ok(m.id===sol[Math.floor(m.i/k)][m.i%k],'placed a wrong card');
    for(const [ei,eid] of m.elims||[])ok(sol[Math.floor(ei/k)][ei%k]!==eid,'eliminated the true card');
    applyMove(st,m);
  }
}
for(let s=1;s<=(quick?200:1500);s++)for(const L of LEVELS)stress(L,s*131+L.n+(L.doe?7:0));

/* weekly plan: hard and easy days take turns, so no two Jog days (top score ranges) are neighbours, Sunday and Monday included; every daily lands
   inside its range and the saved form matches the build */
{const jog=core.WEEK.map(r=>r.range[0]>=15);
 for(let d=0;d<7;d++)ok(!(jog[d]&&jog[(d+1)%7]),'two Jog days in a row');}
for(const start of [20270103,20270110]){
  for(let d=0;d<7;d++){
    const day=start+d,rec=core.recipeForDay(day),P=buildDaily(day,day*13+9),[lo,hi]=rec.range;
    ok(core.levelForDay(day)===rec.lv&&P.lv===rec.lv,'level for day');
    ok(P.score>=lo&&P.score<=hi,`daily ${day} score ${P.score} outside ${lo}-${hi}`);
    ok(hashP(unpack(pack(P,rec.lv),rec.lv))===hashP(P),'daily pack');
  }
}
/* damaged saves are refused */
{const P=squirrelMake(LEVELS[1],rng(5),null,0),d=pack(P,1);
 ok(unpack({...d,sol:d.sol.slice(1)},1)===null,'short sol');
 const bad=JSON.parse(JSON.stringify(d));{const c=bad.cs.findIndex(a=>a.some(v=>v!=null)),t=bad.cs[c].findIndex(v=>v!=null);bad.cs[c][t]+=1}ok(unpack(bad,1)===null,'wrong count');
 const b2=JSON.parse(JSON.stringify(d));b2.sol=b2.sol[1]+b2.sol[0]+b2.sol.slice(2);ok(unpack(b2,1)===null||hashP(unpack(b2,1))!==hashP(P),'swapped cards')}
console.log('squirrel-core ok:',n,'checks');
