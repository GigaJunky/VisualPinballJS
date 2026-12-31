// Pinball server: hands out this folder like live-server does, and keeps the table status of all your devices in one place (the "saves" folder).
// Start it in the VisualPinballJS folder:   node pinball-server.js        (another port: node pinball-server.js 8090)
// It needs only Node, nothing to install. For your own network at home: don't open it to the internet.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const ROOT = __dirname;
// ---------------------------------------------------------------- folders.txt: the Tables, Scripts and saves folders may lie somewhere else, on another drive for example
const FOLDERS = path.join(ROOT, 'folders.txt'), DIRS = { Tables: '', Scripts: '', saves: '' }, NOTE = [];
const FTEXT = `# Where the pinball server finds your folders. Without a line here it uses the folder beside the game.
# To use another folder, take away the # in front of its line and change the path. Then start the server again.
# A name may have several lines, for more than one computer: the first folder that exists is used.

# Tables = D:\\Pinball\\Tables
# Scripts = C:\\Visual Pinball\\Scripts
# saves = D:\\Pinball\\saves
`;
function readFolders() {
  let t; try { t = fs.readFileSync(FOLDERS, 'utf8') } catch (e) { if (e.code === 'ENOENT') try { fs.writeFileSync(FOLDERS, FTEXT.replace(/\n/g, os.EOL), { flag: 'wx' }) } catch (_) { } else NOTE.push('could not read folders.txt: ' + e.message); return }
  const bad = {}; for (const line of t.replace(/^\ufeff/, '').split(/\r?\n/)) {
    if (!line.trim() || /^\s*#/.test(line)) continue; const m = /^\s*(\w+)\s*=\s*(.*?)\s*$/.exec(line), k = m && Object.keys(DIRS).find(n => n.toLowerCase() === m[1].toLowerCase());
    if (!k) { NOTE.push('folders.txt: this line is not understood: ' + line.trim()); continue } const d = m[2].replace(/^(["'])(.*)\1$/, '$2'); if (!d || DIRS[k]) continue;
    const f = path.resolve(ROOT, d); let ok = false; try { ok = fs.statSync(f).isDirectory() } catch (_) { } if (ok) DIRS[k] = f; else (bad[k] = bad[k] || []).push(d)
  }
  for (const k in bad) if (!DIRS[k]) NOTE.push('folders.txt: the ' + k + ' folder was not found: ' + bad[k].join(', ') + '\n     Using the one beside the game instead.')
}
readFolders();
// where an address like /Tables/roms/x.zip lies on the disk; null when it would leave its folder
const inside = (dir, rest) => { const f = path.join(dir, rest), d = dir.endsWith(path.sep) ? dir : dir + path.sep; return f === dir || f === d || f.startsWith(d) ? f : null };
function whereIs(p) { const m = /^\/+([^\/\\]+)(.*)$/s.exec(p), k = m && Object.keys(DIRS).find(n => DIRS[n] && (n === m[1] || process.platform === 'win32' && n.toLowerCase() === m[1].toLowerCase())); return k ? inside(DIRS[k], m[2]) : inside(ROOT, p) }
const SAVES = DIRS.saves || path.join(ROOT, 'saves'), PORT = +process.argv[2] || 8080, GAME = path.join(ROOT, 'VisualPinballJS.html');
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', txt: 'text/plain; charset=utf-8', md: 'text/plain; charset=utf-8', csv: 'text/csv; charset=utf-8', vbs: 'text/plain', xml: 'text/xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', ico: 'image/x-icon', pdf: 'application/pdf', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', mp4: 'video/mp4', webm: 'video/webm', mkv: 'video/x-matroska', zip: 'application/zip' };
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const mtime = f => { try { return Math.round(fs.statSync(f).mtimeMs) } catch (_) { return 0 } };

// ---------------------------------------------------------------- the status: one small file for each device, saves/status-<id>.json
const DEV = new Map(), TEXT = ['name', 'file', 'author', 'ver', 'date', 'play', 'fix', 'err', 'addons', 'rom', 'last', 'fps', 'fpsV'], NUM = ['vpx', 'loads', 'secs', 'best', 'shot', 'flips', 'maxBalls', 'issues', 'lastT'];
const okId = s => typeof s === 'string' && /^[a-z0-9]{6,20}$/.test(s), okKey = s => /^([0-9a-f]{32}|comet|made)$/.test(s);
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').slice(0, n);
function entry(e) { const o = {}; for (const k of TEXT) if (e[k]) o[k] = clean(e[k], 600); for (const k of NUM) if (Number.isFinite(+e[k]) && +e[k]) o[k] = +e[k]; return o }
function put(file, text) { fs.mkdirSync(SAVES, { recursive: true }); const f = path.join(SAVES, file); fs.writeFileSync(f + '.tmp', text); fs.renameSync(f + '.tmp', f) }
function load() { let L = []; try { L = fs.readdirSync(SAVES) } catch (_) { } for (const f of L) { const m = /^status-([a-z0-9]{6,20})\.json$/.exec(f); if (m) try { const d = JSON.parse(fs.readFileSync(path.join(SAVES, f), 'utf8')); if (d && d.tables) DEV.set(m[1], d) } catch (e) { console.log('could not read ' + f + ': ' + e.message) } } }
function takeStatus(b) {
  if (!okId(b.id)) return 'bad id'; if (!DEV.has(b.id) && DEV.size >= 60) return 'too many devices';
  const d = DEV.get(b.id) || { tables: {} }; d.name = clean(b.name, 40) || 'Device'; d.browser = clean(b.browser, 40); d.game = clean(b.game, 20); d.seen = Date.now();
  const T = b.tables && typeof b.tables === 'object' ? b.tables : {}; let n = Object.keys(d.tables).length;
  for (const k of Object.keys(T)) if (okKey(k) && T[k] && typeof T[k] === 'object') { if (!d.tables[k] && ++n > 3000) break; d.tables[k] = entry(T[k]) }
  const text = JSON.stringify(d, null, 1); if (text.length > 8e6) return 'too much for one device'; DEV.set(b.id, d); put('status-' + b.id + '.json', text); csvSoon(); return ''
}
let csvT = 0; const csvSoon = () => { if (!csvT) csvT = setTimeout(() => { csvT = 0; try { csv() } catch (e) { console.log('tables-status.csv was not written (open in another program?): ' + e.message) } }, 3000) };
function csv() {
  const q = v => { v = String(v == null ? '' : v).replace(/\r?\n/g, ' '); if (/^[=+@\t]|^-(?![\d.]*$)/.test(v)) v = "'" + v; return /[";]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v };
  const R = [['Table', 'File', 'Device', 'Browser', 'Playable', 'Needs fixing (notes)', 'Minutes played', 'Times loaded', 'Best score', 'Balls played', 'Flipper hits', 'Most balls at once', 'Problems logged', 'Last error', 'Version', 'Author', 'ROM', 'Add-ons', 'Pictures a second', 'Measured with version', 'Last played', 'MD5']];
  for (const d of DEV.values()) for (const k in d.tables) { const e = d.tables[k]; R.push([e.name || k, e.file, d.name, d.browser, e.play, e.fix, Math.round((e.secs || 0) / 60), e.loads, e.best, e.shot, e.flips, e.maxBalls, e.issues, e.err, e.ver, e.author, e.rom, e.addons, e.fps, e.fpsV, e.last, k]) }
  const h = R.shift(); R.sort((a, b) => String(a[0]).localeCompare(String(b[0])) || String(a[2]).localeCompare(String(b[2]))); put('tables-status-all.csv', '\ufeff' + [h, ...R].map(r => r.map(q).join(';')).join('\r\n'))
}
// ---------------------------------------------------------------- high scores and favorites, shared by all devices: saves/scores.json, with the last versions of each table's scores
// A group is all that one table saved ("val:<table>"), a real machine's memory ("nv:<rom>") or JS Comet's best ("hi"). r counts up with every change
const SC = { rev: 0, groups: new Map(), favs: [] }, okGroup = g => typeof g === 'string' && /^(val:[^\u0000-\u001f]{1,90}|nv:\w{1,24}|hi)$/.test(g);
function loadScores() { try { const j = JSON.parse(fs.readFileSync(path.join(SAVES, 'scores.json'), 'utf8')); SC.rev = +j.rev || 0; SC.favs = Array.isArray(j.favs) ? j.favs.filter(x => typeof x === 'string') : []; for (const g of Object.keys(j.groups || {})) if (okGroup(g)) SC.groups.set(g, j.groups[g]) } catch (e) { if (e.code !== 'ENOENT') { console.log('could not read scores.json: ' + e.message); try { fs.copyFileSync(path.join(SAVES, 'scores.json'), path.join(SAVES, 'scores-unreadable.json')) } catch (_) { } } } }
let scN = -1; const scSize = () => { if (scN < 0) { scN = 0; for (const q of SC.groups.values()) scN += JSON.stringify(q).length } return scN };  /* all scores together: 60 MB at most */
let scT = 0; const scSoon = () => { if (!scT) scT = setTimeout(() => { scT = 0; scWrite() }, 800) }, scWrite = () => { try { put('scores.json', JSON.stringify({ rev: SC.rev, favs: SC.favs, groups: Object.fromEntries(SC.groups) }, null, 1)) } catch (e) { console.log('could not save the scores: ' + e.message) } };
const vals = v => { const o = {}; let n = 0; if (v && typeof v === 'object') for (const k of Object.keys(v)) { if (k === '__proto__' || k.length > 90 || typeof v[k] !== 'string' || v[k].length > 40000 || ++n > 300) continue; o[k] = v[k] } return n ? o : null };
const same = (a, b) => { const x = Object.keys(a), y = Object.keys(b); return x.length === y.length && x.every(k => a[k] === b[k]) }, num = s => /^\s*\d+(\.\d+)?\s*$/.test(s) ? +s : NaN;
// two devices have new scores for the same table: the best of both lists, with their names; single bests and counters take the higher number
function merge(a, b) {
  const o = { ...a, ...b }, L = new Map(); for (const k of Object.keys(o)) { const m = /^(.*(?:score|champion).*?)(\(?)(\d{1,2})(\)?)$/i.exec(k); if (m && !/initial|name/i.test(k)) { const id = m[1] + '#' + m[2] + m[4]; if (!L.has(id)) L.set(id, []); L.get(id).push({ k, i: +m[3], p: m[1] }) } }
  const done = new Set(); for (const E of L.values()) {
    if (E.length < 2) continue; E.sort((x, y) => x.i - y.i); const nameOf = e => [e.k + 'Name', e.k + 'Initials', e.p + 'Initials' + e.i, e.p + 'Name' + e.i].find(n => n in o), down = v => { let q = Infinity; for (const e of E) { const s = num(v[e.k] || ''); if (!(s <= q)) return !(e.k in v); q = s } return true };
    if (!down(a) || !down(b)) continue; const R = [], seen = new Set(); for (const v of [a, b]) for (const e of E) if (e.k in v) { const s = v[e.k], n = nameOf(e), w = n ? v[n] || '' : '', id = s + '|' + w; if (!seen.has(id)) { seen.add(id); R.push({ s, w }) } }
    R.sort((x, y) => num(y.s) - num(x.s)); E.forEach((e, i) => { const n = nameOf(e); if (R[i]) { o[e.k] = R[i].s; if (n) o[n] = R[i].w } done.add(e.k); if (n) done.add(n) })
  }
  for (const k of Object.keys(o)) if (!done.has(k) && k in a && k in b && /high|score|best|played|^hi$/i.test(k) && !/last|prev/i.test(k)) { const x = num(a[k]), y = num(b[k]); if (x > y) { o[k] = a[k]; for (const n of [k + 'Name', k + 'Initials']) if (n in a) o[n] = a[n] } }
  return o
}
function takeScores(b, out) {
  if (!okId(b.id)) return 'bad id'; const G = b.groups && typeof b.groups === 'object' ? b.groups : {}; out.groups = {};
  for (const g of Object.keys(G)) {
    const v = okGroup(g) && G[g] && vals(G[g].v); if (!v) continue; const c = SC.groups.get(g); if (!c && SC.groups.size >= 1500 || scSize() > 60e6) continue;
    const base = +G[g].base || 0, w = !c || base === c.r ? v : g.startsWith('nv:') ? (base ? v : c.v) : merge(c.v, v);  /* a machine's memory can't be merged: the first one stands, later the newest */
    if (!c || !same(c.v, w)) scN = -1, SC.groups.set(g, { r: ++SC.rev, by: clean(b.name, 40), at: new Date().toISOString(), v: w, prev: c ? [{ by: c.by, at: c.at, v: c.v }, ...(c.prev || [])].slice(0, 3) : [] });
    const q = SC.groups.get(g); out.groups[g] = { r: q.r, v: q.v }
  }
  const F = b.fav && typeof b.fav === 'object' ? b.fav : {}, S = new Set(SC.favs), N = x => Array.isArray(x) ? x.filter(n => typeof n === 'string' && n.length < 300).slice(0, 2000) : []; for (const n of N(F.del)) S.delete(n); for (const n of N(F.add)) if (S.size < 3000) S.add(n); SC.favs = [...S];
  out.favs = SC.favs; out.rev = SC.rev; scSoon(); return ''
}
// the last debug info of each device: saves/debug-<name>-<id>.txt
function takeDebug(b) { if (!okId(b.id) || typeof b.text !== 'string') return 'bad data'; if (!DEV.has(b.id)) return 'unknown device'; for (const f of fs.existsSync(SAVES) ? fs.readdirSync(SAVES) : []) if (f.startsWith('debug-') && f.endsWith('-' + b.id + '.txt') && f !== dbgName(b)) try { fs.unlinkSync(path.join(SAVES, f)) } catch (_) { }  /* renamed device: one report each */
  put(dbgName(b), b.text.slice(0, 400000)); return '' }
const dbgName = b => 'debug-' + (clean(b.name, 30).replace(/[^\w-]+/g, '-') || 'device') + '-' + b.id + '.txt';

// ---------------------------------------------------------------- the page with everything: /status
const PAGE = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pinball tables: all devices</title><style>
body{margin:0;background:#14101f;color:#eee8ff;font:17px/1.45 system-ui,sans-serif}main{max-width:1100px;margin:auto;padding:18px}h1{font-size:26px;margin:0 0 10px;color:#ffc56b}a{color:#ffc56b}
#dev{display:flex;flex-wrap:wrap;gap:10px;margin:12px 0}#dev div{background:#231b3a;border-radius:10px;padding:8px 14px}small{color:#b9aedb;font-size:15px}
#bar{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}button,input,select{font:inherit;background:#2a2147;color:inherit;border:1px solid #57488a;border-radius:8px;padding:8px 13px}button[aria-pressed=true]{background:#5a48a8;border-color:#ffc56b}input{flex:1;min-width:180px}
.t{border-top:1px solid #3a2f5c;padding:12px 0}.t>b{font-size:18px}.d{display:grid;grid-template-columns:minmax(120px,190px) 110px 1fr;gap:4px 14px;margin-top:6px}.d i{font-style:normal}.ok{color:#7fe08a}.part{color:#ffd166}.bad{color:#ff8f8f}
@media(max-width:640px){.d{grid-template-columns:1fr auto}.d span:nth-child(3){grid-column:1/3}}</style></head><body><main><h1>Pinball tables on all devices</h1><small><a href="/VisualPinballJS.html">Play</a> · <a href="/saves/tables-status-all.csv">Spreadsheet (CSV)</a> · <a id="web" href="#">Connect the web site's game on this device</a> · <span id="n"></span></small><div id="dev"></div>
<div id="bar"><input id="q" placeholder="Find a table" aria-label="Find a table"><button data-f="" aria-pressed="true">All</button><button data-f="fix">Needs fixing</button><button data-f="ok">Plays</button><button data-f="new">No verdict yet</button><select id="s" aria-label="Sort"><option value="last">Last played first</option><option value="name">By name</option><option value="secs">Most played first</option></select></div><div id="L"></div></main><script>
const $=i=>document.getElementById(i);$('web').href='https://gigajunky.github.io/ai/VisualPinballJS.html?home='+encodeURIComponent(location.origin);const E=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};let D=[],F='';
const ago=t=>{const m=(Date.now()-t)/6e4;return m<2?'now':m<90?Math.round(m)+' min ago':m<2160?Math.round(m/60)+' hours ago':new Date(t).toLocaleDateString()},cls=p=>p==='Plays'?'ok':p==='Partly'?'part':p?'bad':'';
async function get(){try{D=(await(await fetch('/api/status',{cache:'no-store'})).json()).devices;show()}catch(_){$('n').textContent='the server does not answer'}}
function show(){$('dev').textContent='';for(const d of D){const b=E('div'),n=Object.keys(d.tables).length;b.append(E('b',d.name),E('br'),E('small',d.browser+' · '+n+' tables · game '+d.game+' · seen '+ago(d.seen)));$('dev').append(b)}
const M=new Map();for(const d of D)for(const k in d.tables){const e=d.tables[k],m=M.get(k)||{name:e.name||e.file||k,file:e.file||'',ver:e.ver||'',last:0,secs:0,L:[]};m.last=Math.max(m.last,e.lastT||Date.parse(e.last)||0);m.secs+=e.secs||0;m.L.push([d,e]);M.set(k,m)}
const q=$('q').value.toLowerCase(),s=$('s').value,R=[...M.values()].filter(m=>(m.name+' '+m.file).toLowerCase().includes(q)&&(!F||(F==='fix'?m.L.some(([,e])=>(e.play&&e.play!=='Plays')||e.fix):F==='ok'?m.L.some(([,e])=>e.play==='Plays'):m.L.every(([,e])=>!e.play)))).sort((a,b)=>s==='name'?a.name.localeCompare(b.name):b[s]-a[s]);
$('n').textContent=R.length+' of '+M.size+' tables';$('L').textContent='';for(const m of R){const t=E('div',null,'t');t.append(E('b',m.name),E('small',(m.ver?'  '+m.ver:'')+(m.file&&m.file!==m.name?'  ·  '+m.file:'')));for(const [d,e] of m.L){const r=E('div',null,'d');r.append(E('span',d.name),E('i',e.play||'–',cls(e.play)),E('span',[Math.round((e.secs||0)/60)+' min',e.best?'best '+e.best.toLocaleString():'',e.fps||'',e.fix||'',e.err?'error: '+e.err:''].filter(Boolean).join(' · ')));t.append(r)}$('L').append(t)}}
$('q').oninput=$('s').onchange=show;for(const b of document.querySelectorAll('[data-f]'))b.onclick=()=>{F=b.dataset.f;for(const x of document.querySelectorAll('[data-f]'))x.setAttribute('aria-pressed',x===b);show()};get();setInterval(()=>{if(!document.hidden)get()},20000)</script></body></html>`;

// ---------------------------------------------------------------- /receive: the game on the web site can't send to a server at home by itself, but it can open this page with its status in the address (after the #)
const RECEIVE = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Save the table status</title><style>body{margin:0;background:#14101f;color:#eee8ff;font:20px/1.5 system-ui,sans-serif}main{max-width:620px;margin:8vh auto;padding:20px}h1{color:#ffc56b;font-size:28px}button{font:inherit;font-size:24px;padding:14px 34px;border-radius:12px;border:1px solid #ffc56b;background:#5a48a8;color:#fff}a{color:#ffc56b}</style></head><body><main><h1>Table status from the web site</h1><p id="m">One moment ...</p><button id="b" hidden>Save it here</button><p><a href="/status">All devices</a> · <a id="k" href="#" hidden>Back to the game</a></p></main><script>
const $=i=>document.getElementById(i);(async()=>{try{const h=location.hash.slice(1);history.replaceState(null,'','/receive');if(!h)throw new Error('There is no status in this address.');
const u=Uint8Array.from(atob(h.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),d=JSON.parse(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate'))).text()),n=Object.keys(d.tables||{}).length;
$('m').textContent='From '+String(d.name).slice(0,40)+': '+n+' tables.';$('b').hidden=false;$('b').onclick=async()=>{$('b').hidden=true;try{const r=await fetch('/api/status',{method:'POST',headers:{'Content-Type':'application/json','X-Pinball':'1'},body:JSON.stringify(d)}),j=await r.json();if(!r.ok)throw new Error(j.error);$('m').textContent='Saved: '+n+' tables from '+String(d.name).slice(0,40)+'.'}catch(e){$('m').textContent='Not saved: '+e.message}
if(history.length>1){$('k').hidden=false;$('k').onclick=e=>{e.preventDefault();history.back()}}}}catch(e){$('m').textContent='Could not read it: '+e.message}})()</script></body></html>`;

// ---------------------------------------------------------------- who may ask: this computer and devices on the same network at home
// v4: private addresses only (also those of a home VPN, 100.64-127). v6: link-local, private, or the same network as this computer. So a port opened on the router by mistake shows nothing
const plain = a => String(a || '').replace(/^::ffff:(?=\d+\.)/i, '').replace(/%.*$/, '').toLowerCase();
const net64 = a => { const [h, t] = a.split('::'), H = h ? h.split(':') : [], T = t ? t.split(':') : []; if (t !== undefined) while (H.length + T.length < 8) H.push('0'); return [...H, ...T].slice(0, 4).map(x => parseInt(x || '0', 16)).join(':') };
function atHome(addr) {
  const a = plain(addr); if (/^\d+\./.test(a)) { const [p, q] = a.split('.').map(Number); return p === 127 || p === 10 || (p === 172 && q >= 16 && q < 32) || (p === 192 && q === 168) || (p === 169 && q === 254) || (p === 100 && q >= 64 && q < 128) }
  if (a === '::1' || /^f[cd]/.test(a) || /^fe[89ab]/.test(a)) return true; for (const L of Object.values(os.networkInterfaces())) for (const i of L) if ((i.family === 'IPv6' || i.family === 6) && !i.internal && net64(plain(i.address)) === net64(a)) return true; return false
}
// the name in the address bar: a number address, localhost or a name at home. A web site elsewhere whose name was pointed at this computer (DNS rebinding) is turned away
// A name of your own: set PINBALL_HOST=my.name.example before the start
const MYHOST = String(process.env.PINBALL_HOST || '').toLowerCase().split(/[\s,]+/).filter(Boolean);
function homeName(host) { const h = String(host || '').toLowerCase().replace(/:\d+$/, '').replace(/\.$/, ''); return /^\d{1,3}(\.\d{1,3}){3}$/.test(h) || /^\[[0-9a-f:.%]+\]$/.test(h) || /^[\w-]+$/.test(h) || /\.(local|lan|home|internal|localhost|home\.arpa|fritz\.box|ts\.net)$/.test(h) || MYHOST.includes(h) }

// ---------------------------------------------------------------- the server
function send(res, code, type, body, head) { const b = Buffer.from(body); res.writeHead(code, { 'Content-Type': type, 'Content-Length': b.length, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...head }); res.end(res.req.method === 'HEAD' ? undefined : b) }
const json = (res, o, code) => send(res, code || 200, MIME.json, JSON.stringify(o));
function post(req, res, take) {
  // only from the game's own pages: another web site can't send this header without asking, and it gets no answer
  const o = req.headers.origin; if (req.headers['x-pinball'] !== '1' || (o && o.replace(/^https?:\/\//, '') !== req.headers.host)) { req.resume(); return json(res, { error: 'not allowed' }, 403) }
  const P = []; let n = 0, over = false; req.on('data', c => { n += c.length; if (n > 3e6) { if (!over) { over = true; json(res, { error: 'too big' }, 413) } } else P.push(c) });
  req.on('end', () => { if (over) return; let e; const out = {}; try { const b = JSON.parse(Buffer.concat(P).toString('utf8')); e = b && typeof b === 'object' ? take(b, out) : 'bad data' } catch (x) { e = x.message; console.log('could not save: ' + e) } json(res, e ? { error: e } : { ok: true, game: mtime(GAME), ...out }, e ? 400 : 200) })
}
function folder(res, dir, url) {
  const own = url === '/' ? Object.keys(DIRS).filter(k => DIRS[k]) : [];  /* the folders from folders.txt show up here too */
  const L = [...new Set([...fs.readdirSync(dir).filter(n => !n.startsWith('.') && !own.some(k => k.toLowerCase() === n.toLowerCase())), ...own])].map(n => { try { return { n, s: fs.statSync(own.includes(n) ? DIRS[n] : path.join(dir, n)) } } catch (_) { return null } }).filter(Boolean).sort((a, b) => b.s.isDirectory() - a.s.isDirectory() || a.n.localeCompare(b.n, undefined, { numeric: true }));
  send(res, 200, MIME.html, '<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>' + esc(url) + '</title><style>body{font:17px/1.7 system-ui;margin:20px;background:#14101f;color:#eee8ff}a{color:#ffc56b}li{list-style:none}ul{padding:0}span+span{margin-left:14px;color:#b9aedb}</style><h1>' + esc(url) + '</h1><p><a href="/VisualPinballJS.html">Play pinball</a> <a href="/status" style="margin-left:20px">Table status on all devices</a></p><ul id="files">' + (url === '/' ? '' : '<li><a href="..">..</a></li>') + L.map(({ n, s }) => '<li><a href="' + esc(url + encodeURIComponent(n) + (s.isDirectory() ? '/' : '')) + '" title="' + esc(n) + '"><span class="name">' + esc(n) + '</span><span class="size">' + (s.isDirectory() ? '' : s.size) + '</span><span class="date">' + esc(s.mtime.toLocaleString('en-US')) + '</span></a></li>').join('\n') + '</ul>')
}
function file(req, res, f, s) {
  const type = MIME[path.extname(f).slice(1).toLowerCase()] || 'application/octet-stream', lm = s.mtime.toUTCString(), H = { 'Content-Type': type, 'Last-Modified': lm, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' };
  let a = 0, b = s.size - 1, code = 200; const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (r && (r[1] || r[2])) { if (r[1]) { a = +r[1]; if (r[2]) b = Math.min(b, +r[2]) } else a = Math.max(0, s.size - +r[2]); if (a > b) { res.writeHead(416, { 'Content-Range': 'bytes */' + s.size }); return res.end() } code = 206; H['Content-Range'] = 'bytes ' + a + '-' + b + '/' + s.size }
  else if (req.headers['if-modified-since'] === lm) { res.writeHead(304, H); return res.end() }
  H['Content-Length'] = Math.max(0, b - a + 1); res.writeHead(code, H); if (req.method === 'HEAD' || !s.size) return res.end();
  const st = fs.createReadStream(f, { start: a, end: b }); st.on('error', () => res.destroy()); res.on('close', () => st.destroy()); st.pipe(res)
}
const server = http.createServer((req, res) => {
  try {
    if (!atHome(req.socket.remoteAddress) || !homeName(req.headers.host)) { req.resume(); return send(res, 403, MIME.txt, 'This server is for the network at home only.') }
    let p; try { p = decodeURIComponent(req.url.split('?')[0]) } catch (_) { return send(res, 400, MIME.txt, 'bad address') }
    if (req.method === 'POST') return p === '/api/status' ? post(req, res, takeStatus) : p === '/api/debug' ? post(req, res, takeDebug) : p === '/api/scores' ? post(req, res, takeScores) : (req.resume(), send(res, 405, MIME.txt, 'not allowed'));
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, MIME.txt, 'not allowed');
    if (p === '/api/pinball') return json(res, { pinball: 1, game: mtime(GAME) });
    if (p === '/api/scores') { const s = +new URL(req.url, 'http://x').searchParams.get('since') || 0, o = {}; for (const [g, q] of SC.groups) if (q.r > s) o[g] = { r: q.r, v: q.v }; return json(res, { rev: SC.rev, favs: SC.favs, groups: o }) }
    if (p === '/api/status') return json(res, { devices: [...DEV].map(([id, d]) => ({ id, ...d })).sort((a, b) => b.seen - a.seen) });
    if (p === '/receive') return send(res, 200, MIME.html, RECEIVE);
    if (p === '/status') return send(res, 200, MIME.html, PAGE);
    if (p.includes('\0') || p.split(/[\\/]/).some(x => x.startsWith('.') || /[:~]\d*$|:/.test(x) && process.platform === 'win32')) return send(res, 404, MIME.txt, 'not found');
    const f = whereIs(p); if (!f) return send(res, 404, MIME.txt, 'not found');
    let s; try { s = fs.statSync(f) } catch (_) { return send(res, 404, MIME.txt, 'not found') }
    if (s.isDirectory()) { const u = req.url.split('?')[0]; if (!u.endsWith('/')) { res.writeHead(302, { Location: '/' + p.split('/').filter(Boolean).map(encodeURIComponent).join('/') + '/' }); return res.end() } return folder(res, f, '/' + p.split('/').filter(Boolean).map(encodeURIComponent).join('/') + (p === '/' ? '' : '/')) }
    if (!s.isFile()) return send(res, 404, MIME.txt, 'not found'); file(req, res, f, s)
  } catch (e) { console.log(req.url + ': ' + e.message); try { send(res, 500, MIME.txt, 'error') } catch (_) { res.destroy() } }
});
server.on('error', e => { console.log(e.code === 'EADDRINUSE' ? '\nPort ' + PORT + ' is already in use: live-server (or this server) is still running. Stop it first, then start this again.\n' : e.message); process.exit(1) });
load(); loadScores(); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { if (scT) scWrite(); process.exit(0) });
server.listen(PORT, () => {
  console.log('\nPinball server is running. Leave this window open; Ctrl+C stops it.\n\n  This computer:  http://127.0.0.1:' + PORT + '/VisualPinballJS.html');
  for (const L of Object.values(os.networkInterfaces())) for (const a of L) if ((a.family === 'IPv4' || a.family === 4) && !a.internal && !a.address.startsWith('169.254.')) console.log('  Phone, others:  http://' + a.address + ':' + PORT + '/VisualPinballJS.html');
  console.log('  All devices:    http://127.0.0.1:' + PORT + '/status\n\n  Tables: ' + (DIRS.Tables || path.join(ROOT, 'Tables')) + (DIRS.Scripts ? '\n  Scripts: ' + DIRS.Scripts : '') + '\n  Saved in: ' + SAVES + '\n  (other folders: change folders.txt)\n' + NOTE.map(n => '\n  !! ' + n + '\n').join(''))
});
