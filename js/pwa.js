/* Puzzle Park PWA glue: registers the service worker, keeps the browser theme colour in step
   with day/night mode, and offers an "Install app" link in the footer where the browser allows it. */
(()=>{
  const root=document.documentElement;
  const NIGHT='#17132b',DAY='#f4efe4';
  let meta=document.querySelector('meta[name="theme-color"]:not([media])');
  if(!meta){meta=document.createElement('meta');meta.name='theme-color';document.head.appendChild(meta)}
  const sync=()=>{meta.content=root.classList.contains('day')?DAY:NIGHT};
  sync();
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['class']});

  if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){
    window.addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{})});
  }

  let ev=null;
  const place=()=>{
    const foot=document.querySelector('.pz-legal');
    if(!ev||!foot||foot.querySelector('#pz-install'))return;
    const b=document.createElement('button');b.type='button';b.id='pz-install';b.textContent='Install app';
    b.addEventListener('click',async()=>{const p=ev;ev=null;b.remove();try{await p.prompt();await p.userChoice}catch(e){}});
    foot.appendChild(b);
  };
  /* Browsers with no install prompt (iOS, macOS Safari, Firefox) get the same footer link, opening step-by-step instructions */
  const ua=navigator.userAgent;
  const iOS=/iPad|iPhone|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const safariMac=!iOS&&/Macintosh/.test(ua)&&/Safari/.test(ua)&&!/Chrome|Chromium|Edg|OPR|Firefox|FxiOS/.test(ua);
  const ffAndroid=!iOS&&/Firefox/.test(ua)&&/Android/.test(ua);
  const ffDesktop=!iOS&&/Firefox/.test(ua)&&!/Android/.test(ua);
  const standalone=(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
  const GUIDE=iOS?['iPhone and iPad',`<div class="pz-box"><h4>Add to Home Screen</h4><ol style="padding-left:20px;margin:0 0 8px"><li>Tap the <strong>Share</strong> button (a square with an arrow pointing up) in the browser toolbar.</li><li>Scroll down and tap <strong>Add to Home Screen</strong>.</li><li>Tap <strong>Add</strong>. Puzzle Park opens from its own icon and works offline.</li></ol></div><p>This works in Safari, and in Chrome, Edge and Firefox on iOS 16.4 or later. A browser built into another app (a messaging or social app) does not offer it: open the page in Safari first.</p>`]
    :safariMac?['Safari on Mac',`<div class="pz-box"><h4>Add to Dock</h4><ol style="padding-left:20px;margin:0 0 8px"><li>In the menu bar choose <strong>File</strong>, then <strong>Add to Dock…</strong> (or use the <strong>Share</strong> button and pick <strong>Add to Dock</strong>).</li><li>Click <strong>Add</strong>. Puzzle Park opens in its own window and works offline.</li></ol></div><p>This needs Safari 17 (macOS Sonoma) or later. Older versions can only bookmark the page.</p>`]
    :ffAndroid?['Firefox on Android',`<div class="pz-box"><h4>Install</h4><ol style="padding-left:20px;margin:0 0 8px"><li>Open the browser menu (<strong>⋮</strong>).</li><li>Tap <strong>Install</strong> (or <strong>Add to Home screen</strong>).</li><li>Confirm. Puzzle Park opens from its own icon and works offline.</li></ol></div>`]
    :ffDesktop?['Firefox on desktop',`<p>Firefox on computers does not install web apps. The games already work offline in Firefox after the first visit. For an app window, open this page in Chrome or Edge (the <strong>Install app</strong> link appears there) or in Safari on a Mac (<strong>File</strong>, then <strong>Add to Dock…</strong>).</p><p>A bookmark gives quick access in the meantime.</p>`]
    :null;
  const guide=()=>{
    let d=document.getElementById('pz-install-dlg');
    if(!d){
      d=document.createElement('dialog');d.className='pz-dlg';d.id='pz-install-dlg';d.setAttribute('aria-labelledby','pz-install-t');
      d.innerHTML=`<header><div><h2 id="pz-install-t">Install Puzzle Park</h2><p>${GUIDE[0]}</p></div><button class="pz-x" type="button" aria-label="Close" data-close>✕</button></header><div class="pz-body" tabindex="0">${GUIDE[1]}</div><footer><span class="pz-note"></span><div class="pz-btns"><button class="pz-primary" type="button" data-close>Close</button></div></footer>`;
      d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-close]'))d.close()});
      document.body.appendChild(d);
    }
    d.showModal();
  };
  const placeGuide=()=>{
    const foot=document.querySelector('.pz-legal');
    if(!GUIDE||standalone||!foot||foot.querySelector('#pz-install'))return;
    const b=document.createElement('button');b.type='button';b.id='pz-install';b.textContent='Install app';
    b.addEventListener('click',guide);foot.appendChild(b);
  };
  document.addEventListener('DOMContentLoaded',placeGuide);
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();ev=e;place()});
  window.addEventListener('appinstalled',()=>{ev=null;const b=document.getElementById('pz-install');if(b)b.remove()});
  document.addEventListener('DOMContentLoaded',place);
})();
