/* Privacy, Acknowledgements and Changelog for every page: a small footer, modal dialogs and a "Delete saved data" button.
   Self-contained: injects its own CSS and markup. Edit the text and constants below, nothing else needs to change. */
(()=>{
  const UPDATED='2026-12-26';
  /* who serves the files */
  const HOST='GitHub';
  /* the public source repository, as owner/name; leave empty to hide the link */
  const REPO='calebghall/puzzle-park';
  const SRC=REPO?`<a href="https://github.com/${REPO}" target="_blank" rel="noopener noreferrer">github.com/${REPO}</a>`:'';
  /* every localStorage key the site writes: one per game, plus shared settings */
  const KEYS=['pp-intros','lanterns','lanterns-opts','path','flower-patch','acorn-stash','word-garden','number-playground','water-works','pigeon-plotter','pigeon-plotter-opts','pigeon-plotter-daily','pond-boats','campsite-control','squirrel-tricks','squirrel-tricks-opts','squirrel-tricks-daily','pollinator-parade','pollinator-parade-guides','jumble-gym','jumble-gym-tiers','jumble-gym-opts','jumble-gym-saves','wildlife-x-ing','wildlife-x-ing-progress','pz-fold','pz-diff','pp-theme','lilypad-landing','lilypad-landing-opts','lanterns-progress','path-progress','flower-patch-progress','acorn-stash-progress','word-garden-progress','number-playground-progress','water-works-progress','pigeon-plotter-progress','pond-boats-progress','campsite-control-progress','squirrel-tricks-progress','pollinator-parade-progress','jumble-gym-progress','lilypad-landing-progress'];

  const css=`
.pz-legal{max-width:1040px;margin:0 auto;padding:8px max(5vw,16px) 40px;display:flex;flex-wrap:wrap;gap:4px 18px;font:14px/1.5 Figtree,system-ui,sans-serif}
.pz-legal button{all:unset;box-sizing:border-box;cursor:pointer;color:#8f87b3;text-decoration:underline;text-underline-offset:3px;min-height:32px;display:inline-flex;align-items:center}
.pz-legal a{color:#8f87b3;text-decoration:underline;text-underline-offset:3px;min-height:32px;display:inline-flex;align-items:center}
.pz-legal a:hover,.pz-legal button:hover{color:#ffc35a}
.pz-legal a:focus-visible{outline:2px solid #ffc35a;outline-offset:2px;border-radius:4px}
.pz-legal button:focus-visible{outline:2px solid #ffc35a;outline-offset:2px;border-radius:4px}
dialog.pz-dlg{box-sizing:border-box;width:min(640px,calc(100vw - 24px));max-height:min(86vh,760px);padding:0;border:1px solid #3a3166;border-radius:16px;background:#211b3d;color:#f6efe2;font:15px/1.55 Figtree,system-ui,sans-serif;box-shadow:0 30px 80px -20px #000;overflow:hidden}
dialog.pz-dlg[open]{display:flex;flex-direction:column}
dialog.pz-dlg::backdrop{background:rgba(10,7,24,.72)}
.pz-dlg header{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:20px 22px 12px;border-bottom:1px solid #3a3166}
.pz-dlg h2{margin:0;font:800 26px/1.1 Fraunces,Georgia,serif;letter-spacing:-.01em}
.pz-dlg header p{margin:4px 0 0;color:#b9b0d4;font-size:13px}
.pz-dlg header p a{color:#ffc35a}
.pz-x{all:unset;box-sizing:border-box;cursor:pointer;width:40px;height:40px;flex:none;display:grid;place-items:center;border-radius:50%;color:#b9b0d4;font-size:18px}
.pz-x:hover{background:#2c2452;color:#f6efe2}
.pz-x:focus-visible,.pz-dlg footer button:focus-visible{outline:2px solid #ffc35a;outline-offset:2px}
.pz-body{padding:6px 22px 14px;overflow-y:auto;overscroll-behavior:contain}
.pz-body .pz-box{background:rgba(0,0,0,.22);border-radius:12px;padding:12px 16px 6px;margin:0 0 10px}
.pz-body h4{margin:0 0 6px;font:700 15px/1.3 Figtree,system-ui,sans-serif;color:#f6efe2}
.pz-body strong{color:#f6efe2}
.pz-body h3{margin:18px 0 4px;font:700 17px/1.2 Fraunces,Georgia,serif;color:#ffc35a}
.pz-body p,.pz-body ul{margin:0 0 8px}
.pz-body ul{padding-left:20px}
.pz-body li{margin:2px 0}
.pz-body li::marker{color:#ffc35a}
.pz-body a{color:#ffc35a}
.pz-body code{font:600 13px ui-monospace,Menlo,monospace;background:#17132b;border:1px solid #3a3166;border-radius:5px;padding:0 5px}
.pz-body table{width:100%;border-collapse:collapse;font-size:14px;margin:6px 0 8px}
.pz-body th,.pz-body td{text-align:left;padding:6px 8px;border-bottom:1px solid #3a3166;vertical-align:top}
.pz-body th{color:#b9b0d4;font-weight:700;font-size:13px}
.pz-dlg footer{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:12px 22px 16px;border-top:1px solid #3a3166}
.pz-dlg footer .pz-note{flex:1 1 220px;margin:0;font-size:13px;color:#b9b0d4;min-height:1.4em}
.pz-dlg footer button{font:600 15px Figtree,system-ui,sans-serif;color:#f6efe2;background:#2c2452;border:1px solid #4a3f85;border-radius:9px;min-height:44px;padding:0 16px;cursor:pointer}
.pz-dlg footer button:hover{background:#372d66}
.pz-dlg footer button.pz-primary{background:#ffc35a;color:#2a1b05;border-color:#ffc35a}
.pz-dlg footer button.pz-primary:hover{background:#ffd27f}
.pz-dlg footer button.pz-danger{border-color:#ff5d5d;color:#ffb3b3}
.pz-dlg footer .pz-btns{display:flex;gap:8px;flex-wrap:wrap}
html.day .pz-legal button,html.day .pz-legal a{color:#686085}
html.day .pz-legal a:hover,html.day .pz-legal button:hover{color:#a35000}
html.day .pz-legal a:focus-visible,html.day .pz-legal button:focus-visible,html.day .pz-x:focus-visible,html.day .pz-dlg footer button:focus-visible{outline-color:#a35000}
html.day dialog.pz-dlg{border-color:#d6cebe;background:#fffdf8;color:#1d1836;box-shadow:0 30px 80px -20px rgba(29,24,54,.3)}
html.day dialog.pz-dlg::backdrop{background:rgba(29,24,54,.42)}
html.day .pz-dlg header,html.day .pz-dlg footer,html.day .pz-body th,html.day .pz-body td{border-color:#d6cebe}
html.day .pz-dlg header p,html.day .pz-x,html.day .pz-body th,html.day .pz-dlg footer .pz-note{color:#574f73}
html.day .pz-x:hover{background:#ebe4d6;color:#1d1836}
html.day .pz-body .pz-box{background:rgba(29,24,54,.05)}
html.day .pz-body h4,html.day .pz-body strong{color:#1d1836}
html.day .pz-body h3,html.day .pz-body li::marker,html.day .pz-body a,html.day .pz-dlg header p a{color:#a35000}
html.day .pz-body code{background:#f4efe4;border-color:#d6cebe;color:#1d1836}
html.day .pz-dlg footer button:not(.pz-primary){color:#1d1836;background:#ebe4d6;border-color:#c4baaa}
html.day .pz-dlg footer button:not(.pz-primary):hover{background:#dfd6c5}
html.day .pz-dlg footer button.pz-danger{border-color:#c92a2a;color:#a81c1c}
@media print{.pz-legal,dialog.pz-dlg{display:none!important}}`;

  const PRIVACY=`
<h3>Summary</h3>
<p>Puzzle Park has no accounts, no ads and no analytics. Your progress and best times stay in your browser and are never sent anywhere by this site.${SRC?' The full source code is public, so these statements can be checked.':''}</p>

<h3>1. Website</h3>
<p>Puzzle Park by Caleb G. Hall</p>${SRC?`
<p>${SRC}</p>`:''}

<h3>2. Types of data collected</h3>
<div class="pz-box">
<h4>a. Technical log data (GitHub)</h4>
<p>Puzzle Park is hosted as a static ${HOST} Pages site. When you visit this site, ${HOST} may collect User Personal Information, including logs of visitor IP addresses, to comply with legal obligations, and to maintain the security and integrity of their Service and this Website. This site cannot read those logs.</p>
<p><strong>What is collected:</strong> Data about your interactions with ${HOST} Services and Puzzle Park, such as IP address, device information, session details, date and time of requests, device type and ID, operating system and application version, and data about your Website interactions including referring site, pages viewed, and links clicked.</p>
<p><strong>Purpose:</strong> ${HOST} Business Operations, Inference, Safety and Security, Service Provision, Troubleshooting, Ongoing Service Performance, Complying with and resolving legal obligations, Delivering Professional Services, Improving Professional Services</p>
<p><strong>Relationship:</strong> ${HOST} acts as a Data Processor on behalf of Puzzle Park. For more information, including GDPR and US State specific information, please see the <a href="https://docs.github.com/en/site-policy/privacy-policies/github-privacy-statement" target="_blank" rel="noopener noreferrer">${HOST} Privacy Statement</a>.</p>
</div>
<div class="pz-box">
<h4>b. Fonts (Google Fonts)</h4>
<p>The pages load their typefaces (Fraunces and Figtree) from Google Fonts. Google receives standard request data such as your IP address and browser type when that happens. If the fonts fail to load, the pages fall back to your system fonts.</p>
</div>
<div class="pz-box">
<h4>c. Puzzles and what you enter</h4>
<p>Every puzzle is generated inside your web browser from a date, a level, a difficulty and a seed. Nothing you place, type or draw on a board, and no puzzle code you enter, is sent to this site or to anyone else. The share and Copy score buttons copy a plain-text score card (with a link to the puzzle) to your clipboard only when you press them.</p>
</div>

<div class="pz-box">
<h4>d. Report a problem</h4>
<p>The "Report a problem" link opens a pre-filled issue form on GitHub. It adds the game, the puzzle code or date, the timer, the page address and your browser details to the form so the puzzle can be rebuilt. Nothing is sent until you choose to submit the form on GitHub, you can edit or delete anything first, and issues on a public repository are visible to everyone.</p>
</div>

<h3>3. Local storage (persistent settings)</h3>
<p>This site uses <code>localStorage</code>, a standard web technology that allows us to store data locally on your own device.</p>
<p><strong>What is stored:</strong> For each game: puzzles solved, best times, today's solved state, hints used, checks that found mistakes and the difficulty you last picked, and which game walkthroughs you have seen. For a daily puzzle you have started but not finished, it keeps the board as you left it, the time so far and the hints and checks used, for up to 14 days or until you finish it or choose Start over. It also remembers which side panels you left open and the Pigeon Plotter and Squirrel Tricks options. The Pigeon Plotter and Squirrel Tricks puzzles for today and tomorrow, which take a moment to build on this device, are saved too so they open at once; they are built here from the date and never downloaded. No names, accounts or personal identifiers are stored.</p>
<p><strong>Your control:</strong> This data stays on your device indefinitely until you manually clear your browser's cache/site data or use the <strong>Delete saved data</strong> button below. This data cannot be accessed, seen, or deleted from any other system because it never leaves your device.</p>

<p><strong>Offline copy:</strong> So the games work without a connection and can be installed as an app, a service worker saves a copy of the site's own pages, scripts and fonts in your browser's cache storage on this device. It holds no personal data and nothing in it is sent anywhere. Clearing this site's data in your browser settings removes it.</p>

<h3>4. Cookies</h3>
<p>This website does not use cookies, advertising pixels or third-party analytics. Its only third-party request is Google Fonts, described above.</p>

<h3>5. Data retention</h3>
<p>Because your progress and settings are not stored remotely, there is no "retention" period. Technical logs managed by ${HOST} are subject to ${HOST}'s own retention policies for security logs, and font request logs to Google's.</p>

<h3>6. Your rights</h3>
<p>Depending on the jurisdiction, you may have the right to access, rectify, or erase your personal data, the right to restrict or object to processing, the right to withdraw consent, and the right to file a complaint with the relevant authorities. Since Puzzle Park does not store any of your data remotely, you are in full control of deleting the localStorage data with the <strong>Delete saved data</strong> button below. For requests regarding technical logs, you may contact ${HOST} (or Google, for font requests) for additional information.</p>`;

  const ACK=`
<h3>Puzzle inspirations</h3>
<p>These original puzzles were designed by Caleb G. Hall:</p>
<ul>
<li><strong>Pollinator Parade</strong> — combines mechanics from Hexagonal Sudoku and Reiner Knizia’s <a href="https://boardgamegeek.com/boardgame/401216/cascadero" target="_blank" rel="noopener noreferrer">Cascadero</a>.</li>
<li><strong>Squirrel Tricks</strong> — based on trick-taking card-game rules and related to find-the-missing-card Bridge problems and logic-grid puzzles.</li>
<li><strong>Campsite Control</strong> — merges the Binairo/Trinairo (Takuzu) genre and <a href="https://www.linkedin.com/games/tango/" target="_blank" rel="noopener noreferrer">Tango from LinkedIn</a>, with paper-rock-scissors style circular dominance clues.</li>
<li><strong>Lilypad Landing</strong> — a solitaire reimagining of the pen-and-paper game <a href="https://boardgamegeek.com/boardgame/18481/racetrack" target="_blank" rel="noopener noreferrer">Racetrack</a>, set on the Puzzle Park grounds.</li>
<li><strong>Jumble Gym</strong> — a solitaire mix of the Scrabble board and scoring with the free-form table rearranging of Rummikub. In loving memory of Grandma Julie. <br><i>Scrabble and Rummikub are trademarks of their owners. Jumble Gym is not affiliated with them.</i></li>
<li><strong>Wildlife X-ing</strong> — a sliding-block puzzle after Rush Hour, created by Nob Yoshigahara. The turtle doves and tile burrows are original ideas for this game. With acknowledgement to Michael Fogleman, who open-sourced <a href="https://github.com/fogleman/rush" target="_blank" rel="noopener noreferrer">Rush Hour puzzle generation</a>, and to Auroriax, maker of the portal sliding-block puzzle <a href="https://auroriax.itch.io/gridblocked" target="_blank" rel="noopener noreferrer">Gridblocked</a>, which also includes a portal element.</li>
</ul>
<p>These games draw on the following puzzle mechanics and visual traditions:</p>
<ul>
<li><strong>Lanterns</strong> — the Star Battle genre, including <a href="https://krazydad.com/daily/starbattle/" target="_blank" rel="noopener noreferrer">Star Battle puzzles by Jim Bumgardner</a> and <a href="https://www.linkedin.com/games/queens/" target="_blank" rel="noopener noreferrer">Queens from LinkedIn</a>.</li>
<li><strong>Path</strong> — <a href="https://www.linkedin.com/games/zip/" target="_blank" rel="noopener noreferrer">Zip from LinkedIn</a> and the broader genre of numbered path puzzles.</li>
<li><strong>Flower Patch</strong> — the Shikaku genre and <a href="https://www.linkedin.com/games/patches/" target="_blank" rel="noopener noreferrer">Patches from LinkedIn</a>.</li>
<li><strong>Acorn Stash</strong> — <a href="https://www.linkedin.com/games/sumbreak/" target="_blank" rel="noopener noreferrer">Sumbreak from LinkedIn</a>.</li>
<li><strong>Word Garden</strong> — <a href="https://www.linkedin.com/games/wend/" target="_blank" rel="noopener noreferrer">Wend from LinkedIn</a> and <a href="https://www.nytimes.com/games/strands" target="_blank" rel="noopener noreferrer">Strands from The New York Times</a>.</li>
<li><strong>Number Playground</strong> — a 6×6 Sudoku variant.</li>
<li><strong>Water Works</strong> — <a href="https://krazydad.com/tracks/" target="_blank" rel="noopener noreferrer">Train Tracks puzzles by Jim Bumgardner</a>, with visual inspiration from Pipe Mania games bundled with mobile phones in the 2000s.</li>
<li><strong>Pigeon Plotter</strong> — Minesweeper Sudoku and <a href="https://krazydad.com/limesudoku/" target="_blank" rel="noopener noreferrer">Lime Sudoku puzzles by Jim Bumgardner</a>.</li>
<li><strong>Pond Boats</strong> — a Solitaire Battleship puzzle inspired by <a href="https://krazydad.com/battleships/" target="_blank" rel="noopener noreferrer">Battleships puzzles by Jim Bumgardner</a>.</li>
</ul>

<p>Puzzle Park is a project by Caleb G. Hall. Its implementations, puzzle content, clues, text, artwork and code are original; the mechanics and visual inspirations are credited above. Puzzle Park is an independent project and is not affiliated with, sponsored by, or endorsed by the creators or publishers of the games referenced above.</p>

<h3>Typefaces</h3>
<table>
<tr><th>Font</th><th>Use</th><th>License</th></tr>
<tr><td>Fraunces</td><td>Headings</td><td>SIL Open Font License 1.1</td></tr>
<tr><td>Figtree</td><td>Text and numbers</td><td>SIL Open Font License 1.1</td></tr>
</table>
<p>Both are served by Google Fonts and used unaltered.</p>

<h3>Word list</h3>
<p>Word Garden checks each garden against a list of common English words, so that it avoids gardens hiding look-alike words. The list is SCOWL (Spell Checker Oriented Word Lists) by Kevin Atkinson and contributors, size 60, US spelling, used under its permissive license: <a href="http://wordlist.aspell.net/" target="_blank" rel="noopener noreferrer">wordlist.aspell.net</a>. The words in the games themselves were chosen for this project. Jumble Gym checks words against <a href="https://github.com/JakesMD/Re-Enable" target="_blank" rel="noopener noreferrer">Re-Enable</a> (Copyright (c) 2025 Jacob Drew, MIT License), a version of the public domain ENABLE list with profanity removed, plus some SCOWL words and the standard two-letter Scrabble words. It builds its starting boards from Re-Enable words of 3 to 8 letters that are also in the SCOWL list.</p>

<h3>Artwork</h3>
<p>The lanterns, acorns, flowers, pigeons, boats, pipes, campfires, trees, canteens and board drawings are inline graphics made for this project.</p>

<h3>A special thank-you</h3>
<p>Last but far from least, I thank my son and daily puzzle partner for his many ideas and feedback. He submitted the first feature request for this project:</p>
<i>Lanterns bug: no movement. Fix: lanterns on pikes, movement at end.</i>`;

  /* "Report a problem": a GitHub issue pre-filled with what is needed to rebuild the puzzle on screen */
  const reportURL=()=>{
    const q=s=>(document.querySelector(s)||{}).textContent||'';
    const game=q('h1').trim()||document.title;
    const label=q('#label').trim();
    const here=new URL(location.href);here.search='';here.hash='';
    const page=here.href;
    const m=/Puzzle\s+([A-Z]+-\d{1,2}[SWJ]?-[2-9A-HJ-NP-Z]{6})/.exec(label);
    let id='',open='';
    if(m){id=m[1];open=page+'?p='+m[1]}
    else if(label&&window.PZ&&PZ.playDate){
      const n=String(PZ.dayNum(PZ.playDate())),iso=n.slice(0,4)+'-'+n.slice(4,6)+'-'+n.slice(6);
      id='Daily '+iso;open=PZ.isPast()?page+'?d='+n:page+' (the daily for '+iso+')';
    }
    const timer=q('#timer').trim(),extra=q('#hintCt').trim();
    const lines=[
      '**What went wrong?**','','','**What did you expect?**','','',
      '---','_Filled in automatically. Edit or delete anything before submitting._','',
      id?`- Puzzle: ${id}`:'- Puzzle: none (not on a puzzle page)',
      open?`- Open it: ${open}`:null,
      label?`- Details: ${label}`:null,
      timer?`- Timer: ${timer}${extra?' · '+extra:''}`:null,
      `- Game: ${game}`,
      `- Page: ${page}`,
      `- Browser: ${navigator.userAgent}`
    ].filter(l=>l!==null);
    const title=`Problem with ${game}${id?': '+id:''}`;
    return `https://github.com/${REPO}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(lines.join('\n'))}`;
  };

  const el=(h)=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstElementChild};
  let deleted=false;

  const pauseGame=()=>{
    /* stop the clock while a dialog covers the page, but only for a puzzle that is running */
    const p=document.getElementById('pause'),sv=document.getElementById('startVeil'),w=document.getElementById('win');
    if(p&&p.getAttribute('aria-pressed')==='false'&&(!sv||sv.hidden)&&(!w||w.hidden))p.click();
  };

  const dialog=(id,title,sub,body,extra)=>{
    const d=el(`<dialog class="pz-dlg" id="${id}" aria-labelledby="${id}-t">
      <header><div><h2 id="${id}-t">${title}</h2><p>${sub}</p></div><button class="pz-x" type="button" aria-label="Close" data-close>✕</button></header>
      <div class="pz-body" tabindex="0">${body}</div>
      <footer>${extra||'<span class="pz-note"></span>'}<div class="pz-btns"><button class="pz-primary" type="button" data-close>Close</button></div></footer>
    </dialog>`);
    d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-close]'))d.close()});
    d.addEventListener('close',()=>{if(deleted)location.reload()});
    return d;
  };

  const renderChangelog=(body,markdown)=>{
    const content=document.createDocumentFragment();
    let list=null,lastItem=null;
    for(const line of markdown.split(/\r?\n/)){
      if(!line.trim()){list=null;lastItem=null;continue}
      const heading=/^(#{1,3})\s+(.+)$/.exec(line);
      if(heading){
        list=null;lastItem=null;
        if(heading[1].length===1)continue;
        const h=document.createElement(heading[1].length===2?'h3':'h4');
        h.textContent=heading[2];
        content.append(h);
        continue;
      }
      const item=/^\s*-\s+(.*)$/.exec(line);
      if(item){
        if(!list){list=document.createElement('ul');content.append(list)}
        lastItem=document.createElement('li');
        lastItem.textContent=item[1];
        list.append(lastItem);
        continue;
      }
      if(lastItem&&/^\s{2,}\S/.test(line)){
        lastItem.append(document.createTextNode(' '+line.trim()));
        continue;
      }
      list=null;lastItem=null;
      const p=document.createElement('p');
      p.textContent=line;
      content.append(p);
    }
    body.replaceChildren(content);
  };
  let changelogLoaded=false,changelogLoading=false;
  const loadChangelog=async body=>{
    if(changelogLoaded||changelogLoading)return;
    changelogLoading=true;
    body.textContent='Loading changelog…';
    try{
      const response=await fetch(new URL('CHANGELOG.md',location.href));
      if(!response.ok)throw new Error(`Changelog request failed (${response.status})`);
      renderChangelog(body,await response.text());
      changelogLoaded=true;
    }catch(err){
      console.error('Unable to load changelog',err);
      body.textContent='The changelog could not be loaded. Please try again.';
    }finally{
      changelogLoading=false;
    }
  };

  const build=()=>{
    if(document.querySelector('.pz-legal'))return;
    const st=el(`<style>${css}</style>`);document.head.appendChild(st);

    const priv=dialog('pz-privacy','Privacy',`Last updated ${UPDATED}`,PRIVACY,
      `<span class="pz-note" id="pz-del-note" aria-live="polite"></span>`);
    /* delete button sits in the privacy footer, left of Close */
    const del=el('<button type="button" class="pz-danger" id="pz-del">Delete saved data</button>');
    priv.querySelector('.pz-btns').prepend(del);
    let armed=0;
    const note=priv.querySelector('#pz-del-note');
    const disarm=()=>{armed=0;del.textContent='Delete saved data';note.textContent=''};
    del.onclick=()=>{
      if(!armed){armed=1;del.textContent='Confirm delete';note.textContent='Removes progress, best times and settings saved on this device.';return}
      let ok=true;
      for(const k of KEYS){try{localStorage.removeItem(k)}catch(e){ok=false}}
      deleted=ok;armed=0;del.textContent='Delete saved data';
      note.textContent=ok?'Saved data deleted from this browser. The page reloads when this closes.':'Saved data could not be deleted. Clear this site’s data in the browser settings.';
    };
    priv.addEventListener('close',disarm);

    const ack=dialog('pz-ack','Acknowledgements','Fonts, ideas and artwork',ACK);
    const changelog=dialog('pz-changelog','Changelog','Recent updates','<p>Loading changelog…</p>');

    const foot=el(`<footer class="pz-legal" aria-label="Site information">
      <button type="button" data-open="pz-privacy">Privacy</button>
      <button type="button" data-open="pz-ack">Acknowledgements</button>
      <a href="CHANGELOG.md" data-open="pz-changelog">Changelog</a>
      <a href="new-puzzles.html">Test puzzles</a>
      ${REPO?'<a id="pz-report" href="#" target="_blank" rel="noopener noreferrer">Report a problem</a>':''}
    </footer>`);
    /* the link is rebuilt just before it is used, so it always names the puzzle now on screen */
    const rep=foot.querySelector('#pz-report');
    if(rep){const upd=()=>{rep.href=reportURL()};['pointerdown','pointerenter','focus','touchstart','click'].forEach(ev=>rep.addEventListener(ev,upd));upd()}
    foot.addEventListener('click',e=>{
      const b=e.target.closest('[data-open]');if(!b)return;
      e.preventDefault();
      const d=document.getElementById(b.dataset.open);pauseGame();d.showModal();
      const body=d.querySelector('.pz-body');if(body)body.scrollTop=0;
      if(d===changelog)loadChangelog(body);
    });
    document.body.append(foot,priv,ack,changelog);
  };

  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',build);else build();
})();