/* Run from the repo root: node tests/wildlife-x-ing-core.test.js */
const assert=require('assert'),C=require('../js/wildlife-x-ing-core.js');
const rng=seed=>{let s=seed%2147483647||1;return()=>(s=s*16807%2147483647)/2147483647};
assert.deepStrictEqual(C.LEVELS.map(l=>l.name),['Classic','Burrows','Doves']);
for(let lv=0;lv<C.LEVELS.length;lv++)for(let want=0;want<3;want++)for(let k=1;k<=8;k++){
  const seed=k*7919+lv*31+want,p=C.make(lv,rng(seed),want),mode=C.LEVELS[lv];
  assert(p,'a puzzle is built');
  assert.deepStrictEqual(C.make(lv,rng(seed),want),p,'the same seed rebuilds the same puzzle');
  assert.strictEqual(C.rate(p),want,'it has the asked difficulty');
  assert(p.walls.length,'every mode has rocks');
  assert.strictEqual(!!p.burrows,!!mode.burrows,'burrows only in the burrow modes');
  assert.strictEqual(!!p.doves,!!mode.doves,'doves only in Doves');
  const g=C.compile(p);let s=C.start(g);
  assert(C.legal(g,s)&&!C.won(g,s),'it starts legal and unsolved');
  const path=C.solve(g);assert.strictEqual(path.length,p.opt,'fewest moves matches');
  for(const m of path)for(let n=0;n<m.count;n++){
    const d=C.dirOf(g,s,m.i,m.delta),t=C.slide(g,s,m.i,m.delta);
    assert(t&&d>=0,'each square of a move is playable');
    assert.deepStrictEqual(C.slide(g,t,m.i,m.i<p.animals.length?-m.delta:(m.delta+2)%4),s,'and can be taken back');
    s=t}
  assert(C.won(g,s),'the solution reaches the exit');
  const cells=C.cellsOf(g,0,s[0]),upright=Math.abs(cells[0]-cells[1])===6;
  assert.strictEqual(upright,!!mode.burrows&&!C.straight(p.burrows[0]),'the fox leaves upright only after a turning pair');
  const end=cells[cells.length-1],x=end%6,y=Math.floor(end/6);
  assert(upright?y===0||y===5:x===5,'the exit is on the edge of the board');
  if(mode.burrows&&C.straight(p.burrows[0]))assert(y!==p.animals[0].y,'straight mounds move the fox to another row');
}
/* Burrows and Doves: Walk and Jog have stumps that other animals use, needed on most boards. Stroll has none */
for(let lv=1;lv<2;lv++){let needed=0,total=0;
  for(let want=0;want<3;want++)for(let k=1;k<=30;k++){
    const p=C.make(lv,rng(k*6007+want),want);assert(p);
    if(!want){assert.strictEqual(p.burrows.length,1,'no stumps on Stroll');continue}
    assert.strictEqual(p.burrows.length,2,'mounds and stumps');
    const g=C.compile(p),fr=p.burrows[1].map(m=>(m.y+[-1,0,1,0][m.side])*6+m.x+[0,1,0,-1][m.side]);
    const through=(i,o)=>{const c=C.cellsOf(g,i,o);return c.some((v,n)=>(v===fr[0]&&c[n+1]===fr[1])||(v===fr[1]&&c[n+1]===fr[0]))};
    assert(g.lanes.filter((t,i)=>i&&fr.every(c=>t.cells.includes(c))).length>=2,'two animals have a track through the stumps');
    let s=C.start(g);
    for(let i=1;i<p.animals.length;i++){assert(!through(i,s[i]));for(const d of [1,-1]){const t=C.slide(g,s,i,d);assert(!t||!through(i,t[i]),'none can go in at the start')}}
    /* the same board with animals, but not doves, kept out of the stumps */
    const shut={...g,masks:g.masks.map((m,i)=>i?m.map((v,o)=>through(i,o)?null:v):m)};
    total++;
    if(C.solve(shut,null,Infinity,p.opt))continue;
    needed++;
    let used=false;
    for(const m of C.solve(g))for(let n=0;n<m.count;n++){s=C.slide(g,s,m.i,m.delta);used=used||(m.i>0&&m.i<p.animals.length&&through(m.i,s[m.i]))}
    assert(used,'another animal goes through a stump in the solution');
  }
  assert(needed/total>.5&&needed/total<.85,'stumps are needed on about two boards in three');
  console.log(`  ${C.LEVELS[lv].name}: stumps needed on ${needed} of ${total} sampled boards`);}
