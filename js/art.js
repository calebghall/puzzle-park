/* Shared game art. The game boards and the walkthrough slides both draw from here,
   so a change to a piece shows up in both. Load before game-content.js. */
window.PZ_ART={};

/* ---------------- wildlife ---------------- */
PZ_ART.wildlife=(()=>{
const R=(x,y,w,h,f)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${f}"/>`;
const T=(pts,f)=>`<polygon points="${pts}" fill="${f}"/>`;
const eyes=(x,f='#1b1626')=>R(x,33,8,8,f)+R(x,59,8,8,f);
const SPECIES={
  fox:{b:'var(--hero)',head:(b)=>R(6,24,46,52,b)+R(44,22,30,56,b)+T('46,26 52,4 68,24',b)+T('46,74 52,96 68,76',b)+T('68,26 96,50 68,74','#fff4e4')+R(86,43,12,14,'#2b1a12')+eyes(58),
    tail:(b)=>R(58,24,36,52,b)+T('64,34 34,22 34,78 64,66',b)+T('38,23 6,50 38,77','#fff4e4')},
  rabbit:{b:'#cbb8a6',head:(b)=>R(6,24,48,52,b)+R(46,26,40,48,b)+R(12,26,46,17,b)+R(12,57,46,17,b)+R(18,31,34,7,'#e99aa8')+R(18,62,34,7,'#e99aa8')+eyes(66)+R(82,44,10,12,'#e99aa8'),
    tail:(b)=>R(34,22,60,56,b)+R(12,36,28,28,'#fffaf2')},
  raccoon:{b:'#8b8f9c',head:(b)=>R(6,24,46,52,b)+R(44,20,36,60,b)+T('46,22 46,4 66,20',b)+T('46,78 46,96 66,80',b)+R(60,24,16,52,'#2e2c38')+eyes(64,'#fff')+T('78,30 96,50 78,70','#e8e6ee')+R(88,45,9,10,'#1b1626'),
    tail:(b)=>R(52,24,42,52,b)+R(40,36,14,28,'#2e2c38')+R(27,36,14,28,b)+R(14,36,14,28,'#2e2c38')+R(5,40,10,20,b)},
  badger:{b:'#59566a',head:(b)=>R(6,20,48,60,b)+R(44,26,40,48,'#f3efe6')+T('78,32 97,50 78,68','#f3efe6')+R(44,30,44,12,'#211e2b')+R(44,58,44,12,'#211e2b')+R(46,18,14,12,b)+R(46,70,14,12,b)+eyes(66,'#fff')+R(89,44,9,12,'#211e2b'),
    tail:(b)=>R(26,20,68,60,b)+R(10,40,18,20,'#f3efe6')},
  bear:{b:'#8a5a38',head:(b)=>R(6,14,50,72,b)+R(42,20,38,60,b)+R(44,6,18,20,b)+R(44,74,18,20,b)+R(74,34,22,32,'#d9b48a')+R(87,42,11,16,'#2b1a12')+eyes(62),
    tail:(b)=>R(20,14,74,72,b)+R(8,40,16,20,b)}
};
const SMALL=['rabbit','raccoon','badger'];
const WIDTHS={bear:72,badger:60};
/* the dove, traced from the supplied drawing (1024px, facing up), then turned to face right and scaled to a square */
const F=(d,f)=>`<path d="${d}" fill="${f}"/>`;
const WING=F('M310 430Q310 409 331 409H372C399 411 421 434 421 461V500C421 560 395 615 372 640C355 662 335 680 310 696Z','#6b7283')
  +F('M310 430Q310 409 331 409H372C399 411 421 434 421 461V500C405 555 365 600 310 617Z','#6f798b');
const DOVE='<g transform="translate(50 50) rotate(90) scale(.126) translate(-512 -527)">'
  +F('M457 766H566L586 858Q590 876 573 881L553 887H470L451 881Q434 876 438 858Z','#a39289')
  +F('M483 766H542L555 888Q556 907 536 907H488Q468 907 470 888Z','#ab9a90')
  +F('M482 212L504 152Q511 140 519 152L542 212Z','#2b2a2c')
  +'<rect x="322" y="255" width="379" height="514" rx="55" fill="#a89589"/>'
  +F('M409 310C409 252 455 205 512 205S614 252 614 310V325C615 358 624 378 633 395C647 425 649 520 649 635C649 708 588 768 512 768S375 708 375 635C375 520 377 425 391 395C401 376 409 356 409 325Z','#b7a395')
  +WING+'<g transform="translate(1024 0) scale(-1 1)">'+WING+'</g>'
  +'<circle cx="439" cy="276" r="15" fill="#000"/><circle cx="584" cy="276" r="15" fill="#000"/></g>';
/* fixed obstacles, flat and seen from above */
const ROCK=T('22,14 62,8 90,34 86,72 60,92 24,86 8,56','#8d9299')+T('22,14 62,8 70,38 38,48','#a9aeb5')+T('70,38 90,34 86,72 62,64','#767b83');
/* an earth mound seen from above, its mouth drawn facing right and turned to the side it opens on */
const MOUND=T('4,26 22,6 58,3 90,14 97,32 97,68 90,86 58,97 22,94 4,74','#8a6b4a')+T('18,30 34,18 58,18 66,32 66,68 58,82 34,82 18,70','#a3825c')+T('97,26 72,32 64,50 72,68 97,74','#1d140d');
/* the second burrow: a hollow stump with uneven roots, its mouth facing right like the mound's */
const HOLLOW=F('M30 20C40 14 50 17 56 18C60 12 66 6 79 2C76 9 72 13 72 19C80 22 87 28 90 36L90 66C86 75 80 80 74 82C78 87 80 92 88 96C74 96 66 90 60 84C52 86 44 86 38 82C30 84 24 94 4 98C12 89 17 83 21 70C18 64 17 60 18 55C12 54 8 55 1 50C9 46 15 44 19 40C19 32 23 25 30 20Z','#6f4a24')
  +F('M31 27L52 21L74 26L84 42L81 67L66 80L43 79L27 66L24 44Z','#e9c891')
  +F('M36 36L52 29L68 35L70 58L58 72L40 69L33 54Z','#c99e64')+F('M42 43L53 38L61 46L57 60L44 61Z','#e9c891')
  +T('98,30 73,35 65,48 71,66 98,72','#1d140d');
const BURROWS=[['mound',MOUND],['hollow stump',HOLLOW]];
return {R,T,SPECIES,SMALL,WIDTHS,DOVE,ROCK,MOUND,HOLLOW,BURROWS};
})();

