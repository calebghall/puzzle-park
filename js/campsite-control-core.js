/* Campsite Control core: rules, generator, logical step engine, difficulty rating and the weekly plan.
   Pure computation with no DOM, so it loads in a page (<script>) or Node (require).
   Icons: 0 campfire, 1 evergreen tree, 2 water canteen. The canteen douses the fire, the fire burns the tree, the tree soaks up the water.
   The code between GEN and ENDGEN is the puzzle definition: editing it changes every Campsite Control code and daily.

   Rules
   - Every row and every column holds q of each icon (Campsite 6x6: 2 each; Campground 9x9: 3 each).
   - Campground only: no three of the same icon in a row. (On a 6x6 board the quota already forbids it, so the rule is not part of Campsite.)
   - A clue sits on the edge between two neighbouring squares: "=" means the same icon; an arrow points from the winner to the loser.
   - A cyclic relabelling (fire->tree->canteen->fire) keeps every clue true, so a puzzle always has at least one given square.

   Step engine (one engine serves hints, rating and generation; every rule is valid for every solution of the clues, so a walk that
   fills the grid proves the answer is unique. Rules look only at the squares already filled, so they are monotone: a hint always exists
   from any partly filled board whose filled squares are right.)
   - naked: a square has one icon left after the row and column counts, the no-three rule and the clues beside filled neighbours.
   - hidden: a row or column needs k more of an icon and exactly k open squares can still hold it.
   - line: list every way to finish one row or column that fits the filled squares, the open squares' limits and the clues inside that line;
     a square that has the same icon in all of them (at most NCAP ways) is settled. */
