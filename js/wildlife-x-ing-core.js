/* Wildlife X-ing core: rules, solver, generator. No DOM, so it loads in a page or Node.
   An animal is a window on a lane: the ordered cells it can ever cover. A burrow pair sits on two squares of the
   board, each with one mouth, so a lane may carry on from the other burrow and head a different way. */
(function(root){
const N=6,DIRS=[[0,-1],[1,0],[0,1],[-1,0]]; /* U R D L */
const inB=(x,y)=>x>=0&&y>=0&&x<N&&y<N;

/* each burrow fills a square and has one mouth, on the side it names. Gives [this one, the other one] */
const burrowAt=(p,x,y)=>{for(const pair of p.burrows||[])for(const [a,b] of [pair,[pair[1],pair[0]]])if(a.x===x&&a.y===y)return [a,b];return null};
function lane(p,c){
  const d=c.axis==='h'?1:2,seen=new Set([(c.y*N+c.x)*4+d]);
  const walk=(x,y,dir,back)=>{const out=[];
    for(;;){let nx=x+DIRS[dir][0],ny=y+DIRS[dir][1],nd=dir;
      if(!inB(nx,ny))break;
      const b=burrowAt(p,nx,ny);
      if(b){const [mouth,far]=b;if(mouth.side!==(nd+2)%4)break;
        nx=far.x+DIRS[far.side][0];ny=far.y+DIRS[far.side][1];nd=far.side;if(!inB(nx,ny)||burrowAt(p,nx,ny))break}
      const mark=(ny*N+nx)*4+(back?(nd+2)%4:nd);if(seen.has(mark))break;seen.add(mark);
      out.push({cell:ny*N+nx,from:dir,to:nd});x=nx;y=ny;dir=nd}
    return out};
  const fwd=walk(c.x,c.y,d,false),back=walk(c.x,c.y,(d+2)%4,true);
  const cells=[...back.map(v=>v.cell).reverse(),c.y*N+c.x,...fwd.map(v=>v.cell)],start=back.length;
  /* dirs[i]: screen direction of a forward step from cells[i]. rdirs[i]: of a backward step. A burrow can make
     these something other than opposites */
  const dirs=[],rdirs=[];
  fwd.forEach((v,k)=>{dirs[start+k]=v.from;rdirs[start+k+1]=(v.to+2)%4});
  back.forEach((v,k)=>{rdirs[start-k]=v.from;dirs[start-k-1]=(v.to+2)%4});
  return {cells,dirs,rdirs,start};
}
/* the screen direction an animal is heading when it reaches the far end of a lane */
const heading=t=>(t.rdirs[t.cells.length-1]+2)%4;
/* true when the far end of a lane is on the edge of the board and points off it */
const leaves=t=>{const c=t.cells[t.cells.length-1],d=heading(t);return !inB(c%N+DIRS[d][0],Math.floor(c/N)+DIRS[d][1])};

/* per animal and offset: the two 18-bit halves of the cells covered, or null if the animal would overlap itself */
function compile(p){
  const lanes=p.animals.map(c=>lane(p,c));
  const masks=lanes.map((t,i)=>{const len=p.animals[i].len,out=[];
    for(let o=0;o+len<=t.cells.length;o++){let lo=0,hi=0,ok=true;
      if(t.cells.slice(o,o+len).some(v=>(p.walls||[]).includes(v)))ok=false;
      for(const v of t.cells.slice(o,o+len)){const bit=1<<(v%18);if((v<18?lo:hi)&bit)ok=false;if(v<18)lo|=bit;else hi|=bit}
      out.push(ok?[lo,hi]:null)}
    return out});
  return {p,lanes,masks};
}
/* doves: two one-square birds after the animals in the state, each as [square, heading] */
const doved=g=>!!g.p.doves;
const start=g=>{const s=g.lanes.map(t=>t.start);for(const d of g.p.doves||[])s.push(d.y*N+d.x,d.h);return s};
const cellsOf=(g,i,o)=>g.lanes[i].cells.slice(o,o+g.p.animals[i].len);
/* animal 0 is the hero; the exit is the far end of its lane */
const won=(g,s)=>s[0]+g.p.animals[0].len===g.lanes[0].cells.length;

function fits(g,s,i,o){
  const m=g.masks[i][o],n=g.masks.length;if(!m)return false;
  for(let k=0;k<n;k++){if(k===i)continue;const q=g.masks[k][s[k]];if(q[0]&m[0]||q[1]&m[1])return false}
  if(doved(g))for(const c of [s[n],s[n+2]])if((c<18?m[0]:m[1])&(1<<(c%18)))return false;
  return true;
}
const taken=(g,s,c)=>(g.p.walls||[]).includes(c)||g.masks.some((m,k)=>(c<18?m[s[k]][0]:m[s[k]][1])&(1<<(c%18)));
/* where a dove at square c heading h lands after one hop in screen direction d, as [square, heading], or null. A
   burrow takes a dove only through its mouth, and sets it down in front of the other one, turned to match */
function fly(g,c,h,d){
  let x=c%N+DIRS[d][0],y=Math.floor(c/N)+DIRS[d][1];
  if(!inB(x,y))return null;
  const b=burrowAt(g.p,x,y);
  if(!b)return [y*N+x,h];
  const [mouth,far]=b;if(mouth.side!==(d+2)%4)return null;
  x=far.x+DIRS[far.side][0];y=far.y+DIRS[far.side][1];
  if(!inB(x,y)||burrowAt(g.p,x,y))return null;
  return [y*N+x,(h+far.side-d+4)%4];
}
/* one command for the pair: rel is 0 forward, 1 right, 2 back, 3 left of each dove's own heading. Both or neither. */
function flock(g,s,rel){
  const n=g.masks.length,a=fly(g,s[n],s[n+1],(s[n+1]+rel)%4),b=fly(g,s[n+2],s[n+3],(s[n+3]+rel)%4);
  if(!a||!b||a[0]===b[0]||(a[0]===s[n+2]&&b[0]===s[n])||taken(g,s,a[0])||taken(g,s,b[0]))return null;
  const t=s.slice(0,n);t.push(a[0],a[1],b[0],b[1]);return t;
}
/* true when s is a legal position of this puzzle */
function legal(g,s){
  const n=g.masks.length;
  if(s.length!==n+(doved(g)?4:0)||!s.every(Number.isInteger))return false;
  if(doved(g)&&!([s[n],s[n+2]].every(c=>c>=0&&c<N*N)&&[s[n+1],s[n+3]].every(h=>h>=0&&h<4)&&s[n]!==s[n+2]&&![s[n],s[n+2]].some(c=>(g.p.walls||[]).includes(c)||burrowAt(g.p,c%N,Math.floor(c/N)))))return false;
  for(let i=0;i<n;i++)if(!(s[i]>=0&&s[i]<g.masks[i].length&&fits(g,s,i,s[i])))return false;
  return true;
}
/* animal i<n: delta is +1 forward or -1 back along its lane. i>=n is a dove: delta is the command for the pair */
function slide(g,s,i,delta){
  if(i>=g.masks.length)return flock(g,s,delta);
  if(!fits(g,s,i,s[i]+delta))return null;const t=s.slice();t[i]+=delta;return t}
/* screen direction that slides animal i by delta, or -1 */
function dirOf(g,s,i,delta){const n=g.masks.length;if(i>=n)return (s[n+1+2*(i-n)]+delta)%4;
  const t=g.lanes[i],o=s[i];
  if(delta>0){const v=t.dirs[o+g.p.animals[i].len-1];return v===undefined?-1:v}
  return o>0?t.rdirs[o]:-1}

/* which way animal i slides (+1, -1, or 0 for neither) when pushed or pulled in screen direction d, so that either part
   of an animal that is partly through a burrow works. When one of its squares is held, only the way that square can
   travel counts. Otherwise (arrow keys) the leading and trailing ends are tried first, then each square */
function steer(g,s,i,d,cell){
  const t=g.lanes[i],o=s[i],held=cellsOf(g,i,o).indexOf(cell);
  const at=k=>{const f=t.dirs[o+k],b=t.rdirs[o+k];
    if((f===undefined?(b+2)%4:f)===d&&slide(g,s,i,1))return 1;
    if((b===undefined?(f+2)%4:b)===d&&slide(g,s,i,-1))return -1;
    return 0};
  if(held>=0)return at(held);
  if(dirOf(g,s,i,1)===d)return 1;
  if(dirOf(g,s,i,-1)===d)return -1;
  for(let k=0;k<g.p.animals[i].len;k++)if(at(k))return at(k);
  return 0;
}

/* breadth first over moves (one animal, any distance, one way). Returns [{i,delta,count}], or null when there is no
   solution or more than cap positions would be needed */
function solve(g,from,cap=200000){
  const first=from||start(g);if(won(g,first))return [];
  const key=s=>String.fromCharCode.apply(null,s),prev=new Map([[key(first),null]]);let q=[first];
  while(q.length){const next=[];
    for(const s of q){const sk=key(s);
      const n=g.masks.length;
      for(let i=0;i<n+(doved(g)?1:0);i++)for(const delta of i<n?[1,-1]:[0,1,2,3]){
        let t=s;
        for(let count=1;count<=36&&(t=slide(g,t,i,delta));count++){
          const k=key(t);if(prev.has(k))continue;
          prev.set(k,{from:sk,i,delta,count});
          if(won(g,t)){const path=[];for(let e=prev.get(k);e;e=prev.get(e.from))path.push(e);return path.reverse()}
          next.push(t)}
      }
      if(prev.size>cap)return null}
    q=next}
  return null;
}

/* fewest moves for Stroll, Walk and Jog */
const BANDS=[[5,7],[8,11],[12,40]];
const LEVELS=[{name:'Classic'},{name:'Burrows',burrows:true},{name:'Doves',burrows:true,doves:true}];
const int=(r,n)=>Math.floor(r()*n);
/* the squares an animal would start on, or null if it would hang off the board */
function span(x,y,axis,len){const cs=[];for(let k=0;k<len;k++){const cx=x+(axis==='h'?k:0),cy=y+(axis==='v'?k:0);if(!inB(cx,cy))return null;cs.push(cy*N+cx)}return cs}
/* add animals on free squares until there are want of them. skip(x,y,axis) rules some placements out */
function fill(r,animals,used,want,skip){
  for(let t=0;t<120&&animals.length<want;t++){
    const axis=r()<.5?'v':'h',len=r()<.75?2:3,x=int(r,N),y=int(r,N);
    if(skip(x,y,axis))continue;
    const cs=span(x,y,axis,len);
    if(!cs||cs.some(c=>used.has(c)))continue;
    cs.forEach(c=>used.add(c));animals.push({x,y,axis,len});
  }
}
/* rocks go down before the other animals, off the fox's lane */
function rocks(r,used,road,many){const walls=[];
  for(let t=0;t<30&&walls.length<many;t++){const c=int(r,N*N);if(!used.has(c)&&!road.has(c)){used.add(c);walls.push(c)}}
  return walls}

/* Classic: plain Rush Hour with rocks. The fox is on the third row and leaves to the right */
function classic(r){
  const hr=2,animals=[{x:int(r,2),y:hr,axis:'h',len:2}],used=new Set(span(animals[0].x,hr,'h',2));
  const walls=rocks(r,used,new Set(lane({},animals[0]).cells),1+int(r,2));
  fill(r,animals,used,9+int(r,4),(x,y,axis)=>axis==='h'&&y===hr);
  return {n:N,animals,walls};
}
/* true if, after some moves, a dove or an animal can go through the second burrow pair */
function usable(g,cap=4000){
  const pair=g.p.burrows[1],n=g.masks.length,front=m=>(m.y+DIRS[m.side][1])*N+m.x+DIRS[m.side][0],[a,b]=pair.map(front);
  const first=start(g),seen=new Set([first.join()]),queue=[first];
  for(let q=0;q<queue.length&&seen.size<cap;q++){const s=queue[q];
    for(let i=0;i<n+(doved(g)?1:0);i++)for(const delta of i<n?[1,-1]:[0,1,2,3]){
      const t=slide(g,s,i,delta);if(!t)continue;
      if(i<n){const c=cellsOf(g,i,t[i]);if(c.some((v,k)=>(v===a&&c[k+1]===b)||(v===b&&c[k+1]===a)))return true}
      else for(const k of [n,n+2]){const d=(s[k+1]+delta)%4,x=s[k]%N+DIRS[d][0],y=Math.floor(s[k]/N)+DIRS[d][1];
        if(pair.some(m=>m.x===x&&m.y===y))return true}
      const key=t.join();if(!seen.has(key)){seen.add(key);queue.push(t)}
    }
  }
  return false;
}

/* Burrows and Doves: the fox's row runs into a mouth, and the other mouth sends it up or down a column to the exit */
function burrowed(r,want,dove,stumps){
  const hr=1+int(r,4),mx=3+int(r,3),pairs=dove?(stumps?2:1):want===2&&r()<.5?2:1;
  const animals=[{x:int(r,2),y:hr,axis:'h',len:2}],used=new Set(span(animals[0].x,hr,'h',2)),burrows=[];
  const dig=(x,y,side)=>{const fx=x+DIRS[side][0],fy=y+DIRS[side][1];
    if(!inB(x,y)||!inB(fx,fy)||used.has(y*N+x)||burrowAt({burrows},x,y)||burrowAt({burrows},fx,fy))return null;
    if(burrows.some(pair=>pair.some(m=>m.x+DIRS[m.side][0]===x&&m.y+DIRS[m.side][1]===y)))return null;
    return {x,y,side}};
  const front=m=>(m.y+DIRS[m.side][1])*N+m.x+DIRS[m.side][0];
  const pair=(a,b)=>{if(!a||!b||(a.x===b.x&&a.y===b.y))return false;
    burrows.push([a,b]);if([a,b].some(m=>burrowAt({burrows},front(m)%N,Math.floor(front(m)/N)))){burrows.pop();return false}
    used.add(a.y*N+a.x);used.add(b.y*N+b.x);return true};
  const up=r()<.5,col=int(r,N),row=up?2+int(r,4):int(r,4);
  if(row===hr||!pair(dig(mx,hr,3),dig(col,row,up?0:2)))return null;
  if(pairs===2&&!pair(dig(int(r,N),int(r,N),int(r,4)),dig(int(r,N),int(r,N),int(r,4))))return null;
  const road=lane({burrows},animals[0]);
  if(!leaves(road))return null;
  /* on Doves boards, rocks also stay off the squares in front of the stumps */
  const keep=new Set(road.cells);if(dove&&stumps)burrows[1].forEach(m=>keep.add(front(m)));
  const walls=rocks(r,used,keep,pairs===2?1:1+int(r,2));
  fill(r,animals,used,dove?6+int(r,3):7+int(r,4),(x,y,axis)=>(axis==='v'&&x===col)||(axis==='h'&&y===hr));
  const p={n:N,animals,burrows,walls};
  /* in Burrows a second pair has to be on some animal's way. In Doves the birds can use it too */
  if(!dove&&pairs===2&&!animals.slice(1).some(a=>{const c=lane(p,a).cells;return burrows[1].every(m=>c.includes(front(m)))}))return null;
  if(!dove)return p;
  /* two doves facing the same way, in different rows and different columns */
  const free=[];for(let c=0;c<N*N;c++)if(!used.has(c))free.push(c);
  const a=free[int(r,free.length)],far=free.filter(c=>c%N!==a%N&&Math.floor(c/N)!==Math.floor(a/N));if(!far.length)return null;
  const h=int(r,4);
  p.doves=[a,far[int(r,far.length)]].map(c=>({x:c%N,y:Math.floor(c/N),h}));
  return p;
}
const layout=(lv,r,want,stumps)=>LEVELS[lv].burrows?burrowed(r,want,!!LEVELS[lv].doves,stumps):classic(r);
const rate=p=>p.opt<=BANDS[0][1]?0:p.opt<=BANDS[1][1]?1:2;
/* want: 0..2, or null for any. Depends only on (lv, r, want), so a code always rebuilds its puzzle. */
function make(lv,r,want){
  const [lo,hi]=want==null||want<0?[BANDS[0][0],BANDS[2][1]]:BANDS[want];
  /* one Doves board in three, Walk and up, gets the stump pair. Settled once, so rejected layouts do not thin it out */
  const stumps=!!LEVELS[lv].doves&&want!==0&&r()<1/3;
  for(let t=0;t<(stumps?40000:4000);t++){
    const p=layout(lv,r,want,stumps);if(!p)continue;
    const g=compile(p),sol=solve(g,null,25000);
    if(!sol||sol.length<lo||sol.length>hi)continue;
    if(p.doves){
      /* the doves have to be moved, one of them has to be turned by the burrow, and without them the fox gets out sooner */
      if(!sol.some(m=>m.i===p.animals.length))continue;
      let q=start(g),turned=false;
      for(const m of sol)for(let k=0;k<m.count;k++){q=slide(g,q,m.i,m.delta);turned=turned||q[q.length-3]!==q[q.length-1]}
      if(!turned)continue;
      const bare=solve(compile({...p,doves:undefined}),null,25000);if(!bare||bare.length>=sol.length)continue;
      if(stumps&&!usable(g))continue;
    }
    return {...p,lv,opt:sol.length};
  }
  return null;
}
const api={N,LEVELS,BANDS,compile,doved,start,cellsOf,won,legal,slide,dirOf,steer,solve,make,rate};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.WildlifeXingCore=api;
})(typeof window!=='undefined'?window:this);