/* ---------------- campsite ---------------- */
PZ_ART.campsite=(()=>{
/* ---- the three icons: a campfire over crossed logs, an evergreen tree, a water canteen. Shape first, colour second. ---- */
const ICONS=[
  /* fire */'<g fill="#8a5a2b" stroke="#4b2e12" stroke-width="3"><rect x="12" y="78" width="76" height="12" rx="6" transform="rotate(-10 50 84)"/><rect x="12" y="78" width="76" height="12" rx="6" transform="rotate(10 50 84)"/></g><path d="M50 8C54 24 76 34 76 58C76 74 65 82 50 82C35 82 24 74 24 58C24 46 31 38 37 31C38 41 43 45 47 46C43 33 43 20 50 8Z" fill="#f26a1b" stroke="#9c3a08" stroke-width="3" stroke-linejoin="round"/><path d="M50 46C54 54 63 58 63 68C63 75 58 79 50 79C42 79 37 75 37 68C37 59 46 55 50 46Z" fill="#ffd34d"/>',
  /* tree */'<rect x="43" y="80" width="14" height="14" fill="#6b4423"/><polygon points="50,6 70,34 60,34 78,58 64,58 86,84 14,84 36,58 22,58 40,34 30,34" fill="#1f7a3d" stroke="#0e4222" stroke-width="3" stroke-linejoin="round"/>',
  /* canteen */'<g transform="translate(2 0)"><path d="M36 12C12 3 7 31 36 23" fill="none" stroke="#33415c" stroke-width="5.5" stroke-linecap="round"/><path d="M30 26H70C76 26 80 30 80 36V87C80 91 76 93 71 93H29C24 93 20 91 20 87V36C20 30 24 26 30 26Z" fill="#3b8be0" stroke="#1b4f93" stroke-width="3.5" stroke-linejoin="round"/><rect x="32" y="9" width="36" height="17" rx="4" fill="#6b7a8f" stroke="#33415c" stroke-width="3.5"/><path d="M41 13v9M50 13v9M59 13v9" stroke="#33415c" stroke-width="3" stroke-linecap="round" opacity=".55"/><path d="M50 42C56 51 62 58 62 66a12 12 0 0 1-24 0c0-8 6-15 12-24Z" fill="#d6ecff"/><path d="M28 44V76" stroke="#8cbdf0" stroke-width="4" stroke-linecap="round"/></g>',
];
/* the same three in black and white for print cards (inline, because a card is lifted into the print page) */
const BW=[
  '<g fill="#000"><rect x="12" y="78" width="76" height="12" rx="6" transform="rotate(-10 50 84)"/><rect x="12" y="78" width="76" height="12" rx="6" transform="rotate(10 50 84)"/><path d="M50 8C54 24 76 34 76 58C76 74 65 82 50 82C35 82 24 74 24 58C24 46 31 38 37 31C38 41 43 45 47 46C43 33 43 20 50 8Z"/></g><path d="M50 46C54 54 63 58 63 68C63 75 58 79 50 79C42 79 37 75 37 68C37 59 46 55 50 46Z" fill="#fff"/>',
  '<g fill="#000"><rect x="43" y="80" width="14" height="14"/><polygon points="50,6 70,34 60,34 78,58 64,58 86,84 14,84 36,58 22,58 40,34 30,34"/></g>',
  '<g transform="translate(2 0)"><path d="M36 12C12 3 7 31 36 23" fill="none" stroke="#000" stroke-width="6" stroke-linecap="round"/><path d="M30 26H70C76 26 80 30 80 36V87C80 91 76 93 71 93H29C24 93 20 91 20 87V36C20 30 24 26 30 26Z" fill="#000"/><rect x="32" y="9" width="36" height="17" rx="4" fill="#000"/><path d="M41 13v9M50 13v9M59 13v9" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M50 42C56 51 62 58 62 66a12 12 0 0 1-24 0c0-8 6-15 12-24Z" fill="#fff"/></g>'
];
/* clue badge marks: equals, and the arrow (pointing right) */
const CLUE=['<path d="M4.5 7.5h11M4.5 12.5h11"/>','<path d="M7 4l7 6-7 6"/>'];
return {ICONS,BW,CLUE};
})();

/* ---------------- squirrel ---------------- */
PZ_ART.squirrel=(()=>{
/* simple, high-contrast silhouettes in 0 0 100 100:
   0 Squirrel (black, trump): sweeping C-tail + open back gap + upright snout
   1 Duck (red): plump rounded body, forward S-neck & rounded bill, upturned tail, clear leg + webbed foot
   2 Rabbit (red): flat sitting base, round bobtail, two wide V-split ears
   3 Raccoon (black): symmetrical front face scaled down slightly to balance solid ink weight */
const SUIT_PATHS=[
  'M40 86C29 73 27 56 28 45C26 36 16 36 10 45C4 28 15 8 36 8C52 8 56 24 50 41C34 50 32 70 40 86ZM43 89C37 70 41 50 58 43C63 40 65 37 66 34L68 23L73 32L78 24L80 35C87 38 92 43 92 47C92 50 87 52 79 52L76 56L86 57C90 57 90 64 85 64L74 63C76 72 74 81 69 85L76 85C80 85 80 91 75 91L48 91C45 91 44 90 43 89Z',
  'M67 11C74 11 78 15 78 20C84 20 91 21 91 24C91 27 83 28 77 27C74 29 70 30 69 34C68 38 75 43 78 51C81 61 73 71 56 72L56 80L64 84L51 91L38 84L46 80L46 72C29 71 17 62 11 48L19 48L14 39C25 45 34 46 43 45C50 44 56 42 58 37C59 32 57 27 57 21C57 15 61 11 67 11Z',
  'M35 9C40 9 40 20 39 33C44 21 51 11 56 12C61 14 56 28 48 41C64 39 81 46 82 64C82 67 81 69 81 70C87 69 91 72 91 77C91 82 86 85 81 84C79 84 78 83 78 83C77 87 74 89 69 89L46 89C42 89 42 84 46 84L58 84C52 81 46 76 44 70L37 85C35 88 33 89 29 89C25 89 25 84 29 84L33 78C26 72 25 64 25 58C18 58 14 55 13 51C12 46 16 42 20 38C23 32 28 29 31 29C30 18 31 9 35 9Z',
  'M50 25C57 25 62 27 66 30C71 22 77 18 80 20C84 21 82 31 78 41C81 46 84 50 87 53L79 56L84 62C75 68 66 72 60 76C57 80 53 82 50 82C47 82 43 80 40 76C34 72 25 68 16 62L21 56L13 53C16 50 19 46 22 41C18 31 16 21 20 20C23 18 29 22 34 30C38 27 43 25 50 25Z'
];
/* special trump cards (no rank number): Buck = high joker (male deer with antlers); Doe = low joker (female deer, for any future 2-joker mode) */
const BUCK_PATH='M43 38C37 31 28 24 24 11C28 12 31 18 34 22L36 10C39 11 40 18 39 25C42 29 45 34 47 37L50 37C52 30 54 22 54 11C57 14 58 21 58 26C61 20 65 14 67 8C69 13 67 21 64 26C71 23 78 19 82 14C79 25 71 34 58 38L56 41C62 44 68 48 76 51L84 53C86 55 85 59 81 60L71 60C66 60 63 64 62 70C62 77 66 85 70 92C53 94 35 94 21 91C24 77 29 61 34 51C26 47 19 44 15 39C21 34 29 34 39 39Z';
const DOE_PATH='M34 49C25 46 19 41 16 33C22 29 30 31 36 39C33 30 31 22 33 18C38 19 44 27 46 38C56 39 66 44 76 49L84 51C86 53 85 57 81 58L71 58C66 58 63 62 62 68C62 75 66 83 70 90C53 92 35 92 21 89C24 75 29 59 34 49Z';
const CROWN='<path d="M3.5 19.5 2.5 8 7.5 12.8 12 4.5 16.5 12.8 21.5 8 20.5 19.5Z" fill="#ffc35a" stroke="#1d1836" stroke-width="2.6" stroke-linejoin="round" style="paint-order:stroke"/><circle cx="2.5" cy="7.5" r="1.2" fill="#ffc35a" stroke="#1d1836" stroke-width="1.6" style="paint-order:stroke"/><circle cx="12" cy="4.2" r="1.3" fill="#ffc35a" stroke="#1d1836" stroke-width="1.6" style="paint-order:stroke"/><circle cx="21.5" cy="7.5" r="1.2" fill="#ffc35a" stroke="#1d1836" stroke-width="1.6" style="paint-order:stroke"/>';
return {SUIT_PATHS,BUCK_PATH,DOE_PATH,CROWN};
})();