/* Doves, Walk and Jog: a dove has to go through a burrow on about two boards in three. On the rest an animal other than
   the fox has to, and a dove can, at a cost */
{let dived=0,total=0;
  for(let want=1;want<3;want++)for(let k=1;k<=30;k++){
    const p=C.make(2,rng(k*7001+want),want),g=C.compile(p),dry={...g,grounded:true},n=p.animals.length;total++;
    assert.strictEqual(p.burrows.length,2);
    if(!C.solve(dry,null,Infinity,p.opt)){dived++;continue}
    const fr=p.burrows[1].map(m=>(m.y+[-1,0,1,0][m.side])*6+m.x+[0,1,0,-1][m.side]);
    const through=(i,o)=>{const c=C.cellsOf(g,i,o);return c.some((v,q)=>(v===fr[0]&&c[q+1]===fr[1])||(v===fr[1]&&c[q+1]===fr[0]))};
    const shut={...g,masks:g.masks.map((m,i)=>i?m.map((v,o)=>through(i,o)?null:v):m)};
    assert(!C.solve(shut,null,Infinity,p.opt),'an animal has to go through when the doves do not');
    let s=C.start(g),left=p.opt,trap=false;
    for(const m of C.solve(g)){
      for(let rel=0;rel<4;rel++){const u=C.slide(g,s,n,rel);trap=trap||!!(u&&!C.slide(dry,s,n,rel)&&!C.won(g,u)&&!C.solve(g,u,200000,left-1))}
      for(let c=0;c<m.count;c++)s=C.slide(g,s,m.i,m.delta);
      left--}
    assert(trap,'a dove can go into a burrow, and it costs moves');
  }
  assert(dived/total>.5&&dived/total<.85,'doves need a burrow on about two boards in three');
  console.log(`  Doves: a dove burrow is needed on ${dived} of ${total} sampled boards, an animal's on the rest`);}
/* both kinds of pair turn up, for the mounds and for the stumps, in every mix */
for(let lv=1;lv<3;lv++){const mix=new Set(),mound=new Set();
  for(let k=1;k<=40;k++){const p=C.make(lv,rng(k*9973+5),1+k%2);mix.add(p.burrows.map(C.straight).join());mound.add(C.straight(C.make(lv,rng(k*9973+5),0).burrows[0]))}
  assert.strictEqual(mix.size,4,'every mix of pairs');assert.strictEqual(mound.size,2,'both kinds on Stroll')}
/* with no difficulty asked for, Burrows draws all three, also across the close seeds of consecutive dailies */
{const seen=new Set();for(let day=20261201;day<=20261220;day++)seen.add(C.rate(C.make(1,rng(day*13+4321),null)));assert.strictEqual(seen.size,3)}
/* a burrow carries a lane to the other mouth and turns it; its other sides are solid */
const burrows=[[{x:4,y:2,side:3},{x:1,y:4,side:0}]];
{const g=C.compile({n:6,burrows,animals:[{x:0,y:2,axis:'h',len:2},{x:4,y:0,axis:'v',len:2}]});
  assert.deepStrictEqual(g.lanes[0].cells,[12,13,14,15,19,13,7,1],'in at one mouth, up from the other');
  assert.deepStrictEqual(g.lanes[1].cells,[4,10],'the back of a burrow is a wall');
  assert.strictEqual(C.dirOf(g,[3,0],0,1),0,'after the burrow, forward is up');
  assert.strictEqual(C.dirOf(g,[4,0],0,-1),2,'and backing up heads down into the other mouth');}
/* an animal partly through a burrow can be pushed or pulled by either part */
{const g=C.compile({n:6,burrows,animals:[{x:0,y:2,axis:'h',len:2}]});
  const s=[3]; /* tail on square 15 in front of the mouth, head on 19 below the other burrow's exit */
  assert.deepStrictEqual(C.cellsOf(g,0,3),[15,19]);
  assert.strictEqual(C.steer(g,s,0,1,15),1,'push the tail into the mouth');
  assert.strictEqual(C.steer(g,s,0,3,15),-1,'pull the tail back out');
  assert.strictEqual(C.steer(g,s,0,0,19),1,'pull the head onward');
  assert.strictEqual(C.steer(g,s,0,2,19),-1,'push the head back');
  assert.strictEqual(C.steer(g,s,0,1),1,'arrow keys reach the trailing part too');
  assert.strictEqual(C.steer(g,s,0,2,15),0,'a held part only follows its own line');}
/* the dove pair: relative headings, both or neither, and a burrow turns a dove */
{const g=C.compile({n:6,burrows,animals:[{x:0,y:5,axis:'h',len:2}],doves:[{x:3,y:2,h:1},{x:0,y:1,h:1}]});
  const s=C.start(g),t=C.slide(g,s,1,0);
  assert.deepStrictEqual(t.slice(1),[19,0,7,1],'in at one mouth, set down in front of the other, facing out');
  assert.deepStrictEqual(C.slide(g,t,1,2).slice(1),[15,1,6,1],'backward restores the burrow dove and the pair');
  assert.strictEqual(C.slide(g,[0,26,3,8,3],1,0),null,'a burrow is solid from behind');
  assert.strictEqual(C.slide(g,[0,15,1,5,1],1,0),null,'if one is blocked, neither moves');
  assert(!C.legal(g,[0,16,1,6,1]),'a dove cannot sit on a burrow');}
/* rocks stop animals and doves */
{const g=C.compile({n:6,walls:[14,2],animals:[{x:0,y:2,axis:'h',len:2}],doves:[{x:2,y:1,h:0},{x:4,y:4,h:0}]});
  const s=C.start(g);
  assert.strictEqual(C.slide(g,s,0,1),null,'an animal cannot cover a rock');
  assert.strictEqual(C.slide(g,s,1,0),null,'a dove cannot hop onto a rock');}
console.log('wildlife-x-ing-core: ok');
