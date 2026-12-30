// node tools/estimate.mjs : placeholder word timings from SCRIPT.txt at 3.7 words per second, until the voice is recorded
import { readFileSync, writeFileSync } from 'fs';
const w = readFileSync('SCRIPT.txt', 'utf8').split(/\s+/).filter(Boolean), c = w.map((x) => x.replace(/\W/g, '').length + 2.2), p = w.map((x) => (/[.?!]$/.test(x) ? 3.6 : /,$/.test(x) ? 1.6 : 0));
const k = w.length / 3.7 / [...c, ...p].reduce((a, b) => a + b, 0); let t = 0;
writeFileSync('src/words.json', JSON.stringify(w.map((x, i) => { const s = t, e = s + c[i] * k; t = e + p[i] * k; return [x, +s.toFixed(2), +e.toFixed(2)]; }))); console.log(w.length, 'words', t.toFixed(1), 's');
