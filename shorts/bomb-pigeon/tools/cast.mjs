// node tools/cast.mjs OUT.png : the cast on one sheet, for approval before animating
import { createServer } from 'http'; import { readFileSync } from 'fs'; import { createRequire } from 'module';
const { chromium } = createRequire('/opt/')('playwright');
const page = `<!doctype html><style>@font-face{font-family:Mont;src:url(/public/montserrat-latin-900-normal.woff2)}body{margin:0}</style><canvas id=c width=2160 height=1180></canvas><script type=module>
import { drawStick, vg, sh, ln, jelly } from '/src/stick.js'; import { drawPigeon } from '/src/pigeon.js'; await document.fonts.load('20px Mont');
const g = c.getContext('2d'), G = (y0,y1,a,b)=>{ g.fillStyle = vg(g,0,y0,0,y1,a,b); g.fillRect(0,y0,2160,y1-y0); };
G(0,400,'#8fc7e8','#f3ead2'); G(400,700,'#d9b98c','#b98f68'); G(700,1180,'#5b4a86','#3a2c5e');

const at=(x,y,k,f)=>{ g.save(); g.translate(x,y); g.scale(k,k); f(); g.restore(); };
[{turn:.7},{turn:0,hat:1,strap:1,mood:'focus'},{turn:.7,hat:1,strap:1,peck:1,mood:'focus',seed:1},{turn:-.6,hat:1,mood:'shock',wing:.7},{turn:.45,who:'rust',mood:'smug'},{turn:-.5,who:'snow',mood:'worry'},{turn:.5,who:'soot',mood:'angry'}].forEach((p,i)=>at(170+i*300,640,2.35,()=>drawPigeon(g,{...p,jelly:jelly(i,{seed:i})})));
[['skinner','calm'],['skinner','happy',{hR:[52,-112],eR:1}],['skinner','worry',{hL:[-20,-52],hR:[20,-52],front:1,eL:1}],['general','angry'],['general','shock'],['prof','happy'],['slim','grin'],['round','smug'],['sailor','calm']].forEach(([who,mood,o],i)=>at(125+i*238,1160,1.66,()=>drawStick(g,{who,mood,turn:i%2?-.5:.5,...o})));
document.title='ok'</script>`;
const s = createServer((q, r) => { if (q.url === '/') return r.setHeader('content-type', 'text/html').end(page); try { r.setHeader('content-type', q.url.endsWith('.js') ? 'text/javascript' : 'font/woff2'); r.end(readFileSync('.' + q.url.split('?')[0])); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const b = await chromium.launch(), t = await b.newPage({ viewport: { width: 2160, height: 1180 } }); t.on('pageerror', (e) => console.log(e.message)); t.on('console', (m) => m.type() === 'error' && console.log(m.text()));
await t.goto('http://localhost:' + s.address().port); await t.waitForFunction("document.title==='ok'", null, { timeout: 15000 }); await t.screenshot({ path: process.argv[2] }); await b.close(); s.close();
