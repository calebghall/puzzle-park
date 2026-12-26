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

/* a pair is straight when its mouths face opposite ways, so whatever goes through keeps its heading. Any other pair turns */
const straight=([a,b])=>b.side===(a.side+2)%4;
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
  const [mouth,far]=b;if(g.grounded||mouth.side!==(d+2)%4)return null;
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
   solution within depth moves or more than cap positions would be needed */
function solve(g,from,cap=200000,depth=Infinity){
  const first=from||start(g);if(won(g,first))return [];
  if(g.masks.reduce((a,m)=>a*m.length,doved(g)?DOVES*DOVES:1)<=Number.MAX_SAFE_INTEGER)return sweep(g,first,cap,depth);
  const key=s=>String.fromCharCode.apply(null,s),prev=new Map([[key(first),null]]);let q=[first];
  for(let d=0;q.length&&d<depth;d++){const next=[];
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

/* the same search, much faster: a position is one number, one mixed radix digit per animal and one for each dove
   (square and heading). It visits positions in the same order as the search above, so both give the same answer */
const DOVES=N*N*4;
function sweep(g,first,cap,depth){
  const M=g.masks,n=M.length,birds=doved(g),place=[];let size=1;
  for(let i=0;i<n;i++){place.push(size);size*=M[i].length}
  const goal=M[0].length-1,perch=(a,h,b,j)=>(a*4+h+(b*4+j)*DOVES)*size;
  const from=first.slice(0,n).reduce((a,o,i)=>a+o*place[i],0)+(birds?perch(...first.slice(n)):0);
  const keys=[from],back=[-1],how=[0],prev=new Set(keys),s=first.slice(),rocky=[0,0];
  for(const c of g.p.walls||[])rocky[c<18?0:1]|=1<<(c%18);
  /* every hop a lone dove could make, worked out once: hop[(square*4+heading)*4+command] */
  const hop=[];if(birds)for(let v=0;v<DOVES;v++)for(let rel=0;rel<4;rel++)hop.push(fly(g,v>>2,v&3,((v&3)+rel)%4));
  const add=(k,head,i,delta,count)=>{prev.add(k);keys.push(k);back.push(head);how.push({i,delta,count})};
  const trace=()=>{const path=[];for(let e=keys.length-1;e;e=back[e])path.push(how[e]);return path.reverse()};
  for(let d=0,head=0;head<keys.length&&d<depth;d++){
    for(const end=keys.length;head<end;head++){
      const key=keys[head];let lo=0,hi=0,rest=key;
      for(let i=0;i<n;i++){const o=rest%M[i].length;rest=(rest-o)/M[i].length;s[i]=o;lo|=M[i][o][0];hi|=M[i][o][1]}
      let u=0,v=0,dlo=0,dhi=0;
      if(birds){u=rest%DOVES;v=(rest-u)/DOVES;for(const c of [u>>2,v>>2])if(c<18)dlo|=1<<c;else dhi|=1<<(c-18)}
      for(let i=0;i<n;i++){
        const at=s[i],ol=lo^M[i][at][0]|dlo,oh=hi^M[i][at][1]|dhi;
        for(let delta=1;delta>=-1;delta-=2)for(let o=at+delta,count=1;o>=0&&o<M[i].length;o+=delta,count++){
          const m=M[i][o];if(!m||ol&m[0]||oh&m[1])break;
          const k=key+(o-at)*place[i];if(prev.has(k))continue;
          add(k,head,i,delta,count);
          if(!i&&o===goal)return trace();
        }
      }
      if(birds){const bl=lo|rocky[0],bh=hi|rocky[1],free=c=>!((c<18?bl:bh)&(1<<(c%18)));
        for(let rel=0;rel<4;rel++){let a=u,b=v;
          for(let count=1;count<=36;count++){
            const x=hop[a*4+rel],y=hop[b*4+rel];
            if(!x||!y||x[0]===y[0]||(x[0]===b>>2&&y[0]===a>>2)||!free(x[0])||!free(y[0]))break;
            a=x[0]*4+x[1];b=y[0]*4+y[1];
            const k=key%size+(a+b*DOVES)*size;if(!prev.has(k))add(k,head,n,rel,count);
          }
        }
      }
      if(prev.size>cap)return null}
  }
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
/* true if, after some moves, an animal can go through the second burrow pair */
function usable(g,cap=4000){
  const n=g.masks.length,first=start(g),seen=new Set([first.join()]),queue=[first];
  for(let q=0;q<queue.length&&seen.size<cap;q++){const s=queue[q];
    for(let i=0;i<n+(doved(g)?1:0);i++)for(const delta of i<n?[1,-1]:[0,1,2,3]){
      const t=slide(g,s,i,delta);if(!t)continue;
      if(i&&i<n&&astride(g,i,t[i]))return true;
      const key=t.join();if(!seen.has(key)){seen.add(key);queue.push(t)}
    }
  }
  return false;
}

/* the square in front of a mouth */
const front=m=>(m.y+DIRS[m.side][1])*N+m.x+DIRS[m.side][0];
/* a burrow at (x,y) with its mouth on side, or null if it does not fit among those already dug */
function dig(burrows,used,x,y,side){
  const fx=x+DIRS[side][0],fy=y+DIRS[side][1];
  if(!inB(x,y)||!inB(fx,fy)||used.has(y*N+x)||burrowAt({burrows},x,y)||burrowAt({burrows},fx,fy))return null;
  if(burrows.some(pair=>pair.some(m=>front(m)===y*N+x)))return null;
  return {x,y,side};
}
/* adds burrows a and b as a pair, unless either is missing or one mouth faces straight into the other burrow */
function join(burrows,used,a,b){
  if(!a||!b||(a.x===b.x&&a.y===b.y))return false;
  burrows.push([a,b]);
  if([a,b].some(m=>burrowAt({burrows},front(m)%N,Math.floor(front(m)/N)))){burrows.pop();return false}
  used.add(a.y*N+a.x);used.add(b.y*N+b.x);return true;
}

/* two doves facing the same way, in different rows and different columns. Null if there is no room */
function roost(r,p,used){
  const free=[];for(let c=0;c<N*N;c++)if(!used.has(c))free.push(c);
  const a=free[int(r,free.length)],far=free.filter(c=>c%N!==a%N&&Math.floor(c/N)!==Math.floor(a/N));if(!far.length)return null;
  const h=int(r,4);
  p.doves=[a,far[int(r,far.length)]].map(c=>({x:c%N,y:Math.floor(c/N),h}));
  return p;
}

/* the fox's mounds, the first pair. Its row runs into a mouth. A turning pair sends it up or down a column to the exit, a
   straight pair on along another row to the right edge. Returns the squares no other animal may be laid on along the way,
   or null if the pair does not fit */
function mounds(r,burrows,used,hr,mx,flat){
  let col,row,side;
  if(flat){col=int(r,N-1);row=int(r,N);side=1}
  else{const up=r()<.5;col=int(r,N);row=up?2+int(r,4):int(r,4);side=up?0:2}
  if(row===hr||!join(burrows,used,dig(burrows,used,mx,hr,3),dig(burrows,used,col,row,side)))return null;
  return (x,y,axis)=>(axis==='h'&&(y===hr||(flat&&y===row)))||(!flat&&axis==='v'&&x===col);
}
/* a second pair anywhere, of the kind asked for */
function stumps(r,burrows,used,flat){
  const side=int(r,4),other=(side+(flat?2:[0,1,3][int(r,3)]))%4;
  return join(burrows,used,dig(burrows,used,int(r,N),int(r,N),side),dig(burrows,used,int(r,N),int(r,N),other));
}

/* Burrows and Doves on Stroll: the fox's row runs into a mound */
function burrowed(r,dove,flat){
  const hr=1+int(r,4),mx=3+int(r,3);
  const animals=[{x:int(r,2),y:hr,axis:'h',len:2}],used=new Set(span(animals[0].x,hr,'h',2)),burrows=[];
  const banned=mounds(r,burrows,used,hr,mx,flat[0]);
  if(!banned)return null;
  const road=lane({burrows},animals[0]);
  if(!leaves(road))return null;
  const walls=rocks(r,used,new Set(road.cells),1+int(r,2));
  fill(r,animals,used,dove?6+int(r,3):7+int(r,4),banned);
  const p={n:N,animals,burrows,walls};
  return dove?roost(r,p,used):p;
}
/* Burrows on Walk and Jog: the fox's mounds plus a pair of stumps that other animals use. A mouth has one square in
   front of it, so every track through the stumps is the same line: one animal starts on each end of it */
function stumped(r,dove,flat){
  const hr=1+int(r,4),mx=3+int(r,3),animals=[{x:int(r,2),y:hr,axis:'h',len:2}],used=new Set(span(animals[0].x,hr,'h',2)),burrows=[];
  const banned=mounds(r,burrows,used,hr,mx,flat[0]);
  if(!banned||!stumps(r,burrows,used,flat[1]))return null;
  /* squares side by side would let an animal pass between them without the stumps */
  const [a,b]=burrows[1].map(front);
  if(Math.abs(a%N-b%N)+Math.abs(Math.floor(a/N)-Math.floor(b/N))<2)return null;
  /* the fox's way out is the mounds alone */
  const road=lane({burrows},animals[0]);
  if(!leaves(road)||road.cells.join()!==lane({burrows:[burrows[0]]},animals[0]).cells.join())return null;
  for(const m of burrows[1]){
    const axis=m.side%2?'h':'v',len=r()<.75?2:3,gap=1+int(r,3);
    const x=m.x+DIRS[m.side][0]*gap-(m.side===3?len-1:0),y=m.y+DIRS[m.side][1]*gap-(m.side===0?len-1:0);
    const cs=span(x,y,axis,len);
    if(banned(x,y,axis)||!cs||cs.some(c=>used.has(c)))return null;
    cs.forEach(c=>used.add(c));animals.push({x,y,axis,len});
  }
  const walls=rocks(r,used,new Set([...road.cells,a,b]),1);
  fill(r,animals,used,dove?6+int(r,3):7+int(r,4),banned);
  const p={n:N,animals,burrows,walls};
  return dove?roost(r,p,used):p;
}
/* true if animal i at offset o is partly through the second burrow pair */
function astride(g,i,o){
  const [a,b]=g.p.burrows[1].map(front),c=cellsOf(g,i,o);
  return c.some((v,k)=>(v===a&&c[k+1]===b)||(v===b&&c[k+1]===a));
}
const rate=p=>p.opt<=BANDS[0][1]?0:p.opt<=BANDS[1][1]?1:2;
/* A Burrows or Doves board for Walk (want 1) or Jog (2). No animal can go into a stump at the start.
   Burrows: when needed, the fewest moves cannot be matched unless an animal other than the fox goes through the stumps.
   Otherwise one can after some moves but does not have to.
   Doves: a dove counts as another animal. When dive, the fewest moves cannot be matched with the doves kept out of the
   burrows. Otherwise they can, going in along the way costs moves, and an animal has to go through the stumps */
function makeStumped(r,lv,want,flat){
  const [lo,hi]=BANDS[want],dove=!!LEVELS[lv].doves,share=r()<2/3,dive=dove&&r()<2/3;
  /* whether an animal has to go through, and whether it only has to be able to */
  const needed=dove?!dive:share;
  for(let t=0;t<2000000;t++){
    const p=stumped(r,dove,flat);if(!p)continue;
    const g=compile(p),s=start(g),[a,b]=p.burrows[1].map(front);
    if(g.lanes.filter((l,i)=>i&&l.cells.includes(a)&&l.cells.includes(b)).length<2)continue;
    if(p.animals.some((v,i)=>i&&[1,-1].some(d=>{const q=slide(g,s,i,d);return q&&astride(g,i,q[i])})))continue;
    const sol=solve(g,null,25000);
    if(!sol||sol.length<lo||sol.length>hi)continue;
    if(dove&&!sol.some(m=>m.i===p.animals.length))continue;
    /* animals kept out of the stumps; doves may still use them. */
    if(needed&&solve({...g,masks:g.masks.map((m,i)=>i?m.map((v,o)=>astride(g,i,o)?null:v):m)},null,Infinity,sol.length))continue;
    if(!needed&&!dove&&!solve({...g,masks:g.masks.map((m,i)=>i?m.map((v,o)=>astride(g,i,o)?null:v):m)},null,Infinity,sol.length))continue;
    if(!needed&&!usable(g))continue;
    if(dove){
      if(dive===!!solve({...g,grounded:true},null,Infinity,sol.length))continue;
      if(!dive&&!trap(g,sol))continue;
      if(!helped(p,sol))continue;
    }
    return {...p,lv,opt:sol.length};
  }
  return null;
}
/* true if the solution sends a dove through a burrow */
function dived(g,sol){
  const dry={...g,grounded:true},n=g.masks.length;
  let s=start(g);
  for(const m of sol)for(let k=0;k<m.count;k++){if(m.i===n&&!flock(dry,s,m.delta))return true;s=slide(g,s,m.i,m.delta)}
  return false;
}
/* true if, somewhere along the solution, the doves can be sent so that one goes into a burrow and the exit ends up
   further off than it was */
function trap(g,sol){
  const n=g.masks.length,dry={...g,grounded:true};
  let s=start(g),left=sol.length;
  for(const m of sol){
    for(let rel=0;rel<4;rel++){const t=flock(g,s,rel);
      if(t&&!flock(dry,s,rel)&&!won(g,t)&&!solve(g,t,200000,left-1))return true}
    for(let k=0;k<m.count;k++)s=slide(g,s,m.i,m.delta);
    left--;
  }
  return false;
}
/* and without the doves the fox would get out sooner */
function helped(p,sol){const bare=solve(compile({...p,doves:undefined}),null,25000);return !!bare&&bare.length<sol.length}
/* want: 0..2, or null for any. Depends only on (lv, r, want), so a code always rebuilds its puzzle. */
const layout=(lv,r,flat)=>LEVELS[lv].burrows?burrowed(r,!!LEVELS[lv].doves,flat):classic(r);
function make(lv,r,want){
  let flat;
  if(LEVELS[lv].burrows){
    /* with no difficulty asked for (the daily), one is drawn first. Daily seeds are close together and the first draw
       from them hardly differs, so it is thrown away */
    if(want==null||want<0){r();want=int(r,3)}
    /* whether each pair is straight is settled once, so rejected layouts do not favour one kind */
    flat=[r()<.5,r()<.5];
    if(want)return makeStumped(r,lv,want,flat);
  }
  const [lo,hi]=want==null||want<0?[BANDS[0][0],BANDS[2][1]]:BANDS[want];
  for(let t=0;t<4000;t++){
    const p=layout(lv,r,flat);if(!p)continue;
    const g=compile(p),sol=solve(g,null,25000);
    if(!sol||sol.length<lo||sol.length>hi)continue;
    if(p.doves&&!(dived(g,sol)&&helped(p,sol)))continue;
    return {...p,lv,opt:sol.length};
  }
  return null;
}
const api={N,LEVELS,BANDS,straight,compile,doved,start,cellsOf,won,legal,slide,dirOf,steer,solve,make,rate};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.WildlifeXingCore=api;
})(typeof window!=='undefined'?window:this);
