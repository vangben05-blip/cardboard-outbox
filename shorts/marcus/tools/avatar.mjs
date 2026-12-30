// node tools/avatar.mjs : the channel's profile picture, half Ben and half Benji, into avatar.png (1080 square) plus a circle preview in out/
import { open } from './page.mjs'; import { writeFileSync, mkdirSync } from 'fs'; mkdirSync('out', { recursive: true });
const { page, close } = await open(`import * as THREE from 'three'; import { renderer, light, toy } from '/src/studio.js';
const Z=1080, R=renderer(Z*2,Z*2), g=c.getContext('2d'); g.imageSmoothingQuality='high';
const shot=(who,p,bg,night)=>{const S=new THREE.Scene();S.background=new THREE.Color(bg);light(S,{night,to:[0,1.9,0]});const T=toy(who,p);S.add(T);const k=new THREE.PerspectiveCamera(24,1,.1,60);k.position.set(0.01,1.93,3.5);k.lookAt(0.01,1.93,0);R.render(S,k);return R.domElement;};
const half=(img,side,gap)=>{g.save();g.beginPath();g.rect(side<0?0:Z/2+gap,0,Z/2-gap,Z);g.clip();g.drawImage(img,side*gap,0,Z,Z);g.restore();};
g.fillStyle='#fff';g.fillRect(0,0,Z,Z); const G=13;
half(shot('sober',{mood:'tired',tape:0,arms:null},'#9fb2d6',0),-1,G);
half(shot('drunk',{mood:'party',apart:0,arms:null},'#7a2be0',0),1,G);
const n=g.createLinearGradient(0,0,0,Z);n.addColorStop(0,'#38e8ff');n.addColorStop(.5,'#fff6b0');n.addColorStop(1,'#ff4fb0');g.save();g.shadowColor='#ffe98a';g.shadowBlur=26;g.fillStyle=n;g.fillRect(Z/2-G,-20,G*2,Z+40);g.restore();
const tape=(x,y,w,h,a,words)=>{g.save();g.translate(x,y);g.rotate(a);g.shadowColor='rgba(30,10,40,.45)';g.shadowBlur=22;g.shadowOffsetY=9;g.fillStyle='#fff4e2';g.beginPath();g.moveTo(-w/2,-h/2);g.lineTo(w/2,-h/2);for(let i=1;i<=6;i++)g.lineTo(w/2-(i%2?11:0),-h/2+h*i/6);g.lineTo(-w/2,h/2);for(let i=5;i>=0;i--)g.lineTo(-w/2+(i%2?11:0),-h/2+h*i/6);g.fill();g.shadowColor='transparent';g.fillStyle='#e0392f';g.fillRect(-w/2+11,-h/2,w-22,h*.1);g.fillRect(-w/2+11,h/2-h*.1,w-22,h*.1);g.font='900 '+h*.52+'px Mont';g.textAlign='center';g.textBaseline='middle';g.fillText(words,0,h*.03);g.restore();};
tape(Z/2,842,470,122,-.07,'FRAGILE');
const mk=(s,r)=>{const o=document.createElement('canvas');o.width=o.height=s;const q=o.getContext('2d');q.imageSmoothingQuality='high';if(r){q.fillStyle='#fff';q.fillRect(0,0,s,s);q.beginPath();q.arc(s/2,s/2,s/2,0,7);q.clip();}q.drawImage(c,0,0,s,s);return o;};
const p=document.createElement('canvas');p.width=760;p.height=420;const q=p.getContext('2d');q.fillStyle='#fff';q.fillRect(0,0,760,420);q.drawImage(mk(400,1),10,10);q.drawImage(mk(150,1),450,20);q.drawImage(mk(60,1),640,60);window.full=c.toDataURL('image/png');window.prev=p.toDataURL('image/png');`, 1080, 1080);
for (const [k, f] of [['full', 'avatar.png'], ['prev', 'out/avatar-preview.png']]) writeFileSync(f, Buffer.from((await page.evaluate(k)).split(',')[1], 'base64')); await close();
