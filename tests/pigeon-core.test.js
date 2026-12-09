/* Run from the repo root: node tests/pigeon-core.test.js
   Checks that js/pigeon-core.js (used by the page and the worker) agrees with js/common.js and that saved dailies round-trip. */
const assert=require('assert');
global.window=global;global.location={search:''};global.document={};
/* Node 22+ has an experimental built-in localStorage that warns when touched without --localstorage-file; common.js only probes it, so give it an inert one */
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>null,setItem(){},removeItem(){}},configurable:true,writable:true});
require('../js/common.js');
const core=require('../js/pigeon-core.js');

/* the generator's private copies of the shared helpers must match common.js, or every daily changes */
{const a=PZ.rng(987654),b=core.rng(987654);for(let i=0;i<2000;i++)assert.strictEqual(a(),b())}

/* levels and requested ratings for known days: Mon 7 Dec 2026 Centres (Walk), Wed 9 Dec Pieces + Shaded (Jog), Sat 12 Dec Shaded (Walk), Sun 13 Dec Stroll */
assert.strictEqual(core.LEVELS[core.levelForDay(20261207)].name,'9×9 Centres');
assert.strictEqual(core.LEVELS[core.levelForDay(20261209)].name,'9×9 Pieces + Shaded');
assert.strictEqual(core.LEVELS[core.levelForDay(20261212)].name,'9×9 Shaded');
assert.strictEqual(core.LEVELS[core.levelForDay(20261213)].name,'9×9 Stroll');
assert.deepStrictEqual([20261207,20261209,20261212,20261213].map(core.wantForDay),[1,2,1,0]);

/* a built puzzle survives pack, JSON and unpack unchanged */
const day=20261207,lv=core.levelForDay(day),seed=day*13+Math.abs([...'pigeon-plotter'].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7))%9973;
const P=core.buildDaily(lv,seed,core.wantForDay(day)),saved=JSON.parse(JSON.stringify(core.pack(P,lv))),Q=core.unpack(saved,lv);
assert.ok(Q,'unpack accepts a good save');
for(const f of ['reg','sol','units','near','CU','diff','k','n'])assert.deepStrictEqual(Q[f],P[f],f);
assert.deepStrictEqual([...Q.clue],[...P.clue]);assert.deepStrictEqual([...Q.shaded],[...P.shaded]);
assert.ok(JSON.stringify(saved).length<1500,'a save stays small');

/* golden dailies: the first 16 hex digits of the SHA-1 of each saved form, taken from the generator before it was optimised.
   Speed-ups must leave every daily (and so every code and every hint's difficulty rating) exactly as it was. */
{const crypto=require('crypto'),golden={"20261207":"e8ebeb71e006b436","20261208":"54d35669ec92e22d","20261209":"047b062fc295100a","20261210":"c6cdeed04cc7b9d8","20261211":"2eff35930fa38e4b","20261219":"6f8a2b4ff1b874b7","20261221":"190e5b18a7b05a2a"};
  for(const [d,want] of Object.entries(golden)){const l=core.levelForDay(+d),Pd=core.buildDaily(l,+d*13+Math.abs([...'pigeon-plotter'].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7))%9973,core.wantForDay(+d));
    assert.strictEqual(crypto.createHash('sha1').update(JSON.stringify(core.pack(Pd,l))).digest('hex').slice(0,16),want,'daily '+d+' changed')}}

/* damaged or mismatched saves are refused */
const bad=f=>{const c=JSON.parse(JSON.stringify(saved));f(c);return core.unpack(c,lv)};
assert.strictEqual(core.unpack(saved,lv===0?1:0),null,'wrong level');
assert.strictEqual(bad(c=>c.sol=c.sol.replace('1','0')),null,'answer breaks a group count');
assert.strictEqual(bad(c=>c.clue[0][1]=(c.clue[0][1]+1)%9),null,'clue does not match the answer');
assert.strictEqual(bad(c=>c.reg=c.reg.slice(1)),null,'short region map');
assert.strictEqual(bad(c=>c.diff=7),null,'bad rating');
assert.strictEqual(core.unpack(null,lv),null);
assert.ok(/^[0-9a-z]+$/.test(core.VER));

/* the weekly plan: no Diagonal level in the week, no two Jog days in a row (Sunday to Monday included), and each day's daily comes out at the
   rating it asks for. Every hint agrees with the answer, nothing needs a reveal, and a what-if step appears only in a Jog, at most two forced
   moves long, with every move written out in the hint. */
{assert.ok(core.WEEK.every(l=>!/Diagonal/.test(core.LEVELS[l].name)),'no Diagonal level in the week');
 for(let d=0;d<7;d++)assert.ok(!(core.DWANT[d]===2&&core.DWANT[(d+1)%7]===2),'two Jog days in a row');
 const key=Math.abs([...'pigeon-plotter'].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7))%9973;
 for(const day of [20261207,20261208,20261209,20261210,20261211,20261212,20261213]){
  const l=core.levelForDay(day),w=core.wantForDay(day),Pd=core.buildDaily(l,day*13+key,w);
  assert.strictEqual(core.pigeonRate(Pd),w,'daily '+day+' is not the rating asked for');
  const st=Array(Pd.n*Pd.n).fill(0);let h,whatIf=0;
  while((h=core.pigeonStep(Pd,st,true))){
    assert.ok(h.tier<4,'daily '+day+' needs a reveal');
    assert.ok(h.set.every(([i,v])=>(v===1)===(Pd.sol[i]===1)),'a hint disagrees with the answer on '+day);
    if(h.tier===3){whatIf++;assert.ok(h.cost<=2,'what-if chain too long');assert.strictEqual((h.msg.match(/; then /g)||[]).length,h.cost,'every forced move is written out')}
    h.set.forEach(([i,v])=>st[i]=v)}
  if(w<2)assert.strictEqual(whatIf,0,'a what-if step in a day that is not a Jog')}}
console.log('pigeon-core: ok, VER',core.VER);