/* ---------------- pigeon ---------------- */
PZ_ART.pigeon=(()=>{
const BIRD=`
    <path d="M18 31l-1.5 5M23 31l1 5M15 36h3.5M22.5 36h3.5" stroke="#e0705a" stroke-width="1.6" stroke-linecap="round" fill="none"/>
    <path d="M9 25 2.5 21.5 3.5 29.5Z" fill="#5f6a83" stroke="#262c3b" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M8 25c0-7 8-11 16-9 6 1.5 10 6 10 10-4 5-16 7-26-1Z" fill="#a3aec4" stroke="#262c3b" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M12 24c4-5 12-5 16 0-4 3-11 4-16 0Z" fill="#7f8ba6"/>
    <path d="M15 23.2l3 1.6M19.5 22.4l3 1.8" stroke="#3b4356" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M25 16.5c2 4 7 4.5 9 1.5-.5-3-5-4.5-9-1.5Z" fill="#5aa58e"/>
    <path d="M27.5 18.5c2 1.5 5 1.2 6.4-.6" stroke="#9a6ac0" stroke-width="1.4" fill="none" stroke-linecap="round"/>
    <circle cx="30" cy="12.5" r="6" fill="#95a1b9" stroke="#262c3b" stroke-width="1.6"/>
    <path d="M35.6 11.6 39.5 13.6 35.4 14.8Z" fill="#3a3a44" stroke="#262c3b" stroke-width=".8" stroke-linejoin="round"/>
    <ellipse cx="35.4" cy="11.4" rx="1.1" ry=".7" fill="#f2f2f2"/>
    <circle cx="31.4" cy="11.6" r="1.5" fill="#f08a3a"/><circle cx="31.6" cy="11.6" r=".7" fill="#111"/>
  `;
return {BIRD};
})();

/* ---------------- lantern ---------------- */
PZ_ART.lantern=(()=>{
const GRADIENTS=`<radialGradient id="lg" cx="50%" cy="62%" r="70%"><stop offset="0" stop-color="#fff6c8"/><stop offset=".5" stop-color="#ffd36b"/><stop offset="1" stop-color="#e99a3a"/></radialGradient>
    <linearGradient id="lm" x1="0" x2="1"><stop offset="0" stop-color="#4a505c"/><stop offset=".45" stop-color="#2a2e36"/><stop offset="1" stop-color="#16181d"/></linearGradient>`;
const BODY=`
      <circle cx="20" cy="3.2" r="2.3" fill="none" stroke="#16181d" stroke-width="1.6"/>
      <path d="M20 5.5v1.5" stroke="#16181d" stroke-width="1.6"/>
      <path d="M9 13 20 6.5 31 13Z" fill="url(#lm)" stroke="#0e0f13" stroke-width="1.2" stroke-linejoin="round"/>
      <rect x="8.5" y="12.5" width="23" height="3" rx="1" fill="url(#lm)" stroke="#0e0f13" stroke-width="1"/>
      <path d="M11 15.5h18l-2.2 21.5H13.2Z" fill="url(#lg)"/>
      <path d="M13.5 17 15 35" stroke="#fffbe6" stroke-width="1.2" opacity=".55" stroke-linecap="round"/>
      <path d="M20 22c3.6 4 3.8 8.6 0 11-3.8-2.4-3.6-7 0-11Z" fill="#fffdf0" stroke="#f08a24" stroke-width="1"/>
      <rect x="17.5" y="33" width="5" height="2.6" rx=".6" fill="#2a2e36"/>
      <path d="M11 15.5h18l-2.2 21.5H13.2Z" fill="none" stroke="#16181d" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M20 15.5v6.3" stroke="#16181d" stroke-width="1.1"/>
      <rect x="11.5" y="37" width="17" height="3" rx="1" fill="url(#lm)" stroke="#0e0f13" stroke-width="1"/>
      <path d="M15 40h10l-1.6 4.5h-6.8Z" fill="url(#lm)" stroke="#0e0f13" stroke-width="1" stroke-linejoin="round"/>
    `;
return {GRADIENTS,BODY};
})();

