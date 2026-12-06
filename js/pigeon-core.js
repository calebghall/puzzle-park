/* Pigeon Plotter core: puzzle generator, logical hints, difficulty rating and the weekly level plan.
   Pure computation with no DOM, so it loads in a page (<script>), a Worker (importScripts) or Node (require).
   The generator and hint code below is the puzzle definition: editing any of it changes today's daily, and
   VER (a hash of this code) changes with it, so saved dailies built by older code are rebuilt, never reused. */
(function(root){
'use strict';
/* the few helpers from common.js that the generator uses. They must stay identical to PZ.rng / shuffle / pick / nb. */
const rng=seed=>{let s=Math.abs(Math.floor(seed))%2147483647;if(s<=0)s+=2147483646;return()=>(s=s*16807%2147483647)/2147483647};
const shuffle=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=(a,r)=>a[Math.floor(r()*a.length)];
const nb=(n,i,m)=>{const y=Math.floor(i/n),x=i%n,o=[],h=m||n;if(y>0)o.push(i-n);if(y<h-1)o.push(i+n);if(x>0)o.push(i-1);if(x<n-1)o.push(i+1);return o};
const PZ={rng,shuffle,pick,nb};
/*GEN*/
const boxReg=(n,bh,bw)=>[...Array(n*n).keys()].map(i=>Math.floor(Math.floor(i/n)/bh)*(n/bw)+Math.floor((i%n)/bw));
function connectedReg(n,reg,g){const cells=[];for(let i=0;i<n*n;i++)if(reg[i]===g)cells.push(i);if(!cells.length)return false;
  const seen=new Set([cells[0]]),q=[cells[0]];while(q.length){const i=q.pop();for(const j of PZ.nb(n,i))if(reg[j]===g&&!seen.has(j)){seen.add(j);q.push(j)}}return seen.size===cells.length}
/* jigsaw pieces: start from boxes and swap border squares between neighbouring pieces, keeping each piece in one piece */
function jigsaw(n,bh,bw,r){
  const reg=boxReg(n,bh,bw);let ok=0;
  for(let s=0;s<20000&&ok<n*25;s++){
    const a=Math.floor(r()*n*n),A=reg[a],nbB=PZ.nb(n,a).filter(j=>reg[j]!==A);if(!nbB.length)continue;
    const B=reg[PZ.pick(nbB,r)],bs=[];for(let j=0;j<n*n;j++)if(reg[j]===B&&j!==a&&PZ.nb(n,j).some(k=>reg[k]===A&&k!==a))bs.push(j);if(!bs.length)continue;
    const b=PZ.pick(bs,r);reg[a]=B;reg[b]=A;
    if(connectedReg(n,reg,A)&&connectedReg(n,reg,B))ok++;else{reg[a]=A;reg[b]=B}
  }
  return reg;
}
function buildGrid(n,reg,diag,win,mid){
  const units=[];
  for(let y=0;y<n;y++)units.push([...Array(n)].map((_,x)=>y*n+x));
  for(let x=0;x<n;x++)units.push([...Array(n)].map((_,y)=>y*n+x));
  const byReg={};reg.forEach((g,i)=>(byReg[g]=byReg[g]||[]).push(i));Object.values(byReg).forEach(u=>units.push(u));
  const extra=new Set();
  if(diag){const d1=[...Array(n)].map((_,k)=>k*n+k),d2=[...Array(n)].map((_,k)=>k*n+n-1-k);units.push(d1,d2)}
  if(win){for(const wy of [1,5])for(const wx of [1,5]){const u=[];for(let y=wy;y<wy+3;y++)for(let x=wx;x<wx+3;x++){u.push(y*n+x);extra.add(y*n+x)}units.push(u)}}
  /* the middle square of each 3×3 box: together they form one more group */
  if(mid){const u=[];for(const y of [1,4,7])for(const x of [1,4,7]){u.push(y*n+x);extra.add(y*n+x)}units.push(u)}
  const near=[...Array(n*n).keys()].map(i=>{const y=Math.floor(i/n),x=i%n,o=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const yy=y+dy,xx=x+dx;if(yy>=0&&xx>=0&&yy<n&&xx<n)o.push(yy*n+xx)}return o});
  /* for each square: the units it sits in and how many of their squares come after it */
  const CU=[...Array(n*n)].map(()=>[]);units.forEach((u,q)=>u.forEach(i=>CU[i].push([q,u.filter(j=>j>i).length])));
  return {n,reg,units,near,CU,diag,mid,shaded:extra};
}
/* the per-square group lists of a grid as plain integer arrays, made once per grid */
const FLAT=new WeakMap();
function flatGrid(G){let f=FLAT.get(G);if(f)return f;
  f={us:G.CU.map(l=>l.map(x=>x[0])),af:G.CU.map(l=>l.map(x=>x[1]))};FLAT.set(G,f);return f}
/* Backtracking search, squares in order, trying the preferred value first. The search order and node count are what decide
   which clues the generator keeps, so they must not change: only the cost of each node is kept low (running counts per
   group and per number instead of recounting, and no allocation per node). */
function solveC(G,k,clue,lim,cap,pref){
  const {n,units,near}=G,{us,af}=flatGrid(G),N=n*n,v=new Int8Array(N).fill(-1),cnt=new Int8Array(units.length),sols=[];let nodes=0;
  /* for each number: its value, how many pigeons sit around it, how many of its neighbours are still undecided */
  const isClue=new Uint8Array(N),want=new Int8Array(N),on=new Int8Array(N),und=new Int8Array(N),cn=[];
  clue.forEach((w,c)=>{isClue[c]=1;want[c]=w;und[c]=near[c].length});
  for(let i=0;i<N;i++)cn.push(near[i].filter(c=>isClue[c]));
  const go=i=>{
    if(++nodes>cap)return true;
    if(i===N){sols.push(Array.from(v));return sols.length>=lim}
    const ci=isClue[i],pf=!ci&&pref&&pref[i],ui=us[i],ai=af[i],m=ui.length,nb=cn[i],nm=nb.length;
    for(let t=0;t<(ci?1:2);t++){
      const o=ci?0:pf?1-t:t;
      let ok=true;for(let q=0;q<m;q++){const u=ui[q];if(o&&cnt[u]>=k){ok=false;break}if(cnt[u]+o+ai[q]<k){ok=false;break}}
      if(!ok)continue;
      v[i]=o;if(o)for(let q=0;q<m;q++)cnt[ui[q]]++;
      let fine=true;for(let q=0;q<nm;q++){const c=nb[q];on[c]+=o;und[c]--;if(on[c]>want[c]||on[c]+und[c]<want[c])fine=false}
      if(fine&&go(i+1))return true;
      for(let q=0;q<nm;q++){const c=nb[q];on[c]-=o;und[c]++}
      v[i]=-1;if(o)for(let q=0;q<m;q++)cnt[ui[q]]--;
    }
    return false;
  };
  go(0);return {sols,aborted:nodes>cap};
}
function makePigeonPlotter(L,r){
  const {n,bh,bw,k}=L,N=n*n;
  for(let t=0;t<80;t++){
    const reg=L.pieces?jigsaw(n,bh,bw,r):boxReg(n,bh,bw),G=buildGrid(n,reg,L.diag,L.shaded,L.mid);
    const pref=[...Array(N)].map(()=>r()<k/n*1.6);
    const base=solveC(G,k,new Map(),1,250000,pref).sols[0];if(!base)continue;
    const cnt=i=>G.near[i].filter(j=>base[j]).length;
    /* clues only go on empty squares that touch at least one pigeon, so no clue is ever 0 */
    const pool=base.map((v,i)=>!v&&cnt(i)>0?i:-1).filter(i=>i>=0),clue=new Map();
    PZ.shuffle(pool.slice(),r).slice(0,Math.round(N/9)).forEach(i=>clue.set(i,cnt(i)));
    let ok=false;
    for(let it=0;it<N;it++){
      const {sols,aborted}=solveC(G,k,clue,2,300000);
      if(aborted){const f=pool.filter(i=>!clue.has(i));if(!f.length)break;const c=PZ.pick(f,r);clue.set(c,cnt(c));continue}
      if(sols.length===1){ok=true;break}
      const alt=sols.find(s=>s.some((v,i)=>v!==base[i]));
      /* best: a clue where the rival plants a pigeon; otherwise one whose count the rival changes */
      let diff=pool.filter(i=>!clue.has(i)&&alt[i]===1);
      if(!diff.length)diff=pool.filter(i=>!clue.has(i)&&G.near[i].filter(j=>alt[j]===1).length!==cnt(i));
      if(!diff.length)break;
      const c=PZ.pick(diff,r);clue.set(c,cnt(c));
    }
    if(!ok)continue;
    const removed=[];
    for(const i of PZ.shuffle([...clue.keys()],r)){const v=clue.get(i);clue.delete(i);const s=solveC(G,k,clue,2,150000);if(s.aborted||s.sols.length!==1)clue.set(i,v);else removed.push([i,v])}
    /* easier days give some clues back */
    removed.slice(0,L.extra||0).forEach(([i,v])=>clue.set(i,v));
    /* spare clues, easiest to give back first: the ones pruning took out, then other squares next to pigeons */
    const used=new Set([...clue.keys(),...removed.map(([i])=>i)]);
    const spare=[...removed.slice(L.extra||0),...PZ.shuffle(pool.filter(i=>!used.has(i)),r).map(i=>[i,cnt(i)])];
    return {...G,k,sol:base,clue,spare};
  }
  return null;
}
/*ENDGEN*/
/*HINT*/
/* Logical hints. Every step is reasoned from the board as it stands, never from the answer.
   st: 0 open, 1 pigeon, 2 dot. pigeonStep returns {tier,msg,reason,target,set:[[square,value]]} or null when solved. */
/* Squares are tracked as bit sets (three 32-bit words, up to 96 squares) so the counting rules below cost a few integer operations
   instead of array scans. Every result is the same as counting the squares one by one. */
const pop=x=>{x-=(x>>>1)&0x55555555;x=(x&0x33333333)+((x>>>2)&0x33333333);return Math.imul((x+(x>>>4))&0x0F0F0F0F,0x01010101)>>>24};
const bitsOf=cells=>{const b=[0,0,0];for(const i of cells)b[i>>5]|=1<<(i&31);return b};
/* the board as masks: words 0-2 hold the open squares, words 3-5 the pigeons */
const maskOf=(s,N)=>{const M=new Int32Array(6);for(let i=0;i<N;i++){const v=s[i];if(v===0)M[i>>5]|=1<<(i&31);else if(v===1)M[3+(i>>5)]|=1<<(i&31)}return M};
const setMark=(M,i,v)=>{M[i>>5]&=~(1<<(i&31));if(v===1)M[3+(i>>5)]|=1<<(i&31)};
const openOf=(c,M)=>c.cells.filter(i=>M[i>>5]>>>(i&31)&1);
const rule=r=>{const b=bitsOf(r.cells);r.b0=b[0];r.b1=b[1];r.b2=b[2];return r};
/* the counts that never change for one puzzle (its groups and numbers) are made once and kept */
const RULES=new WeakMap();
function baseRules(P){
  const {n,k,units,near,clue}=P,hit=RULES.get(P);if(hit&&hit.size===clue.size)return hit.K;
  const rc=i=>`row ${Math.floor(i/n)+1}, column ${i%n+1}`;
  const uname=q=>q<n?`row ${q+1}`:q<2*n?`column ${q-n+1}`:q<3*n?'the outlined region':P.diag&&q<3*n+2?(q===3*n?'the diagonal from top left':'the diagonal from top right'):P.mid?'the group of shaded centre squares':'the shaded window';
  /* every rule is a count: these squares must hold exactly `want` pigeons */
  const K=[];
  units.forEach((u,q)=>K.push(rule({cells:u.filter(i=>!clue.has(i)),want:k,name:uname(q),show:u,unit:1,q})));
  clue.forEach((w,c)=>K.push(rule({cells:near[c].filter(j=>!clue.has(j)),want:w,name:`the ${w} at ${rc(c)}`,show:[c,...near[c]],clue:c})));
  RULES.set(P,{size:clue.size,K});return K;
}
function pigeonStep(P,st,smart){
  const {n,k,units,near,clue}=P,N=n*n;
  const rc=i=>`row ${Math.floor(i/n)+1}, column ${i%n+1}`,pl=(x,w)=>`${x} ${w}${x===1?'':'s'}`,cap=t=>t[0].toUpperCase()+t.slice(1);
  const K=baseRules(P).slice();
  /* hints only: a clue's open squares inside one unit fix the count for the rest of that unit */
  if(smart){const UN=K.filter(u=>u.unit===1);K.filter(c=>c.clue!==undefined).forEach(c=>{const o=c.cells.filter(i=>st[i]===0),r=c.want-c.cells.filter(i=>st[i]===1).length;if(!o.length||r<1)return;
    const ob=bitsOf(o);
    UN.forEach(u=>{if((ob[0]&~u.b0)|(ob[1]&~u.b1)|(ob[2]&~u.b2))return;const cells=u.cells.filter(i=>!(ob[i>>5]>>>(i&31)&1));if(!cells.some(i=>st[i]===0))return;
      K.push(rule({cells,want:u.want-r,name:`${u.name} outside ${c.name}`,show:[...c.show,...cells],unit:2}))})})}
  /* how many pigeons a count still needs and how many squares it has open, from the board masks */
  const have=(c,M)=>pop(c.b0&M[3])+pop(c.b1&M[4])+pop(c.b2&M[5]),free=(c,M)=>pop(c.b0&M[0])+pop(c.b1&M[1])+pop(c.b2&M[2]);
  const stat=(c,s)=>{let have=0;const open=[];for(const i of c.cells){if(s[i]===1)have++;else if(s[i]===0)open.push(i)}return {have,open,r:c.want-have}};
  const brokenM=M=>K.find(c=>{const r=c.want-have(c,M);return r<0||free(c,M)<r});
  const broken=s=>brokenM(maskOf(s,N));
  /* tier 1: one count on its own */
  const singleM=(M,only)=>{
    for(const pass of [0,1,2,3]){if(only&&only!==pass+1&&only!=='all')continue;
      for(const c of K){if((pass<2)!==!!c.unit)continue;const no=free(c,M);if(!no)continue;const r=c.want-have(c,M);
        if(r===0&&(pass===0||pass===2))return {c,v:2,cells:openOf(c,M),msg:c.unit?`${cap(c.name)} already has its ${pl(c.want,'pigeon')}, so its other squares are empty.`:`${cap(c.name)} already has ${pl(c.want,'pigeon')} around it, so its other neighbours are empty.`};
        if(r>0&&r===no&&(pass===1||pass===3))return {c,v:1,cells:openOf(c,M),msg:c.unit?`${cap(c.name)} still needs ${pl(r,'pigeon')} and has exactly ${pl(r,'open square')} left.`:`${cap(c.name)} still needs ${pl(r,'pigeon')} and has exactly ${pl(r,'open neighbour')}.`};
      }}
    return null};
  const single=(s,only)=>singleM(maskOf(s,N),only);
  /* tier 2: two counts that share squares */
  const pairM=M=>{
    const T=[];for(const c of K){const f=free(c,M);if(f)T.push({c,r:c.want-have(c,M),n:f,b0:c.b0&M[0],b1:c.b1&M[1],b2:c.b2&M[2]})}
    for(const a of T)for(const b of T){if(a===b||!((a.b0&b.b0)|(a.b1&b.b1)|(a.b2&b.b2)))continue;
      const Il=pop(a.b0&b.b0)+pop(a.b1&b.b1)+pop(a.b2&b.b2);if(!Il)continue;
      const Ao=a.n-Il,nBo=b.n-Il;if(!nBo)continue;
      const lo=Math.max(0,a.r-Ao),hi=Math.min(a.r,Il);
      /* the squares only b has open */
      const Bo=()=>b.c.cells.filter(i=>M[i>>5]>>>(i&31)&1&&!(a['b'+(i>>5)]>>>(i&31)&1));
      if(lo>0&&lo>=b.r)return {a:a.c,b:b.c,v:2,cells:Bo(),msg:Ao===0
        ?`All ${pl(a.r,'pigeon')} still needed by ${a.c.name} must sit in squares it shares with ${b.c.name}, which only needs ${b.r} more, so the rest of ${b.c.name} is empty.`
        :`${cap(a.c.name)} needs ${a.r} more but has only ${pl(Ao,'open square')} outside ${b.c.name}, so ${b.c.name} gets at least ${lo} from the shared squares; that is all it needs, so its other squares are empty.`};
      if(b.r-hi===nBo&&b.r>0)return {a:a.c,b:b.c,v:1,cells:Bo(),msg:hi===Il
        ?`${cap(b.c.name)} needs ${b.r} more, but it shares only ${pl(Il,'open square')} with ${a.c.name}, so ${nBo===1?'its one other open square must hold a pigeon':`its other ${nBo} open squares must all hold pigeons`}.`
        :`${cap(b.c.name)} needs ${b.r} more, but ${a.c.name} needs only ${a.r}, so at most ${hi} can come from their shared squares; ${nBo===1?'its one other open square must hold a pigeon':`its other ${nBo} open squares must all hold pigeons`}.`};
    }
    return null};
  const pair=s=>pairM(maskOf(s,N));
  const clashM=M=>{const T=[];for(const c of K){const f=free(c,M);if(f)T.push({c,r:c.want-have(c,M),n:f,b0:c.b0&M[0],b1:c.b1&M[1],b2:c.b2&M[2]})}
    for(const a of T)for(const b of T){if(a===b||a.r<=b.r||!((a.b0&b.b0)|(a.b1&b.b1)|(a.b2&b.b2)))continue;const I=pop(a.b0&b.b0)+pop(a.b1&b.b1)+pop(a.b2&b.b2);if(a.r-(a.n-I)>b.r)return b.c}};
  const clash=s=>clashM(maskOf(s,N));
  /* groups: 2 or 3 separate units whose open squares all lie inside the same number of other separate units */
  const group=s=>{const M=maskOf(s,N),U=[];for(const c of K)if(c.unit===1){const f=free(c,M),r=c.want-have(c,M);if(f&&r>0)U.push({c,r,n:f,b0:c.b0&M[0],b1:c.b1&M[1],b2:c.b2&M[2],open:null})}
    const opened=t=>t.open||(t.open=t.c.cells.filter(i=>s[i]===0));
    for(const size of [2,3]){const sets=[];
      /* every choice of `size` units whose open squares do not overlap; only the three bit words and the totals are kept */
      const stk=[],pick=(from,b0,b1,b2,cnt,r)=>{if(stk.length===size){sets.push({got:stk.slice(),b0,b1,b2,n:cnt,r});return}
        for(let q=from;q<U.length;q++){const u=U[q];if((u.b0&b0)|(u.b1&b1)|(u.b2&b2))continue;stk.push(u);pick(q+1,b0|u.b0,b1|u.b1,b2|u.b2,cnt+u.n,r+u.r);stk.pop()}};
      pick(0,0,0,0,0,0);
      const cellsOf=x=>new Set(x.got.flatMap(opened));
      /* a pair (a, b) works when a lies inside b, b has more squares, and b needs either the same number of pigeons (b.r = a.r)
         or one more per extra square (b.r - b.n = a.r - a.n). Index the sets by those two numbers, in their original order,
         so each a only meets the sets that can work; the first match in the original a-then-b order is still the one returned. */
      const same=new Map(),extra=new Map();
      sets.forEach((x,j)=>{(same.get(x.r)||same.set(x.r,[]).get(x.r)).push(j);(extra.get(x.r-x.n)||extra.set(x.r-x.n,[]).get(x.r-x.n)).push(j)});
      const inside=(a,b)=>!((a.b0&~b.b0)|(a.b1&~b.b1)|(a.b2&~b.b2))&&b.n>a.n;
      const firstIn=(list,a)=>{if(list)for(const j of list)if(inside(a,sets[j]))return j;return -1};
      for(const a of sets){
        const j1=firstIn(same.get(a.r),a),j2=firstIn(extra.get(a.r-a.n),a),j=j1<0?j2:j2<0?j1:Math.min(j1,j2);
        if(j<0)continue;const b=sets[j];
        const nRest=b.n-a.n,d=b.r-a.r;if(!nRest||(d!==0&&d!==nRest))continue;
        const aCells=cellsOf(a),rest=[...cellsOf(b)].filter(i=>!aCells.has(i));
        const and=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' and '+l.at(-1);
        const names=x=>{const rows=[],cols=[],oth=[];let reg=0;x.got.forEach(t=>{const q=t.c.q;if(q<n)rows.push(q+1);else if(q<2*n)cols.push(q-n+1);else if(q<3*n)reg++;else oth.push(t.c.name)});
          const o=[];if(rows.length)o.push(`row${rows.length>1?'s':''} ${and(rows.sort((a,b)=>a-b))}`);if(cols.length)o.push(`column${cols.length>1?'s':''} ${and(cols.sort((a,b)=>a-b))}`);
          if(reg)o.push(`${reg===1?'one outlined region':reg+' outlined regions'}`);const win=oth.filter(t=>t==='the shaded window').length;if(win>1)o.push(win+' shaded windows');return and(o.concat(win>1?oth.filter(t=>t!=='the shaded window'):oth))};
        const A=names(a),B=names(b),one=rest.length===1;
        /* dashed squares = the open squares of group A; solid squares = the squares only group B has */
        return {v:d?1:2,cells:rest,show:[...aCells],msg:`The dashed squares are the open squares of ${A}. They need ${a.r} more ${a.r===1?'pigeon':'pigeons'} and all lie inside ${B}, which need${b.got.length>1?'':'s'} ${b.r}. `+(d?`That leaves ${pl(d,'pigeon')} for the ${one?'only other open square':`${rest.length} other open squares`} in ${B}, so ${one?'it holds a pigeon':'they hold pigeons'}.`:`That is all ${B} need${b.got.length>1?'':'s'}, so ${one?'its only other open square is':`its ${rest.length} other open squares are`} empty.`)}}}
    return null};
  /* clue patterns: try every way to fill a number's neighbours; a square that never changes is decided */
  const pattern=s=>{const M0=maskOf(s,N);for(const c of K){if(c.clue===undefined)continue;const open=openOf(c,M0),r=c.want-have(c,M0);if(!open.length||r<0)continue;
      const t={open,r};
      const on=t.open.map(()=>0);let legal=0;
      for(let m=0;m<1<<t.open.length;m++){let bits=0;for(let x=m;x;x&=x-1)bits++;if(bits!==t.r)continue;
        const Mq=M0.slice();t.open.forEach((i,j)=>setMark(Mq,i,m>>j&1?1:2));if(brokenM(Mq)||clashM(Mq))continue;legal++;on.forEach((_,j)=>on[j]+=m>>j&1)}
      if(!legal)continue;
      for(const v of [1,2]){const cells=t.open.filter((_,j)=>on[j]===(v===1?legal:0));
        if(cells.length)return {v,cells,show:c.show,msg:`Check each way to place the remaining ${pl(t.r,'pigeon')} around ${c.name}. In every way that fits the other counts, ${cells.map(rc).join(' and ')} ${v===1?(cells.length>1?'hold pigeons':'holds a pigeon'):(cells.length>1?'are empty':'is empty')}.`}}}
    return null};
  const done=st.every((v,i)=>clue.has(i)||v!==0);if(done)return null;
  const M0=maskOf(st,N);
  let h=singleM(M0,'all');
  if(h)return {tier:1,msg:h.msg,reason:h.c.show,target:h.cells,set:h.cells.map(i=>[i,h.v])};
  h=pairM(M0);
  if(h)return {tier:2,msg:h.msg,reason:[...h.a.show,...h.b.show],target:h.cells,set:h.cells.map(i=>[i,h.v])};
  if(smart){const g=group(st)||pattern(st);if(g)return {tier:2,pts:2,msg:g.msg,reason:g.show,target:g.cells,set:g.cells.map(i=>[i,g.v])}}
  /* tier 3: suppose a value, follow the forced moves; if a count breaks, the other value is right.
     s is the supposed board and M its masks; both are updated as moves are forced. */
  const follow=(s,M,deep,lim=Infinity)=>{let cost=0;for(let steps=0;steps<60;steps++){if(cost>=lim)return null;const bad=brokenM(M)||(smart&&deep?clashM(M):null);if(bad)return {bad,steps,cost};
      const one=singleM(M,'all'),f=one||(deep?pairM(M):null);if(!f)return null;cost+=smart&&!one?3:1;f.cells.forEach(i=>{s[i]=f.v;setMark(M,i,f.v)})}return null};
  for(const deep of [false,true]){let best=null;
    for(let i=0;i<N;i++){if(clue.has(i)||st[i]!==0)continue;
      for(const v of [1,2]){const s=st.slice(),M=M0.slice();s[i]=v;setMark(M,i,v);const r=follow(s,M,deep,best?best.cost:Infinity);if(r&&(!best||r.cost<best.cost))best={i,v,...r}}}
    if(best){const {i,v,bad,steps}=best,t=stat(bad,(()=>{const s=st.slice(),M=M0.slice();s[i]=v;setMark(M,i,v);follow(s,M,deep);return s})()),what=t.r<0?'end up with too many pigeons':`no longer be able to get its ${pl(bad.want,'pigeon')}`;
      return {tier:3,cost:best.cost,msg:`If ${rc(i)} ${v===1?'held a pigeon':'were empty'}, ${steps?'then after the moves that forces, ':''}${bad.name} would ${what}, so that square ${v===1?'is empty':'holds a pigeon'}.`,reason:bad.show,target:[i],set:[[i,v===1?2:1]]}}
  }
  /* tier 4: nothing short found; reveal one square */
  const open=[...Array(N).keys()].filter(i=>!clue.has(i)&&st[i]===0),i=open.find(j=>P.sol[j])??open[0];
  return {tier:4,msg:`No short step found here, so this one is revealed: ${rc(i)} ${P.sol[i]?'holds a pigeon':'is empty'}.`,reason:[],target:[i],set:[[i,P.sol[i]?1:2]]};
}
/* ---- difficulty: solve with the hints from the start and score the harder steps (pair 1, what-if 4, reveal 8).
   Stroll / Walk / Jog bands depend on the grid size. Solving stops once the score reaches the Jog band. ---- */
const PBAND={6:[2,4],8:[3,15],9:[4,10]};
function pigeonScore(P,stop){const st=Array(P.n*P.n).fill(0);let sc=0,h;
  while((h=pigeonStep(P,st,true))){sc+=h.pts?h.pts:h.tier===2?1:h.tier===3?2+Math.ceil(h.cost/2):h.tier>=4?8:0;if(sc>=stop)return sc;h.set.forEach(([i,v])=>st[i]=v)}return sc}
const pigeonClass=(P,sc)=>{const [a,b]=PBAND[P.n]||PBAND[9];return sc<a?0:sc<b?1:2};
function pigeonRate(P){if(P.diff==null)P.diff=pigeonClass(P,pigeonScore(P,(PBAND[P.n]||PBAND[9])[1]));return P.diff}
/* aim for a difficulty: start from the fewest clues, then give spare clues back until the puzzle is no harder than wanted.
   The number given back is found by halving, since more clues never make it harder in practice. */
/* the board where the hints would first have to reveal a square, or null if they can finish the puzzle */
/* one pass gives both: the stuck board (or null) and the score of the steps taken */
function walk(P,from){const st=from?from.slice():Array(P.n*P.n).fill(0);let sc=0,h;
  while((h=pigeonStep(P,st,true))){if(h.tier===4)return {stuck:st,sc};sc+=h.pts?h.pts:h.tier===2?1:h.tier===3?2+Math.ceil(h.cost/2):0;h.set.forEach(([i,v])=>st[i]=v)}return {stuck:null,sc}}
const stuckAt=P=>walk(P).stuck;
const revealFree=P=>!stuckAt(P);
/* add spare clues, preferring ones that touch undecided squares, until no reveal is needed; more clues keep the single answer */
function repair(P){let w=walk(P),resumed=false;
  while(w.stuck){const st=w.stuck,left=P.spare.filter(([i])=>!P.clue.has(i)&&st[i]!==1);if(!left.length)return null;
    const reach=([i])=>P.near[i].filter(j=>!P.clue.has(j)&&st[j]===0).length;
    const [i,v]=left.reduce((a,b)=>reach(b)>reach(a)?b:a);
    P={...P,clue:new Map(P.clue).set(i,v),diff:null};
    /* carry on from the stuck board: its marks stay true with more clues. The finished run is then re-checked from an empty board. */
    w=walk(P,st);if(!w.stuck)w=walk(P)}
  return P.diff==null?{...P,diff:pigeonClass(P,w.sc)}:P}
function pigeonMake(L,r,want){
  for(let t=0;t<200;t++){const Q=pigeonTry(L,r,want),P=Q&&repair(Q);if(P)return P}
  return null;/* never publish a puzzle that needs a reveal */
}
function pigeonTry(L,r,want){
  if(want==null||want<0)return makePigeonPlotter(L,r);
  const P=makePigeonPlotter({...L,extra:0},r);if(!P)return null;
  const base=new Map(P.clue),spare=P.spare,stop=(PBAND[P.n]||PBAND[9])[1];
  const at=m=>{const c=new Map(base);spare.slice(0,m).forEach(([i,v])=>c.set(i,v));const Q={...P,clue:c,diff:null};Q.diff=pigeonClass(Q,pigeonScore(Q,stop));return Q};
  let Q=at(0);if(Q.diff<=want)return Q;
  let lo=1,hi=spare.length,best=null;
  while(lo<=hi){const m=(lo+hi)>>1,T=at(m);if(T.diff<=want){best=T;hi=m-1}else lo=m+1}
  return best||at(spare.length);
}
/*ENDHINT*/

const LEVELS=[
  {name:'6×6',n:6,bh:2,bw:3,k:2,extra:1},
  {name:'8×8',n:8,bh:2,bw:4,k:2,extra:1},
  {name:'9×9 Stroll',n:9,bh:3,bw:3,k:3,extra:6,note:'Classic rules with a few extra clues.'},
  {name:'9×9 Classic',n:9,bh:3,bw:3,k:3,extra:2,note:'Classic rules.'},
  {name:'9×9 Diagonal',n:9,bh:3,bw:3,k:3,extra:1,diag:true,note:'Diagonal: both long diagonals also hold three pigeons.'},
  {name:'9×9 Shaded',n:9,bh:3,bw:3,k:3,extra:1,shaded:true,note:'Shaded: each shaded 3×3 window also holds three pigeons.'},
  {name:'9×9 Pieces',n:9,bh:3,bw:3,k:3,extra:0,pieces:true,note:'Pieces: the outlined jigsaw pieces replace the 3×3 boxes.'},
  {name:'9×9 Pieces + Shaded',n:9,bh:3,bw:3,k:3,extra:0,pieces:true,shaded:true,note:'Pieces and shaded windows together.'},
  {name:'9×9 Pieces + Diagonal',n:9,bh:3,bw:3,k:3,extra:0,pieces:true,diag:true,note:'Pieces and diagonals together.'},
  {name:'9×9 Centres',n:9,bh:3,bw:3,k:3,extra:1,mid:true,note:'Centres: the nine shaded middle squares of the boxes also hold three pigeons between them.'}
];
/* Monday is the mildest; the week builds to Sunday */
const WEEK=[8,2,3,5,4,6,7];/* index by getDay(): Sun..Sat */
/* Wednesdays take turns between Shaded and Centres, starting with Centres on 9 December 2026 */
const dayLevel=d=>{const since=Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(2026,11,9))/864e5);return since>=0&&since%14===0?9:WEEK[d.getDay()]};

