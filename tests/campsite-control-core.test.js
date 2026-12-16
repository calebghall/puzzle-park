/* node tests/campsite-control-core.test.js [--quick]
   node tests/campsite-control-core.test.js --bands     (measure the score cut-offs for BANDS in the core)
   node tests/campsite-control-core.test.js --print     (print golden hashes; update campsite-control-golden.json only on purpose)
   Checks the Campsite Control core: reproducibility (golden hashes), the rules, the step engine against an exhaustive solver
   (every published puzzle is unique and solvable by logic, every step agrees with the answer), hints from partly filled boards,
   the facts the design rests on (no-three is inert on 6x6, the clues need a given square) and the weekly plan. */
const assert=require('assert'),crypto=require('crypto'),fs=require('fs'),path=require('path');
global.window=global;global.location={search:''};global.document={};
const PZ=(()=>{require('../js/common.js');return window.PZ})();
const core=require('../js/campsite-control-core.js');
const {LEVELS,rng,arrangements,makePuzzle,makeDaily,walk,hintStep,validGrid,WEEK,ck}=core;
const quick=process.argv.includes('--quick');
let n=0;const ok=(c,m)=>{assert(c,m);n++};
const hashP=p=>crypto.createHash('sha1').update(JSON.stringify({s:p.sol,g:p.giv,h:p.H,v:p.V})).digest('hex').slice(0,16);

/* ---- an exhaustive solver, independent of the step engine: count grids (up to limit) that fit givens and clues ---- */
function countSolutions(p,limit,threeOverride){
  const L={n:p.n,q:p.q,three:threeOverride===undefined?p.three:threeOverride},A=arrangements(L),N=p.n,q=p.q;
  const cnt=new Int8Array(N*3),rows=[];let found=0;
  const rowOk=[];
  for(let r=0;r<N;r++){
    const list=[];
    for(let a=0;a<A.n;a++){
      const s=A.syms[a];let good=true;
      for(let c=0;c<N&&good;c++){if(p.giv[r*N+c]>=0&&p.giv[r*N+c]!==s[c])good=false}
      for(let c=0;c<N-1&&good;c++){const k=p.H[r*N+c];if(k&&!ck(s[c],s[c+1],k))good=false}
      if(good)list.push(s);
    }
    rowOk.push(list);
  }
  const rec=r=>{
    if(found>=limit)return;
    if(r===N){found++;return}
    for(const s of rowOk[r]){
      let good=true;
      for(let c=0;c<N&&good;c++){
        if(cnt[c*3+s[c]]>=q)good=false;
        else if(r>0){
          const k=p.V[(r-1)*N+c];
          if(k&&!ck(rows[r-1][c],s[c],k))good=false;
          if(L.three&&r>=2&&rows[r-1][c]===s[c]&&rows[r-2][c]===s[c])good=false;
        }
      }
      if(!good)continue;
      for(let c=0;c<N;c++)cnt[c*3+s[c]]++;
      rows.push(s);rec(r+1);rows.pop();
      for(let c=0;c<N;c++)cnt[c*3+s[c]]--;
    }
  };
  rec(0);
  return found;
}

/* a faster exhaustive solver for 9x9: arc consistency between the lines' arrangements, then branching on the squarest cell.
   Sound and complete (it only prunes arrangements that cannot be part of any solution), and it shares no deduction logic with the step engine. */