/* ---------------- lily ---------------- */
PZ_ART.lily=(()=>{
const POND_COLORS = {
  day: {
    ground: '#f4efe4', water: '#e0edf1', waterStroke: '#b8cbd3',
    current: '#c1e3ee', currentStroke: '#6ca4ba', chevron: '#205669', pondStroke: '#3b7687',
    goalRing: '#d9931a', trail: '#1f4452', projection: '#4e7382',
    hintFill: 'rgba(255, 195, 90, 0.45)', hintStroke: '#b85b00',
    valid: '#1b7890', hover: '#13576b', invalid: '#c84b4b',
    duckDanger: '#c84b4b', duckDangerFill: 'rgba(200, 75, 75, .2)',
    // sprite art
    splashRGB: '64, 160, 204',
    shadow: 'rgba(24, 58, 72, .26)', ripple: 'rgba(255, 255, 255, .85)', rippleDeep: 'rgba(60, 120, 140, .28)',
    padHi: '#a7dc78', padMid: '#6fb552', padLo: '#3f8c40', padEdge: '#25521f', padVein: 'rgba(235, 255, 215, .5)', padSpot: 'rgba(40, 90, 40, .22)',
    petalLo: '#ee6f98', petalHi: '#ffd9e5', petalTip: '#fff7fa', petalEdge: 'rgba(170, 50, 90, .55)', stamenHi: '#ffe45e', stamenLo: '#e8902a',
    rockHi: '#cbc7bd', rockMid: '#8e8b84', rockLo: '#58554f', rockEdge: '#3a3733', moss: '#76a255',
    leafHi: '#9ccb74', leafLo: '#4d7c3b', leafEdge: '#2e5127',
    cattailHi: '#b9784b', cattailLo: '#5a3720', spike: '#8a6742',
    duckHi: '#fff0a0', duckMid: '#f7cb48', duckLo: '#d89a1f', duckEdge: '#775310',
    wingHi: '#f2b93a', wingLo: '#c98616', beakHi: '#ffa653', beakLo: '#e3622a', duckEye: '#241a10',
    tadHi: '#7fd493', tadMid: '#34945c', tadLo: '#1b5c3a', tadEdge: '#0f3a25', tadBelly: '#c9efb0',
    eyeWhite: '#ffffff', pupil: '#141414', iris: '#f0b83a'
  },
  night: {
    ground: '#17132b', water: '#25213f', waterStroke: '#433d69',
    current: '#28485d', currentStroke: '#5aa0b8', chevron: '#b6e0e6', pondStroke: '#6ba6b7',
    goalRing: '#ffc35a', trail: '#c7e7e8', projection: '#88b8c0',
    hintFill: 'rgba(255, 195, 90, 0.25)', hintStroke: '#ffc35a',
    valid: '#74d4e5', hover: '#b6edf2', invalid: '#ff7885',
    duckDanger: '#ff7885', duckDangerFill: 'rgba(255, 120, 133, .2)',
    // sprite art
    splashRGB: '190, 230, 255',
    shadow: 'rgba(4, 2, 14, .38)', ripple: 'rgba(200, 220, 255, .5)', rippleDeep: 'rgba(120, 140, 220, .22)',
    padHi: '#8fd16a', padMid: '#58a24a', padLo: '#2f7440', padEdge: '#163a24', padVein: 'rgba(210, 250, 190, .42)', padSpot: 'rgba(10, 40, 20, .3)',
    petalLo: '#f07aa4', petalHi: '#ffd3e3', petalTip: '#fff4f8', petalEdge: 'rgba(120, 30, 70, .6)', stamenHi: '#ffe770', stamenLo: '#f0a030',
    rockHi: '#a9a7ae', rockMid: '#74747d', rockLo: '#45454f', rockEdge: '#26262f', moss: '#5f9250',
    leafHi: '#8cc272', leafLo: '#3f7040', leafEdge: '#1d3c26',
    cattailHi: '#c98a58', cattailLo: '#6a4226', spike: '#a67e52',
    duckHi: '#ffe98c', duckMid: '#efc040', duckLo: '#c28a1d', duckEdge: '#4f3708',
    wingHi: '#e3a830', wingLo: '#a8741a', beakHi: '#ffa95a', beakLo: '#e8672e', duckEye: '#1a1210',
    tadHi: '#86dc98', tadMid: '#3fa264', tadLo: '#1f6a40', tadEdge: '#0c2a1b', tadBelly: '#cdf2b4',
    eyeWhite: '#fffdf8', pupil: '#120f20', iris: '#f4c448'
  }
};

function drawCurrentArrow(ctx, x, y, dx, dy, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(dy, dx));
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-7, 0);
  ctx.lineTo(5, 0);
  ctx.moveTo(1, -4);
  ctx.lineTo(6, 0);
  ctx.lineTo(1, 4);
  ctx.stroke();
  ctx.restore();
}

// ---- Sprite art -----------------------------------------------------------
// Every sprite is drawn in cell-local pixels (one cell is CELL = 32 wide), lit from the
// upper left, with a soft contact shadow and a ripple so it sits on the water.
const TAU = Math.PI * 2;
const padOrientation = (x, y) => ((x * 13 + y * 7) % 8) * Math.PI / 4;
const spriteSeed = (x, y) => (x + 1) * 7919 + (y + 1) * 104729;

function spriteRipple(ctx, colors, cx, cy, rx, ry, grow = 1) {
  ctx.save();
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = colors.ripple;
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.stroke();
  ctx.strokeStyle = colors.rippleDeep;
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(cx, cy + 0.6, rx * (1 + 0.22 * grow), ry * (1 + 0.28 * grow), 0, 0, TAU); ctx.stroke();
  ctx.restore();
}

