// node tools/render.mjs : the whole film, W browsers each making its own stretch, then joined to public/mix.wav
import { open } from './page.mjs'; import { spawn, execFileSync } from 'child_process'; import { mkdirSync, writeFileSync } from 'fs'; import { once } from 'events';
const W = +(process.env.PARTS || 4), dir = 'out/parts'; mkdirSync(dir, { recursive: true });
const load = () => open(`import { frame, FRAMES } from '/src/shots.js'; const g=c.getContext('2d',{willReadFrequently:true}); window.N=FRAMES; window.go=async(f)=>{frame(f,g,1080,1920); const b=await new Promise(r=>c.toBlob(r,'image/jpeg',0.95)); const u=new Uint8Array(await b.arrayBuffer()); let s=''; for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768)); return btoa(s)};`, 1080, 1920);
const t0 = Date.now(); let done = 0;
await Promise.all(Array.from({ length: W }, async (_, w) => { const { page, close } = await load(), N = await page.evaluate('N'), a = Math.floor(N * w / W), b = Math.floor(N * (w + 1) / W);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '30', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', `${dir}/${w}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = a; f < b; f++) { if (!ff.stdin.write(Buffer.from(await page.evaluate((f) => window.go(f), f), 'base64'))) await once(ff.stdin, 'drain'); if (++done % 100 === 0) console.log(done, '/', N, Math.round((Date.now() - t0) / 1000) + 's'); }
  ff.stdin.end(); await once(ff, 'close'); await close(); }));
writeFileSync(`${dir}/list.txt`, Array.from({ length: W }, (_, i) => `file '${i}.mp4'`).join('\n'));
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', `${dir}/list.txt`, '-i', 'public/mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', 'out/marcus.mp4']); console.log('out/marcus.mp4', Math.round((Date.now() - t0) / 1000) + 's');
