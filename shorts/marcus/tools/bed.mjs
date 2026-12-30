// node tools/bed.mjs OUT.png : still of shot 1
import { open } from './page.mjs';
const { page, close } = await open(`import { bed } from '/src/bed.js'; const g=c.getContext('2d'); g.imageSmoothingQuality='high'; g.drawImage(bed(2160,3840),0,0,1080,1920); g.font='900 104px Mont'; g.textAlign='center'; g.lineJoin='round'; g.lineWidth=26; g.strokeStyle='#120c16'; g.strokeText('SPOON',540,1290); g.fillStyle='#fff'; g.fillText('SPOON',540,1290);`, 1080, 1920); await page.screenshot({ path: process.argv[2] }); await close();
