#!/usr/bin/env node
// Builds VisualPinballJS.html from the files in src/ (run from this folder: node build.js). The page goes into the folder above this one.
// node build.js check                                        only checks the code for errors
// node build.js unbuild ../VisualPinballJS.html [folder]     splits a built page back into its source files (default folder: unbuilt)
// While working on the code no build is needed: open VisualPinballJS-dev.html on a local web server; it reads these files itself.
// The steps themselves are in buildcore.js, which the browser pages use too.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), BuildCore = require('./buildcore.js');
const H = __dirname, OUT = process.env.VPJS_OUT ? path.resolve(process.env.VPJS_OUT) : path.dirname(H), args = process.argv.slice(2);
const die = m => { console.error(m); process.exit(1); };
if (args[0] === 'unbuild') {
  if (!args[1]) die('Usage: node build.js unbuild <VisualPinballJS.html> [folder]');
  const page = path.resolve(args[1]), dest = path.resolve(args[2] || path.join(H, 'unbuilt'));
  let u; try { u = BuildCore.unbuild(fs.readFileSync(page, 'utf8')); } catch (e) { die(`${path.basename(page)}: ${e.message}`); }
  for (const [p, t] of Object.entries(u.files)) { const f = path.join(dest, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t, 'utf8'); }
  console.log(`${path.basename(page)} (version ${u.version}): ${u.count} code files written to ${dest}`); process.exit(0);
}
let r; try { r = BuildCore.build(p => fs.readFileSync(path.join(H, p), 'utf8')); } catch (e) { die('Not built: ' + e.message); }
for (const g of ['main', 'converter']) {
  try { new vm.Script(r.code[g].text, { filename: g }); }
  catch (e) { const m = String(e.stack).match(new RegExp('^' + g + ':(\\d+)')), w = m && BuildCore.where(r.code[g], +m[1]); die(`Not built: ${e.message}` + (w ? ` (${w.file}, line ${w.line})` : '')); }
}
if (args[0] === 'check') { console.log('No errors, version ' + r.version); process.exit(0); }
fs.writeFileSync(path.join(OUT, BuildCore.PAGE), r.html, 'utf8');
console.log(`${BuildCore.PAGE}: version ${r.version}, ${r.html.length} characters`);
