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
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();ev=e;place()});
  window.addEventListener('appinstalled',()=>{ev=null;const b=document.getElementById('pz-install');if(b)b.remove()});
  document.addEventListener('DOMContentLoaded',place);
})();