function drawLilypad(ctx, x, y, r, colors, opt = {}) {
  const { orientation = 0, flower = false, bud = false, seed = 1 } = opt;
  const rnd = PZ.rng(seed);
  const notch = 0.17 * Math.PI;
  const N = 44, wob = rnd() * TAU;
  ctx.save();
  ctx.translate(x, y);

  spriteRipple(ctx, colors, 0, 1, r * 1.2, r * 1.1);

  ctx.rotate(orientation);
  const outline = () => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let i = 0; i <= N; i++) {
      const a = notch + (TAU - 2 * notch) * i / N;
      const k = 1 + 0.03 * Math.sin(a * 5 + wob) + 0.015 * Math.sin(a * 11 + wob * 2);
      ctx.lineTo(Math.cos(a) * r * k, Math.sin(a) * r * k);
    }
    ctx.closePath();
  };

  // soft shadow on the water, offset down and right in screen space
  ctx.save();
  ctx.translate(1.3 * Math.cos(-orientation) - 2.3 * Math.sin(-orientation), 1.3 * Math.sin(-orientation) + 2.3 * Math.cos(-orientation));
  outline();
  ctx.fillStyle = colors.shadow;
  ctx.fill();
  ctx.restore();

  // light comes from the upper left, whatever the pad's rotation
  const hx = -r * 0.32, hy = -r * 0.38;
  const lx = hx * Math.cos(-orientation) - hy * Math.sin(-orientation);
  const ly = hx * Math.sin(-orientation) + hy * Math.cos(-orientation);
  const g = ctx.createRadialGradient(lx, ly, r * 0.08, 0, 0, r * 1.12);
  g.addColorStop(0, colors.padHi);
  g.addColorStop(0.55, colors.padMid);
  g.addColorStop(1, colors.padLo);
  outline();
  ctx.fillStyle = g;
  ctx.fill();

  ctx.save();
  outline();
  ctx.clip();
  // veins fanning out from the notch
  ctx.strokeStyle = colors.padVein;
  ctx.lineWidth = 0.75;
  ctx.lineCap = 'round';
  const veins = 9;
  for (let i = 0; i < veins; i++) {
    const a = notch + (TAU - 2 * notch) * (i + 0.5) / veins;
    const bend = (rnd() - 0.5) * 0.18;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.1, Math.sin(a) * r * 0.1);
    ctx.quadraticCurveTo(Math.cos(a + bend) * r * 0.5, Math.sin(a + bend) * r * 0.5, Math.cos(a) * r * 0.93, Math.sin(a) * r * 0.93);
    ctx.stroke();
  }
  // mottling
  ctx.fillStyle = colors.padSpot;
  for (let i = 0; i < 4; i++) {
    const a = rnd() * TAU, d = r * (0.3 + rnd() * 0.5);
    ctx.beginPath(); ctx.ellipse(Math.cos(a) * d, Math.sin(a) * d, 0.9 + rnd() * 1.4, 0.7 + rnd(), rnd() * TAU, 0, TAU); ctx.fill();
  }
  // darker lower rim gives the pad a lip
  ctx.strokeStyle = 'rgba(0, 30, 10, .22)';
  ctx.lineWidth = r * 0.16;
  outline();
  ctx.stroke();
  ctx.restore();

  outline();
  ctx.strokeStyle = colors.padEdge;
  ctx.lineWidth = 1.25;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();

  // un-rotated details: water bead and flower
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(255, 255, 255, .55)';
  ctx.beginPath(); ctx.ellipse(-r * 0.42, -r * 0.34, r * 0.16, r * 0.1, -0.6, 0, TAU); ctx.fill();
  if (flower) drawWaterLily(ctx, 0, -0.5, r * 0.78, colors);
  else if (bud) drawLilyBud(ctx, -r * 0.18, -r * 0.1, r * 0.5, colors);
  ctx.restore();
}