function countGAC(p,limit,threeOverride){
  const N=p.n,L={n:N,q:p.q,three:threeOverride===undefined?p.three:threeOverride},A=arrangements(L),full=(1<<N)-1;
  const pp={n:N,H:p.H,V:p.V};
  const pre=Array.from({length:2*N},(_,l)=>core.makePreLine(pp,A,l));
  const cm0=new Uint8Array(N*N).fill(7);
  for(let i=0;i<N*N;i++)if(p.giv[i]>=0)cm0[i]=1<<p.giv[i];
  let found=0;
  const prop=(alive,cm)=>{
    for(let again=true;again;){
      again=false;
      for(let line=0;line<2*N;line++){
        const al=[0,0,0];
        for(let pos=0;pos<N;pos++){const m=cm[core.lineCell(N,line,pos)];for(let s=0;s<3;s++)if(m>>s&1)al[s]|=1<<pos}
        const n0=full&~al[0],n1=full&~al[1],n2=full&~al[2],keep=[],any=[0,0,0],old=alive[line];
        for(let j=0;j<old.length;j++){const a=old[j];if(!((A.m[3*a]&n0)|(A.m[3*a+1]&n1)|(A.m[3*a+2]&n2))){keep.push(a);any[0]|=A.m[3*a];any[1]|=A.m[3*a+1];any[2]|=A.m[3*a+2]}}
        if(!keep.length)return false;
        if(keep.length!==old.length)alive[line]=Int32Array.from(keep);
        for(let pos=0;pos<N;pos++){
          const i=core.lineCell(N,line,pos);let m=0;
          for(let s=0;s<3;s++)if(any[s]>>pos&1)m|=1<<s;
          const nm=cm[i]&m;if(!nm)return false;if(nm!==cm[i]){cm[i]=nm;again=true}
        }
      }
    }
    return true;
  };
  const rec=(alive,cm)=>{
    if(found>=limit||!prop(alive,cm))return;
    let bi=-1,bc=9;
    for(let i=0;i<N*N;i++){const c=(cm[i]&1)+(cm[i]>>1&1)+(cm[i]>>2&1);if(c>1&&c<bc){bc=c;bi=i}}
    if(bi<0){found++;return}
    for(let s=0;s<3;s++)if(cm[bi]>>s&1){const c2=Uint8Array.from(cm);c2[bi]=1<<s;rec(alive.slice(),c2);if(found>=limit)return}
  };
  rec(pre.slice(),cm0);
  return found;
}
/* the helpers copied into the core must match common.js */
{const a=core.rng(12345),b=PZ.rng(12345);for(let i=0;i<50;i++)ok(a()===b(),'rng drifted from common.js')}

/* ---- the design facts ---- */
{
  /* 6x6: no legal line contains a triple, so the no-three rule can never fire (the quota already forbids it) */
  const A6=arrangements({n:6,q:2,three:false}),A6t=arrangements({n:6,q:2,three:true});
  ok(A6.n===90&&A6t.n===90,'6x6 has 90 lines whether or not no-three is applied');
  /* 9x9: the rule removes lines */
  const A9=arrangements({n:9,q:3,three:false}),A9t=arrangements({n:9,q:3,three:true});
  ok(A9.n===1680&&A9t.n===1314,'9x9 lines: 1680 by quota, 1314 once three in a row is barred');
  /* the handoff's verified 6x6 seed: unique, solved by the engine; clues without givens come in threes (cyclic symmetry) */
  const SOL=['GGWFWF','GWFGFW','WFWGFG','WFGWGF','FWGFWG','FGFWGW'],mp={F:0,G:1,W:2};
  const sol=SOL.flatMap(r=>[...r].map(c=>mp[c])),N=6,H=new Array(36).fill(0),V=new Array(36).fill(0),giv=new Array(36).fill(-1);
  const h=(r,c,k)=>H[r*N+c]=k,v=(r,c,k)=>V[r*N+c]=k;
  /* seed clues: "=" 1; arrows ">" "<" "v" "^" become 2 (first beats second) or 3 (second beats first) */
  h(0,0,1);h(0,1,2);h(2,0,2);h(3,3,3);v(0,0,1);v(0,4,2);v(1,3,1);v(2,1,1);v(2,2,3);v(3,5,2);v(4,3,3);
  [[0,3],[2,0],[4,5],[5,4]].forEach(([r,c])=>giv[r*N+c]=sol[r*N+c]);
  const p={lv:0,n:6,q:2,three:false,ncap:12,sol,giv,H,V};
  ok(validGrid({...p,giv:giv},sol),'handoff seed solution is valid');
  ok(countSolutions(p,5)===1,'handoff seed has exactly one solution');
  ok(countSolutions(p,5,true)===1,'... and the same with no-three applied');
  ok(countGAC(p,5)===1&&countGAC({...p,giv:new Array(36).fill(-1)},200)===countSolutions({...p,giv:new Array(36).fill(-1)},200),'the two exhaustive solvers agree on the seed');
  const free={...p,giv:new Array(36).fill(-1)};
  ok(countSolutions(free,200)%3===0&&countSolutions(free,200)>=3,'without givens the clues leave a multiple of three solutions');
}

