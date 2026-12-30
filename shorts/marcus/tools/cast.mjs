// node tools/cast.mjs OUT.png : the cast on one sheet, for approval before animating
import { createServer } from 'http'; import { readFileSync } from 'fs'; import { createRequire } from 'module';
const { chromium } = createRequire('/opt/')('playwright');
const page = `<!doctype html><style>@font-face{font-family:Mont;src:url(/public/montserrat-latin-900-normal.woff2)}body{margin:0}</style><canvas id=c width=2160 height=1640></canvas><script type=module>
import { drawStick, vg, ov, jelly } from '/src/stick.js'; import * as P from '/src/props.js'; await document.fonts.load('20px Mont');
const g = c.getContext('2d'), W = 540;
const text=(s,x,y,z,col,al='center')=>{ g.font='900 '+z+'px Mont'; g.textAlign=al; g.textBaseline='alphabetic'; g.fillStyle=col; g.fillText(s,x,y); };
const at=(x,y,k,f)=>{ g.save(); g.translate(x,y); g.scale(k,k); f(); g.restore(); };
const glow=(x,y,k,p)=>{ const o=new OffscreenCanvas(2160,1640), q=o.getContext('2d'); q.translate(x,y); q.scale(k,k); drawStick(q,p); g.save(); for(const [d,col] of [[-5,'#ff3fa8'],[5,'#35e6ff']]){ g.shadowColor=col; g.shadowBlur=22; g.shadowOffsetX=d; g.drawImage(o,0,0);} g.restore(); g.drawImage(o,0,0); };
const BG=[['#cfd6e2','#9ba4bb'],['#2a1458','#7a1f86'],['#ffe2ae','#eda56e'],['#f6cfc4','#c98a94']], NAME=['SOBER ME','DRUNK ME','MARCUS','THE EX'], SUB=['"Good morning."','"Trust me."','"Come here, king."','"Every Friday?!"'];
BG.forEach(([a,b],i)=>{ g.fillStyle=vg(g,0,0,0,1080,a,b); g.fillRect(i*W,0,W,1080); g.fillStyle='rgba(30,16,50,.16)'; g.fillRect(i*W,960,W,120); ov(g,i*W+270,972,[150,130,170,120][i],17,'rgba(20,8,40,.35)',0); });
g.save(); g.beginPath(); g.rect(W,0,W,960); g.clip(); [['#ff3fa8',W+90,250,190],['#35e6ff',W+470,520,210],['#ffd23f',W+120,800,130]].forEach(([k,x,y,r])=>{ const q=g.createRadialGradient(x,y,0,x,y,r); q.addColorStop(0,k+'77'); q.addColorStop(1,k+'00'); g.fillStyle=q; g.fillRect(W,0,W,960); }); g.restore();
const J=(i)=>jelly(i*1.3,{seed:i}), K=2.7;
at(275,970,K,()=>drawStick(g,{who:'sober',mood:'tired',turn:.45,duvet:1,tilt:.07,bob:3,hR:[62,-62],hold:P.phone,jelly:J(1)}));
glow(W+262,970,K,{who:'drunk',mood:'shout',turn:.5,lean:.1,tilt:-.16,hR:[60,-104],eR:1,hL:[-50,-6],fL:[-26,0],fR:[30,-8,-.35],jelly:J(2)});
at(W+262-158,970-248,K*.92,()=>P.speaker(g));
at(2*W+228,970,K,()=>drawStick(g,{who:'marcus',mood:'happy',turn:.45,tilt:.05,pants:.5,hR:[22,-34],eR:-1,hL:[-50,-6],hold:P.pan,jelly:J(3)}));
at(3*W+300,970,K,()=>drawStick(g,{who:'ex',mood:'angry',turn:-.5,tilt:.06,lean:.03,hL:[-66,-58],eL:-1,hR:[24,-20],eR:-1,hold:P.toothbrush,jelly:J(4)}));
NAME.forEach((n,i)=>{ const k=i===1?'#fff':'#2a1838'; text(n,i*W+270,88,52,k); text(SUB[i],i*W+270,130,25,k); });
g.fillStyle='#efe6da'; g.fillRect(0,1080,2160,560);
const ROW=[['sober','worry','41 missed calls'],['sober','shock','sees the footage'],['drunk','smug','"pure aura"'],['drunk','shout','at the letterbox',{tears:1,brow:'worry'}],['marcus','calm','"Come here, king"'],['marcus','grin','"every Friday"'],['ex','tired','again?'],['ex','shout','the toothbrush',{brow:'angry'}]];
ROW.forEach(([who,mood,cap,more],i)=>{ const w=270, x=i*w; g.save(); g.beginPath(); g.roundRect(x+12,1104,w-24,440,22); g.fillStyle=vg(g,0,1104,0,1544,...BG[['sober','drunk','marcus','ex'].indexOf(who)]); g.fill(); g.clip(); const m=who==='marcus', k=m?2.15:2.2, H={sober:176,drunk:184,marcus:241,ex:180}[who]; at(x+w/2-4,1345+H*k,k,()=>drawStick(g,{who,mood,turn:i%2?-.45:.45,tilt:i%2?.06:-.05,duvet:who==='sober',...more,jelly:jelly(i,{seed:i,hits:[[i-.15,.1]]})})); g.restore(); text(cap,x+w/2,1595,23,'#2a1838'); });
document.title='ok'</script>`;
const s = createServer((q, r) => { if (q.url === '/') return r.setHeader('content-type', 'text/html').end(page); try { r.setHeader('content-type', q.url.endsWith('.js') ? 'text/javascript' : 'font/woff2'); r.end(readFileSync('.' + q.url.split('?')[0])); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const b = await chromium.launch(), t = await b.newPage({ viewport: { width: 2160, height: 1640 } }); t.on('pageerror', (e) => console.log(e.message)); t.on('console', (m) => m.type() === 'error' && console.log(m.text()));
await t.goto('http://localhost:' + s.address().port); await t.waitForFunction("document.title==='ok'", null, { timeout: 6000 }); await t.screenshot({ path: process.argv[2] }); await b.close(); s.close();