/* ---- saved dailies: a built puzzle reduced to what cannot be recomputed cheaply (regions, answer, clues, rating) ---- */
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)};
/* VER changes whenever any code or table that shapes a puzzle changes */
const VER=hash([rng,shuffle,pick,nb,flatGrid,pop,bitsOf,maskOf,setMark,openOf,rule,baseRules,boxReg,connectedReg,jigsaw,buildGrid,solveC,makePigeonPlotter,pigeonStep,pigeonScore,pigeonClass,pigeonRate,walk,repair,pigeonMake,pigeonTry,dayLevel].map(String).join('\n')+JSON.stringify([LEVELS,WEEK,PBAND]));
const pack=(P,lv)=>({lv,reg:P.reg.join(''),sol:P.sol.join(''),clue:[...P.clue],diff:P.diff});
/* returns the puzzle, or null if the saved data is malformed or does not hold together (a damaged save is rebuilt, not trusted) */
function unpack(d,lv){
  try{
    const L=LEVELS[lv];if(!L||!d||d.lv!==lv)return null;
    const {n,k}=L,N=n*n;
    if(typeof d.reg!=='string'||typeof d.sol!=='string'||d.reg.length!==N||d.sol.length!==N||!Array.isArray(d.clue)||!(d.diff>=0&&d.diff<=2))return null;
    const reg=[...d.reg].map(Number),sol=[...d.sol].map(Number);
    if(reg.some(v=>!(v>=0&&v<n))||sol.some(v=>v!==0&&v!==1))return null;
    const G=buildGrid(n,reg,L.diag,L.shaded,L.mid),clue=new Map();
    for(const [i,v] of d.clue){if(!Number.isInteger(i)||i<0||i>=N||sol[i]||!(v>=0&&v<=8))return null;clue.set(i,v)}
    /* the answer must satisfy every group and every number */
    if(G.units.some(u=>u.reduce((a,i)=>a+sol[i],0)!==k))return null;
    for(const [i,v] of clue)if(G.near[i].reduce((a,j)=>a+sol[j],0)!==v)return null;
    return {...G,k,sol,clue,spare:[],diff:d.diff,L};
  }catch(e){return null}
}
/* the daily for a level index and seed, exactly as common.js builds it on the page */
function buildDaily(lv,seed){const L=LEVELS[lv],P=pigeonMake(L,rng(seed),null);if(!P)return null;P.L=L;return P}
const levelForDay=day=>dayLevel(new Date(Math.floor(day/10000),Math.floor(day/100)%100-1,day%100));
const api={VER,LEVELS,WEEK,dayLevel,levelForDay,pigeonMake,pigeonStep,pigeonRate,pack,unpack,buildDaily,rng};
root.PigeonCore=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof self!=='undefined'?self:globalThis);