/* ---- golden puzzles: (level, want, seed) ---- */
const CASES=[[0,null,101],[0,0,202],[0,1,303],[0,2,404],[1,null,505],[1,0,606],[1,1,707],[1,2,808]];
const goldPath=path.join(__dirname,'campsite-control-golden.json');
if(process.argv.includes('--print')){
  const G={};for(const [li,w,s] of CASES)G[`${li}-${w}-${s}`]=hashP(makePuzzle(LEVELS[li],rng(s),w));
  console.log(JSON.stringify(G,null,1));process.exit();
}
if(process.argv.includes('--bands')){
  const per=quick?60:200,out=[];
  for(const L of LEVELS){
    const sc=[];for(let s=1;s<=per;s++)sc.push(makePuzzle(L,rng(s*7919),null).score);
    sc.sort((a,b)=>a-b);const q=f=>sc[Math.floor(f*(sc.length-1))];
    console.log(L.name,'min',sc[0],'p33',q(1/3),'p66',q(2/3),'max',sc[sc.length-1]);out.push([q(1/3),q(2/3)]);
  }
  console.log('BANDS=',JSON.stringify(out));process.exit();
}
const EXPECT=JSON.parse(fs.readFileSync(goldPath,'utf8'));
for(const [li,w,s] of CASES)ok(hashP(makePuzzle(LEVELS[li],rng(s),w))===EXPECT[`${li}-${w}-${s}`],`golden ${li}-${w}-${s}`);

