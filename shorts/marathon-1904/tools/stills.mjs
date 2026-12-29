// node tools/stills.mjs OUTDIR t1 t2 ...   renders several stills from one browser, prints ms per frame
import { bundle } from '@remotion/bundler'; import { openBrowser, renderStill, selectComposition } from '@remotion/renderer'; import path from 'path';
const [out, ...ts] = process.argv.slice(2), exe = process.env.CHROME || null, o = { gl: 'swangle' };
const serveUrl = process.env.BUNDLE || await bundle({ entryPoint: path.resolve('src/index.jsx') });
const b = await openBrowser('chrome', { browserExecutable: exe, chromiumOptions: o });
const c = { serveUrl, puppeteerInstance: b, browserExecutable: exe, chromiumOptions: o, timeoutInMilliseconds: 90000 };
const composition = await selectComposition({ ...c, id: 'Marathon' });
for (const t of ts) { const s = Date.now(); await renderStill({ ...c, composition, frame: Math.min(composition.durationInFrames - 1, Math.round(t * 30)), output: `${out}/s_${(+t).toFixed(2).padStart(5, '0')}.jpeg`, imageFormat: 'jpeg', onBrowserLog: (l) => l.type === 'error' && console.log(l.text) }); console.log(t, Date.now() - s, 'ms'); }
await b.close({ silent: true });
