// node tools/cast.mjs OUT.png : the cast on one sheet, for approval before animating
import { createServer } from 'http'; import { readFileSync } from 'fs'; import { createRequire } from 'module';
const { chromium } = createRequire('/opt/')('playwright');
const page = `<!doctype html><style>@font-face{font-family:Mont;src:url(/public/montserrat-latin-900-normal.woff2)}body{margin:0}</style><canvas id=c width=2160 height=1440></canvas><script type=module>
import { drawStick, vg, sh, ln, jelly } from '/src/stick.js'; import { drawJack } from '/src/jack.js'; await document.fonts.load('20px Mont');
const g = c.getContext('2d'), G = (y0,y1,a,b)=>{ g.fillStyle = vg(g,0,y0,0,y1,a,b); g.fillRect(0,y0,2160,y1-y0); };
G(0,640,'#8fc7e8','#f3ead2'); G(640,960,'#d9b98c','#b98f68'); G(960,1500,'#5b4a86','#3a2c5e');

const at=(x,y,k,f)=>{ g.save(); g.translate(x,y); g.scale(k,k); f(); g.restore(); };
[{mood:'calm',turn:.6},{mood:'focus',turn:0,cap:1},{mood:'grin',cap:1,vest:1,hR:[52,-118],eR:1},{mood:'shock',cap:1,turn:-.6},{mood:'smug',cap:1,vest:1,item:'beer',eR:1,hR:[56,-52],turn:.5},{mood:'happy',cap:1,item:'key',eR:1,hR:[56,-60],turn:.3}].forEach((p,i)=>at(200+i*350,900,2.9,()=>drawJack(g,{...p,jelly:jelly(i,{seed:i,hits:[[i-.15,.1]]})})));
[['jumper','grin'],['jumper','happy',1],['jumper','pain',1],['lady','happy'],['lady','angry'],['boss','smug'],['inspector','shock'],['farmer','calm'],['stoker','grin']].forEach(([who,mood,peg],i)=>at(125+i*238,1425,1.66,()=>drawStick(g,{who,mood,peg,turn:i%2?-.5:.5,...(i==1?{hR:[52,-112],eR:1}:i==4?{hL:[-52,-100],eL:-1}:{})})));
document.title='ok'</script>`;
const s = createServer((q, r) => { if (q.url === '/') return r.setHeader('content-type', 'text/html').end(page); try { r.setHeader('content-type', q.url.endsWith('.js') ? 'text/javascript' : 'font/woff2'); r.end(readFileSync('.' + q.url.split('?')[0])); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const b = await chromium.launch(), t = await b.newPage({ viewport: { width: 2160, height: 1440 } }); t.on('pageerror', (e) => console.log(e.message)); t.on('console', (m) => m.type() === 'error' && console.log(m.text()));
await t.goto('http://localhost:' + s.address().port); await t.waitForFunction("document.title==='ok'", null, { timeout: 15000 }); await t.screenshot({ path: process.argv[2] }); await b.close(); s.close();