/* ---- every generated puzzle ---- */
let threeNeeded=0,threeTotal=0;const stat={};
for(const L of LEVELS){
  const li=LEVELS.indexOf(L),count=quick?(li?6:20):(li?30:80);
  for(let s=1;s<=count;s++){
    const want=[null,0,1,2][s%4],p=makePuzzle(L,rng(s*104729),want);
    ok(validGrid({...p,giv:p.sol.slice()},p.sol),'solution obeys every rule and clue');
    ok(p.giv.some(x=>x>=0),'at least one given');
    ok(p.done,'engine fills the grid');
    /* every engine step agrees with the answer */
    const w=walk(p);ok(w.done&&w.steps.every(st=>st.v===p.sol[st.i]),'every step is right');
    ok(w.steps.every(st=>st.kind!=='line'||st.N<=L.ncap),'line steps respect the cap');
    /* exhaustive solver agrees the puzzle is unique */
    ok(countGAC(p,2)===1,`unique ${L.name} ${s}`);
    if(want!=null&&want>=0)ok(p.diff<=want,`rating ${p.diff} at most the request ${want}`);
    /* stats: is no-three needed for uniqueness? */
    if(p.three){threeTotal++;if(countGAC(p,2,false)>1)threeNeeded++}
    (stat[L.name]=stat[L.name]||[]).push(p.diff);
    /* hints: the walk from the givens, replayed as hints from fresh boards, never gets stuck and never contradicts the answer */
    let vals=p.giv.slice(),guard=0;
    while(vals.includes(-1)&&guard++<200){
      const h=hintStep(p,vals);
      ok(h&&h.v===p.sol[h.i]&&vals[h.i]<0,'hint is a right placement');
      ok(h.msg&&h.msg.length>10&&h.reason.every(c=>c>=0&&c<p.n*p.n&&c!==h.i),'hint text and reason cells');
      ok(!/undefined|NaN|null/.test(h.msg)&&h.msg.toLowerCase().includes(core.at(p,h.i)),'hint text names the square and has no stray values');
      if(h.kind==='line'){const bars=h.msg.includes('  |  ')?h.msg.split('  |  ').length:1;ok(h.N>4||h.N===1||bars===h.N,'a line hint lists every way when it lists any');ok(/still needs/.test(h.msg)&&/in every one|one way/.test(h.msg),'a line hint says what is needed and why the square follows')}
      if(h.kind==='hidden')ok(/still needs/.test(h.msg)&&/That leaves/.test(h.msg),'a hidden hint says what is left');
      /* the words for why an icon cannot go somewhere agree with the engine's own test on this board */
      {const cn=core.counts(p,vals);for(let i=0;i<vals.length;i+=3){if(vals[i]>=0)continue;for(let sy=0;sy<3;sy++)ok(!!core.whyNot(p,Int8Array.from(vals),i,sy,cn.rc,cn.cc)===!!core.blocked(p,Int8Array.from(vals),i,sy,cn.rc,cn.cc,false),'whyNot agrees with blocked')}}
      vals[h.i]=h.v;
    }
    ok(!vals.includes(-1)&&validGrid(p,vals),'hint walk solves the puzzle');
    /* hints from boards a player might reach: random right squares filled in any order */
    const r=rng(s*31+7);
    for(let t=0;t<(quick?2:4);t++){
      const v2=p.giv.slice();
      for(let i=0;i<v2.length;i++)if(v2[i]<0&&r()<0.35)v2[i]=p.sol[i];
      if(!v2.includes(-1))continue;
      const h=hintStep(p,v2);ok(h&&h.v===p.sol[h.i],'a hint exists from any partly filled board with right squares');
    }
  }
}
console.log('difficulty mix per level (0 Stroll, 1 Walk, 2 Jog):',JSON.stringify(Object.fromEntries(Object.entries(stat).map(([k,a])=>[k,[0,1,2].map(d=>a.filter(x=>x===d).length)]))));
console.log(`Campground puzzles that need the no-three rule for uniqueness: ${threeNeeded} of ${threeTotal}`);

/* ---- determinism ---- */
for(const L of LEVELS){const a=makePuzzle(L,rng(4242),1),b=makePuzzle(L,rng(4242),1);ok(hashP(a)===hashP(b)&&a.diff===b.diff,'same stream, same puzzle')}

/* ---- puzzle codes round trip through the shared code helpers ---- */
{
  const code=PZ.makeCode('campsite-control',1,2,123456),c=PZ.readCode(code);
  ok(c&&c.key==='campsite-control'&&c.lv===1&&c.d===2&&c.seed===123456,'code round trip '+code);
}

/* ---- the weekly plan: each day names a level and a rating, and a daily comes out at it ---- */
{
  ok(WEEK.length===7&&WEEK.every(d=>d.lv>=0&&d.lv<LEVELS.length&&d.want>=0&&d.want<=2),'plan shape');
  const days=quick?[20261214,20261217]:[20261213,20261214,20261215,20261216,20261217,20261218,20261219];
  for(const day of days){
    const rec=core.recipeForDay(day),L=LEVELS[core.levelForDay(day)];
    ok(L===LEVELS[rec.lv],'level for day');
    const p=makeDaily(L,rng(day*13+7),rec.want);
    ok(p.diff===rec.want,`daily ${day} rates ${p.diff}, plan says ${rec.want}`);
    ok(countGAC(p,2)===1,'daily is unique');
  }
  ok(!(WEEK[4].want===2||WEEK[6].want===2),'Thursday and Saturday are never Jog');
}
console.log(`campsite-control-core: ${n} checks passed`);
