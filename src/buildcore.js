// VisualPinballJS – the build steps, shared by build.js (Node), VisualPinballJS-Build.html and VisualPinballJS-dev.html, so all of them make the same page.
// build: the src files -> VisualPinballJS.html.   unbuild: a built page -> its src files again.
// Made the same way as the StarCraft JS builder. Created by GigaJunky with Claude (Anthropic).
'use strict';
const BuildCore = (() => {
  const PAGE = 'VisualPinballJS.html', GROUPS = ['style', 'main', 'converter'], hole = g => `/*${g.toUpperCase()}*/`;
  const lf = t => t.replace(/\r\n/g, '\n');                        // Windows editors may save with other line ends
  const versionOf = t => (t.match(/const VERSION='([^']+)'/) || [])[1] || '';
  const place = (g, f) => g === 'style' ? f : 'src/' + f;          // where a file of a group lives, seen from the src folder

  // read(path) gives a src file's text ('build.json', 'src/physics.js', ...). maps: add source maps, so the browser shows errors by file and line.
  // Returns { html, version, spec, code: { main: { text, starts: [[file, first line], ...] }, ... } }
  function build(read, maps) {
    const spec = JSON.parse(read('build.json')), code = {}; let html = lf(read('template.html'));
    for (const g of GROUPS) {
      let text = `/*@@begin:${g}*/`; const starts = [], srcs = [];
      for (const f of spec[g]) {
        const t = lf(read(place(g, f))); if (t.includes('/*@@')) throw new Error(`${f} has a build marker (/*@@...) in it: take that out`);
        if (!t.endsWith('\n')) throw new Error(`${f} must end with a line break`);
        starts.push([f, text.split('\n').length]); srcs.push(t); text += `/*@@file:${f}*/` + t;
      }
      text += `/*@@end:${g}*/`; code[g] = { text, starts };
      const h = hole(g); if (html.split(h).length !== 2) throw new Error(`template.html must have ${h} in it exactly once`);
      const out = maps && g === 'main' ? text + '\n' + sourceMap(spec[g], srcs) : text; html = html.replace(h, () => out);
    }
    return { html, version: versionOf(code.main.text), spec, code };
  }

  // the file and line a line of a joined script came from
  function where(part, line) { let r = part.starts[0]; for (const s of part.starts) if (s[1] <= line) r = s; return { file: r[0], line: line - r[1] + 1 }; }

  // a source map with one entry a line
  function sourceMap(names, srcs) {
    const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    const v = n => { let x = n < 0 ? (-n << 1) | 1 : n << 1, s = ''; do { let d = x & 31; x >>= 5; if (x) d |= 32; s += A[d]; } while (x); return s; };
    const lines = []; let ps = 0, pl = 0;
    srcs.forEach((t, i) => { const n = t.split('\n').length - 1; for (let k = 0; k < n; k++) { lines.push(v(0) + v(i - ps) + v(k - pl) + v(0)); ps = i; pl = k; } });
    const b = new TextEncoder().encode(JSON.stringify({ version: 3, sources: names.map(n => 'game/' + n), sourcesContent: srcs, names: [], mappings: lines.join(';') }));
    let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
    return '//# sourceMappingURL=data:application/json;base64,' + btoa(s) + '\n';
  }

  // a built page -> { files: { 'template.html': ..., 'src/physics.js': ..., 'build.json': ... }, version, count }
  function unbuild(page) {
    let html = lf(page); const files = {}, spec = {}; let main = '';
    for (const g of GROUPS) {
      const a = `/*@@begin:${g}*/`, b = `/*@@end:${g}*/`, i = html.indexOf(a), j = html.indexOf(b, i);
      if (i < 0 || j < 0) throw new Error('this page has no build markers: it was made before version 0.9.171');
      const body = html.slice(i + a.length, j); spec[g] = []; if (g === 'main') main = body;
      for (const p of body.split('/*@@file:').slice(1)) {
        const k = p.indexOf('*/'), f = p.slice(0, k), t = p.slice(k + 2), at = place(g, f); spec[g].push(f);
        // a file used in two places (vbscript.js): both copies have to agree, or one change would be lost
        if (at in files && files[at] !== t) throw new Error(`${f} is in this page twice, and the two copies are different: make the same change in both, then un-build again`);
        files[at] = t;
      }
      html = html.slice(0, i) + hole(g) + html.slice(j + b.length);
    }
    files['template.html'] = html; files['build.json'] = JSON.stringify(spec, null, 1) + '\n';
    return { files, version: versionOf(main), count: Object.keys(files).filter(f => f.startsWith('src/')).length };
  }
  return { build, unbuild, where, PAGE, GROUPS };
})();
if (typeof module !== 'undefined') module.exports = BuildCore;
