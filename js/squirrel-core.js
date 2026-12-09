/* Squirrel Tricks core: card rules, generator, logical step engine, difficulty rating and the weekly plan.
   Pure computation with no DOM, so it loads in a page (<script>), a Worker (importScripts) or Node (require).
   The code between /*GEN*\/ and /*ENDGEN*\/ is the puzzle definition: editing it changes every Squirrel Tricks code and daily,
   and VER (a hash of this code) changes with it, so saved dailies built by older code are rebuilt, never reused. */
(function(root){
'use strict';
/* the few helpers from common.js that the generator uses. They must stay identical to PZ.rng / shuffle / pick. */
const rng=seed=>{let s=Math.abs(Math.floor(seed))%2147483647;if(s<=0)s+=2147483646;return()=>(s=s*16807%2147483647)/2147483647};
const shuffle=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=(a,r)=>a[Math.floor(r()*a.length)];

/*GEN*/
/* ===================== CARD RULES (one copy, used by the dealer, the solver and the step engine) =====================
   4×4: ranks J Q K A, 16 cards. 5×5: ranks 9 10 J Q K A plus the Buck (id 24, highest trump, counts as a ♠), 25 cards.
   Doe level (5×5 only): the Doe replaces 9♠ (id 0). It has no suit, never wins, and can be played on any trick, even by a
   player who holds the led suit, so playing it proves no void. If it is led, the next seat in order sets the led suit and plays freely. */
function deckOf(n,doe){
  const ranks=n===4?['J','Q','K','A']:['9','10','J','Q','K','A'];
  const R=ranks.length,N=n*n,joker=n===5?24:-1;
  return {n,N,R,ranks,joker,trump:0,doe:doe&&n===5?0:-1};
}
const suitOf=(D,id)=>id===D.joker?0:id===D.doe?-1:Math.floor(id/D.R);
const rankOf=(D,id)=>id===D.joker?99:id===D.doe?-1:id%D.R;
function cardScore(D,id,ledSuit){
  if(id===D.joker)return 2000;
  if(id===D.doe)return -2;
  const s=suitOf(D,id),rk=rankOf(D,id);
  if(s===D.trump)return 1000+rk;
  if(s===ledSuit)return 100+rk;
  return -1;
}
/* the seat whose card sets the led suit: the leader, or the next seat if the leader played the Doe */
const effLead=(D,row,L)=>row[L]===D.doe?(L+1)%D.n:L;
function trickWinner(D,row,L){
  const E=effLead(D,row,L),led=suitOf(D,row[E]);
  let best=E,bs=cardScore(D,row[E],led);
  for(let c=0;c<D.n;c++){
    if(c===E)continue;
    const sc=cardScore(D,row[c],led);
    if(sc>bs){bs=sc;best=c}
  }
  return best;
}
/* the cards a follower may play: the led suit if held (and the Doe, if held), otherwise anything */
function legalPlays(D,hand,led){
  const follow=hand.filter(x=>suitOf(D,x)===led);
  if(!follow.length)return hand;
  return D.doe>=0&&hand.includes(D.doe)?[...follow,D.doe]:follow;
}
/* replay a whole grid (rows = tricks, columns = hands) under the rules above; true if every play was legal */
function validGame(D,sol){
  const n=D.n,seen=new Set();let L=0;
  for(const row of sol)for(const id of row){if(!(id>=0&&id<D.N)||seen.has(id))return false;seen.add(id)}
  for(let tr=0;tr<n;tr++){
    const row=sol[tr],E=effLead(D,row,L),led=suitOf(D,row[E]);
    if(led<0)return false;
    for(let c=0;c<n;c++){
      if(c===L||c===E)continue;
      if(!legalPlays(D,sol.slice(tr).map(rw=>rw[c]),led).includes(row[c]))return false;
    }
    L=trickWinner(D,row,L);
  }
  return true;
}

/* ===================== DEAL & PLAY ===================== */
function dealPlay(D,r){
  const n=D.n,deck=shuffle([...Array(D.N).keys()],r);
  const hands=[...Array(n)].map((_,c)=>deck.slice(c*n,c*n+n));
  const sol=Array.from({length:n},()=>Array(n).fill(-1));
  const winners=[];
  let L=0;
  const play=(tr,c,ch)=>{hands[c]=hands[c].filter(x=>x!==ch);sol[tr][c]=ch};
  for(let tr=0;tr<n;tr++){
    const lc=pick(hands[L],r);
    play(tr,L,lc);
    let E=L,ledSuit=suitOf(D,lc);
    if(lc===D.doe){E=(L+1)%n;const sc=pick(hands[E],r);play(tr,E,sc);ledSuit=suitOf(D,sc)}
    for(let c=0;c<n;c++){
      if(c===L||c===E)continue;
      play(tr,c,pick(legalPlays(D,hands[c],ledSuit),r));
    }
    L=trickWinner(D,sol[tr],L);
    winners.push(L);
  }
  return {sol,winners};
}

/* ===================== EXHAUSTIVE SOLVER (cross-check and tests only; generation never calls it) ===================== */
function solveSquirrelTricks(D,clues,lim,cap){
  const n=D.n,N=D.N,doe=D.doe>=0;
  const {starters,rowWinners,rowWinRank,rowWinSuit,colSuits,colTricks}=clues;
  const used=new Uint8Array(N);
  const placed=Array.from({length:n},()=>Array(n).fill(-1));
  const banned=Array(n).fill(0);
  const suitUsed=Array.from({length:n},()=>[0,0,0,0]);
  const tricksWon=Array(n).fill(0);
  const leads=Array(n).fill(-1);leads[0]=0;
  const sols=[];
  let nodes=0;
  const starterMask=new Uint8Array(N);
  const starterFutureSuits=Array.from({length:n},()=>Array(n).fill(0));
  for(const [idx,cid] of starters){
    starterMask[cid]=1;
    const tr=Math.floor(idx/n),c=idx%n,s=suitOf(D,cid);
    if(s>=0)for(let r0=0;r0<tr;r0++)starterFutureSuits[r0][c]|=(1<<s);
  }
  const futGuar=Array.from({length:n},()=>Array(n).fill(0));
  const futPoss=Array.from({length:n},()=>Array(n).fill(0));
  for(let r=0;r<n;r++)for(let c=0;c<n;c++)for(let r2=r+1;r2<n;r2++){
    if(rowWinners[r2]===c)futGuar[r][c]++;
    if(rowWinners[r2]==null||rowWinners[r2]===c)futPoss[r][c]++;
  }
  const canPlace=(r,c,cid,ledSuit,W,winCard)=>{
    const idx=r*n+c,st=starters.get(idx);
    if(st!==undefined){if(st!==cid)return false}
    else if(used[cid]||starterMask[cid])return false;
    const s=suitOf(D,cid);
    if(s>=0){
      if(banned[c]&(1<<s))return false;
      if(colSuits[c][s]!=null&&suitUsed[c][s]+1>colSuits[c][s])return false;
    }
    const remSlots=n-1-r;let needSum=0;
    for(let ss=0;ss<4;ss++){
      if(colSuits[c][ss]==null)continue;
      const need=colSuits[c][ss]-suitUsed[c][ss]-(ss===s?1:0);
      if(need<0||need>remSlots)return false;
      if(ledSuit>=0&&s>=0&&s!==ledSuit&&ss===ledSuit&&need>0)return false;
      needSum+=need;
    }
    if(needSum>remSlots)return false;
    if(ledSuit>=0&&s>=0&&s!==ledSuit&&(starterFutureSuits[r][c]&(1<<ledSuit)))return false;
    if(W!=null&&ledSuit>=0){
      if(c===W){
        if(rowWinRank[r]!=null&&rankOf(D,cid)!==rowWinRank[r])return false;
        if(rowWinSuit[r]!=null&&s!==rowWinSuit[r])return false;
        const lc=placed[r][leads[r]];
        if(c!==leads[r]&&cardScore(D,cid,ledSuit)<=cardScore(D,lc,ledSuit))return false;
      }else if(winCard>=0){
        if(cardScore(D,cid,ledSuit)>=cardScore(D,winCard,ledSuit))return false;
      }
    }
    return true;
  };
  const goRow=r=>{
    if(++nodes>cap)return true;
    if(r===n){sols.push(placed.map(row=>row.slice()));return sols.length>=lim}
    const L=leads[r],W=rowWinners[r];
    const cols=[L];
    if(doe)cols.push((L+1)%n);
    if(W!=null&&!cols.includes(W))cols.push(W);
    for(let c=0;c<n;c++)if(!cols.includes(c))cols.push(c);
    const fill=(pos,ledSuit,winCard)=>{
      if(++nodes>cap)return true;
      if(pos===n){
        const w=trickWinner(D,placed[r],L);
        if(W!=null&&w!==W)return false;
        const wc=placed[r][w];
        if(rowWinRank[r]!=null&&rankOf(D,wc)!==rowWinRank[r])return false;
        if(rowWinSuit[r]!=null&&suitOf(D,wc)!==rowWinSuit[r])return false;
        if(colTricks[w]!=null&&tricksWon[w]+1>colTricks[w])return false;
        tricksWon[w]++;
        let ok=true;
        for(let c=0;c<n;c++){
          if(colTricks[c]!=null&&(tricksWon[c]+futGuar[r][c]>colTricks[c]||tricksWon[c]+futPoss[r][c]<colTricks[c])){ok=false;break}
        }
        if(ok){
          if(r+1<n)leads[r+1]=w;
          if(goRow(r+1)){tricksWon[w]--;return true}
        }
        tricksWon[w]--;
        return false;
      }
      const c=cols[pos],idx=r*n+c,st=starters.get(idx);
      /* the seat that sets the led suit: the leader, or the next seat when the leader played the Doe */
      const sets=ledSuit<0;
      const cands=st!==undefined?[st]:Array.from({length:N},(_,k)=>k);
      for(const cid of cands){
        if(!canPlace(r,c,cid,sets?-1:ledSuit,W,winCard))continue;
        const s=suitOf(D,cid);
        const nextLed=sets?s:ledSuit;
        const nextWin=(W!=null&&c===W)?cid:winCard;
        const prevBan=banned[c];
        if(!sets&&s>=0&&s!==ledSuit)banned[c]|=(1<<ledSuit);
        used[cid]=1;placed[r][c]=cid;if(s>=0)suitUsed[c][s]++;
        const res=fill(pos+1,nextLed,nextWin);
        used[cid]=0;placed[r][c]=-1;if(s>=0)suitUsed[c][s]--;banned[c]=prevBan;
        if(res)return true;
      }
      return false;
    };
    return fill(0,-1,-1);
  };
  goRow(0);
  return {sols,aborted:nodes>cap};
}

/* ===================== STEP ENGINE =====================
   One engine serves hints, difficulty rating and generation. It only ever applies deductions that are valid for every
   solution of the clues, so a walk that fills the grid proves the answer is forced (and so unique).
   Tiers: 1 a square has one card left; 2 a card has one square left; 3 suppose a card in a square, follow the rules a few
   rounds and drop it if they break; 4 nothing short found (never allowed in a published puzzle). */
const bits=x=>{x-=(x>>>1)&0x55555555;x=(x&0x33333333)+((x>>>2)&0x33333333);return Math.imul((x+(x>>>4))&0x0F0F0F0F,0x01010101)>>>24};
const lowId=x=>31-Math.clz32(x&-x);
const CTX=new WeakMap();
function ctx(D){
  let k=CTX.get(D);if(k)return k;
  const sm=[0,0,0,0],rm=[];
  for(let id=0;id<D.N;id++){const s=suitOf(D,id),rk=rankOf(D,id);if(s>=0)sm[s]|=1<<id;if(rk>=0&&rk<99)rm[rk]=(rm[rk]||0)|(1<<id)}
  const SC=[0,1,2,3].map(S=>Int32Array.from({length:D.N},(_,id)=>cardScore(D,id,S)));
  const wm=SC.map(t=>{let m=0;for(let id=0;id<D.N;id++)if(t[id]>=0)m|=1<<id;return m});
  const tot=[0,0,0,0];for(let id=0;id<D.N;id++){const s=suitOf(D,id);if(s>=0)tot[s]++}
  k={n:D.n,N:D.N,sm,rm,SC,wm,tot,doe:D.doe>=0?1<<D.doe:0,full:D.N>=31?-1:(1<<D.N)-1};
  CTX.set(D,k);return k;
}
/* counts the clues imply: a hand's suit counts add up to its size (without the Doe), a suit's counts add up to its size, tricks add up to n */
function implied(D,cl){
  const K=ctx(D),n=D.n,cs=cl.colSuits.map(a=>a.slice()),ct=cl.colTricks.slice();
  for(let ch=1;ch;){ch=0;
    if(!K.doe)for(let c=0;c<n;c++){let miss=-1,sum=0,m=0;for(let s=0;s<4;s++){if(cs[c][s]==null){m++;miss=s}else sum+=cs[c][s]}if(m===1){cs[c][miss]=n-sum;ch=1}}
    for(let s=0;s<4;s++){let miss=-1,sum=0,m=0;for(let c=0;c<n;c++){if(cs[c][s]==null){m++;miss=c}else sum+=cs[c][s]}if(m===1){cs[miss][s]=K.tot[s]-sum;ch=1}}
    {let miss=-1,sum=0,m=0;for(let c=0;c<n;c++){if(ct[c]==null){m++;miss=c}else sum+=ct[c]}if(m===1){ct[miss]=n-sum;ch=1}}
  }
  return {cs,ct};
}
function mkState(P){
  const K=ctx(P.D),{n,N}=K,cl=P.clues;
  const st={P,K,n,N,cand:new Int32Array(N).fill(K.full),placed:new Uint8Array(N),win:new Int8Array(n).fill(-1),dead:false,left:N,imp:implied(P.D,cl)};
  for(const [idx,id] of cl.starters){st.cand[idx]=1<<id;st.placed[idx]=1;st.left--}
  for(let r=0;r<n;r++)if(cl.rowWinners[r]!=null)st.win[r]=cl.rowWinners[r];
  return st;
}
const cloneState=s=>({P:s.P,K:s.K,n:s.n,N:s.N,cand:s.cand.slice(),placed:s.placed,win:s.win.slice(),dead:s.dead,left:s.left,imp:s.imp});
/* one card per square, each card somewhere */
function closeAll(st){
  const {cand,N,K}=st;let ch=false,again=true;
  while(again){again=false;let one=0;
    for(let i=0;i<N;i++){const m=cand[i];if(m===0){st.dead=true;return ch}if((m&(m-1))===0){if(one&m){st.dead=true;return ch}one|=m}}
    if(!one)break;
    for(let i=0;i<N;i++){const m=cand[i];if((m&(m-1))!==0&&(m&one)){const x=m&~one;cand[i]=x;ch=true;again=true;if(x===0){st.dead=true;return ch}}}
  }
  let u=0;for(let i=0;i<N;i++)u|=cand[i];
  if(u!==K.full)st.dead=true;
  return ch;
}
/* suit counts and voids of a hand */
function ruleCounts(st){
  const {cand,K,n}=st,cs=st.imp.cs,sm=K.sm;let ch=false;
  for(let c=0;c<n;c++)for(let s=0;s<4;s++){
    const v=cs[c][s];if(v==null)continue;
    const m=sm[s];let have=0,poss=0;
    for(let r=0;r<n;r++){const x=cand[r*n+c];if((x&~m)===0)have++;else if(x&m)poss++}
    if(have>v||have+poss<v){st.dead=true;return ch}
    if(!poss)continue;
    if(have===v){for(let r=0;r<n;r++){const i=r*n+c,x=cand[i];if((x&m)&&(x&~m)){cand[i]=x&~m;ch=true}}}
    else if(have+poss===v){for(let r=0;r<n;r++){const i=r*n+c,x=cand[i];if((x&m)&&(x&~m)){cand[i]=x&m;ch=true}}}
  }
  return ch;
}
/* the lead seat, the seat that sets the led suit and that suit, as far as the board shows them: [L,E,S] or null */
function rowInfo(st,r){
  const {cand,K,n}=st,L=r===0?0:st.win[r-1];
  if(L<0)return null;
  let E=L;
  if(K.doe){const m=cand[r*n+L];if(m===K.doe)E=(L+1)%n;else if(m&K.doe)return [L,-1,-1]}
  const mE=cand[r*n+E];let S=-1;
  for(let s=0;s<4;s++)if((mE&~K.sm[s])===0){S=s;break}
  return [L,E,S];
}
const minMax=(m,t)=>{let lo=1e9,hi=-1e9;for(;m;m&=m-1){const v=t[lowId(m)];if(v<lo)lo=v;if(v>hi)hi=v}return [lo,hi]};
/* follow suit, trick winners, and who can still win a trick */
function ruleRows(st,info){
  const {cand,K,n,win}=st,cl=st.P.clues;let ch=false;
  for(let r=0;r<n;r++){
    const inf=info[r],base=r*n;
    if(inf&&inf[2]>=0){
      const [L,E,S]=inf,sS=K.sm[S],ok=sS|K.doe;
      for(let c=0;c<n;c++){
        if(c===E||c===L)continue;
        const i=base+c,m=cand[i];
        if((m&ok)===0){
          for(let r2=r+1;r2<n;r2++){const j=r2*n+c,x=cand[j];if(x&sS){cand[j]=x&~sS;ch=true;if(!cand[j]){st.dead=true;return ch}}}
        }else{
          for(let r2=r+1;r2<n;r2++){const x=cand[r2*n+c];if((x&~sS)===0){const y=m&ok;if(y!==m){cand[i]=y;ch=true}break}}
        }
      }
    }
    const W=win[r];
    if(W>=0){
      const iW=base+W;let x=cand[iW];
      x&=~K.doe;
      if(cl.rowWinRank[r]!=null)x&=K.rm[cl.rowWinRank[r]]||0;
      if(cl.rowWinSuit[r]!=null)x&=K.sm[cl.rowWinSuit[r]];
      if(inf&&inf[2]>=0){
        const t=K.SC[inf[2]];let M=-1e9;
        for(let c=0;c<n;c++)if(c!==W){const lo=minMax(cand[base+c],t)[0];if(lo>M)M=lo}
        let y=0;for(let m=x;m;m&=m-1){const id=lowId(m);if(t[id]>M)y|=1<<id}
        x=y;
      }
      if(x!==cand[iW]){cand[iW]=x;ch=true}
      if(!x){st.dead=true;return ch}
      if(inf&&inf[2]>=0){
        const t=K.SC[inf[2]],hi=minMax(x,t)[1];
        for(let c=0;c<n;c++)if(c!==W){
          const m=cand[base+c];let y=0;
          for(let q=m;q;q&=q-1){const id=lowId(q);if(t[id]<hi)y|=1<<id}
          if(y!==m){cand[base+c]=y;ch=true;if(!y){st.dead=true;return ch}}
        }
      }
    }
  }
  return ch;
}
/* winners of completed tricks, tallies of tricks won, and the seats that can still win each open trick */
function ruleTricks(st,info){
  const {cand,K,n,win}=st,cl=st.P.clues,ct=st.imp.ct;let ch=false;
  for(let r=0;r<n;r++){
    const L=info[r]?info[r][0]:-1;
    let full=L>=0;
    for(let c=0;c<n&&full;c++)if(cand[r*n+c]&(cand[r*n+c]-1))full=false;
    if(!full)continue;
    const row=[];for(let c=0;c<n;c++)row.push(lowId(cand[r*n+c]));
    const w=trickWinner(st.P.D,row,L);
    if(win[r]<0){win[r]=w;ch=true}else if(win[r]!==w){st.dead=true;return ch}
    const wc=row[w];
    if(cl.rowWinRank[r]!=null&&rankOf(st.P.D,wc)!==cl.rowWinRank[r]){st.dead=true;return ch}
    if(cl.rowWinSuit[r]!=null&&suitOf(st.P.D,wc)!==cl.rowWinSuit[r]){st.dead=true;return ch}
  }
  const won=new Int8Array(n);
  for(let r=0;r<n;r++)if(win[r]>=0)won[win[r]]++;
  for(let c=0;c<n;c++)if(ct[c]!=null&&won[c]>ct[c]){st.dead=true;return ch}
  const cw=new Int32Array(n);
  for(let r=0;r<n;r++){
    if(win[r]>=0)continue;
    const inf=info[r];let mask=0;
    for(let c=0;c<n;c++){
      if(ct[c]!=null&&won[c]>=ct[c])continue;
      const x=cand[r*n+c];
      let can;
      if(inf&&inf[1]===c)can=true;
      else if(inf&&inf[2]>=0)can=(x&K.wm[inf[2]])!==0;
      else can=(x&~K.doe)!==0;
      if(can&&cl.rowWinRank[r]!=null&&!(x&K.rm[cl.rowWinRank[r]]))can=false;
      if(can&&cl.rowWinSuit[r]!=null&&!(x&K.sm[cl.rowWinSuit[r]]))can=false;
      if(can)mask|=1<<c;
    }
    cw[r]=mask;
    if(!mask){st.dead=true;return ch}
    if((mask&(mask-1))===0){win[r]=lowId(mask);won[win[r]]++;ch=true}
  }
  for(let c=0;c<n;c++){
    if(ct[c]==null)continue;
    const need=ct[c]-won[c];if(need<=0)continue;
    let k=0;for(let r=0;r<n;r++)if(win[r]<0&&(cw[r]>>c&1))k++;
    if(k<need){st.dead=true;return ch}
    if(k===need)for(let r=0;r<n;r++)if(win[r]<0&&(cw[r]>>c&1)){win[r]=c;won[c]++;ch=true}
  }
  return ch;
}
/* one round of every rule; true if anything changed */
function wave(st){
  let ch=closeAll(st);if(st.dead)return ch;
  if(ruleCounts(st))ch=true;if(st.dead)return ch;
  const info=[];for(let r=0;r<st.n;r++)info.push(rowInfo(st,r));
  if(ruleRows(st,info))ch=true;if(st.dead)return ch;
  const info2=[];for(let r=0;r<st.n;r++)info2.push(rowInfo(st,r));
  if(ruleTricks(st,info2))ch=true;if(st.dead)return ch;
  if(closeAll(st))ch=true;
  return ch;
}
/* follow the rules for up to `max` rounds; returns the rounds used */
function propagate(st,max){let w=0;while(w<max&&!st.dead){if(!wave(st))break;w++}return w}
/* a card with only one square left (tier 2) */
function hiddenSingle(st){
  const {cand,N}=st,where=new Int32Array(N);
  for(let i=0;i<N;i++)for(let m=cand[i];m;m&=m-1)where[lowId(m)]|=1<<i;
  for(let id=0;id<N;id++){
    const w=where[id];if(!w){st.dead=true;return null}
    if((w&(w-1))===0){const i=lowId(w);if(cand[i]!==(1<<id))return {i,id}}
  }
  return null;
}
/* the next placement the rules allow without supposing anything: {tier,i,id,cost}; cost = rounds of rules it took */
function findPlace(st){
  let cost=0;
  closeAll(st);
  for(;;){
    if(st.dead)return null;
    for(let i=0;i<st.N;i++)if(!st.placed[i]&&(st.cand[i]&(st.cand[i]-1))===0)return {tier:1,i,id:lowId(st.cand[i]),cost};
    const h=hiddenSingle(st);if(st.dead)return null;
    if(h)return {tier:2,i:h.i,id:h.id,cost};
    if(!wave(st))return null;
    cost++;
  }
}
/* tier 3: suppose one card in one square; if the rules break within a few rounds, that card does not go there */
function suppose(st){
  const {cand,N}=st,order=[];
  for(let i=0;i<N;i++){if(st.placed[i])continue;const c=bits(cand[i]);if(c>1&&c<=SUP_MAX)order.push([c,i])}
  order.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  for(const lim of SUP_ROUNDS){
    for(const [,i] of order){
      for(let m=cand[i];m;m&=m-1){
        const id=lowId(m),t=cloneState(st);
        t.cand[i]=1<<id;
        const w=propagate(t,lim);
        if(t.dead)return {i,id,cost:Math.max(1,w)};
      }
    }
  }
  return null;
}
const SUP_MAX=8,SUP_ROUNDS=[2,4,8];
/* the next step: a placement with the tier and cost of the reasoning behind it; {tier:4} if stuck, {tier:5} if the rules broke, null if done */
function nextMove(st){
  if(!st.left)return null;
  let m=findPlace(st),extra=0;const elims=[];
  while(!m){
    if(st.dead)return {tier:5};
    const s=suppose(st);if(!s)return {tier:4};
    st.cand[s.i]&=~(1<<s.id);elims.push([s.i,s.id]);extra+=s.cost;
    m=findPlace(st);
  }
  if(elims.length){m.elims=elims;m.cost+=extra;m.tier=3}
  return m;
}
const applyMove=(st,m)=>{st.cand[m.i]=1<<m.id;if(!st.placed[m.i]){st.placed[m.i]=1;st.left--}};
/* points a step adds to the difficulty score */
const stepPts=m=>m.tier===1?Math.floor(m.cost/3):m.tier===2?1+Math.floor(m.cost/3):m.tier===3?2+Math.ceil(m.cost/2):8;
/* solve from the clues alone: the stuck state (or null if the grid fills), the score and the steps taken */
function walk(P){
  const st=mkState(P);let sc=0,steps=0;const tiers=[0,0,0,0];
  for(;;){
    const m=nextMove(st);
    if(!m)return {stuck:null,sc,steps,tiers};
    if(m.tier>=4)return {stuck:st,sc,steps,tiers,dead:m.tier===5};
    sc+=stepPts(m);steps++;tiers[m.tier]++;applyMove(st,m);
  }
}

/* ===================== GENERATOR ===================== */
const LEVELS=[
  {name:'4×4',n:4},
  {name:'5×5',n:5},
  {name:'5×5 Doe',n:5,doe:true}
];
/* score bands: Stroll below a, Walk below b, Jog from b */
const SBAND={4:[7,15],5:[7,15],'5d':[8,17]};
const bandOf=L=>SBAND[L.n===4?4:L.doe?'5d':5];
const classOf=(L,sc)=>{const [a,b]=bandOf(L);return sc<a?0:sc<b?1:2};
const clueHandles=(D,cl)=>{
  const n=D.n,h=[];
  for(const idx of cl.starters.keys())h.push(['s',idx]);
  for(let r=0;r<n;r++)if(cl.rowWinners[r]!=null)h.push(['w',r]);
  for(let c=0;c<n;c++){for(let s=0;s<4;s++)if(cl.colSuits[c][s]!=null)h.push(['cs',c,s]);if(cl.colTricks[c]!=null)h.push(['ct',c])}
  return h;
};
function dealClues(D,sol,winners){
  const n=D.n;
  const full=[...Array(n)].map((_,c)=>{const cnt=[0,0,0,0];for(let tr=0;tr<n;tr++){const s=suitOf(D,sol[tr][c]);if(s>=0)cnt[s]++}return cnt});
  const tricks=[...Array(n)].map((_,c)=>winners.filter(x=>x===c).length);
  return {full,tricks,clues:{starters:new Map(),rowWinners:winners.slice(),rowWinRank:Array(n).fill(null),rowWinSuit:Array(n).fill(null),colSuits:full.map(a=>a.slice()),colTricks:tricks.slice()}};
}
/* drop / restore one clue; restoring a winner also clears its partial clues */
function dropClue(P,h){
  const cl=P.clues;
  if(h[0]==='s')cl.starters.delete(h[1]);else if(h[0]==='w')cl.rowWinners[h[1]]=null;
  else if(h[0]==='cs')cl.colSuits[h[1]][h[2]]=null;else cl.colTricks[h[1]]=null;
}
function putClue(P,h){
  const cl=P.clues,n=P.n;
  if(h[0]==='s')cl.starters.set(h[1],P.sol[Math.floor(h[1]/n)][h[1]%n]);
  else if(h[0]==='w'){cl.rowWinners[h[1]]=P.winners[h[1]];cl.rowWinRank[h[1]]=null;cl.rowWinSuit[h[1]]=null}
  else if(h[0]==='cs')cl.colSuits[h[1]][h[2]]=P.full[h[1]][h[2]];else cl.colTricks[h[1]]=P.tricks[h[1]];
}
/* the square worth giving as a starter when the rules are stuck: the one whose card frees the most other cards */
function pickStarter(P,stuck,r){
  const {cand,N}=stuck;let best=-1,bestG=-1;const total=a=>{let t=0;for(let i=0;i<N;i++)t+=bits(a[i]);return t},t0=total(cand);
  const order=shuffle([...Array(N).keys()],r);
  for(const i of order){
    if(stuck.placed[i])continue;
    const t=cloneState(stuck);t.cand[i]=1<<P.sol[Math.floor(i/P.n)][i%P.n];propagate(t,3);
    const g=t.dead?-1:t0-total(t.cand);
    if(g>bestG){bestG=g;best=i}
  }
  return best;
}
/* one attempt: the fewest clues the rules can solve from, then clues given back for the wanted difficulty.
   want: 0..2 aims for that difficulty or easier; null gives back `extra` clues (the daily plan). */
function squirrelTry(L,r,want,extra){
  const D=deckOf(L.n,L.doe),{sol,winners}=dealPlay(D,r),{full,tricks,clues}=dealClues(D,sol,winners);
  const P={D,n:L.n,L,sol,winners,full,tricks,clues};
  /* starters until the rules can finish, one at a time where they get stuck */
  let w=walk(P);
  for(let k=0;w.stuck&&k<D.N;k++){
    if(w.dead)return null;
    const i=pickStarter(P,w.stuck,r);if(i<0)return null;
    putClue(P,['s',i]);w=walk(P);
  }
  if(w.stuck)return null;
  /* prune in random order: a clue that is not needed goes; a winner may become a partial clue (rank or suit) */
  const removed=[];
  for(const h of shuffle(clueHandles(D,clues),r)){
    dropClue(P,h);
    let v=walk(P);
    if(!v.stuck){w=v;removed.push(h);continue}
    if(h[0]==='w'){
      const wc=sol[h[1]][winners[h[1]]],opts=shuffle(['rank','suit'],r);let kept=false;
      for(const o of opts){
        if(o==='rank'){clues.rowWinRank[h[1]]=rankOf(D,wc);if(rankOf(D,wc)>=99){clues.rowWinRank[h[1]]=null;continue}}else clues.rowWinSuit[h[1]]=suitOf(D,wc);
        v=walk(P);
        if(!v.stuck){w=v;kept=true;removed.push(h);break}
        clues.rowWinRank[h[1]]=null;clues.rowWinSuit[h[1]]=null;
      }
      if(kept)continue;
    }
    putClue(P,h);
  }
  /* give clues back: last removed first (the ones that were hardest to do without) */
  const spare=removed.reverse(),apply=m=>{for(const h of removed)dropClue(P,h);for(const h of spare.slice(0,m))putClue(P,h);const v=walk(P);return v};
  let m=0;
  /* partial clues were dropped above with their winner; apply() rebuilds the clue set from the minimal one each time */
  const minimal={cl:{starters:new Map(clues.starters),rowWinners:clues.rowWinners.slice(),rowWinRank:clues.rowWinRank.slice(),rowWinSuit:clues.rowWinSuit.slice(),colSuits:clues.colSuits.map(a=>a.slice()),colTricks:clues.colTricks.slice()}};
  const at=k=>{
    P.clues={starters:new Map(minimal.cl.starters),rowWinners:minimal.cl.rowWinners.slice(),rowWinRank:minimal.cl.rowWinRank.slice(),rowWinSuit:minimal.cl.rowWinSuit.slice(),colSuits:minimal.cl.colSuits.map(a=>a.slice()),colTricks:minimal.cl.colTricks.slice()};
    for(const h of spare.slice(0,k))putClue(P,h);
    return walk(P);
  };
  let res=at(0);
  if(res.stuck)return null;
  if(want!=null&&want>=0){
    if(classOf(L,res.sc)>want){
      let lo=1,hi=spare.length,bestK=-1;
      while(lo<=hi){const mid=(lo+hi)>>1,t=at(mid);if(!t.stuck&&classOf(L,t.sc)<=want){bestK=mid;hi=mid-1}else lo=mid+1}
      m=bestK<0?spare.length:bestK;
    }
  }else m=Math.min(extra||0,spare.length);
  res=at(m);
  if(res.stuck)return null;
  P.score=res.sc;P.diff=classOf(L,res.sc);P.tiers=res.tiers;P.steps=res.steps;
  return P;
}
/* range: [lo,hi] score the puzzle must land in (the daily plan); the attempt closest to it is kept after 80 tries */
function squirrelMake(L,r,want,extra,range){
  let best=null,bd=1e9;
  for(let t=0;t<(range?80:200);t++){
    const P=squirrelTry(L,r,want,extra);if(!P)continue;
    if(!range)return P;
    const d=P.score<range[0]?range[0]-P.score:P.score>range[1]?P.score-range[1]:0;
    if(!d)return P;
    if(d<bd){bd=d;best=P}
  }
  return best;/* null when nothing came out: never publish a puzzle that needs a reveal */
}
/*ENDGEN*/

/* ---- the weekly plan: each weekday names a level and how many spare clues the daily gets back (more = milder).
   Hard and easy days take turns instead of climbing through the week, and never two Jog days in a row. ---- */
const WEEK=[
  {lv:0,extra:4,range:[11,14]},/* Sun: Walk */
  {lv:1,extra:0,range:[18,22]},/* Mon: Jog */
  {lv:1,extra:4,range:[12,14]},/* Tue: Walk */
  {lv:0,extra:9,range:[7,10]},/* Wed: Walk */
  {lv:2,extra:0,range:[19,27]},/* Thu: Jog, Doe */
  {lv:0,extra:12,range:[2,6]},/* Fri: Stroll */
  {lv:1,extra:0,range:[15,18]}/* Sat: Jog */
];
const recipeFor=d=>WEEK[d.getDay()];
const dateOfDay=day=>new Date(Math.floor(day/10000),Math.floor(day/100)%100-1,day%100);
const recipeForDay=day=>recipeFor(dateOfDay(day));
const levelForDay=day=>recipeForDay(day).lv;
function buildDaily(day,seed){
  const rec=recipeForDay(day),P=squirrelMake(LEVELS[rec.lv],rng(seed),null,rec.extra,rec.range);
  if(P)P.lv=rec.lv;
  return P;
}

/* ---- saved dailies ---- */
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)};
const VER=hash([rng,shuffle,pick,deckOf,suitOf,rankOf,cardScore,effLead,trickWinner,legalPlays,validGame,dealPlay,bits,lowId,ctx,implied,mkState,cloneState,closeAll,ruleCounts,rowInfo,minMax,ruleRows,ruleTricks,wave,propagate,hiddenSingle,findPlace,suppose,nextMove,applyMove,stepPts,walk,clueHandles,dealClues,dropClue,putClue,pickStarter,squirrelTry,squirrelMake,classOf,bandOf,recipeFor,buildDaily].map(String).join('\n')+JSON.stringify([LEVELS,SBAND,WEEK,SUP_MAX,SUP_ROUNDS]));
const pack=(P,lv)=>({lv,sol:P.sol.flat().map(x=>x.toString(36)).join(''),st:[...P.clues.starters.keys()],w:P.clues.rowWinners,wr:P.clues.rowWinRank,ws:P.clues.rowWinSuit,cs:P.clues.colSuits,ct:P.clues.colTricks,score:P.score,diff:P.diff});
/* returns the puzzle, or null if the saved data is malformed or does not hold together (a damaged save is rebuilt, not trusted) */
function unpack(d,lv){
  try{
    const L=LEVELS[lv];if(!L||!d||d.lv!==lv)return null;
    const n=L.n,N=n*n,D=deckOf(n,L.doe);
    if(typeof d.sol!=='string'||d.sol.length!==N||!(d.diff>=0&&d.diff<=2)||!(d.score>=0))return null;
    const flat=[...d.sol].map(ch=>parseInt(ch,36));
    const sol=Array.from({length:n},(_,r)=>flat.slice(r*n,r*n+n));
    if(!validGame(D,sol))return null;
    const winners=[];let lead=0;
    for(let r=0;r<n;r++){lead=trickWinner(D,sol[r],lead);winners.push(lead)}
    const full=[...Array(n)].map((_,c)=>{const cnt=[0,0,0,0];for(let tr=0;tr<n;tr++){const s=suitOf(D,sol[tr][c]);if(s>=0)cnt[s]++}return cnt});
    const tricks=[...Array(n)].map((_,c)=>winners.filter(x=>x===c).length);
    const starters=new Map();
    if(!Array.isArray(d.st))return null;
    for(const i of d.st){if(!Number.isInteger(i)||i<0||i>=N)return null;starters.set(i,sol[Math.floor(i/n)][i%n])}
    const ok=(a,len)=>Array.isArray(a)&&a.length===len;
    if(!ok(d.w,n)||!ok(d.wr,n)||!ok(d.ws,n)||!ok(d.cs,n)||!ok(d.ct,n))return null;
    for(let r=0;r<n;r++){
      if(d.w[r]!=null&&d.w[r]!==winners[r])return null;
      const wc=sol[r][winners[r]];
      if(d.wr[r]!=null&&d.wr[r]!==rankOf(D,wc))return null;
      if(d.ws[r]!=null&&d.ws[r]!==suitOf(D,wc))return null;
    }
    for(let c=0;c<n;c++){
      if(!ok(d.cs[c],4)||(d.ct[c]!=null&&d.ct[c]!==tricks[c]))return null;
      for(let s=0;s<4;s++)if(d.cs[c][s]!=null&&d.cs[c][s]!==full[c][s])return null;
    }
    const P={D,n,L,sol,winners,full,tricks,lv,score:d.score,diff:d.diff,clues:{starters,rowWinners:d.w,rowWinRank:d.wr,rowWinSuit:d.ws,colSuits:d.cs,colTricks:d.ct}};
    return P;
  }catch(e){return null}
}

