#!/usr/bin/env python3
"""Edit the user-facing text in js/game-content.js in the browser. Run: python3 edit-slides.py
Then open http://localhost:8766 . Changes are written to js/game-content.js."""
import json, os, re, shutil, subprocess
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILE = os.path.join(ROOT, 'js', 'game-content.js')
PORT = 8766  # not the preview port, so the app's offline cache never serves old files here

PAGE = r"""<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Edit game text</title>
<link rel="stylesheet" href="css/common.css">
<style>
body{display:block;margin:0;padding:12px}
.row{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px}
figure{margin:0;border:1px solid var(--edge);border-radius:12px;padding:12px;background:var(--bg2)}
small{display:block;margin-top:10px;color:var(--mute)}
.e{border:1px dashed var(--edge2);border-radius:6px;padding:6px;margin-top:2px;white-space:pre-wrap;overflow-wrap:anywhere}
.e:focus{border-style:solid;border-color:var(--amber);outline:0}
#msg{position:sticky;top:0;z-index:5;background:var(--bg2);padding:8px;border-radius:8px}
</style></head><body>
<p id="msg">Tap text to edit. It saves when you tap elsewhere.</p>
<select id="game"></select> <button id="mode">Day / night</button>
<div id="all"></div>
<script src="js/art.js"></script>
<script src="js/common.js"></script>
<script>
const $=id=>document.getElementById(id),sel=$('game');
let items=[];
/* run the file inside a function, so it can be loaded again after each save */
const load=async()=>{
  new Function(await (await fetch('js/game-content.js')).text())();
  items=await (await fetch('items')).json();
};
const show=(el,it)=>{if(it.code)el.textContent=it.value;else el.innerHTML=it.value};
const art=f=>{f.querySelector('.pz-intro-art').innerHTML=PZ_GAME_CONTENT[sel.value].walkthrough[f.dataset.n].svg};
function box(i){
  const wrap=document.createElement('div'),tag=document.createElement('small'),el=document.createElement('div');
  tag.textContent=items[i].label+(items[i].code?' (keep the ${...} parts)':'');
  el.className='e';el.contentEditable='true';show(el,items[i]);
  el.onfocus=()=>{el.textContent=items[i].value};
  el.onpaste=e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))};
  el.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();el.blur()}};
  el.onblur=async()=>{
    const it=items[i],now=el.textContent.replace(/\u00a0/g,' ').replace(/\s*\n\s*/g,' ');
    if(now===it.value||!now.trim()){show(el,it);return}
    try{
      const r=await fetch('save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({i,game:it.game,old:it.value,now})});
      if(!r.ok)throw Error(await r.text());
      await load();show(el,items[i]);
      const f=el.closest('figure');if(f)art(f);
      $('msg').textContent='Saved: '+PZ_GAME_CONTENT[it.game].name+', '+it.label.toLowerCase();
    }catch(err){$('msg').textContent='NOT SAVED: '+err.message}  /* the typed text stays in the box */
  };
  wrap.append(tag,el);return wrap;
}
function draw(){
  const game=sel.value,all=$('all');location.hash=game;all.textContent='';
  const head=(t)=>{const h=document.createElement('h2');h.textContent=t;all.append(h)};
  head('Game text');
  items.forEach((it,i)=>{if(it.game===game&&it.slide===null)all.append(box(i))});
  head('Slides');
  const row=document.createElement('div');row.className='row';all.append(row);
  PZ_GAME_CONTENT[game].walkthrough.forEach((s,n)=>{
    const f=document.createElement('figure');f.dataset.n=n;f.innerHTML='<div class="pz-intro-art"></div>';
    items.forEach((it,i)=>{if(it.game===game&&it.slide===n&&it.field!=='svg')f.append(box(i))});
    items.forEach((it,i)=>{if(it.game===game&&it.slide===n&&it.field==='svg')f.append(box(i))});
    row.append(f);art(f);
  });
}
sel.onchange=draw;
$('mode').onclick=()=>{document.documentElement.classList.toggle('day');document.querySelectorAll('figure').forEach(art)};
load().then(()=>{
  for(const [id,g] of Object.entries(PZ_GAME_CONTENT))sel.add(new Option(g.name,id));
  if(PZ_GAME_CONTENT[location.hash.slice(1)])sel.value=location.hash.slice(1);
  draw();
});
</script></body></html>"""

def decode(lit):
    simple = {'n': '\n', 't': '\t', 'r': '\r'}
    def one(m):
        e = m.group(1)
        if len(e) > 1:
            return chr(int(e.strip('ux{}'), 16))
        return simple.get(e, e)
    return re.sub(r'\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|.)', one, lit[1:-1])

FIELDS = {'name': 'Name', 'hubDescription': 'Home page description', 'sub': 'Subtitle', 'intro': 'Intro',
          'goal': 'Goal', 'keys': 'Keyboard help', 'levelLabel': 'Level label', 'levelTip': 'Level tip',
          'diffTip': 'Difficulty tip', 'weekNote': 'Week note', 'winTitle': 'Win message', 'rules': 'Rule',
          'printRules': 'Print rule', 'title': 'Title', 'text': 'Text', 'svg': 'Label in the art'}
TOKEN = re.compile(r"""(?P<skip>//[^\n]*|/\*.*?\*/|\s+)
    |(?P<str>'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|\$\{(?:[^{}]|\{[^{}]*\})*\}|[^`\\])*`)
    |(?P<word>[A-Za-z_$][\w$]*)|(?P<op>===|!==|==|!=|=>|.)""", re.S | re.X)

