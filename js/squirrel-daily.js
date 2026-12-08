/* Saved Squirrel Tricks dailies. Today's puzzle is slow to build, so it is built once in a worker, kept in this
   browser's storage under squirrel-tricks-daily, and opened from there. Nothing is downloaded: every puzzle is built
   here from the date, and a saved one is only reused if the same code would build it again (see SquirrelCore.VER).
   Loaded by the hub (which builds ahead) and by the game page. Needs no other script. */
window.SquirrelDaily=(()=>{
  const KEY='squirrel-tricks-daily',KEEP=6;
  const dayNum=d=>d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
  const tomorrow=()=>{const d=new Date();d.setDate(d.getDate()+1);return dayNum(d)};
  /* the same seed common.js uses for this game: day*13 plus a hash of the game id */
  const seedFor=day=>day*13+Math.abs([...'squirrel-tricks'].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7))%9973;
  const load=()=>{try{const o=JSON.parse(localStorage.getItem(KEY)||'{}');return o&&typeof o==='object'&&!Array.isArray(o)?o:{}}catch(e){return {}}};
  const store=o=>{try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}};
  const get=day=>load()[day]||null;
  const drop=day=>{const o=load();if(day in o){delete o[day];store(o)}};
  /* keep the newest few days; saved copies are small (under 1 KB each) */
  const put=(day,entry)=>{const o=load();o[day]=entry;Object.keys(o).sort().reverse().slice(KEEP).forEach(k=>delete o[k]);store(o)};

  /* one worker, made on first use and shared by every request from this page */
  let w=null,seq=0;const wait=new Map();
  const worker=()=>{
    if(w!==null)return w||null;
    try{
      w=new Worker('js/squirrel-worker.js');
      w.onmessage=e=>{const r=wait.get(e.data.id);if(r){wait.delete(e.data.id);r(e.data)}};
      /* if the worker dies, every waiting request fails at once and later ones start a fresh worker */
      w.onerror=()=>{const all=[...wait.values()];wait.clear();try{w.terminate()}catch(x){}w=null;all.forEach(r=>r({error:'worker failed'}))};
    }catch(e){w=false}
    return w||null;
  };
  /* a build that has not answered in a minute is given up on, so a page never waits on a stuck worker */
  const ask=(day,have)=>new Promise(res=>{const k=worker();if(!k){res({error:'no worker'});return}const id=++seq;
    const t=setTimeout(()=>{if(wait.delete(id)){try{k.terminate()}catch(x){}if(w===k)w=null;res({error:'timeout'})}},60000);
    wait.set(id,r=>{clearTimeout(t);res(r)});k.postMessage({id,day,seed:seedFor(day),have})});

  /* make sure a good copy of one day is saved, building it if needed. Resolves to the saved entry {v,p}, or null.
     Asking again while a build is running joins it instead of starting another. */
  const pending=new Map();
  const ensure=day=>{
    if(pending.has(day))return pending.get(day);
    const have=get(day),p=ask(day,have&&{ver:have.v,lv:have.p&&have.p.lv}).then(r=>{
      pending.delete(day);
      if(r.fresh)return have;
      if(r.pack){const entry={v:r.ver,p:r.pack};put(day,entry);return entry}
      return null;
    });
    pending.set(day,p);return p;
  };
  /* build ahead, one day after another so the worker is never busy with tomorrow while today is wanted */
  const warm=async days=>{for(const d of days)await ensure(d)};
  return {KEY,seedFor,dayNum,tomorrow,get,put,drop,ensure,warm};
})();
