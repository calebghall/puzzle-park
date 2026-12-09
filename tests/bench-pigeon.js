/* Pigeon Plotter daily build times, in Node.
   node tests/bench-pigeon.js              28 days from 6 Dec 2026 (every level appears, Centres included), prints a table
   node tests/bench-pigeon.js 60           60 days
   node tests/bench-pigeon.js --check      also exit 1 if the median or the slowest build is over budget
   node tests/bench-pigeon.js --check --median-ms=300 --max-ms=1200   own budgets
   Times depend on the machine, so the default budgets (median 600 ms, slowest 2500 ms) leave about three times the
   headroom of a 2026 desktop (median about 250 ms, slowest about 800 ms). Compare runs on the same machine.
   Each build is also hashed, so the output shows when a change altered a puzzle: use --hash to print the hashes
   and diff two runs (a pure speed-up must print identical hashes). */
const crypto=require('crypto');
const core=require('../js/pigeon-core.js');
const arg=n=>{const a=process.argv.find(x=>x.startsWith('--'+n+'='));return a?+a.split('=')[1]:null};
const days=+(process.argv.find(x=>/^\d+$/.test(x))||28),check=process.argv.includes('--check'),showHash=process.argv.includes('--hash');
const medMax=arg('median-ms')??600,worstMax=arg('max-ms')??2500;

/* the seed common.js uses for this game: day*13 plus a hash of the game id */
const key=Math.abs([...'pigeon-plotter'].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7))%9973;
const dayNum=d=>d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
const build=day=>{const lv=core.levelForDay(day),t=process.hrtime.bigint(),P=core.buildDaily(lv,day*13+key,core.wantForDay(day)),ms=Number(process.hrtime.bigint()-t)/1e6;
  return {day,lv,ms,hash:P?crypto.createHash('sha1').update(JSON.stringify(core.pack(P,lv))).digest('hex').slice(0,12):'FAILED'}};

build(20261101);/* warm-up: the first build pays for compiling the code */
const rows=[];for(let i=0;i<days;i++)rows.push(build(dayNum(new Date(2026,11,6+i))));

const q=(a,p)=>{const s=[...a].sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(p*s.length))]};
const fmt=x=>(x<10?x.toFixed(1):Math.round(x))+' ms';
console.log('level'.padEnd(24),'days'.padStart(4),'median'.padStart(9),'worst'.padStart(9));
for(let lv=0;lv<core.LEVELS.length;lv++){const r=rows.filter(x=>x.lv===lv).map(x=>x.ms);if(!r.length)continue;
  console.log(core.LEVELS[lv].name.padEnd(24),String(r.length).padStart(4),fmt(q(r,.5)).padStart(9),fmt(Math.max(...r)).padStart(9))}
const all=rows.map(x=>x.ms),med=q(all,.5),p95=q(all,.95),worst=Math.max(...all),slow=rows.find(x=>x.ms===worst);
console.log('\nall',days,'days: median',fmt(med),'· 95th',fmt(p95),'· slowest',fmt(worst),'('+slow.day+', '+core.LEVELS[slow.lv].name+')','· total',fmt(all.reduce((a,b)=>a+b,0)));
if(rows.some(x=>x.hash==='FAILED')){console.error('FAIL: a day produced no puzzle:',rows.filter(x=>x.hash==='FAILED').map(x=>x.day).join(', '));process.exit(1)}
if(showHash)rows.forEach(x=>console.log(x.day,x.hash));
if(check){
  const bad=[];if(med>medMax)bad.push(`median ${fmt(med)} is over ${medMax} ms`);if(worst>worstMax)bad.push(`slowest ${fmt(worst)} is over ${worstMax} ms`);
  if(bad.length){console.error('FAIL: '+bad.join('; '));process.exit(1)}
  console.log('within budget (median '+medMax+' ms, slowest '+worstMax+' ms)');
}
