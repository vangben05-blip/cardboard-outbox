// node tools/cast.mjs OUT.png : the cast on one sheet, for approval before animating
import { createServer } from 'http'; import { readFileSync } from 'fs'; import { createRequire } from 'module';
const { chromium } = createRequire('/opt/')('playwright');
const page = `<!doctype html><style>@font-face{font-family:Mont;src:url(/public/montserrat-latin-900-normal.woff2)}body{margin:0}</style><canvas id=c width=2160 height=1440></canvas><script type=module>
import { drawStick, vg, sh, ln } from '/src/stick.js'; await document.fonts.load('20px Mont');
const g = c.getContext('2d'), G = (y0,y1,a,b)=>{ g.fillStyle = vg(g,0,y0,0,y1,a,b); g.fillRect(0,y0,2160,y1-y0); };
G(0,640,'#8fc7e8','#f3ead2'); G(640,960,'#d9b98c','#b98f68'); G(960,1500,'#5b4a86','#3a2c5e');
const bottle = (g) => { sh(g, '#4f8f6a', () => { g.moveTo(-6,4); g.lineTo(-6,-14); g.lineTo(-2.5,-20); g.lineTo(-2.5,-28); g.lineTo(2.5,-28); g.lineTo(2.5,-20); g.lineTo(6,-14); g.lineTo(6,4); g.closePath(); }, 2.2); sh(g,'#f6ecd2',()=>g.rect(-6,-12,12,10),1.2); };
const apple = (g) => { sh(g,'#cf4a3a',()=>{ g.ellipse(0,-8,8,7.5,0,0,7); },2.2); ln(g,2,[[0,-15],[2,-20]]); };
const P = [
 ['cheat',{mood:'smug',turn:.7,hL:[-30,-6],eL:1,hR:[34,-70],eR:1,fL:[-20,0],fR:[17,0],lean:.05,tilt:-.08}],
 ['winner',{mood:'tired',turn:.6,hL:[-20,26],hR:[30,20],lean:.16,tilt:.16,sweat:.3,fL:[-24,0],fR:[16,0],bob:8}],
 ['postman',{mood:'happy',turn:.6,hL:[-34,-58],eL:-1,hR:[38,-46],eR:1,fL:[-34,-16,.5],fR:[24,0],bob:4,lean:.08,hold:apple}],
 ['trainer',{mood:'grin',turn:.5,hL:[-30,-8],eL:1,hR:[50,-52],eR:1,hold:bottle,fL:[-20,0],fR:[20,0]}],
 ['driver',{mood:'calm',turn:-.6,hL:[-34,-10],hR:[27,-8],eR:-1,fL:[-16,0],fR:[17,0],lean:-.03}],
 ['judge',{mood:'angry',turn:-.6,hL:[-54,-66],eL:-1,hR:[33,-8],eR:-1,fL:[-20,0],fR:[18,0]}]];
P.forEach(([who,p],i)=>{ g.save(); g.translate(195+i*354,890); g.fillStyle='rgba(60,25,70,.25)'; g.beginPath(); g.ellipse(50,4,120,17,0,0,7); g.fill(); g.scale(2.75,2.75); drawStick(g,{who,...p}); g.restore(); });
const F = [['cheat','grin'],['cheat','shock'],['winner','dizzy'],['winner','pain'],['postman','worry'],['trainer','shout'],['driver','smug'],['judge','shock']];
F.forEach(([who,mood],i)=>{ g.save(); g.beginPath(); g.rect(i*270,960,270,540); g.clip(); g.fillStyle=i%2?'rgba(255,190,120,.14)':'rgba(120,160,255,.10)'; g.fillRect(i*270,960,270,540); g.translate(135+i*270,(who==='postman'?1790:who==='trainer'?1885:who==='judge'?1890:1900)); g.scale(2.95,2.95); drawStick(g,{who,mood,turn:i%2?-.55:.55,sweat:mood==='worry'?.4:0}); g.restore(); });
document.title='ok'</script>`;
const s = createServer((q, r) => { if (q.url === '/') return r.setHeader('content-type', 'text/html').end(page); try { r.setHeader('content-type', q.url.endsWith('.js') ? 'text/javascript' : 'font/woff2'); r.end(readFileSync('.' + q.url.split('?')[0])); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const b = await chromium.launch(), t = await b.newPage({ viewport: { width: 2160, height: 1440 } }); t.on('pageerror', (e) => console.log(e.message)); t.on('console', (m) => m.type() === 'error' && console.log(m.text()));
await t.goto('http://localhost:' + s.address().port); await t.waitForFunction("document.title==='ok'", null, { timeout: 15000 }); await t.screenshot({ path: process.argv[2] }); await b.close(); s.close();
