#!/usr/bin/env node
// Builds VisualPinballJS-Editor.html (the table editor) from editor/ and the parts it shares with the game. Run from this folder: node build-editor.js. The page goes into the folder above this one.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), H = __dirname, OUT = process.env.VPJS_OUT ? path.resolve(process.env.VPJS_OUT) : path.dirname(H);
const read = f => fs.readFileSync(path.join(H, f), 'utf8').replace(/\r\n/g, '\n');
const js = ['src/vpx-reader.js', 'src/vpx-geometry.js', 'src/table-maker.js', 'src/zip.js', 'src/table-file.js', 'src/table-zip.js', 'src/synth.js', 'editor/vpx-write.js', 'editor/vpx-dmd.js', 'editor/editor.js'].map(read).join('\n');
try { new vm.Script(js, { filename: 'editor' }); } catch (e) { console.error('Not built: ' + e.stack.split('\n').slice(0, 5).join('\n')); process.exit(1); }
if (/<\/script/i.test(js)) { console.error('Not built: "</script" in the code'); process.exit(1); }
const page = read('editor/editor.html').replace('/*STYLE*/', () => read('editor/editor.css')).replace('/*MAIN*/', () => js);
fs.writeFileSync(path.join(OUT, 'VisualPinballJS-Editor.html'), page, 'utf8');
console.log('VisualPinballJS-Editor.html: ' + page.length + ' characters');
// the guide for beginners, with its pictures inside
const guide = read('guide/guide.html').replace(/src="(img\/[\w-]+\.webp)"/g, (_, f) => 'src="data:image/webp;base64,' + fs.readFileSync(path.join(H, 'guide', f)).toString('base64') + '"');
fs.writeFileSync(path.join(OUT, 'VisualPinballJS-Guide.html'), guide, 'utf8');
console.log('VisualPinballJS-Guide.html: ' + guide.length + ' characters');