function drawWaterLily(ctx, x, y, size, colors) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(30, 60, 30, .3)';
  ctx.beginPath(); ctx.ellipse(0.8, 1.4, size * 0.85, size * 0.75, 0, 0, TAU); ctx.fill();
  const ring = (count, len, wid, rot) => {
    for (let i = 0; i < count; i++) {
      ctx.save();
      ctx.rotate(rot + TAU * i / count);
      const pg = ctx.createLinearGradient(0, 0, 0, -len);
      pg.addColorStop(0, colors.petalLo);
      pg.addColorStop(0.6, colors.petalHi);
      pg.addColorStop(1, colors.petalTip);
      ctx.beginPath();
      ctx.moveTo(0, -len * 0.08);
      ctx.bezierCurveTo(wid, -len * 0.3, wid * 0.8, -len * 0.82, 0, -len);
      ctx.bezierCurveTo(-wid * 0.8, -len * 0.82, -wid, -len * 0.3, 0, -len * 0.08);
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.strokeStyle = colors.petalEdge;
      ctx.lineWidth = 0.6;
      ctx.stroke();
      ctx.restore();
    }
  };
  ring(9, size, size * 0.3, 0);
  ring(7, size * 0.72, size * 0.27, TAU / 18);
  ring(5, size * 0.46, size * 0.22, TAU / 10);
  const cg = ctx.createRadialGradient(-0.5, -0.6, 0.2, 0, 0, size * 0.28);
  cg.addColorStop(0, colors.stamenHi);
  cg.addColorStop(1, colors.stamenLo);
  ctx.fillStyle = cg;
  ctx.beginPath(); ctx.arc(0, 0, size * 0.26, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(120, 60, 10, .55)';
  for (let i = 0; i < 6; i++) {
    const a = TAU * i / 6 + 0.4;
    ctx.beginPath(); ctx.arc(Math.cos(a) * size * 0.14, Math.sin(a) * size * 0.14, 0.55, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function drawLilyBud(ctx, x, y, size, colors) {
  ctx.save();
  ctx.translate(x, y);
  for (const rot of [-0.5, 0.5, 0]) {
    ctx.save();
    ctx.rotate(rot);
    const pg = ctx.createLinearGradient(0, 0, 0, -size);
    pg.addColorStop(0, colors.petalLo);
    pg.addColorStop(1, colors.petalHi);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(size * 0.42, -size * 0.3, size * 0.3, -size * 0.8, 0, -size);
    ctx.bezierCurveTo(-size * 0.3, -size * 0.8, -size * 0.42, -size * 0.3, 0, 0);
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.strokeStyle = colors.petalEdge;
    ctx.lineWidth = 0.6;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawRock(ctx, x, y, colors, seed) {
  const rnd = PZ.rng(seed);
  const n = 8, R = 13;
  const pts = [];
  const rot = rnd() * TAU;
  for (let i = 0; i < n; i++) {
    const a = rot + TAU * i / n + (rnd() - 0.5) * 0.35;
    const rr = R * (0.8 + rnd() * 0.3);
    pts.push([Math.cos(a) * rr * 1.06, Math.sin(a) * rr * 0.9]);
  }
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const outline = () => {
    ctx.beginPath();
    const m0 = mid(pts[n - 1], pts[0]);
    ctx.moveTo(m0[0], m0[1]);
    for (let i = 0; i < n; i++) {
      const m = mid(pts[i], pts[(i + 1) % n]);
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]);
    }
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = colors.shadow;
  ctx.beginPath(); ctx.ellipse(1.6, 3.4, R * 0.98, R * 0.72, 0, 0, TAU); ctx.fill();
  spriteRipple(ctx, colors, 0, 3.4, R * 1.16, R * 0.78);

  const g = ctx.createRadialGradient(-R * 0.4, -R * 0.45, R * 0.1, 0, 0, R * 1.2);
  g.addColorStop(0, colors.rockHi);
  g.addColorStop(0.55, colors.rockMid);
  g.addColorStop(1, colors.rockLo);
  outline();
  ctx.fillStyle = g;
  ctx.fill();

  ctx.save();
  outline();
  ctx.clip();
  // lit top facet
  ctx.fillStyle = 'rgba(255, 255, 255, .2)';
  ctx.beginPath();
  ctx.moveTo(-R, -R * 0.1); ctx.lineTo(-R * 0.35, -R * 0.95); ctx.lineTo(R * 0.55, -R * 0.7); ctx.lineTo(-R * 0.05, -R * 0.15);
  ctx.closePath(); ctx.fill();
  // shaded underside
  ctx.fillStyle = 'rgba(10, 8, 20, .28)';
  ctx.beginPath(); ctx.ellipse(R * 0.35, R * 0.75, R * 1.05, R * 0.5, -0.25, 0, TAU); ctx.fill();
  // cracks
  ctx.strokeStyle = 'rgba(20, 16, 24, .4)';
  ctx.lineWidth = 0.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-R * 0.05, -R * 0.15); ctx.lineTo(R * 0.12, R * 0.2); ctx.lineTo(R * 0.04, R * 0.48);
  ctx.moveTo(R * 0.12, R * 0.2); ctx.lineTo(R * 0.4, R * 0.28);
  ctx.stroke();
  // a little moss where it meets the water
  ctx.fillStyle = colors.moss;
  ctx.globalAlpha = 0.85;
  ctx.beginPath(); ctx.ellipse(-R * 0.45, R * 0.58, R * 0.42, R * 0.22, 0.2, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-R * 0.1, R * 0.74, R * 0.25, R * 0.14, 0, 0, TAU); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  outline();
  ctx.strokeStyle = colors.rockEdge;
  ctx.lineWidth = 1.3;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

function drawCattail(ctx, x, y, variant, colors, seed) {
  const rnd = PZ.rng(seed + variant * 31);
  const baseY = 8.2;
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = colors.shadow;
  ctx.beginPath(); ctx.ellipse(0.55, baseY, 8.6, 2.4, 0, 0, TAU); ctx.fill();
  spriteRipple(ctx, colors, 0, baseY - 0.2, 9.4, 2.6, 1.0);

  // long blade leaves behind the stems
  const blades = [
    [-1, -12.5, 13.0, 2.1], [1, 13.5, 13.8, 2.1], [-1, -5.5, 16.0, 2.2], [1, 6.0, 15.2, 2.2], [-1, -16.5, 11.0, 1.8]
  ];
  for (const [side, bx, len, w] of blades) {
    const lean = side * (2.2 + rnd() * 2.2);
    const tx = bx * 0.44 + lean, ty = baseY - len;
    const bg = ctx.createLinearGradient(bx * 0.3, baseY, tx, ty);
    bg.addColorStop(0, colors.leafLo);
    bg.addColorStop(1, colors.leafHi);
    ctx.beginPath();
    ctx.moveTo(bx * 0.28 - w / 2, baseY);
    ctx.quadraticCurveTo(bx * 0.55 - w * 0.2, baseY - len * 0.55, tx, ty);
    ctx.quadraticCurveTo(bx * 0.55 + w * 0.9, baseY - len * 0.5, bx * 0.28 + w / 2, baseY);
    ctx.closePath();
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = colors.leafEdge;
    ctx.lineWidth = 0.65;
    ctx.stroke();
  }

  // tall, thin stalks, each topped by a slender brown spike on a bare neck
  const stems = [
    [-3.8, 17.5 + (variant % 3) * 1.0, -0.075],
    [0.35, 19.8 - (variant % 2) * 2.0, 0.03],
    [4.0, 15.8 + ((variant + 1) % 3) * 1.3, 0.085]
  ];
  stems.sort((a, b) => a[1] - b[1]);
  for (const [sx, h, lean] of stems) {
    const top = baseY - h;
    const tipX = sx + lean * h * 0.5;
    const headLen = 6.2, headW = 1.25;
    const headBot = top + headLen + 1.05;
    ctx.lineCap = 'round';
    ctx.strokeStyle = colors.leafEdge;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(sx, baseY);
    ctx.quadraticCurveTo(sx + lean * h * 0.2, baseY - h * 0.5, tipX, headBot);
    ctx.stroke();
    ctx.strokeStyle = colors.leafLo;
    ctx.lineWidth = 0.75;
    ctx.stroke();

    // cylindrical head: straight sides, rounded ends
    const hg = ctx.createLinearGradient(tipX - headW, 0, tipX + headW, 0);
    hg.addColorStop(0, colors.cattailHi);
    hg.addColorStop(1, colors.cattailLo);
    ctx.beginPath();
    ctx.moveTo(tipX - headW, headBot - 0.75);
    ctx.lineTo(tipX - headW, top + 1.5);
    ctx.quadraticCurveTo(tipX - headW, top, tipX, top);
    ctx.quadraticCurveTo(tipX + headW, top, tipX + headW, top + 1.5);
    ctx.lineTo(tipX + headW, headBot - 0.75);
    ctx.quadraticCurveTo(tipX + headW, headBot + 0.45, tipX, headBot + 0.45);
    ctx.quadraticCurveTo(tipX - headW, headBot + 0.45, tipX - headW, headBot - 0.75);
    ctx.closePath();
    ctx.fillStyle = hg;
    ctx.fill();
    ctx.strokeStyle = colors.cattailLo;
    ctx.lineWidth = 0.65;
    ctx.stroke();

    // velvety texture flecks
    ctx.fillStyle = 'rgba(255, 220, 170, .4)';
    for (let k = 0; k < 5; k++) {
      ctx.fillRect(tipX - 0.55 + (k % 2) * 0.5, top + 1.2 + k * 1.0, 0.45, 0.38);
    }

    // thin spike above the head
    ctx.strokeStyle = colors.spike;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(tipX, top + 0.15);
    ctx.lineTo(tipX + lean * 4.2, top - 3.4);
    ctx.stroke();
  }
  ctx.restore();
}

let duckLayer = null;
function drawDuck(mainCtx, x, y, colors, seed) {
  const flip = (seed >> 3) & 1 ? -1 : 1;
  const dpr = mainCtx.getTransform().a;
  mainCtx.save();
  mainCtx.translate(x, y + 1);
  mainCtx.scale(flip, 1);

  // water contact
  mainCtx.fillStyle = colors.shadow;
  mainCtx.beginPath(); mainCtx.ellipse(0.5, 7.8, 14.5, 3.8, 0, 0, TAU); mainCtx.fill();

  // The duck is painted on its own layer so its submerged underside can fade into the water.
  const LW = 44, LH = 40, LX = 22, LY = 26;
  if (!duckLayer) duckLayer = document.createElement('canvas');
  if (duckLayer.width !== LW * dpr) { duckLayer.width = LW * dpr; duckLayer.height = LH * dpr; }
  const ctx = duckLayer.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, duckLayer.width, duckLayer.height);
  ctx.setTransform(dpr, 0, 0, dpr, LX * dpr, LY * dpr);
  ctx.save();

  const body = () => {
    ctx.beginPath();
    ctx.moveTo(-14, -7);
    ctx.bezierCurveTo(-13.5, 1, -9, 8.4, -0.5, 8.4);
    ctx.bezierCurveTo(8, 8.4, 12.2, 4.8, 11.6, -1);
    ctx.bezierCurveTo(11.3, -3.8, 8.8, -5.4, 5.5, -5.4);
    ctx.bezierCurveTo(-0.5, -5.2, -7.5, -4.4, -14, -7);
    ctx.closePath();
  };
  const bg = ctx.createLinearGradient(0, -6, 0, 9);
  bg.addColorStop(0, colors.duckHi);
  bg.addColorStop(0.45, colors.duckMid);
  bg.addColorStop(1, colors.duckLo);
  body();
  ctx.fillStyle = bg;
  ctx.fill();

  body();
  ctx.strokeStyle = colors.duckEdge;
  ctx.lineWidth = 1.2;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // wing
  const wg = ctx.createLinearGradient(0, -3, 0, 6);
  wg.addColorStop(0, colors.wingHi);
  wg.addColorStop(1, colors.wingLo);
  ctx.beginPath();
  ctx.moveTo(-9.5, -0.5);
  ctx.bezierCurveTo(-6, -4.6, 3, -4.2, 6.2, 0.4);
  ctx.bezierCurveTo(3.5, 5.6, -5, 6.4, -9.5, -0.5);
  ctx.closePath();
  ctx.fillStyle = wg;
  ctx.fill();
  ctx.strokeStyle = colors.duckEdge;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(80, 50, 5, .35)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(-5, 0.6); ctx.quadraticCurveTo(0, 2.6, 3.2, 0.9);
  ctx.moveTo(-6.5, 2.4); ctx.quadraticCurveTo(-1, 4.3, 2, 3);
  ctx.stroke();

  // head
  const hg = ctx.createRadialGradient(4.4, -12.6, 0.6, 6.4, -9.4, 6.6);
  hg.addColorStop(0, colors.duckHi);
  hg.addColorStop(0.6, colors.duckMid);
  hg.addColorStop(1, colors.duckLo);
  ctx.beginPath(); ctx.arc(6.2, -9.4, 5.6, 0, TAU);
  ctx.fillStyle = hg;
  ctx.fill();
  ctx.strokeStyle = colors.duckEdge;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // bill
  const kg = ctx.createLinearGradient(0, -12, 0, -6);
  kg.addColorStop(0, colors.beakHi);
  kg.addColorStop(1, colors.beakLo);
  ctx.beginPath();
  ctx.moveTo(10.6, -11.2);
  ctx.bezierCurveTo(13.6, -12.2, 16.8, -10.6, 17, -9);
  ctx.bezierCurveTo(17.2, -7.4, 14, -6.8, 10.8, -7.4);
  ctx.closePath();
  ctx.fillStyle = kg;
  ctx.fill();
  ctx.strokeStyle = colors.duckEdge;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(90, 30, 5, .55)';
  ctx.lineWidth = 0.7;
  ctx.beginPath(); ctx.moveTo(11, -9.2); ctx.quadraticCurveTo(14, -8.8, 16.8, -9.1); ctx.stroke();

  // eye with a stern brow
  ctx.fillStyle = colors.duckEye;
  ctx.beginPath(); ctx.arc(8, -10.6, 1.35, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, .85)';
  ctx.beginPath(); ctx.arc(8.4, -11, 0.45, 0, TAU); ctx.fill();
  ctx.strokeStyle = colors.duckEye;
  ctx.lineWidth = 1;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(5.7, -13.3); ctx.lineTo(9.6, -12.2); ctx.stroke();

  ctx.restore();

  mainCtx.drawImage(duckLayer, -LX, -LY, LW, LH);

  // ripples in front of the waterline
  mainCtx.strokeStyle = colors.ripple;
  mainCtx.lineWidth = 1.2;
  mainCtx.beginPath(); mainCtx.ellipse(-0.5, 7.4, 13.4, 3, 0, 0.12, Math.PI - 0.12); mainCtx.stroke();
  mainCtx.strokeStyle = colors.rippleDeep;
  mainCtx.lineWidth = 1;
  mainCtx.beginPath(); mainCtx.ellipse(-0.5, 8.4, 17, 4.4, 0, 0, TAU); mainCtx.stroke();
  mainCtx.restore();
}

// The tadpole faces +x; the caller rotates it to the velocity heading.
function drawTadpole(ctx, x, y, angle, colors) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = colors.shadow;
  ctx.beginPath(); ctx.ellipse(1, 2, 10, 7.6, 0, 0, TAU); ctx.fill();

  // tail: a tapered, wavy ribbon
  const steps = 14, x0 = -6.5, len = 16;
  const mid = t => [x0 - t * len, Math.sin(t * Math.PI * 1.35 + 0.4) * (1.2 + t * 2.4)];
  const half = t => 3.4 * Math.pow(1 - t, 0.85) + 0.25;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, [mx, my] = mid(t);
    i ? ctx.lineTo(mx, my - half(t)) : ctx.moveTo(mx, my - half(t));
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps, [mx, my] = mid(t);
    ctx.lineTo(mx, my + half(t));
  }
  ctx.closePath();
  const tg = ctx.createLinearGradient(x0, 0, x0 - len, 0);
  tg.addColorStop(0, colors.tadMid);
  tg.addColorStop(1, colors.tadHi);
  ctx.fillStyle = tg;
  ctx.fill();
  ctx.strokeStyle = colors.tadEdge;
  ctx.lineWidth = 1.2;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // body
  const bg = ctx.createRadialGradient(2.5, -3.2, 0.8, 0, 0, 10.5);
  bg.addColorStop(0, colors.tadHi);
  bg.addColorStop(0.55, colors.tadMid);
  bg.addColorStop(1, colors.tadLo);
  ctx.beginPath(); ctx.ellipse(0, 0, 9.6, 7.6, 0, 0, TAU);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(8, 40, 24, .28)';
  for (const [sx, sy, rx, ry, rot] of [[-3, -2.6, 1.9, 1.2, 0.4], [-1, 2.8, 2.1, 1.3, -0.3], [-5.4, 0.4, 1.4, 1, 0], [1.4, -0.3, 1.3, 0.9, 0.8]]) {
    ctx.beginPath(); ctx.ellipse(sx, sy, rx, ry, rot, 0, TAU); ctx.fill();
  }
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(0, 0, 9.6, 7.6, 0, 0, TAU);
  ctx.strokeStyle = colors.tadEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // glossy highlight
  ctx.fillStyle = 'rgba(255, 255, 255, .32)';
  ctx.beginPath(); ctx.ellipse(1.8, -4, 4.4, 1.6, -0.15, 0, TAU); ctx.fill();

  // bulging eyes
  for (const s of [-1, 1]) {
    const ex = 5, ey = s * 4.7;
    ctx.beginPath(); ctx.arc(ex, ey, 2.9, 0, TAU);
    ctx.fillStyle = colors.eyeWhite;
    ctx.fill();
    ctx.strokeStyle = colors.tadEdge;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = colors.pupil;
    ctx.beginPath(); ctx.arc(ex + 0.9, ey, 1.65, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, .95)';
    ctx.beginPath(); ctx.arc(ex + 1.4, ey - 0.7, 0.55, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// What the tadpole turns into once it reaches the goal lilypad: a squatting frog seen from above.
// It faces +x before `angle` is applied.
function drawFrog(ctx, x, y, colors, angle, withShadow = true) {
  ctx.save();
  ctx.translate(x, y + 0.5);
  ctx.rotate(angle);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (withShadow) {
    ctx.fillStyle = colors.shadow;
    ctx.beginPath(); ctx.ellipse(1, 2, 12, 10.5, 0, 0, TAU); ctx.fill();
  }

  const bg = ctx.createRadialGradient(3, -3, 1, 0, 0, 13);
  bg.addColorStop(0, colors.tadHi);
  bg.addColorStop(0.55, colors.tadMid);
  bg.addColorStop(1, colors.tadLo);
  const stroke = (w = 1.3) => { ctx.strokeStyle = colors.tadEdge; ctx.lineWidth = w; ctx.stroke(); };
  const limb = (pts, w) => {
    ctx.strokeStyle = colors.tadEdge; ctx.lineWidth = w + 1.8;
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]); ctx.stroke();
    ctx.strokeStyle = colors.tadMid; ctx.lineWidth = w; ctx.stroke();
  };

  for (const s of [-1, 1]) {
    // hind leg folded in a Z: thigh forward, shin back, long foot forward and out
    limb([[-5.5, s * 4.5], [-1, s * 10.2], [-9.5, s * 11.4]], 4.4);
    limb([[-9.5, s * 11.4], [-4.5, s * 14.6]], 2);
    limb([[-9.5, s * 11.4], [-7.2, s * 15.2]], 2);
    limb([[-9.5, s * 11.4], [-10.8, s * 15]], 2);
    // short front leg with a splayed hand
    limb([[4, s * 4.6], [6.2, s * 8.6]], 2.6);
    limb([[6.2, s * 8.6], [9, s * 10]], 1.4);
    limb([[6.2, s * 8.6], [8.6, s * 7.6]], 1.4);
    limb([[6.2, s * 8.6], [6.4, s * 11.4]], 1.4);
  }

  // pear-shaped body, then a broad head
  ctx.beginPath(); ctx.ellipse(-1.5, 0, 9.4, 7.6, 0, 0, TAU);
  ctx.fillStyle = bg; ctx.fill(); stroke(1.4);
  ctx.beginPath(); ctx.ellipse(5.4, 0, 6.2, 6.4, 0, 0, TAU);
  ctx.fillStyle = bg; ctx.fill(); stroke(1.4);
  ctx.beginPath(); ctx.ellipse(-1.5, 0, 8.7, 6.9, 0, 0, TAU);   // hide the seam
  ctx.fillStyle = bg; ctx.fill();

  // pale back stripe and blotches
  ctx.fillStyle = 'rgba(190, 240, 160, .35)';
  ctx.beginPath(); ctx.ellipse(-1, 0, 6, 1.5, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(8, 40, 24, .3)';
  for (const [sx, sy, rx, ry] of [[-4.5, -3.6, 1.8, 1.2], [-3.5, 3.8, 1.9, 1.2], [0.8, -3.9, 1.3, 0.9], [1.4, 3.7, 1.3, 0.9], [-7.4, 0.2, 1.3, 1]]) {
    ctx.beginPath(); ctx.ellipse(sx, sy, rx, ry, 0.3, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255, 255, 255, .26)';
  ctx.beginPath(); ctx.ellipse(1.5, -4.6, 4.4, 1.4, -0.1, 0, TAU); ctx.fill();
  ctx.strokeStyle = colors.tadEdge; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.moveTo(9.4, -3.8); ctx.quadraticCurveTo(11.2, 0, 9.4, 3.8); ctx.stroke();

  // bulging eyes on top of the head
  for (const s of [-1, 1]) {
    const ex = 6.6, ey = s * 4.1;
    ctx.beginPath(); ctx.arc(ex, ey, 3, 0, TAU);
    ctx.fillStyle = colors.tadHi; ctx.fill(); stroke(1.1);
    ctx.beginPath(); ctx.arc(ex + 0.3, ey, 2.1, 0, TAU);
    ctx.fillStyle = colors.iris; ctx.fill();
    ctx.fillStyle = colors.pupil;
    ctx.beginPath(); ctx.ellipse(ex + 0.5, ey, 1.6, 0.7, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, .9)';
    ctx.beginPath(); ctx.arc(ex - 0.6, ey - 0.8, 0.5, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
return {POND_COLORS,drawCurrentArrow,TAU,padOrientation,spriteSeed,spriteRipple,drawLilypad,drawWaterLily,drawLilyBud,drawRock,drawCattail,drawDuck,drawTadpole,drawFrog};
})();

/* ---------------- water ---------------- */
PZ_ART.water=(()=>{
/* the pipe itself: outline, body, highlight, then water. all/water are <path> strings */
const pipes=(all,water,knob)=>{
  return `<g fill="none" stroke-linecap="butt" stroke-linejoin="round"><g stroke="var(--line)" stroke-width=".5">${all}</g>${knob(.25,'var(--line)')}<g stroke="#8d86b4" stroke-width=".36">${all}</g>${knob(.18,'#8d86b4')}<g stroke="#cfc9ec" stroke-width=".06" transform="translate(-.06 -.06)" opacity=".55">${all}</g><g stroke="#423a6e" stroke-width=".18">${all}</g>${knob(.09,'#423a6e')}`+
    (water?`<g stroke="#3aa6e0" stroke-width=".2">${water}</g>${knob(.1,'#3aa6e0',1)}<g class="water" stroke="#a9e4ff" stroke-width=".07" stroke-dasharray=".12 .48">${water}</g>`:'')+`</g>`;
};
return {pipes};
})();