def scan(src):
    """Every user-facing string literal in PZ_GAME_CONTENT, in file order."""
    out, pos = [], src.index('window.PZ_GAME_CONTENT')
    pos = src.index('{', pos)
    stack, prev, prev2 = [], '', ''
    while pos < len(src):
        m = TOKEN.match(src, pos)
        pos = m.end()
        kind, tok = m.lastgroup, m.group()
        if kind == 'skip':
            continue
        top = stack[-1] if stack else None
        if tok in ('{', '[', '('):
            stack.append({'open': tok, 'key': None, 'call': prev if tok == '(' else '', 'arg': 0, 'n': -1})
            if tok == '{' and len(stack) > 1 and stack[-2]['key'] == 'walkthrough' or \
               tok == '{' and len(stack) > 2 and stack[-2]['open'] == '[' and stack[-3]['key'] == 'walkthrough':
                stack[-2]['n'] += 1
        elif tok in ('}', ']', ')'):
            stack.pop()
            if not stack:
                break
        elif tok == ',':
            top['arg'] += 1
        elif tok == ':' and top['open'] == '{' and prev2 in ('{', ','):
            top['key'] = prev.strip('\'"')
        elif kind == 'str' and len(stack) > 1:
            key = stack[1]['key']
            game = stack[0]['key']
            after = TOKEN.match(src, pos)
            while after and after.lastgroup == 'skip':
                after = TOKEN.match(src, after.end())
            nxt = after.group() if after else ''
            compared = prev in ('===', '!==', '==', '!=') or nxt in ('===', '!==', '==', '!=', ':') and prev in ('{', ',')
            slide, field, ok = None, key, key in FIELDS and not compared
            if key == 'walkthrough':
                i = next(k for k, f in enumerate(stack) if f['key'] == 'walkthrough' and f['open'] == '{' and k == 1)
                slide = stack[i + 1]['n']
                field = stack[i + 2]['key']
                if field in ('title', 'text'):
                    ok = True
                else:  # words drawn in the art: the third argument of T(x, y, words, ...)
                    body = tok[1:-1]
                    in_t = any(f['call'] == 'T' and f['arg'] == 2 for f in stack)
                    listed = stack[-1]['open'] == '[' and re.match(r'[A-Z0-9][^#<"=]*[a-z]', body)
                    ok = bool((in_t or listed) and re.search(r'[A-Za-z]{2}', body) and not body.startswith(('#', 'var(')))
                    field = 'svg'
            if ok:
                value = tok[1:-1] if tok[0] == '`' else decode(tok)
                out.append({'game': game, 'field': field, 'label': FIELDS[field], 'slide': slide, 'value': value,
                            'code': tok[0] == '`', 'start': m.start(), 'end': m.end()})
        prev2, prev = prev, tok
    return out

def read():
    with open(FILE, encoding='utf-8', newline='') as f:
        return f.read()

def save(d):
    src = read()
    e = scan(src)[d['i']]
    if e['value'] != d['old'] or e['game'] != d['game']:
        raise ValueError('the file changed since this page loaded; reload the page')
    if e['code']:  # template text is edited as source, so ${...} parts stay live
        # escape stray backticks in the words, but not those inside ${...}
        parts = re.split(r'(\$\{(?:[^{}]|\{[^{}]*\})*\})', d['now'])
        parts[::2] = [re.sub(r'(?<!\\)`', r'\\`', p) for p in parts[::2]]
        new = '`' + ''.join(parts) + '`'
    else:
        new = "'" + d['now'].replace('\\', '\\\\').replace("'", "\\'") + "'"
    out = src[:e['start']] + new + src[e['end']:]
    tmp = FILE + '.tmp.js'
    with open(tmp, 'w', encoding='utf-8', newline='') as f:
        f.write(out)
    if shutil.which('node') and subprocess.run(['node', '--check', tmp]).returncode:
        os.remove(tmp)
        raise ValueError('the edit would break the file')
    os.replace(tmp, FILE)

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def reply(self, code, body, kind='text/plain'):
        data = body.encode()
        self.send_response(code)
        self.send_header('Content-Type', kind + '; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def local(self):
        return self.headers.get('Host') in (f'localhost:{PORT}', f'127.0.0.1:{PORT}')

    def do_GET(self):
        if not self.local():
            return self.reply(403, 'local only')
        if self.path.split('?')[0] == '/':
            return self.reply(200, PAGE, 'text/html')
        if self.path == '/items':
            return self.reply(200, json.dumps(scan(read())), 'application/json')
        super().do_GET()

    def do_POST(self):
        # JSON only: another website cannot send that here without permission
        if not self.local() or self.path != '/save' or self.headers.get('Content-Type') != 'application/json':
            return self.reply(403, 'refused')
        try:
            save(json.loads(self.rfile.read(int(self.headers['Content-Length']))))
        except Exception as e:
            return self.reply(400, str(e))
        self.reply(200, 'ok')

    def log_message(self, *a):
        pass

if __name__ == '__main__':
    print(f'Text editor: http://localhost:{PORT}  (Ctrl+C to stop)')
    try:
        ThreadingHTTPServer(('127.0.0.1', PORT), Handler).serve_forever()
    except KeyboardInterrupt:
        pass
