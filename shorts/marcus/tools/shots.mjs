// FILM=ep4 node tools/shots.mjs OUT.jpg [0.72] : one labelled frame from every shot, that far through it; ONLY=3,7 for just those shots
import { open } from './page.mjs'; import { execFileSync } from 'child_process';
const [out, at = '0.72'] = process.argv.slice(2), F = process.env.FILM || 'ep4', { page, close } = await open(`import { CUTS } from '/src/${F}.js'; window.C = CUTS;`, 10, 10), C = await page.evaluate('window.C'); await close();
const only = process.env.ONLY?.split(',').map((n) => n - 1), T = C.filter((_, i) => !only || only.includes(i)).map(([a, b]) => (a + (b - a) * at).toFixed(2)); console.log(C.map(([a], i) => `${i + 1}@${a.toFixed(2)}`).join(' ')); execFileSync('node', ['tools/stills.mjs', out, ...T], { stdio: 'inherit', env: { ...process.env, FILM: F } });
