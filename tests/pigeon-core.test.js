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

/* levels for known days: Mon 7 Dec 2026 Stroll, Sat 12 Dec Pieces + Shaded, first Centres Wednesday 9 Dec */
assert.strictEqual(core.LEVELS[core.levelForDay(20261207)].name,'9×9 Stroll');
assert.strictEqual(core.LEVELS[core.levelForDay(20261212)].name,'9×9 Pieces + Shaded');
assert.strictEqual(core.LEVELS[core.levelForDay(20261209)].name,'9×9 Centres');

/* a built puzzle survives pack, JSON and unpack unchanged */
const day=20261207,lv=core.levelForDay(day),seed=day*13+Math.abs([...'pigeon-plotter'].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7))%9973;
const P=core.buildDaily(lv,seed),saved=JSON.parse(JSON.stringify(core.pack(P,lv))),Q=core.unpack(saved,lv);
assert.ok(Q,'unpack accepts a good save');
for(const f of ['reg','sol','units','near','CU','diff','k','n'])assert.deepStrictEqual(Q[f],P[f],f);
assert.deepStrictEqual([...Q.clue],[...P.clue]);assert.deepStrictEqual([...Q.shaded],[...P.shaded]);
assert.ok(JSON.stringify(saved).length<1500,'a save stays small');

/* golden dailies: the first 16 hex digits of the SHA-1 of each saved form, taken from the generator before it was optimised.
   Speed-ups must leave every daily (and so every code and every hint's difficulty rating) exactly as it was. */
{const crypto=require('crypto'),golden={"20261207":"300e68c410e6fb02","20261208":"bb89206191d36173","20261209":"0d74817b694a47ee","20261210":"e56078978f61bfb8","20261211":"91060cbe5d51e4b4","20261219":"29fe19f24bd68d7d","20261221":"4465af74f916029d"};
  for(const [d,want] of Object.entries(golden)){const l=core.levelForDay(+d),Pd=core.buildDaily(l,+d*13+Math.abs([...'pigeon-plotter'].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7))%9973);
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
console.log('pigeon-core: ok, VER',core.VER);