// runs a module script in the browser with three.js available; returns the page
import { createServer } from 'http'; import { readFileSync } from 'fs'; import { createRequire } from 'module';
const { chromium } = createRequire('/opt/')('playwright');
export async function open(script, w, h) {
  const html = `<!doctype html><style>@font-face{font-family:Mont;src:url(/public/montserrat-latin-900-normal.woff2)}@font-face{font-family:Pacifico;src:url(/public/pacifico-latin-400-normal.woff2)}body{margin:0}</style><canvas id=c width=${w} height=${h}></canvas><script type=importmap>{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><script type=module>await Promise.all([document.fonts.load('20px Mont'),document.fonts.load('20px Pacifico')]);\n${script}\ndocument.title='ok'</script>`;
  const s = createServer((q, r) => { if (q.url === '/') return r.setHeader('content-type', 'text/html').end(html); try { r.setHeader('content-type', q.url.endsWith('.js') ? 'text/javascript' : 'font/woff2'); r.end(readFileSync('.' + q.url.split('?')[0])); } catch { r.statusCode = 404; r.end(); } }).listen(0);
  const b = await chromium.launch(), t = await b.newPage({ viewport: { width: w, height: h } }); let bad = ''; t.on('pageerror', (e) => { bad = e.stack; }); t.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 600)));
  await t.goto('http://localhost:' + s.address().port); for (let i = 0; i < 450 && (await t.title()) !== 'ok' && !bad; i++) await new Promise((r) => setTimeout(r, 100));
  if (bad) console.log(bad); return { page: t, close: async () => { await b.close(); s.close(); } };
}