(function(root){
'use strict';
/* the few helpers from common.js that the generator uses. They must stay identical to PZ.rng / shuffle / pick. */
const rng=seed=>{let s=Math.abs(Math.floor(seed))%2147483647;if(s<=0)s+=2147483646;return()=>(s=s*16807%2147483647)/2147483647};
const shuffle=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=(a,r)=>a[Math.floor(r()*a.length)];

/*GEN*/
const NAMES=['fire','tree','canteen'],PLURAL=['fires','trees','canteens'];
/* fire beats tree, tree beats canteen, canteen beats fire */
const beats=(a,b)=>b===(a+1)%3;
/* clue kinds, reading the two squares in order (left to right, or top to bottom):
   0 none, 1 same icon, 2 the first beats the second, 3 the second beats the first */
const ck=(a,b,k)=>k===1?a===b:k===2?beats(a,b):beats(b,a);
const kindOf=(a,b)=>a===b?1:beats(a,b)?2:3;
/* ncap: a line step is used only when at most this many ways to finish the line remain, so a hint can be checked by hand */
const LEVELS=[
  {name:'6x6 Campsite',n:6,q:2,three:false,ncap:12},
  {name:'9x9 Campground',n:9,q:3,three:true,ncap:24}
];
/* score cut-offs [Walk, Jog] per level, measured by tests/campsite-control-core.test.js --bands (minimal puzzles, 200 seeds each) */
const BANDS=[[45,47],[110,116]];
/* weekly plan, indexed by getDay(): hard and easy days take turns; Thursday and Saturday, the park's heaviest days, are Stroll */
const WEEK=[{lv:1,want:1},{lv:0,want:1},{lv:1,want:0},{lv:0,want:2},{lv:0,want:0},{lv:1,want:1},{lv:0,want:0}];

/* ---------- arrangements: every legal way to fill one line ---------- */
const arrCache={};
function arrangements(L){
  const key=L.n+'/'+L.q+'/'+(L.three?1:0);
  if(arrCache[key])return arrCache[key];
  const n=L.n,syms=[],cur=new Array(n),left=[L.q,L.q,L.q];
  const rec=pos=>{
    if(pos===n){syms.push(Int8Array.from(cur));return}
    for(let s=0;s<3;s++){
      if(!left[s])continue;
      if(L.three&&pos>=2&&cur[pos-1]===s&&cur[pos-2]===s)continue;
      cur[pos]=s;left[s]--;rec(pos+1);left[s]++;
    }
  };
  rec(0);
  /* m[3k+s] = bit mask of the positions where arrangement k holds icon s */
  const m=new Int32Array(syms.length*3);
  syms.forEach((a,k)=>{for(let p=0;p<n;p++)m[k*3+a[p]]|=1<<p});
  return arrCache[key]={syms,m,n:syms.length};
}
/* lines 0..n-1 are rows, n..2n-1 are columns */
const lineCell=(n,line,pos)=>line<n?line*n+pos:pos*n+(line-n);
const inlineClue=(p,line,pos)=>line<p.n?p.H[line*p.n+pos]:p.V[pos*p.n+(line-p.n)];
/* the arrangements of one line that satisfy the clues printed inside that line */
function makePreLine(p,A,line){
  const n=p.n,cl=[],out=[];
  for(let pos=0;pos<n-1;pos++){const k=inlineClue(p,line,pos);if(k)cl.push(pos,k)}
  for(let a=0;a<A.n;a++){
    const s=A.syms[a];let ok=true;
    for(let j=0;j<cl.length;j+=2)if(!ck(s[cl[j]],s[cl[j]+1],cl[j+1])){ok=false;break}
    if(ok)out.push(a);
  }
  return Int32Array.from(out);
}
const makePre=p=>{const A=arrangements(p);return Array.from({length:2*p.n},(_,l)=>makePreLine(p,A,l))};

/* ---------- facts that follow directly from the filled squares ---------- */
/* is icon s ruled out at square i? With why=true returns {text,cells} for the hint, else true/false. */
function blocked(p,v,i,s,rc,cc,why){
  const n=p.n,q=p.q,r=(i/n)|0,c=i%n;
  const out=(text,cells)=>why?{text,cells}:true;
  if(rc[r*3+s]>=q){const cells=[];for(let k=0;k<n;k++)if(v[r*n+k]===s)cells.push(r*n+k);return out(`row ${r+1} already has all its ${q} ${PLURAL[s]}`,cells)}
  if(cc[c*3+s]>=q){const cells=[];for(let k=0;k<n;k++)if(v[k*n+c]===s)cells.push(k*n+c);return out(`column ${c+1} already has all its ${q} ${PLURAL[s]}`,cells)}
  if(p.three){
    const tri=(a,b)=>v[a]===s&&v[b]===s;
    if(c>=2&&tri(i-1,i-2))return out(`that would make three ${PLURAL[s]} in a row`,[i-1,i-2]);
    if(c>=1&&c<n-1&&tri(i-1,i+1))return out(`that would make three ${PLURAL[s]} in a row`,[i-1,i+1]);
    if(c<n-2&&tri(i+1,i+2))return out(`that would make three ${PLURAL[s]} in a row`,[i+1,i+2]);
    if(r>=2&&tri(i-n,i-2*n))return out(`that would make three ${PLURAL[s]} in a column`,[i-n,i-2*n]);
    if(r>=1&&r<n-1&&tri(i-n,i+n))return out(`that would make three ${PLURAL[s]} in a column`,[i-n,i+n]);
    if(r<n-2&&tri(i+n,i+2*n))return out(`that would make three ${PLURAL[s]} in a column`,[i+n,i+2*n]);
  }
  /* clues beside a filled neighbour. The text does not depend on the icon tested, so one clue that rules out two icons reads as one reason. */
  let k,t;
  const rel=(k,t,neighbourFirst)=>k===1?`matches that ${NAMES[t]}`:(k===2)===neighbourFirst?`loses to that ${NAMES[t]}`:`beats that ${NAMES[t]}`;
  const clue=(j,k,t,first,ok)=>ok?false:out(`the clue with ${at(p,j)} says this square ${rel(k,t,first)}`,[j]);
  if(c>0&&(k=p.H[i-1])&&(t=v[i-1])>=0&&!ck(t,s,k))return clue(i-1,k,t,true);
  if(c<n-1&&(k=p.H[i])&&(t=v[i+1])>=0&&!ck(s,t,k))return clue(i+1,k,t,false);
  if(r>0&&(k=p.V[i-n])&&(t=v[i-n])>=0&&!ck(t,s,k))return clue(i-n,k,t,true);
  if(r<n-1&&(k=p.V[i])&&(t=v[i+n])>=0&&!ck(s,t,k))return clue(i+n,k,t,false);
  return why?null:false;
}
const at=(p,i)=>`row ${((i/p.n)|0)+1}, column ${i%p.n+1}`;
function counts(p,v){
  const n=p.n,rc=new Int8Array(n*3),cc=new Int8Array(n*3);
  for(let i=0;i<n*n;i++){const s=v[i];if(s>=0){rc[((i/n)|0)*3+s]++;cc[(i%n)*3+s]++}}
  return {rc,cc};
}
/* candidate masks (bit s = icon s still possible) for every square, from the filled squares only */
function localCands(p,v,rc,cc){
  const N=p.n*p.n,cand=new Uint8Array(N);
  for(let i=0;i<N;i++){
    if(v[i]>=0){cand[i]=1<<v[i];continue}
    let m=7;
    for(let s=0;s<3;s++)if(blocked(p,v,i,s,rc,cc,false))m&=~(1<<s);
    cand[i]=m;
  }
  return cand;
}
const single=m=>m===1?0:m===2?1:m===4?2:-1;

/* ---------- the step engine ---------- */
class Walker{
  constructor(p,pre,vals){this.p=p;this.v=Int8Array.from(vals);this.alive=pre.slice();this.A=arrangements(p)}
  /* the easiest next deduction, or null when none is left (a finished grid, or a stuck one) */
  next(){
    const p=this.p,n=p.n,q=p.q,v=this.v,N=n*n,{rc,cc}=counts(p,v),cand=localCands(p,v,rc,cc);
    let open=0;
    for(let i=0;i<N;i++)if(v[i]<0){open++;const s=single(cand[i]);if(s>=0)return {tier:1,kind:'naked',i,v:s}}
    if(!open)return null;
    for(let line=0;line<2*n;line++)for(let s=0;s<3;s++){
      const need=q-(line<n?rc[line*3+s]:cc[(line-n)*3+s]);
      if(need<=0)continue;
      const spots=[];
      for(let pos=0;pos<n;pos++){const i=lineCell(n,line,pos);if(v[i]<0&&cand[i]>>s&1)spots.push(i)}
      if(spots.length===need)return {tier:1,kind:'hidden',i:spots[0],v:s,line,need,spots};
    }
    /* line steps: keep the arrangements that still fit, settle squares that agree in all of them */
    const A=this.A,full=(1<<n)-1;let best=null;
    for(let line=0;line<2*n;line++){
      const al=[0,0,0];
      for(let pos=0;pos<n;pos++){
        const i=lineCell(n,line,pos),m=cand[i];
        for(let s=0;s<3;s++)if(m>>s&1)al[s]|=1<<pos;
      }
      const n0=full&~al[0],n1=full&~al[1],n2=full&~al[2],old=this.alive[line],keep=[];
      for(let j=0;j<old.length;j++){const a=old[j];if(!((A.m[3*a]&n0)|(A.m[3*a+1]&n1)|(A.m[3*a+2]&n2)))keep.push(a)}
      this.alive[line]=Int32Array.from(keep);
      const cnt=keep.length;
      if(!cnt||cnt>p.ncap||(best&&cnt>=best.N))continue;
      const any=[0,0,0];
      for(let j=0;j<cnt;j++){const a=keep[j];any[0]|=A.m[3*a];any[1]|=A.m[3*a+1];any[2]|=A.m[3*a+2]}
      for(let s=0;s<3;s++){
        const det=any[s]&~any[(s+1)%3]&~any[(s+2)%3];
        if(!det)continue;
        for(let pos=0;pos<n;pos++){const i=lineCell(n,line,pos);if(det>>pos&1&&v[i]<0){best={tier:2,kind:'line',i,v:s,line,N:cnt};break}}
        if(best&&best.N===cnt&&best.line===line)break;
      }
    }
    return best;
  }
}
/* difficulty points: counting steps are cheap, a line step costs more the more ways have to be weighed */
const pts=st=>st.kind==='line'?2+Math.ceil(Math.log2(Math.max(2,st.N))):1;
/* walk the puzzle from its givens with the step engine. Returns {done, steps, score}. */
function walk(p,pre,stopAfter){
  const W=new Walker(p,pre||makePre(p),p.giv),steps=[];let score=0;
  for(;;){
    if(stopAfter&&steps.length>=stopAfter)break;
    const st=W.next();if(!st)break;
    W.v[st.i]=st.v;steps.push(st);score+=pts(st);
  }
  return {done:W.v.every(x=>x>=0),steps,score,v:W.v};
}
const classOf=(L,score)=>{const b=BANDS[LEVELS.indexOf(L)]||BANDS[0];return score>=b[1]?2:score>=b[0]?1:0};

/* ---------- generator ---------- */
/* a random legal grid: row by row, from the arrangements, keeping every column within its quota */
function makeSolution(L,r){
  const A=arrangements(L),n=L.n,q=L.q;
  for(let attempt=0;attempt<400;attempt++){
    const cnt=new Int8Array(n*3),rows=[];let nodes=0;
    const rec=row=>{
      if(row===n)return true;
      if(++nodes>3000)return false;
      const idx=new Int32Array(A.n);for(let a=0;a<A.n;a++)idx[a]=a;
      for(let t=0,K=Math.min(60,A.n);t<K;t++){
        const j=t+Math.floor(r()*(A.n-t));const tmp=idx[t];idx[t]=idx[j];idx[j]=tmp;
        const s=A.syms[idx[t]];let ok=true;
        for(let c=0;c<n;c++){
          if(cnt[c*3+s[c]]>=q){ok=false;break}
          if(L.three&&row>=2&&rows[row-1][c]===s[c]&&rows[row-2][c]===s[c]){ok=false;break}
        }
        if(!ok)continue;
        for(let c=0;c<n;c++)cnt[c*3+s[c]]++;
        rows.push(s);
        if(rec(row+1))return true;
        rows.pop();for(let c=0;c<n;c++)cnt[c*3+s[c]]--;
      }
      return false;
    };
    if(rec(0)){const sol=[];rows.forEach(rw=>rw.forEach(x=>sol.push(x)));return sol}
  }
  throw new Error('no grid');
}
const blank=(L,lv,sol)=>{
  const n=L.n,N=n*n,H=new Array(N).fill(0),V=new Array(N).fill(0);
  for(let i=0;i<N;i++){
    if(i%n<n-1)H[i]=kindOf(sol[i],sol[i+1]);
    if(i+n<N)V[i]=kindOf(sol[i],sol[i+n]);
  }
  return {lv,n,q:L.q,three:L.three,ncap:L.ncap,sol,giv:new Array(N).fill(-1),H,V};
};
/* items are clues ([0,i] right-hand clue of square i, [1,i] clue below square i) or givens ([2,i]) */
function setItem(p,it,on){
  const [t,i]=it;
  if(t===2)p.giv[i]=on?p.sol[i]:-1;
  else if(t===0)p.H[i]=on?kindOf(p.sol[i],p.sol[i+1]):0;
  else p.V[i]=on?kindOf(p.sol[i],p.sol[i+p.n]):0;
}
const lineOf=(p,it)=>it[0]===0?((it[1]/p.n)|0):p.n+it[1]%p.n;
/* start from every clue, add givens until the engine can finish, then drop items in random order while it still can */
function squeeze(L,lv,r){
  const sol=makeSolution(L,r),p=blank(L,lv,sol),N=L.n*L.n,A=arrangements(L);
  let pre=makePre(p);
  const order=shuffle([...Array(N).keys()],r);
  let g=0;
  do{p.giv[order[g]]=sol[order[g]];g++}while(!walk(p,pre).done&&g<N);
  const items=[];
  for(let i=0;i<N;i++){
    if(p.H[i])items.push([0,i]);
    if(p.V[i])items.push([1,i]);
    if(p.giv[i]>=0)items.push([2,i]);
  }
  shuffle(items,r);
  const removed=[];let givens=g;
  for(const it of items){
    if(it[0]===2&&givens<=1)continue;
    const old=it[0]<2?pre[lineOf(p,it)]:null,line=lineOf(p,it);
    setItem(p,it,false);
    if(it[0]<2)pre[line]=makePreLine(p,A,line);
    if(walk(p,pre).done){removed.push(it);if(it[0]===2)givens--}
    else{setItem(p,it,true);if(it[0]<2)pre[line]=old}
  }
  return {p,removed,pre};
}
/* the puzzle with the first k removed items given back */
function withBack(base,removed,k){
  const p={...base,giv:base.giv.slice(),H:base.H.slice(),V:base.V.slice()};
  for(let j=0;j<k;j++)setItem(p,removed[j],true);
  return p;
}
function finish(p){
  const w=walk(p);
  p.score=w.score;p.steps=w.steps.length;p.done=w.done;
  const L=LEVELS[p.lv];p.diff=classOf(L,w.score);
  p.tiers={naked:0,hidden:0,line:0};w.steps.forEach(s=>p.tiers[s.kind]++);
  return p;
}
/* want: 0..2 asks for at most that difficulty (clues are given back until it is met); null/undefined keeps the minimal puzzle */
function makePuzzle(L,r,want){
  const lv=LEVELS.indexOf(L),{p:base,removed}=squeeze(L,lv,r);
  let p=finish(withBack(base,removed,0));
  if(want==null||want<0||p.diff<=want)return p;
  let lo=0,hi=removed.length;/* smallest k that brings the rating down to want */
  while(lo<hi){
    const mid=(lo+hi)>>1,t=finish(withBack(base,removed,mid));
    if(t.diff<=want)hi=mid;else lo=mid+1;
  }
  return finish(withBack(base,removed,lo));
}
/*ENDGEN*/

/* ---------- hints ---------- */
const cap=s=>s[0].toUpperCase()+s.slice(1);
const lineName=(n,line)=>line<n?`row ${line+1}`:`column ${line-n+1}`;
const andList=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
const orList=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' or '+a[a.length-1];
const holds=(q,s)=>q===2?`both ${PLURAL[s]}`:`all ${q} ${PLURAL[s]}`;
/* what a clue between a square and a filled neighbour demands of the square: match, beat or lose to the neighbour's icon */
const winnerOf=t=>(t+2)%3,loserOf=t=>(t+1)%3;
function clueAt(p,v,i,j){
  const n=p.n,d=j-i;let k=0,first=false;
  if(d===-1){k=p.H[j];first=true}else if(d===1){k=p.H[i]}else if(d===-n){k=p.V[j];first=true}else if(d===n){k=p.V[i]}
  const t=v[j];
  if(!k||t<0)return null;
  const rel=k===1?'match':(k===2)===first?'lose':'beat';
  const need=rel==='match'?t:rel==='beat'?winnerOf(t):loserOf(t);
  const dir=d===-1?'to its left':d===1?'to its right':d===-n?'above it':'below it';
  return {j,t,rel,need,dir};
}
/* every clue beside a filled neighbour of square i */
function clueList(p,v,i){
  const n=p.n,r=(i/n)|0,c=i%n,out=[];
  for(const [ok,j] of [[c>0,i-1],[c<n-1,i+1],[r>0,i-n],[r<n-1,i+n]]){if(!ok)continue;const k=clueAt(p,v,i,j);if(k)out.push(k)}
  return out;
}
/* the clue spelled out so the reader can check it: which clue, where it points, what that asks of the square */
const clueWords=(k,here)=>{
  const sq=here||'this square';
  if(k.rel==='match')return `the = between ${sq} and the ${NAMES[k.t]} ${k.dir} means the two squares match`;
  return `the arrow between ${sq} and the ${NAMES[k.t]} ${k.dir} points at ${k.rel==='lose'?sq:`the ${NAMES[k.t]}`}, so ${sq} ${k.rel==='lose'?'loses to':'beats'} the ${NAMES[k.t]}`;
};
const clueNeeds=k=>k.rel==='match'?`a ${NAMES[k.t]}`:`an icon that ${k.rel==='lose'?'loses to':'beats'} a ${NAMES[k.t]}, which is a ${NAMES[k.need]}`;
/* why icon s cannot go in square i (null when it can); mirrors blocked() in the same order, with words for a reader */
function whyNot(p,v,i,s,rc,cc){
  const n=p.n,q=p.q,r=(i/n)|0,c=i%n,sn=NAMES[s];
  if(rc[r*3+s]>=q){const cells=[];for(let k=0;k<n;k++)if(v[r*n+k]===s)cells.push(r*n+k);return {kind:'count',text:`row ${r+1} already holds ${holds(q,s)}`,cells}}
  if(cc[c*3+s]>=q){const cells=[];for(let k=0;k<n;k++)if(v[k*n+c]===s)cells.push(k*n+c);return {kind:'count',text:`column ${c+1} already holds ${holds(q,s)}`,cells}}
  if(p.three){
    const tri=(a,b)=>v[a]===s&&v[b]===s;
    const row=(a,b)=>({kind:'three',text:`a ${sn} here would make three in a row with the ${PLURAL[s]} in columns ${Math.min(a%n,b%n)+1} and ${Math.max(a%n,b%n)+1} of row ${r+1}`,cells:[a,b]});
    const col=(a,b)=>({kind:'three',text:`a ${sn} here would make three in a column with the ${PLURAL[s]} in rows ${Math.min((a/n)|0,(b/n)|0)+1} and ${Math.max((a/n)|0,(b/n)|0)+1} of column ${c+1}`,cells:[a,b]});
    if(c>=2&&tri(i-1,i-2))return row(i-1,i-2);
    if(c>=1&&c<n-1&&tri(i-1,i+1))return row(i-1,i+1);
    if(c<n-2&&tri(i+1,i+2))return row(i+1,i+2);
    if(r>=2&&tri(i-n,i-2*n))return col(i-n,i-2*n);
    if(r>=1&&r<n-1&&tri(i-n,i+n))return col(i-n,i+n);
    if(r<n-2&&tri(i+n,i+2*n))return col(i+n,i+2*n);
  }
  for(const k of clueList(p,v,i))if(k.need!==s)return {kind:'clue',clue:k,text:`${clueWords(k)}, and a ${sn} does not`,cells:[k.j]};
  return null;
}
/* the same, short enough to sit in a list beside a square's name */
const whyShort=(w,s,axis)=>w.kind==='count'&&axis&&w.text.startsWith(axis+' ')?'it'+w.text.slice(axis.length):w.kind==='clue'?`the ${w.clue.rel==='match'?'=':'arrow'} with the ${NAMES[w.clue.t]} ${w.clue.dir} needs ${clueNeeds(w.clue)} here`:w.text;
const axisName=(n,line,pos)=>line<n?`column ${pos+1}`:`row ${pos+1}`;
/* "columns 1, 2, 3, 8 and 9" / "rows 1-7": the open squares of a line */
function posList(n,line,list){
  const word=line<n?'column':'row',out=[];
  for(let a=0;a<list.length;){let b=a;while(b+1<list.length&&list[b+1]===list[b]+1)b++;
    if(b-a>=2)out.push(`${list[a]+1}-${list[b]+1}`);else for(let k=a;k<=b;k++)out.push(`${list[k]+1}`);a=b+1}
  return `${word}${list.length>1?'s':''} ${andList(out)}`;
}

/* the easiest next deduction from the filled squares in vals (-1 = empty), written out; null when the grid is full */
function hintStep(p,vals){
  if(!p._pre)Object.defineProperty(p,'_pre',{value:makePre(p),enumerable:false,writable:true});
  const W=new Walker(p,p._pre,vals),st=W.next();
  if(!st)return null;
  const v=W.v,n=p.n,q=p.q,{rc,cc}=counts(p,v),i=st.i,s=st.v,sn=NAMES[s],here=at(p,i);
  if(st.kind==='naked'){
    /* a clue beside a filled square that asks for exactly this icon explains the square on its own */
    const k=clueList(p,v,i).find(k=>k.need===s);
    if(k)return {...st,reason:[k.j],msg:`${cap(here)} is a ${sn}: ${clueWords(k)}, and ${k.rel==='match'?`only a ${sn} matches a ${NAMES[k.t]}`:k.rel==='beat'?`a ${sn} is the only icon that beats a ${NAMES[k.t]} (${sn} beats ${NAMES[k.t]})`:`a ${sn} is the only icon that loses to a ${NAMES[k.t]} (${NAMES[k.t]} beats ${sn})`}.`};
    const by=new Map(),reason=new Set();
    for(let t=0;t<3;t++){
      if(t===s)continue;
      const w=whyNot(p,v,i,t,rc,cc);
      if(!w)continue;
      if(!by.has(w.text))by.set(w.text,[]);
      by.get(w.text).push(t);w.cells.forEach(c=>reason.add(c));
    }
    const parts=[...by].map(([text,ts])=>`not a ${ts.map(t=>NAMES[t]).join(' or a ')}, since ${text}`);
    return {...st,reason:[...reason],msg:`Only a ${sn} fits ${here}: ${parts.join('; ')}.`};
  }
  const name=lineName(n,st.line),others=[];
  for(let pos=0;pos<n;pos++){const c=lineCell(n,st.line,pos);if(c!==i)others.push(c)}
  if(st.kind==='hidden'){
    const k=st.need,spots=new Set(st.spots),items=[],reason=new Set();
    for(let pos=0;pos<n;pos++){
      const c=lineCell(n,st.line,pos);
      if(v[c]>=0||spots.has(c))continue;
      const w=whyNot(p,v,c,s,rc,cc);
      if(w){items.push(`${axisName(n,st.line,pos)} (${whyShort(w,s,axisName(n,st.line,pos))})`);w.cells.forEach(x=>reason.add(x))}
    }
    const where=st.spots.map(c=>axisName(n,st.line,st.line<n?c%n:(c/n)|0));
    const whereText=where.length>1?posList(n,st.line,st.spots.map(c=>st.line<n?c%n:(c/n)|0)):where[0];
    const left=items.length?`None of the other open squares can take one: ${items.join('; ')}. `:'';
    const msg=k===1?`${cap(name)} still needs one more ${sn}. ${left}That leaves ${where[0]}, so ${here} is the ${sn}.`
      :`${cap(name)} still needs ${k} more ${PLURAL[s]}. ${left}That leaves exactly ${k} open squares (${whereText}), so each of them is a ${sn}. One is ${here}.`;
    return {...st,reason:[...others.filter(c=>v[c]<0&&!spots.has(c)),...reason],msg};
  }
  /* line step: say what the line still needs, what limits each open square, and the ways that remain */
  const N=st.N,open=[],needs=[0,0,0];
  for(let pos=0;pos<n;pos++){const c=lineCell(n,st.line,pos);if(v[c]<0)open.push(pos);else needs[v[c]]++}
  const cand=localCands(p,v,rc,cc);
  const need=needs.map(x=>q-x),needText=andList([0,1,2].filter(t=>need[t]>0).map(t=>`${need[t]} ${need[t]===1?NAMES[t]:PLURAL[t]}`));
  const openNames=open.map(pos=>axisName(n,st.line,pos));
  const parts=[`${cap(name)} still needs ${needText} for its ${open.length} open squares (${posList(n,st.line,open)}).`];
  /* squares that cannot be everything the line needs, with the reason */
  const lim=[];
  for(const pos of open){
    const c=lineCell(n,st.line,pos),bad=[];
    for(let t=0;t<3;t++){if(need[t]>0&&!(cand[c]>>t&1)){const w=whyNot(p,v,c,t,rc,cc);if(w)bad.push({t,w})}}
    if(!bad.length)continue;
    const by=new Map();
    for(const b of bad){const x=whyShort(b.w,b.t,axisName(n,st.line,pos));if(!by.has(x))by.set(x,[]);by.get(x).push(NAMES[b.t])}
    lim.push(`${axisName(n,st.line,pos)} cannot be a ${[...by].map(([x,ts])=>`${orList(ts)} (${x})`).join(' or a ')}`);
  }
  if(lim.length)parts.push(`Limits from outside the ${st.line<n?'row':'column'}: ${lim.join('; ')}.`);
  /* clues printed between two open squares of the line */
  const inl=[];
  for(let a=0;a+1<n;a++){
    const k=inlineClue(p,st.line,a);
    if(!k||v[lineCell(n,st.line,a)]>=0||v[lineCell(n,st.line,a+1)]>=0)continue;
    const x=axisName(n,st.line,a),y=axisName(n,st.line,a+1);
    inl.push(k===1?`the = between ${x} and ${y} makes them match`:k===2?`the arrow between ${x} and ${y} makes ${x} beat ${y}`:`the arrow between ${x} and ${y} makes ${y} beat ${x}`);
  }
  if(inl.length)parts.push(`Clues inside the ${st.line<n?'row':'column'}: ${inl.join('; ')}.`);
  const ways=[...W.alive[st.line]].map(a=>open.map(pos=>NAMES[W.A.syms[a][pos]]));
  const at0=st.line<n?`column ${i%n+1}`:`row ${((i/n)|0)+1}`;
  if(N===1){
    parts.push(`Together these leave one way to fill it: ${open.map((pos,j)=>`${openNames[j]} ${ways[0][j]}`).join(', ')}. So ${here} is a ${sn}.`);
  }else if(N<=4){
    parts.push(`Together these leave ${N} ways to fill the open squares in that order: ${ways.map(w=>w.join(', ')).join('  |  ')}.`);
    parts.push(`${cap(at0)} is a ${sn} in every one, so ${here} is a ${sn}.`);
  }else{
    parts.push(`Together these leave ${N} ways to fill it, and ${at0} is a ${sn} in every one of them, so ${here} is a ${sn}.`);
  }
  return {...st,reason:others,msg:parts.join(' ')};
}
/* squares of vals that disagree with the answer */
const wrongCells=(p,vals)=>vals.map((x,i)=>x>=0&&p.giv[i]<0&&x!==p.sol[i]?i:-1).filter(i=>i>=0);
/* does a full grid obey every rule and clue? (used by tests and for a win check that does not need the answer) */
function validGrid(p,g){
  const n=p.n,q=p.q;
  for(let i=0;i<n*n;i++){
    if(g[i]<0)return false;
    if(p.giv[i]>=0&&p.giv[i]!==g[i])return false;
    if(p.H[i]&&!ck(g[i],g[i+1],p.H[i]))return false;
    if(p.V[i]&&!ck(g[i],g[i+n],p.V[i]))return false;
  }
  for(let line=0;line<2*n;line++){
    const c=[0,0,0],cells=[];
    for(let pos=0;pos<n;pos++){const x=g[lineCell(n,line,pos)];c[x]++;cells.push(x)}
    if(c.some(x=>x!==q))return false;
    if(p.three)for(let k=0;k+2<n;k++)if(cells[k]===cells[k+1]&&cells[k]===cells[k+2])return false;
  }
  return true;
}

/* ---------- the weekly plan ---------- */
const dayDate=day=>new Date(Math.floor(day/10000),Math.floor(day/100)%100-1,day%100);
const recipeForDay=day=>WEEK[dayDate(day).getDay()];
const levelForDay=day=>recipeForDay(day).lv;
/* the daily: keep drawing puzzles from the same stream until one measures at the day's rating (falls back to the closest) */
function makeDaily(L,r,want,tries=30){
  let best=null;
  for(let a=0;a<tries;a++){
    const p=makePuzzle(L,r,want);
    if(p.diff===want)return p;
    if(!best||Math.abs(p.diff-want)<Math.abs(best.diff-want))best=p;
  }
  return best;
}

const api={LEVELS,BANDS,WEEK,NAMES,PLURAL,rng,beats,ck,kindOf,arrangements,makePre,makePreLine,localCands,counts,blocked,Walker,pts,walk,classOf,
  makeSolution,squeeze,withBack,finish,makePuzzle,makeDaily,hintStep,whyNot,wrongCells,validGrid,recipeForDay,levelForDay,lineCell,at};
root.CampsiteCore=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof self!=='undefined'?self:globalThis);