/* ---- hints: the step engine as the page uses it ---- */
const PLAYERS=['Andy','Bart','Coby','Didi','Evan'];
/* name(id) gives a card's display name. Returns {kind,...} like the page expects, or null when the board is complete. */
function squirrelStep(P,board,name){
  const D=P.D,n=D.n,cl=P.clues,rc=(r,c)=>`Trick ${r+1}, Player ${PLAYERS[c]}`;
  const near=(r,c)=>{const o=[];for(let k=0;k<n;k++){if(k!==c&&board[r][k]>=0)o.push(r*n+k);if(k!==r&&board[k][c]>=0)o.push(k*n+c)}return o};
  const wrong=[];
  for(let r=0;r<n;r++)for(let c=0;c<n;c++){const v=board[r][c];if(v>=0&&!cl.starters.has(r*n+c)&&v!==P.sol[r][c])wrong.push([r,c])}
  if(wrong.length)return {kind:'clearWrong',cells:wrong,reason:[],msg:`Removed ${wrong.length} card${wrong.length>1?'s':''} that cannot be part of the solution.`};
  const st=mkState(P);
  for(let r=0;r<n;r++)for(let c=0;c<n;c++){const v=board[r][c],i=r*n+c;if(v>=0&&!st.placed[i]){st.cand[i]=1<<v;st.placed[i]=1;st.left--}}
  const m=nextMove(st);
  if(!m)return null;
  if(m.tier<4){
    const r=Math.floor(m.i/n),c=m.i%n,card=m.id,what=name(card),at=rc(r,c);
    let msg;
    if(m.tier===1)msg=`Only ${what} fits at ${at} given the deck, suit voids, follow-suit rules, and trick winner.`;
    else if(m.tier===2)msg=`${what} has only one legal square left in the grid: ${at}.`;
    else{const [ei,eid]=m.elims[m.elims.length-1],er=Math.floor(ei/n),ec=ei%n;
      msg=`If ${name(eid)} were at ${rc(er,ec)}, the follow-suit, winner and count rules would break within a few steps, so it cannot go there. That leaves ${what} at ${at}.`}
    return {kind:'place',tier:m.tier,r,c,card,reason:near(r,c),msg};
  }
  for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(board[r][c]<0){
    const card=P.sol[r][c];
    return {kind:'place',tier:4,r,c,card,reason:[],msg:`No short deduction was found from here, so ${name(card)} was placed at ${rc(r,c)}.`};
  }
  return null;
}
const api={VER,LEVELS,WEEK,SBAND,PLAYERS,rng,deckOf,suitOf,rankOf,cardScore,trickWinner,effLead,legalPlays,validGame,dealPlay,solveSquirrelTricks,
  mkState,cloneState,wave,propagate,nextMove,applyMove,walk,stepPts,classOf,squirrelTry,squirrelMake,squirrelStep,recipeForDay,levelForDay,buildDaily,pack,unpack};
root.SquirrelCore=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof self!=='undefined'?self:globalThis);
