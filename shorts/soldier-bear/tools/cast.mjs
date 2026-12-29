// node tools/cast.mjs OUT.png : the cast on one sheet, for approval before animating
import { createServer } from 'http'; import { readFileSync } from 'fs'; import { createRequire } from 'module';
const { chromium } = createRequire('/opt/')('playwright');
const page = `<!doctype html><style>@font-face{font-family:Mont;src:url(/public/montserrat-latin-900-normal.woff2)}body{margin:0}</style><canvas id=c width=2160 height=1440></canvas><script type=module>
import { drawStick, vg, sh, ln, jelly } from '/src/stick.js'; import { drawBear } from '/src/bear.js'; await document.fonts.load('20px Mont');
const g = c.getContext('2d'), G = (y0,y1,a,b)=>{ g.fillStyle = vg(g,0,y0,0,y1,a,b); g.fillRect(0,y0,2160,y1-y0); };
G(0,640,'#8fc7e8','#f3ead2'); G(640,960,'#d9b98c','#b98f68'); G(960,1500,'#5b4a86','#3a2c5e');

const at=(x,y,k,f)=>{ g.save(); g.translate(x,y); g.scale(k,k); f(); g.restore(); };
[{mood:'happy',hR:[52,-176],eR:1},{mood:'smug',sit:1,item:'beer',hR:[60,-90]},{cub:1,mood:'calm'},{mood:'shock',hat:'helmet',stripes:2,turn:-.5},{mood:'tired',grey:1,sit:1,turn:.5}].forEach((p,i)=>at(210+i*430,900,2.5,()=>drawBear(g,{...p,jelly:jelly(i,{seed:i,hits:[[i-.15,.1]]})})));
['teacher','oskar','scientist','soldier','gunner','sarge','officer','shepherd','crook'].forEach((who,i)=>at(120+i*240,1425,1.62,()=>drawStick(g,{who,mood:['smug','calm','grin','happy','shock','angry','calm','happy','worry'][i],turn:i%2?-.5:.5})));
document.title='ok'</script>`;
const s = createServer((q, r) => { if (q.url === '/') return r.setHeader('content-type', 'text/html').end(page); try { r.setHeader('content-type', q.url.endsWith('.js') ? 'text/javascript' : 'font/woff2'); r.end(readFileSync('.' + q.url.split('?')[0])); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const b = await chromium.launch(), t = await b.newPage({ viewport: { width: 2160, height: 1440 } }); t.on('pageerror', (e) => console.log(e.message)); t.on('console', (m) => m.type() === 'error' && console.log(m.text()));
await t.goto('http://localhost:' + s.address().port); await t.waitForFunction("document.title==='ok'", null, { timeout: 15000 }); await t.screenshot({ path: process.argv[2] }); await b.close(); s.close();
