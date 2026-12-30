// node tools/cast.mjs OUT.png : Punch, the troop and the plush on one sheet
import { createServer } from 'http'; import { readFileSync } from 'fs'; import { createRequire } from 'module';
const { chromium } = createRequire('/opt/')('playwright');
const page = `<!doctype html><style>body{margin:0}</style><canvas id=c width=2160 height=1500></canvas><script type=module>
import { drawMonkey as M, drawPlush as O, drawPair as D } from '/src/monkey.js'; const g=c.getContext('2d'); g.fillStyle='#cfe3ef'; g.fillRect(0,0,2160,700); g.fillStyle='#e8c79a'; g.fillRect(0,700,2160,800);
const at=(x,y,s,f,p)=>{ g.save(); g.translate(x,y); g.scale(s,s); f(g,p); g.restore(); };
at(170,650,2.5,M,{turn:.5,mood:'calm'}); at(470,650,2.5,M,{turn:-.5,mood:'happy',pose:'sit'}); at(760,650,2.5,M,{turn:.5,mood:'worry',hL:[-34,-60],hR:[36,-64]}); at(1060,650,2.5,M,{turn:.5,back:1}); at(1400,650,2.3,M,{turn:.6,pose:'walk',ph:1,mood:'calm'}); at(1850,650,2.4,O,{});
at(200,1080,1.75,D,{mode:'hug',mood:'sleep',turn:-.5}); at(560,1080,1.75,D,{mode:'lap',mood:'happy',turn:.4}); at(960,1080,1.75,D,{mode:'rest'}); at(1500,1080,1.6,D,{mode:'drag',turn:.6,ph:2,mood:'calm'}); at(1960,1080,1.6,M,{turn:.6,pose:'lie',mood:'sleep'});
['mom','big','boss','aunt'].forEach((k,i)=>at(180+i*330,1470,1.5,M,{kind:k,turn:i%2?-.5:.5,mood:['calm','smug','angry','happy'][i],pose:i%2?'sit':'stand'})); at(1560,1470,1.5,M,{kind:'boss',pose:'walk',ph:2,turn:-.6,mood:'angry'}); at(1960,1470,1.7,M,{kind:'kid',turn:-.5,mood:'grin'});
document.title='ok'</script>`;
const s = createServer((q, r) => { if (q.url === '/') return r.setHeader('content-type', 'text/html').end(page); try { r.setHeader('content-type', 'text/javascript'); r.end(readFileSync('.' + q.url)); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const b = await chromium.launch(), t = await b.newPage({ viewport: { width: 2160, height: 1500 } }); t.on('pageerror', (e) => console.log(e.message)); t.on('console', (m) => m.type() === 'error' && console.log(m.text()));
await t.goto('http://localhost:' + s.address().port); await t.waitForFunction("document.title==='ok'", null, { timeout: 15000 }).catch((e) => console.log(e.message)); await t.screenshot({ path: process.argv[2] }); await b.close(); s.close();
