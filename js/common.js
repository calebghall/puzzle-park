/* Shared helpers for every puzzle page: seeded random, page shell, timer, pause, records. */
window.PZ=(()=>{
  const syncDay=()=>{try{if(typeof localStorage!=='undefined'&&document.documentElement)document.documentElement.classList.toggle('day',localStorage.getItem('pp-theme')==='day')}catch(e){}};
  syncDay();
  if(window.addEventListener){window.addEventListener('pageshow',syncDay);window.addEventListener('storage',e=>{if(e.key==='pp-theme')syncDay()})}
  const $=id=>document.getElementById(id);
  const rng=seed=>{let s=Math.abs(Math.floor(seed))%2147483647;if(s<=0)s+=2147483646;return()=>(s=s*16807%2147483647)/2147483647};
  const shuffle=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const pick=(a,r)=>a[Math.floor(r()*a.length)];
  const nb=(n,i,m)=>{const y=Math.floor(i/n),x=i%n,o=[],h=m||n;if(y>0)o.push(i-n);if(y<h-1)o.push(i+n);if(x>0)o.push(i-1);if(x<n-1)o.push(i+1);return o};
  const todaySeed=()=>{const d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()};
  const fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
  /* the day being played: today, or an earlier day picked with ?d=YYYYMMDD (never a future one) */
  const dayNum=d=>d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
  const query=new URLSearchParams(location.search);
  const queryValue=(...keys)=>{for(const key of keys)if(query.has(key))return query.get(key);return null};
  const playDate=(()=>{const q=queryValue('date','d');if(!q||!/^(?:\d{8}|\d{4}-\d{2}-\d{2})$/.test(q))return ()=>new Date();
    const v=+q.replace(/-/g,''),d=new Date(Math.floor(v/10000),Math.floor(v/100)%100-1,v%100);
    return dayNum(d)===v&&v<dayNum(new Date())?()=>d:()=>new Date()})();
  const isPast=()=>dayNum(playDate())<dayNum(new Date());
  const dayQ=()=>isPast()?'?d='+dayNum(playDate()):'';
  const dateLabel=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const dailyLabel=()=>(isPast()?'Earlier puzzle · ':'Daily puzzle · ')+dateLabel(playDate());
  /* hub order, so a finished daily can lead on to the next unsolved one */
  /* hub and next-puzzle order; each game's display name is `name` in js/game-content.js */
  const ORDER=[['pollinator-parade','pollinator-parade.html'],['squirrel-tricks','squirrel-tricks.html'],['lanterns','lanterns.html'],['path','path.html'],['flower-patch','flower-patch.html'],['acorn-stash','acorn-stash.html'],['word-garden','word-garden.html'],['number-playground','number-playground.html'],['water-works','water-works.html'],['pigeon-plotter','pigeon-plotter.html'],['pond-boats','pond-boats.html'],['campsite-control','campsite-control.html']];
  const doneOn=(k)=>{const st=load(k);return isPast()?!!(st.past&&st.past[dayNum(playDate())]!=null)||st.daily===dayNum(playDate()):st.daily===dayNum(new Date())};
  const nextDaily=key=>{const i=ORDER.findIndex(g=>g[0]===key);for(let k=1;k<ORDER.length;k++){const g=ORDER[(i+k)%ORDER.length];if(!doneOn(g[0]))return {href:g[1]+dayQ(),name:gameContent(g[0]).name||g[0]}}return null};
  /* after a daily: go on to the next unsolved game of the same day, or back to the hub */
  const setNext=(btn,key)=>{const nx=nextDaily(key);btn.textContent=nx?`Next: ${nx.name}`:'All done · back to puzzles';btn.onclick=()=>{location.href=nx?nx.href:'index.html'+dayQ()}};
  /* the day picker shown under New puzzle */
  const dayPicker=()=>{const t=new Date(),y=new Date(t);y.setDate(t.getDate()-1);const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    return `<form class="daypick" id="dayForm"><label for="dayPick">Earlier day</label><input type="date" id="dayPick" min="2000-01-01" max="${iso(y)}" value="${iso(isPast()?playDate():y)}" required><button type="submit">Go</button></form>`};
  const load=k=>{try{return JSON.parse(localStorage.getItem(k)||'{}')}catch(e){return {}}};
  const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  /* one small record per solved day, in past*: zero hints and checks and the game's usual win title are left out */
  const keepDay=(st,day,t,h,c,title,usual)=>{(st.past=st.past||{})[day]=t;
    for(const [k,v,keep] of [['pastHints',h,!!h],['pastChecks',c,!!c],['pastTitle',title,!!title&&title!==usual]]){if(keep)(st[k]=st[k]||{})[day]=v;else if(st[k])delete st[k][day]}};
  /* adds days that older releases saved elsewhere: the last same-day solve, and best scores (cfg.improve). index.html has a copy. */
  const fillDays=(st,usual)=>{let added=false;const has=d=>!!st.past&&st.past[d]!=null;
    if(st.daily&&st.dailyTime!=null&&!has(st.daily)){keepDay(st,st.daily,st.dailyTime,st.dailyHints,st.dailyChecks,st.dailyTitle,usual);added=true}
    for(const d in st.improve||{}){const a=st.improve[d];if(!has(d)&&a&&Number.isFinite(a.score)){keepDay(st,d,a.clock|0,0,0,a.score+' points',usual);added=true}}
    return added};
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  /* hints used, shown as a small count beside the clock */
  const hintWord=h=>`${h} hint${h===1?'':'s'}`;
  const PAUSE='M5 3.5h3.5v13H5zM11.5 3.5H15v13h-3.5z',PLAY='M6 3.5l10 6.5-10 6.5z';
  /* stroked icons for the top bar: undo and redo are arched arrows, clear is a full looped arrow */
  const ICON={undo:'<path d="M7.5 4 3.5 8l4 4"/><path d="M4 8h8a4.5 4.5 0 0 1 0 9H9"/>',
    redo:'<path d="M12.5 4l4 4-4 4"/><path d="M16 8H8a4.5 4.5 0 0 0 0 9h3"/>',
    clear:'<path d="M4 10a6 6 0 1 0 2-4.5"/><path d="M4 3v4h4"/>',
    print:'<path d="M6 7V3h8v4"/><path d="M6 14H4.5A1.5 1.5 0 0 1 3 12.5v-4A1.5 1.5 0 0 1 4.5 7h11A1.5 1.5 0 0 1 17 8.5v4a1.5 1.5 0 0 1-1.5 1.5H14"/><path d="M6 11h8v6H6z"/>'};
  const iconBtn=(id,label,keys,ic)=>`<button class="pausebtn iconbtn" id="${id}" aria-label="${label}" title="${label}${keys?` (${keys})`:''}"><svg viewBox="0 0 20 20" aria-hidden="true">${ICON[ic||id]}</svg></button>`;
  const MOD=/Mac|iPhone|iPad/.test(typeof navigator!=='undefined'?navigator.platform||'':'')?'⌘':'Ctrl+';
  /* the shared keys: undo, redo, hint and check. Board keys (arrows, space) belong to each game. */
  const shortcuts=(board,noHint)=>`<p class="keys"><kbd>${MOD}Z</kbd> undo · <kbd>${MOD}⇧Z</kbd> redo · ${noHint?'':'<kbd>H</kbd> hint · '}<kbd>C</kbd> check${board?' · '+board:''}</p>`;
  const bindKeys=()=>document.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]'))return;
    const t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.isContentEditable))return;
    const click=id=>{const b=document.getElementById(id);if(b&&!b.hidden&&!b.disabled){e.preventDefault();b.click()}};
    const k=e.key.toLowerCase();
    if((e.metaKey||e.ctrlKey)&&!e.altKey){if(k==='z')click(e.shiftKey?'redo':'undo');else if(k==='y')click('redo');return}
    if(e.altKey||e.metaKey||e.ctrlKey)return;
    if(k==='h')click('hint');else if(k==='c')click('check');
  });
  /* collapsible side panels remember whether they are open */
  const fold=(key,title,body)=>`<details class="panel fold" data-fold="${key}"><summary><h2>${title}</h2></summary>${body}</details>`;
  const bindFolds=()=>{const o=load('pz-fold');document.querySelectorAll('details[data-fold]').forEach(d=>{if(o[d.dataset.fold])d.open=true;
    d.addEventListener('toggle',()=>{const v=load('pz-fold');v[d.dataset.fold]=d.open;save('pz-fold',v)})})};
  const PRINTER='M5 2h10v4H5zM3 7h14a1.5 1.5 0 0 1 1.5 1.5V14H15v-2H5v2H1.5V8.5A1.5 1.5 0 0 1 3 7zM5 13h10v5H5z';

  /* ---- puzzle codes: GAME-<level><difficulty>-SEED+CHECK, e.g. WATER-2W-K3QF7X.
     Difficulty letters: S Stroll, W Walk, J Jog. Base 32 without I, O, 0 or 1 so codes read aloud cleanly. ---- */
  const B32='23456789ABCDEFGHJKLMNPQRSTUVWXYZ',SEEDS=32**5;
  const DIFF=['Stroll','Walk','Jog'],DL='SWJ';
  const TAG={lanterns:'LANTERN','path':'PATH','flower-patch':'FLOWER','acorn-stash':'ACORN','word-garden':'GARDEN','number-playground':'NUMBER','water-works':'WATER','pigeon-plotter':'PIGEON','pond-boats':'POND','squirrel-tricks':'SQUIRREL','pollinator-parade':'PARADE','lilypad-landing':'LILYPAD','jumble-gym':'JUMBLE','campsite-control':'CAMPSITE','wildlife-x-ing':'XING'};
  const PAGE={lanterns:'lanterns.html','path':'path.html','flower-patch':'flower-patch.html','acorn-stash':'acorn-stash.html','word-garden':'word-garden.html','number-playground':'number-playground.html','water-works':'water-works.html','pigeon-plotter':'pigeon-plotter.html','pond-boats':'pond-boats.html','squirrel-tricks':'squirrel-tricks.html','pollinator-parade':'pollinator-parade.html','lilypad-landing':'lilypad-landing.html','jumble-gym':'jumble-gym.html','campsite-control':'campsite-control.html','wildlife-x-ing':'wildlife-x-ing.html'};
  const keyOf=tag=>Object.keys(TAG).find(k=>TAG[k]===tag);
  const check=(tag,mid,body)=>{let h=7;for(const c of tag+mid+body)h=(h*31+c.charCodeAt(0))%1000003;return B32[h%32]};
  /* d: 0..2 difficulty, or null for a game without ratings */
  const makeCode=(key,lv,d,seed)=>{let b='';for(let k=0;k<5;k++){b=B32[seed%32]+b;seed=Math.floor(seed/32)}const t=TAG[key],mid=(lv+1)+(d!=null?DL[d]:'');return `${t}-${mid}-${b}${check(t,mid,b)}`};
  /* -> {key,lv,d,seed} or null; lv is the 0-based level index */
  const readCode=txt=>{const m=/^([A-Z]+)-(\d{1,2})([SWJ]?)-([2-9A-HJ-NP-Z]{5})([2-9A-HJ-NP-Z])$/.exec(String(txt).toUpperCase().replace(/\s+/g,''));
    if(!m||!keyOf(m[1]))return null;const lv=+m[2]-1,body=m[4];if(lv<0||check(m[1],m[2]+m[3],body)!==m[5])return null;
    let seed=0;for(const c of body)seed=seed*32+B32.indexOf(c);return {key:keyOf(m[1]),lv,d:m[3]?DL.indexOf(m[3]):null,seed}};
  const codeParam=()=>queryValue('code','p');
  const codeBox=()=>`<form class="codebox" id="codeForm"><label for="codeIn">Have a puzzle code?</label><span><input id="codeIn" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="e.g. WATER-2W-K3QF7X"><button type="submit">Play</button></span></form>`;
  const codeHref=c=>PAGE[c.key]+'?code='+encodeURIComponent(makeCode(c.key,c.lv,c.d,c.seed));
  const puzzleUrl=(code,day)=>{const u=new URL(location.href);u.search='';u.hash='';
    if(code)u.searchParams.set('code',code);else{const d=String(day);u.searchParams.set('date',d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6))}
    return u.href};
  /* open a code: play(c) here if it belongs to this game (returns an error text or ''), otherwise go to its own page */
  const openCode=(txt,key,play)=>{const c=readCode(txt);if(!c)return 'That code was not recognised. Check it for typos.';
    if(c.key!==key){location.href=codeHref(c);return ''}
    return play(c)};
  /* difficulty picker for new random puzzles; the choice is kept per game in this browser */
  const diffPref=key=>{const v=load('pz-diff')[key];return v==null?-1:v};
  const setDiffPref=(key,v)=>{const o=load('pz-diff');o[key]=v;save('pz-diff',o)};
  const gameContent=key=>window.PZ_GAME_CONTENT&&window.PZ_GAME_CONTENT[key]||{};
  /* optional "?" button that opens a short explanation under a picker */
  const tipBtn=(txt,what)=>txt?`<button type="button" class="tip" aria-expanded="false" aria-label="About ${esc(what)}" title="${esc(txt)}">?</button>`:'';
  const tipText=txt=>txt?`<p class="tiptext" hidden>${esc(txt)}</p>`:'';
  const diffPicker=(key,tip)=>{const v=diffPref(key),txt=tip===undefined?gameContent(key).diffTip:tip;return `<div class="diffpick" role="group" aria-label="Difficulty for new puzzles"><span>Difficulty</span>${tipBtn(txt,'difficulty')}${['Any',...DIFF].map((n,i)=>`<button type="button" data-df="${i-1}" aria-pressed="${v===i-1}">${n}</button>`).join('')}${tipText(txt)}</div>`};
  /* build a puzzle of the wanted difficulty: attempt a uses its own seed from raw, and the first attempt that matches wins,
     so the same code always rebuilds the same puzzle. If none match within the cap, the first attempt of the closest
     difficulty is used (and the code then names that difficulty, which rebuilds it exactly). Yields between attempts. */
  const attemptSeed=(raw,a)=>a===0?raw+1:((raw+1)*7919+a*104729)%2147483646+1;
  const buildPuzzle=async(make,rate,lvl,raw,want,cap=14)=>{
    let best=null;
    for(let a=0;a<cap;a++){
      if(a)await new Promise(r=>setTimeout(r,0));
      const p=make(lvl,rng(attemptSeed(raw,a)),want);if(!p)continue;const d=rate(p);
      if(want==null||want<0||d===want)return {p,d};
      if(!best||Math.abs(d-want)<Math.abs(best.d-want))best={p,d};
    }
    return best};
  const copyText=async t=>{try{await navigator.clipboard.writeText(t);return true}catch(e){return false}};
  /* plain-text score for one solved puzzle, ending in a link that opens that exact puzzle.
     o = {game, daily, day (YYYYMMDD), code, level, diff (0..2 or null), t (seconds), h (hints), c (checks), title, noHint}.
     A daily links by date, a random puzzle by code. */
  const scoreText=o=>{
    const dn=o.diff!=null?` · ${DIFF[o.diff]}`:'';
    const ds=String(o.day),head=o.daily?`Daily · ${ds.slice(0,4)}-${ds.slice(4,6)}-${ds.slice(6)}`:`Puzzle ${o.code}`;
    const title=o.title&&o.title!=='Solved.'&&o.title!==o.plainTitle?String(o.title).replace(/\.$/,''):'';
    const res=[`Solved in ${fmt(o.t)}`,...(o.noHint?[]:[o.h?hintWord(o.h):'no hints']),...(o.c?[`${o.c} check${o.c===1?'':'s'}`]:[])].join(' · ');
    return [`Puzzle Park · ${o.game}`,`${head} · ${o.level}${dn}`,...(title?[title]:[]),res,puzzleUrl(o.daily?null:o.code,o.daily?o.day:null)].join('\n')};
  /* copy with a textarea fallback for pages where the clipboard API is blocked */
  const copyTextSafe=async t=>{if(await copyText(t))return true;
    try{const a=document.createElement('textarea');a.value=t;a.setAttribute('readonly','');a.style.cssText='position:fixed;top:0;left:0;opacity:0';document.body.appendChild(a);a.select();const ok=document.execCommand('copy');a.remove();return !!ok}catch(e){return false}};

  /* ---- printing: plain black-and-white drawings of a puzzle, one card each ---- */
  const S=10;/* drawing units per square */
  /* grid lines; heavy(a,b) says whether the border between squares a and b is thick */
  const prGrid=(n,m,heavy,ox=0,oy=0)=>{let t='',h='';
    for(let y=0;y<m;y++)for(let x=0;x<n;x++){const i=y*n+x;
      if(x<n-1){const L=`M${ox+(x+1)*S} ${oy+y*S}v${S}`;if(heavy&&heavy(i,i+1))h+=L;else t+=L}
      if(y<m-1){const L=`M${ox+x*S} ${oy+(y+1)*S}h${S}`;if(heavy&&heavy(i,i+n))h+=L;else t+=L}}
    return `<path d="${t}" stroke="#000" stroke-width=".3" fill="none"/><path d="${h}" stroke="#000" stroke-width="1.3" stroke-linecap="square" fill="none"/><rect x="${ox}" y="${oy}" width="${n*S}" height="${m*S}" fill="none" stroke="#000" stroke-width="1.3"/>`};
  const prText=(x,y,t,o={})=>`<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-family="Figtree,Arial,sans-serif" font-weight="${o.w||700}" font-size="${o.sz||5.4}" fill="${o.fill||'#000'}">${t}</text>`;
  const prSvg=(w,h,body)=>`<svg viewBox="-1.5 -1.5 ${w+3} ${h+3}" xmlns="http://www.w3.org/2000/svg" role="img">${body}</svg>`;
  const sheet=c=>`<section class="pz-card" data-game="${c.key}"><header><h3>${c.title}</h3><span>${c.label}</span></header><div class="pz-art">${c.svg}</div>${c.foot?`<div class="pz-foot">${c.foot}</div>`:''}<ol>${c.rules.map(r=>`<li>${r}</li>`).join('')}</ol><p class="pz-source">Printed from Puzzle Park · <span class="pz-url">https://calebghall.github.io/puzzle-park/</span></p></section>`;
  /* print the given cards on their own; everything else on the page is hidden while printing */
  const printCards=(cards,cls)=>{
    let el=$('pz-print');if(!el){el=document.createElement('div');el.id='pz-print';document.body.appendChild(el)}
    el.className=cls||'single';el.innerHTML=cards.join('');document.body.classList.add('pz-printing');
    const done=()=>{document.body.classList.remove('pz-printing');window.removeEventListener('afterprint',done)};
    window.addEventListener('afterprint',done);window.print();
  };

  /* ---- logical hints: outline the squares a deduction is based on (reason) and fill the squares it settles (target) ----
     g = {el: board element, n: columns, m: rows, box: [x0,y0,x1,y1] fractions of el's box that the grid covers}
     The overlay lives in the board's .bw wrapper, so re-rendering the board leaves it alone; the next tap on the board clears it. */
  const unflash=()=>{document.querySelectorAll('.pz-flash').forEach(e=>e.remove())};
  const flash=(g,reason=[],target=[],bad=[])=>{
    unflash();const host=g.el.closest('.bw')||g.el.parentElement;if(!host)return;
    const hr=host.getBoundingClientRect(),r=g.el.getBoundingClientRect(),[x0,y0,x1,y1]=g.box||[0,0,1,1],n=g.n,m=g.m||g.n;
    const L=r.left-hr.left+x0*r.width,T=r.top-hr.top+y0*r.height,cw=(x1-x0)*r.width/n,ch=(y1-y0)*r.height/m;
    const lay=document.createElement('div');lay.className='pz-flash';lay.setAttribute('aria-hidden','true');
    const pct=(v,w)=>(v/w*100).toFixed(3)+'%';
    const box=(i,cls)=>{const x=i%n,y=Math.floor(i/n);return `<i class="${cls}" style="left:${pct(L+x*cw,hr.width)};top:${pct(T+y*ch,hr.height)};width:${pct(cw,hr.width)};height:${pct(ch,hr.height)}"></i>`};
    const ts=new Set(target);
    lay.innerHTML=[...new Set(reason)].filter(i=>!ts.has(i)).map(i=>box(i,'fr')).join('')+[...ts].map(i=>box(i,'ft')).join('')+[...new Set(bad)].map(i=>box(i,'fb')).join('');
    host.appendChild(lay);
    if(!host.__pzf){host.__pzf=1;host.addEventListener('pointerdown',unflash,true)}
  };

  /* ---- hints: asking again for a hint already given on this puzzle is free ----
     A hint is identified by h.key, or by its text plus its target squares. Only the first request for it adds to the hint count. */
  const hintKey=h=>h.key!=null?String(h.key):h.msg+'|'+(h.target||[]).slice().sort((a,b)=>a-b).join(',');
  const hintTracker=()=>{let seen=new Set();return {reset:()=>{seen=new Set()},fresh:h=>{const k=hintKey(h);if(seen.has(k))return false;seen.add(k);return true}}};
  const REPEAT=' (Repeat hint: not counted again.)';
  /* ---- weekly plan: Monday to Sunday, one row per day, from fn(date) -> text ---- */
  const WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const weekRows=fn=>{const now=playDate(),t=now.getDay();
    return '<div class="week">'+[1,2,3,4,5,6,0].map(gd=>{const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+(gd+6)%7-(t+6)%7);
      return `<span class="${gd===t?'today':''}"><b>${WD[gd]}</b>${esc(fn(d))}</span>`}).join('')+'</div>'};
  /* cfg.week(date) gives the day's setting. Without it the daily never changes level, and the panel says so. */
  const weekBody=cfg=>{
    if(typeof cfg.week==='function')return `<p class="hint" style="margin:0">${cfg.weekNote||'The daily puzzle follows this plan.'}</p>`+weekRows(cfg.week);
    const lv=cfg.levels&&cfg.levels[typeof cfg.daily==='number'?cfg.daily:0];
    return `<p class="hint" style="margin:0">${lv?`The daily puzzle is always ${esc(lv.name)}, every day of the week. `:''}Its difficulty (Stroll, Walk or Jog) comes from that day\u2019s puzzle and is shown beside the puzzle name.</p>`};

  function shell(cfg){
    const root=document.createElement('div');root.className='wrap';
    root.innerHTML=`
      <a class="back" href="index.html${dayQ()}">‹ ${isPast()?'Puzzles for '+playDate().toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}):'All puzzles'}</a>
      <h1>${cfg.title}</h1>
      <p class="sub">${cfg.sub}</p>
      <div class="game">
        <div class="boardbox">
          <div class="bar">
            <span class="tagwrap"><span class="tag" id="label"></span><button class="codecopy" id="codeCopy" hidden aria-label="Copy puzzle code" title="Copy puzzle code">Copy code</button><button class="codecopy" id="linkCopy" hidden aria-label="Copy puzzle link" title="Copy puzzle link">Copy link</button></span>
            <span class="clock"><span class="hintct" id="hintCt" hidden></span><span class="timer" id="timer">0:00</span>
              <button class="pausebtn" id="pause" aria-label="Pause" title="Pause" aria-pressed="false"><svg viewBox="0 0 20 20" aria-hidden="true"><path id="pauseIcon" d="${PAUSE}"/></svg></button>${cfg.print?iconBtn('printNow','Print this puzzle','','print'):''}${iconBtn('undo','Undo',MOD+'Z')}${iconBtn('redo','Redo',MOD+'⇧Z')}${cfg.buttons.some(b=>b[0]==='clear'||b[0]==='reset')?iconBtn(cfg.buttons.some(b=>b[0]==='reset')?'reset':'clear',cfg.buttons.some(b=>b[0]==='reset')?'Restart':'Clear','','clear'):''}</span>
          </div>
          <div class="bw"><div id="stage">${cfg.stage}</div>
            <div class="startveil" id="startVeil" hidden><strong id="startTitle">Ready?</strong><p id="startInfo"></p><button class="primary" id="startBtn">Begin</button><button id="startOver" hidden>Start over</button></div>
            <div class="veil" id="veil" hidden><strong>Paused</strong><p>The board is hidden and the clock has stopped.</p><button class="primary" id="resume">Resume</button></div>
          </div>
          ${cfg.below||''}
          <div class="win" id="win" hidden><div><strong id="winTitle">Solved.</strong><p id="winText"></p></div><span class="winbtns"><button id="winCopy" hidden aria-label="Copy score with puzzle link" title="Copy score with a link to this puzzle">Copy score</button><button id="winReview" hidden>Review</button><button class="primary" id="winNew">Next puzzle</button></span></div>
        </div>
        <div class="side">
          <div class="panel"><div class="btns">${[['check','Check'],...cfg.buttons.filter(b=>!['undo','redo','clear','reset','check'].includes(b[0]))].map(([id,l])=>`<button id="${id}">${l}</button>`).join('')}</div><p class="hint" id="msg"></p></div>
          ${cfg.extra||''}
          ${fold('week','This week',weekBody(cfg))}
          ${fold('rules','How to play',`${gameContent(cfg.key).goal?`<p class="rule-goal"><strong>Goal:</strong> ${esc(gameContent(cfg.key).goal)}</p>`:''}`+(gameContent(cfg.key).walkthrough?`<div class="rules-foot"><button type="button" id="introOpen">Visual walkthrough</button></div>`:'')+`<ol class="rules">${cfg.rules.map(r=>`<li>${r}</li>`).join('')}</ol>`)}
          ${fold('keys','Keyboard',shortcuts(cfg.keys,cfg.noHint))}
          ${fold('new','New puzzle','<div class="sizes" id="sizes"></div>')}
          ${fold('stats','Stats','<div class="stats" id="stats"></div>')}
        </div>
      </div>`;
    document.body.prepend(root);bindFolds();bindKeys();
  }

  /* boot: builds the page, runs the clock, and starts puzzles. The page calls api.begin() once its own code is ready. */
  /* the line under the Check and Hint buttons when a page gives none */
  const DEFAULT_INTRO='Every puzzle has exactly one solution.';
  function boot(cfg){
    const content=gameContent(cfg.key);
    /* player-facing text lives in js/game-content.js; a page may still override any of it in cfg */
    for(const [k,from] of [['title','name'],['sub','sub'],['keys','keys'],['weekNote','weekNote'],['intro','intro']])if(cfg[k]===undefined)cfg[k]=content[from]!==undefined?content[from]:k==='intro'?DEFAULT_INTRO:undefined;
    shell(cfg);
    const levelTip=cfg.levelTip===undefined?content.levelTip:cfg.levelTip;
    const levelLabel=cfg.levelLabel===undefined?(content.levelLabel||(levelTip?'Level':'')):cfg.levelLabel;
    const diffTip=cfg.diffTip===undefined?content.diffTip:cfg.diffTip;
    const st=load(cfg.key);
    const dailyLvl=()=>cfg.levels[typeof cfg.daily==='function'?cfg.daily():cfg.daily];
    /* a level that was renamed keeps its best time: cfg.renamedLevels is {oldName:newName} */
    if(cfg.renamedLevels&&st.best){let ch=false;for(const o in cfg.renamedLevels){const n=cfg.renamedLevels[o];if(st.best[o]!=null){if(st.best[n]==null)st.best[n]=st.best[o];delete st.best[o];ch=true}}if(ch)save(cfg.key,st)}
    if(fillDays(st,content.winTitle))save(cfg.key,st);
    const tracker=hintTracker();
    let elapsed=0,started=false,paused=false,solved=false,daily=true,cur=dailyLvl(),code=null,hints=0,checks=0,waiting=false,diff=null,build=0,review=false,wantReview=false;
    const checkWord=n=>`${n} check${n===1?'':'s'}`;
    /* the counter beside the clock: hints used, then checks that found mistakes */
    const showHints=()=>{const e=$('hintCt');e.hidden=review||(!hints&&!checks);e.textContent=[hints&&hintWord(hints),checks&&checkWord(checks)].filter(Boolean).join(' · ')};
    /* In-progress daily: when a page gives cfg.snapshot() and cfg.restore(s), the daily's board, clock, hints and checks are kept in
       <key>-progress as {day:{v,lv,d,e,h,c,s}} and offered again on return. cfg.snapshot() returns plain JSON data (or null);
       cfg.restore(s) returns false, changing nothing, when s does not fit the puzzle that was just built. Undo history is not kept. */
    const PKEY=cfg.key+'-progress',canSave=typeof cfg.snapshot==='function'&&typeof cfg.restore==='function',KEEP_DAYS=14;
    let ready=false,baseSnap='',lastSaved='',onDisk=false,persistTimer=0;
    const dayKey=()=>String(dayNum(playDate()));
    const readProg=()=>{const o=load(PKEY);return o&&typeof o==='object'&&!Array.isArray(o)?o:{}};
    const writeProg=o=>{if(Object.keys(o).length)save(PKEY,o);else{try{localStorage.removeItem(PKEY)}catch(e){}}};
    const takeSnap=()=>{try{const v=cfg.snapshot();return v==null?null:JSON.stringify(v)}catch(e){return null}};
    const dropProg=()=>{if(!canSave)return;const o=readProg(),k=dayKey();onDisk=false;lastSaved='';if(o[k]!==undefined){delete o[k];writeProg(o)}};
    const persist=()=>{
      if(!canSave||!ready||!daily||!started||solved||waiting||review)return;
      const sn=takeSnap();if(sn==null)return;
      if(sn===baseSnap&&!hints&&!checks){if(onDisk)dropProg();return}/* nothing done yet, or cleared back to the start */
      const rec={v:1,lv:cfg.levels.indexOf(cur),d:diff,e:elapsed,h:hints,c:checks,s:JSON.parse(sn)},j=JSON.stringify(rec);
      if(j===lastSaved)return;lastSaved=j;onDisk=true;
      const o=readProg(),t=new Date();t.setDate(t.getDate()-KEEP_DAYS);const cut=dayNum(t);
      for(const k in o)if(!(+k>=cut))delete o[k];/* old days (and anything unreadable) are dropped */
      o[dayKey()]=rec;writeProg(o)};
    const schedulePersist=()=>{if(!canSave||persistTimer)return;persistTimer=setTimeout(()=>{persistTimer=0;persist()},400)};
    const keyHash=[...cfg.key].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7);
    const show=()=>{$('timer').textContent=review?'Review':fmt(elapsed)};
    /* the saved result of the day being played: the first solve sets it and a retake never changes it */
    const saved=()=>{if(isPast()){const k=dayNum(playDate());return st.past&&st.past[k]!=null?{t:st.past[k],h:(st.pastHints||{})[k]||0,c:(st.pastChecks||{})[k]||0,title:(st.pastTitle||{})[k]||content.winTitle}:null}
      return st.daily===todaySeed()&&st.dailyTime!=null?{t:st.dailyTime,h:st.dailyHints||0,c:st.dailyChecks||0,title:st.dailyTitle}:null};
    const dailyText=(name,t,h,c)=>`${name} in ${fmt(t)}`+(h?` with ${hintWord(h)}`:' · no hints')+(c?` · ${checkWord(c)} that found mistakes`:'');
    /* Copy score: the result the win banner shows ({t,h,c,title}), or null when the banner has none to copy (an unscored review) */
    let shown=null,copyTimer=0;
    const showCopy=r=>{shown=r;const b=$('winCopy');b.hidden=!r;b.textContent='Copy score';clearTimeout(copyTimer)};
    const scoreOf=r=>scoreText({game:cfg.title,daily,day:dayNum(playDate()),code,level:cur.name,diff,t:r.t,h:r.h,c:r.c,title:r.title,plainTitle:content.winTitle,noHint:cfg.noHint});
    /* cfg.improve: a solved daily can be tried again and the highest score is kept (win() is then given {score}). The best board
       (cfg.snapshot()), its score and the clock are kept in st.improve[day], for the latest KEEP_DAYS days played. */
    const improving=cfg.improve&&canSave;
    const attempt=()=>{const a=st.improve&&st.improve[dayKey()];return a&&typeof a==='object'?a:null};
    const bestScore=sv=>{const a=attempt();if(a&&Number.isFinite(a.score))return a.score;const m=/(\d+) points/.exec(sv&&sv.title||'');return m?+m[1]:null};/* a result saved before this setting has its score only in the title */
    /* records one submission of a daily and returns true when it is the new best */
    const keepBest=(score,title)=>{
      const sv=saved(),prev=sv?bestScore(sv):null,better=!sv||prev==null||score>prev,a=attempt()||{score:prev,board:null};
      a.clock=elapsed;
      if(better){a.score=score;const sn=takeSnap();a.board=sn==null?null:JSON.parse(sn);
        if(!isPast()){st.daily=todaySeed();st.dailyTime=elapsed;st.dailyTitle=title;st.dailyHints=hints;st.dailyChecks=checks}
        keepDay(st,dayNum(playDate()),elapsed,hints,checks,title,content.winTitle)}
      const all=st.improve||{};all[dayKey()]=a;
      /* each entry is stamped, so the oldest played are the ones dropped */
      a.at=Date.now();for(const k of Object.keys(all).sort((x,y)=>(all[y].at||0)-(all[x].at||0)).slice(KEEP_DAYS))delete all[k];
      st.improve=all;return better};
    /* cfg.improve pages save a score with record() while play goes on, and finish() only stops the clock. Dailies keep it as
       above; a puzzle opened by code keeps {score,title,t,h,c,board:{t},at} in st.codes, for the latest KEEP_DAYS codes. */
    const codeRec=()=>!daily&&code&&st.codes&&st.codes[code]||null;
    const best=()=>{if(!improving)return null;
      if(!daily){const r=codeRec();return r?{score:r.score,title:r.title,t:r.t,h:r.h,c:r.c,board:r.board}:null}
      const sv=saved();if(!sv)return null;const a=attempt();return {score:bestScore(sv),title:sv.title,t:sv.t,h:sv.h,c:sv.c,board:a&&a.board||null}};
    const playing=()=>ready&&started&&!waiting&&!solved&&!paused&&!review;
    const changed=()=>{if(cfg.onState)cfg.onState()};
    const reread=()=>{try{if(localStorage.getItem(cfg.key)){const now=load(cfg.key);for(const k in st)delete st[k];Object.assign(st,now)}}catch(e){}fillDays(st,content.winTitle)};
    const record=(score,title)=>{
      if(!improving||!playing()||!Number.isFinite(score))return false;
      const had=best();if(had&&had.score!=null&&score<=had.score)return false;
      reread();
      const b=best();if(b&&b.score!=null&&score<=b.score)return false;/* another tab got there first */
      if(!b){st.solved=(st.solved||0)+1;st.best=st.best||{};if(!daily&&!hints&&(st.best[cur.name]==null||elapsed<st.best[cur.name]))st.best[cur.name]=elapsed}
      if(daily)keepBest(score,title);
      else{const all=st.codes||{},sn=takeSnap();all[code]={score,title,t:elapsed,h:hints,c:checks,board:sn==null?null:{t:JSON.parse(sn).t},at:Date.now()};
        for(const k of Object.keys(all).sort((x,y)=>all[y].at-all[x].at).slice(KEEP_DAYS))delete all[k];st.codes=all}
      save(cfg.key,st);stats();return true};
    const showBest=(b,onKeep,cover)=>{showCopy({t:b.t,h:b.h,c:b.c,title:b.title});$('winTitle').textContent=b.title;$('winText').textContent=dailyText(cur.name,b.t,b.h,b.c);
      if(daily)setNext($('winNew'),cfg.key);else{$('winNew').textContent='Next puzzle';$('winNew').onclick=()=>api.go(cur,false)}
      const r=$('winReview');r.hidden=false;r.textContent='Keep improving';r.onclick=onKeep;$('win').classList.toggle('saved',!!cover);$('win').hidden=false};
    /* back to play from a result banner, on the best board */
    const keep=b=>{solved=false;waiting=false;started=true;$('stage').classList.remove('waiting');$('startVeil').hidden=true;$('win').hidden=true;$('win').classList.remove('saved');showCopy(null);
      if(b.board&&cfg.useBoard)cfg.useBoard(b.board.t);show();changed()};
    const finish=()=>{const b=best();if(!b||!playing())return;persist();solved=true;showBest(b,()=>keep(best()||b));changed()};
    /* the banner for a finished daily: its saved result, Review (play again, unscored) or Keep improving, and Next */
    const showSaved=(sv,name)=>{showCopy({t:sv.t,h:sv.h,c:sv.c,title:sv.title});$('winTitle').textContent=sv.title||'Solved.';$('winText').textContent=dailyText(name,sv.t,sv.h,sv.c);setNext($('winNew'),cfg.key);
      const r=$('winReview');r.hidden=false;r.textContent=improving?'Keep improving':'Review';r.onclick=()=>{wantReview=true;api.go(dailyLvl(),true)};$('win').classList.add('saved');$('win').hidden=false};
    setInterval(()=>{if(started&&!paused&&!solved&&!review&&!document.hidden){elapsed++;show();if(elapsed%5===0)persist()}},1000);
    const api={
      say:t=>{$('msg').textContent=t},
      record,finish,best,playing,
      /* names the puzzle on screen, for a page's own saved data */
      puzzleId:()=>daily?'d'+dayNum(playDate()):code,
      touch:()=>{started=true;schedulePersist()},
      locked:()=>paused||solved||waiting,
      solved:()=>solved,
      penalty:s=>{elapsed+=s;started=true;show();schedulePersist()},
      setPaused:v=>{
        paused=!!v&&!solved;$('veil').hidden=!paused;$('stage').style.visibility=paused?'hidden':'';
        $('pauseIcon').setAttribute('d',paused?PLAY:PAUSE);
        $('pause').setAttribute('aria-pressed',paused);$('pause').setAttribute('aria-label',paused?'Resume':'Pause');$('pause').title=paused?'Resume':'Pause';
        changed();
        $('timer').style.opacity=paused?.5:'';
      },
      win:(title,result)=>{
        if(solved)return;solved=true;if(daily&&!review)dropProg();
        if(!title)title=content.winTitle;
        if(review){setTimeout(()=>{const sv=saved();if(sv)showSaved(sv,cur.name);else{showCopy(null);$('winTitle').textContent=title||'Solved.';$('winText').textContent=`${cur.name} · review`;setNext($('winNew'),cfg.key);$('winReview').hidden=true;$('win').hidden=false}},0);return}
        /* record a moment later, so a hint that just finished the puzzle is counted first */
        setTimeout(()=>{
        /* re-read the record first: a page brought back by Back, or a second tab, may be older than what is saved now */
        try{if(localStorage.getItem(cfg.key)){const now=load(cfg.key);for(const k in st)delete st[k];Object.assign(st,now)}}catch(e){}
        fillDays(st,content.winTitle);/* before today's fields are overwritten */
        const scored=improving&&daily&&result&&Number.isFinite(result.score),first=!scored||!saved();
        if(first)st.solved=(st.solved||0)+1;st.best=st.best||{};
        /* best times count only solves made without hints */
        /* daily puzzles change difficulty every day, so a best time means nothing there: they never record or show one */
        const prev=daily?null:st.best[cur.name],rec=!daily&&!hints&&(prev==null||elapsed<prev);
        if(rec)st.best[cur.name]=elapsed;
        let better=true;
        if(scored)better=keepBest(result.score,title||'Solved.');
        else if(daily&&!saved()){
          if(!isPast()){st.daily=todaySeed();st.dailyTime=elapsed;st.dailyHints=hints;st.dailyChecks=checks;st.dailyTitle=title||'Solved.'}
          keepDay(st,dayNum(playDate()),elapsed,hints,checks,title||'Solved.',content.winTitle)}
        save(cfg.key,st);
        if(scored&&!better){const sv=saved();showSaved(sv,cur.name);$('win').classList.remove('saved');$('winText').textContent=`${result.score} points this time. Your best stays ${bestScore(sv)}.`;stats();return}
        showCopy({t:elapsed,h:hints,c:checks,title});
        $('winTitle').textContent=title||'Solved.';
        $('winText').textContent=`${cur.name} in ${fmt(elapsed)}`+(hints?` with ${hintWord(hints)}`+(!daily&&prev!=null?` · best without hints ${fmt(prev)}`:''):daily?' · no hints':rec?' · no hints · a new best':` · no hints · best ${fmt(prev)}`)+(checks?` · ${checkWord(checks)} that found mistakes`:'');
        if(daily)setNext($('winNew'),cfg.key);else{$('winNew').textContent='Next puzzle';$('winNew').onclick=()=>api.go(cur,false)}
        {const r=$('winReview');r.hidden=!daily;r.textContent=scored?'Try again':'Review';if(daily)r.onclick=()=>{wantReview=true;api.go(dailyLvl(),true)}}
        $('win').hidden=false;stats();
        },0);
      },
      go:async(lvl,isDaily,given,want,fresh)=>{
        if(!fresh)persist();/* leaving a daily in progress for another puzzle keeps its latest state */
        ready=false;const rv=wantReview&&isDaily;wantReview=false;review=false;$('win').classList.remove('saved');
        unflash();tracker.reset();cur=lvl;daily=isDaily;elapsed=0;started=false;solved=false;hints=0;checks=0;showHints();
        const raw=given!=null?given:Math.floor(Math.random()*SEEDS),my=++build,lv=cfg.levels.indexOf(lvl);
        const seed=isDaily?dayNum(playDate())*13+Math.abs(keyHash)%9973:raw+1;
        if(want==null&&!isDaily)want=diffPref(cfg.key);
        /* "Any" picks a target from the seed, so the code can always name the difficulty that was asked for */
        const asked=want>=0;if(!isDaily&&cfg.make&&cfg.rate&&!asked)want=raw%3;
        api.setPaused(false);$('win').hidden=true;showCopy(null);$('codeCopy').hidden=true;$('linkCopy').hidden=true;
        show();sizes();stats();api.say(cfg.intro||'');
        /* the board stays blurred behind Begin; the clock starts when the player does */
        waiting=true;$('stage').classList.add('waiting');$('startVeil').hidden=false;$('startOver').hidden=true;$('startBtn').textContent='Begin';
        if(cfg.make&&cfg.rate){
          /* cfg.savedDaily (optional): get(day,lv,seed) returns a daily saved earlier, or null; build(day,lv,seed) builds and saves one
             off the main thread, or resolves null (then the page builds it here). A saved daily opens with no wait. */
          const day=dayNum(playDate()),saved=isDaily&&cfg.savedDaily?cfg.savedDaily.get(day,lv,seed):null;
          if(!saved){
            $('startTitle').textContent='Building…';$('startBtn').disabled=true;
            $('startInfo').textContent=isDaily?dailyLabel():asked?`Looking for a ${lvl.name} ${DIFF[want]} puzzle`:`A ${lvl.name} puzzle`;
            await new Promise(r=>setTimeout(r,30));
          }
          const built=!saved&&isDaily&&cfg.savedDaily?await cfg.savedDaily.build(day,lv,seed):null;
          const ready=saved||built;
          const got=ready?{p:ready,d:cfg.rate(ready)}:isDaily?(()=>{const p=cfg.make(lvl,rng(seed),null);return {p,d:cfg.rate(p)}})():await buildPuzzle(cfg.make,cfg.rate,lvl,raw,want);
          if(my!==build)return;/* a newer puzzle was asked for meanwhile */
          diff=got.d;api.req={daily:isDaily,asked:asked?want:null,got:got.d};cfg.use(got.p);
        }else{diff=null;cfg.start(lvl,PZ.rng(seed))}
        baseSnap=canSave?takeSnap()||'':'';lastSaved='';onDisk=false;
        code=isDaily?null:makeCode(cfg.key,lv,diff==null?null:want,raw);/* the asked-for difficulty rebuilds the same puzzle */
        /* the print page waits for this, so it only appears once a puzzle exists */
        if(cfg.print)window.PZ_SHEET=api.sheet;
        const dn=diff!=null?` · ${DIFF[diff]}`:'';
        $('label').textContent=isDaily?dailyLabel()+` · ${lvl.name}${dn}`:`Puzzle ${code} · ${lvl.name}${dn}`;$('codeCopy').hidden=isDaily;$('linkCopy').hidden=isDaily;
        $('startTitle').textContent='Ready?';$('startBtn').disabled=false;
        $('startInfo').textContent=$('label').textContent+(!isDaily&&asked&&diff!==want?` (no ${DIFF[want]} puzzle turned up, so this is the closest)`:'');
        /* a daily that is already solved opens on its saved result (board blurred behind it); Review replays it with no clock and no record */
        const sv=isDaily?saved():null;
        if(sv&&rv&&improving){
          /* try again: an unfinished attempt comes back, else the best board, else (none saved) the starting board; the clock goes on */
          const a=attempt(),r=readProg()[dayKey()],fits=r&&r.v===1&&r.lv===lv&&r.d===diff&&r.e>=0&&r.s!==undefined;
          let from=null;
          try{if(fits&&cfg.restore(r.s)!==false){from='progress';elapsed=r.e|0}
            else if(a&&a.board&&cfg.restore(a.board)!==false)from='best'}catch(e){dropProg();if(a)a.board=null;save(cfg.key,st);wantReview=true;return api.go(lvl,isDaily,given,want,true)}
          if(from!=='progress')elapsed=a&&a.clock>=0?a.clock|0:sv.t|0;
          waiting=false;started=true;$('stage').classList.remove('waiting');$('startVeil').hidden=true;show();
          if(a&&a.board&&cfg.useBoard){cfg.useBoard(a.board.t);from='best'}
          api.say(from==='best'?'Your best board is loaded. Reset starts over.':from==='progress'?'Your unfinished board is back. Reset starts over.':'This is the starting board: your best board was not saved.')}
        else if(sv&&rv){review=true;waiting=false;started=true;$('stage').classList.remove('waiting');$('startVeil').hidden=true;$('label').textContent+=' · Review';show();showHints()}
        else if(sv){$('startVeil').hidden=true;showSaved(sv,lvl.name);if(!improving)dropProg()}
        else if(improving&&codeRec()){$('startVeil').hidden=true;showBest(best(),()=>{const b=best();elapsed=b.t|0;keep(b)},true)}
        else if(isDaily&&canSave&&!rv&&!fresh){
          /* a daily left unfinished comes back as it was, paused behind Resume; Start over discards it */
          const r=readProg()[dayKey()];
          if(r&&r.v===1&&r.lv===lv&&r.d===diff&&r.e>=0&&r.s!==undefined){
            let ok=false,bad=false;try{ok=cfg.restore(r.s)!==false}catch(e){bad=true}
            if(bad){dropProg();return api.go(lvl,isDaily,given,want,true)}/* a half-restored board is not trusted: rebuild it clean */
            if(ok){elapsed=r.e|0;hints=r.h|0;checks=r.c|0;showHints();show();onDisk=true;lastSaved=JSON.stringify(r);
              $('startTitle').textContent='Welcome back';$('startBtn').textContent='Resume';$('startOver').hidden=false;
              $('startInfo').textContent+=` · ${fmt(elapsed)} so far`}
            else dropProg()}
          else if(r)dropProg()}
        ready=true;changed();
      },
      begin:()=>{if(queryValue('batch'))return;const param=codeParam(),c=param&&readCode(param);if(c&&c.key===cfg.key&&cfg.levels[c.lv]){api.go(cfg.levels[c.lv],false,c.seed,c.d);return}
        if(c&&c.key!==cfg.key){location.href=codeHref(c);return}
        api.go(dailyLvl(),true)},
      code:()=>code,
      /* show a logical hint: h={msg, reason:[cells], target:[cells], key?}; g = board geometry for flash().
         A hint repeated on the same puzzle (same key, or same text and target) is shown again but does not add to the count. */
      hint:(h,g)=>{const fresh=tracker.fresh(h);if(fresh)hints++;started=true;showHints();schedulePersist();api.say(fresh?h.msg:h.msg+REPEAT);if(g)flash(g,h.reason,h.target)},
      hints:()=>hints,
      /* Check: points out squares that disagree with the answer. It is free: it does not add to the hint count. */
      checked:(wrong,g,msg)=>{if(wrong.length){if(!cfg.freeCheck)checks++;started=true;showHints();schedulePersist()}api.say(msg||(wrong.length?`${wrong.length} square${wrong.length>1?'s':''} ${wrong.length>1?'do':'does'} not match the answer.`:'No mistakes so far.'));if(g&&wrong.length)flash(g,[],[],wrong);else unflash()}
    };
    function sizes(){
      $('sizes').innerHTML=`<button data-d="1" aria-pressed="${daily}">${isPast()?'This day\'s puzzle':'Today\'s puzzle'}</button>`+(isPast()?`<button data-t="1">Back to today</button>`:'')+
        (()=>{const lb=cfg.levels.map((l,i)=>`<button data-i="${i}" aria-pressed="${!daily&&l===cur}">${l.name}</button>`).join('');return levelLabel?`<div class="diffpick lvpick" role="group" aria-label="${esc(levelLabel)}"><span>${esc(levelLabel)}</span>${tipBtn(levelTip,levelLabel.toLowerCase())}${lb}${tipText(levelTip)}</div>`:lb})()+(cfg.rate?diffPicker(cfg.key,diffTip):'')+dayPicker()+codeBox()+(cfg.print?`<p class="printmore"><a href="print.html?game=${encodeURIComponent(cfg.key)}&level=${Math.max(0,cfg.levels.indexOf(cur))}${cfg.rate&&diffPref(cfg.key)>=0?'&diff='+diffPref(cfg.key):''}">Print several of this game</a></p>`:'');
    }
    function stats(){
      const b=st.best||{};
      $('stats').innerHTML=`<div class="stat"><b>${st.solved||0}</b><span>Solved</span></div>`+
        cfg.levels.map(l=>`<div class="stat"><b>${b[l.name]!=null?fmt(b[l.name]):'–'}</b><span>Best ${l.name}</span></div>`).join('');
    }
    $('sizes').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.classList.contains('tip')){const t=b.parentElement.querySelector('.tiptext');if(t){t.hidden=!t.hidden;b.setAttribute('aria-expanded',String(!t.hidden))}return}if(b.dataset.df!=null){setDiffPref(cfg.key,+b.dataset.df);sizes();return}if(b.dataset.t){location.href=location.pathname.split('/').pop();return}if(b.dataset.d)api.go(dailyLvl(),true);else if(b.dataset.i!=null&&cfg.levels[+b.dataset.i])api.go(cfg.levels[+b.dataset.i],false)};
    $('sizes').onsubmit=e=>{e.preventDefault();
      if(e.target.id==='dayForm'){location.href=location.pathname.split('/').pop()+'?d='+$('dayPick').value.replace(/-/g,'');return}
      const v=$('codeIn').value.trim();if(!v)return;
      const r=openCode(v,cfg.key,c=>{if(!cfg.levels[c.lv])return 'That code was not recognised. Check it for typos.';api.go(cfg.levels[c.lv],false,c.seed,c.d);return ''});if(r)api.say(r)};
    $('codeCopy').onclick=async()=>{if(!code)return;api.say(await copyText(code)?`Copied ${code}. Anyone can enter it under New puzzle to play this exact puzzle.`:`This puzzle's code is ${code}.`)};
    $('linkCopy').onclick=async()=>{const url=puzzleUrl(code,daily?dayNum(playDate()):null);api.say(await copyText(url)?'Copied puzzle link.':`Puzzle link: ${url}`)};
    $('winCopy').onclick=async()=>{if(!shown)return;const t=scoreOf(shown),b=$('winCopy');
      const ok=await copyTextSafe(t);b.textContent=ok?'Copied ✓':'Copy failed';clearTimeout(copyTimer);copyTimer=setTimeout(()=>{b.textContent='Copy score'},2200);
      api.say(ok?'Copied your score with a link to this puzzle.':'Could not copy automatically. Score: '+t.replace(/\n/g,' · '))};
    $('pause').onclick=()=>api.setPaused(!paused);
    /* the current puzzle as a printable card (blank, no progress) */
    api.sheet=()=>{const p=cfg.print();return sheet({key:cfg.key,title:cfg.title,label:$('label').textContent,...p})};
    /* print.html loads a game page with ?batch=1 (no daily is built) and asks it for one card per puzzle:
       card(levelIndex, want, seed) builds exactly the puzzle that code names (want -1 = Any, which picks seed%3 as the page does) */
    if(cfg.print)window.PZ_BATCH={levels:cfg.levels.map(l=>l.name),rated:!!(cfg.make&&cfg.rate),
      card:async(i,want,raw)=>{const lvl=cfg.levels[i];if(!lvl)throw new Error('no such level');await api.go(lvl,false,raw,want,true);return api.sheet()}};
    /* Print button in the top bar: the puzzle on screen, blank, one per page. "Print several" lives on print.html */
    if(cfg.print)$('printNow').onclick=()=>{if(!ready){api.say("The puzzle is still building.");return}printCards([api.sheet()],'single')};
    $('resume').onclick=()=>api.setPaused(false);
    $('startBtn').onclick=()=>{waiting=false;started=true;$('stage').classList.remove('waiting');$('startVeil').hidden=true;$('startOver').hidden=true;$('startBtn').textContent='Begin';changed()};
    $('startOver').onclick=()=>{dropProg();api.go(dailyLvl(),true,null,null,true)};
    document.addEventListener('visibilitychange',()=>{if(document.hidden){persist();if(started&&!solved&&!waiting)api.setPaused(true)}});
    window.addEventListener('pagehide',persist);
    /* ---- no double-tap zoom on a board ----
       touch-action alone has not stopped it on iPad, so the second of two quick taps has its default cancelled. That also
       drops its click, which is sent again by hand. The listener goes on the touched node itself because a page may
       redraw the board, detaching it, before the finger lifts. */
    let lastTap=0;
    addEventListener('pointerdown',e=>{
      if(e.pointerType!=='touch'||!e.isPrimary||!e.target.closest('.boardbox,.board'))return;
      const node=e.target,x=e.clientX,y=e.clientY;
      node.addEventListener('touchend',t=>{
        const p=t.changedTouches[0];
        if(t.touches.length||Math.hypot(p.clientX-x,p.clientY-y)>10)return;/* a drag or a pinch */
        const now=Date.now(),quick=now-lastTap<500;lastTap=now;
        if(!quick||!t.cancelable)return;
        t.preventDefault();
        const at=node.isConnected?node:document.elementFromPoint(p.clientX,p.clientY);
        if(at)at.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
      },{once:true,passive:false});
    },true);

    /* ---- newcomer walkthrough ---- */
    const INTRO_KEY='pp-intros',slides=content.walkthrough;
    if(slides&&slides.length){
      const dlg=document.createElement('dialog');
      dlg.className='pz-intro';dlg.id='pz-intro';dlg.setAttribute('aria-labelledby','pz-intro-t');
      dlg.innerHTML=`<div class="pz-intro-head"><div><h2 id="pz-intro-t">${esc(cfg.title)}</h2><p id="pz-intro-sub"></p></div><button class="pz-intro-x" type="button" aria-label="Skip walkthrough">✕</button></div>
        <div class="pz-intro-body" tabindex="0"><div class="pz-intro-art" id="pz-intro-art"></div><h3 id="pz-intro-h"></h3><p id="pz-intro-p"></p></div>
        <div class="pz-intro-foot"><button type="button" id="pz-intro-skip">Skip</button><div class="pz-intro-dots" id="pz-intro-dots"></div><div class="pz-intro-nav"><button type="button" id="pz-intro-prev">Back</button><button type="button" class="primary" id="pz-intro-next">Next</button></div></div>`;
      document.body.appendChild(dlg);
      let idx=0,introPaused=false,firstRun=false;
      const markSeen=()=>{const o=load(INTRO_KEY);if(!o[cfg.key]){o[cfg.key]=1;save(INTRO_KEY,o)}};
      const drawSlide=()=>{
        const s=slides[idx],last=idx===slides.length-1;
        $('pz-intro-sub').textContent=`Quick guide · ${idx+1} of ${slides.length}`;
        $('pz-intro-art').innerHTML=s.svg||'';
        $('pz-intro-h').textContent=s.title;
        $('pz-intro-p').innerHTML=s.text;
        $('pz-intro-dots').innerHTML=slides.map((_,i)=>`<i class="${i===idx?'on':''}"></i>`).join('');
        $('pz-intro-prev').hidden=idx===0;
        $('pz-intro-skip').hidden=last;
        $('pz-intro-next').textContent=last?(firstRun?'Got it':'Done'):'Next';
        const b=dlg.querySelector('.pz-intro-body');if(b)b.scrollTop=0;
      };
      const openIntro=auto=>{
        firstRun=!!auto;idx=0;
        if(started&&!paused&&!solved&&!waiting&&!review){introPaused=true;api.setPaused(true)}
        drawSlide();
        if(!dlg.open)dlg.showModal();
      };
      const closeIntro=()=>{markSeen();if(dlg.open)dlg.close()};
      dlg.addEventListener('close',()=>{
        markSeen();
        if(introPaused){introPaused=false;api.setPaused(false)}
      });
      dlg.addEventListener('click',e=>{if(e.target===dlg||e.target.closest('.pz-intro-x'))closeIntro()});
      /* every game page has its own board keys on the document, so no key leaves the dialog. Escape and Tab keep their defaults */
      dlg.addEventListener('keydown',e=>{
        e.stopPropagation();
        if(e.key==='ArrowRight'){e.preventDefault();if(idx<slides.length-1){idx++;drawSlide()}}
        else if(e.key==='ArrowLeft'){e.preventDefault();if(idx>0){idx--;drawSlide()}}
      });
      $('pz-intro-skip').onclick=closeIntro;
      $('pz-intro-prev').onclick=()=>{if(idx>0){idx--;drawSlide()}};
      $('pz-intro-next').onclick=()=>{if(idx<slides.length-1){idx++;drawSlide()}else closeIntro()};
      const ob=$('introOpen');if(ob)ob.onclick=()=>openIntro(false);
      /* wrap api.begin so first-time visitors (never played this game, not ?batch=1) see the intro over the waiting screen */
      const origBegin=api.begin;
      api.begin=()=>{
        origBegin();
        if(queryValue('batch'))return;
        const hasPlayed=!!(st.solved||st.codes||st.daily||(st.past&&Object.keys(st.past).length)||(st.best&&Object.keys(st.best).length)||(canSave&&Object.keys(readProg()).length));
        if(!load(INTRO_KEY)[cfg.key]&&!hasPlayed)openIntro(true);
      };
    }
    return api;
  }

  /* map a pointer position to a cell index on a square board element */
  /* true when a is an array of len whole numbers in lo..hi: the check a restore() hook runs on saved progress before using it */
  const fit=(a,len,lo,hi)=>Array.isArray(a)&&a.length===len&&a.every(v=>Number.isInteger(v)&&v>=lo&&v<=hi);
  const cellFrom=(el,e,n,m)=>{const r=el.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/r.width*n),y=Math.floor((e.clientY-r.top)/r.height*(m||n));return x<0||y<0||x>=n||y>=(m||n)?-1:y*n+x};

  return {ICON,hintTracker,hintKey,REPEAT,weekRows,weekBody,shortcuts,fold,DIFF,diffPref,setDiffPref,diffPicker,buildPuzzle,hintWord,makeCode,readCode,codeParam,codeHref,puzzleUrl,codeBox,openCode,copyText,scoreText,TAG,dayNum,playDate,isPast,dayQ,nextDaily,setNext,dayPicker,$,rng,shuffle,pick,nb,todaySeed,fmt,load,save,esc,boot,fit,cellFrom,S,prGrid,prText,prSvg,sheet,printCards,flash,unflash};
})();
