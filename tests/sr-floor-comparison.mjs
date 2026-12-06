// Real Chromium canvas comparison: isolated floor drawing, not device FPS.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright-core';
const source=fs.readFileSync('web/game.js','utf8');
const start=source.indexOf('function paintFloorTile('),end=source.indexOf('function render(dt=STEP,alpha=1)',start);
assert.ok(start>=0&&end>start);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const page=await browser.newPage();
 const rows=await page.evaluate(code=>{
  const {paintFloorTile,drawFloorTile}=new Function('const floorTileCache=new Map();'+code+';return {paintFloorTile,drawFloorTile};')();
  const canvas=document.createElement('canvas');canvas.width=1056;canvas.height=792;
  const c=canvas.getContext('2d');
  function frame(fn,zoom,offset){
   c.setTransform(1,0,0,1,0,0);c.fillStyle='#101f2b';c.fillRect(0,0,canvas.width,canvas.height);
   c.setTransform(zoom,0,0,zoom,-offset,-offset);
   for(let y=0;y<10;y++)for(let x=0;x<13;x++)fn(c,x*132,y*132,132,(x*19+y*37)%11,x===0||y===0);
   c.setTransform(1,0,0,1,0,0);
  }
  const results=[];
  const preview=document.createElement('canvas');preview.width=1056;preview.height=792;document.body.style.margin='0';document.body.append(preview);
  for(const zoom of [.69,.73,.94,1]){
   frame(paintFloorTile,zoom,17.3);const a=c.getImageData(0,0,canvas.width,canvas.height).data;
   if(zoom===.94)preview.getContext('2d').drawImage(canvas,0,0);
   frame(drawFloorTile,zoom,17.3);const b=c.getImageData(0,0,canvas.width,canvas.height).data;
   let sum=0,changed=0,max=0;
   for(let i=0;i<a.length;i+=4){let d=0;for(let k=0;k<3;k++){const v=Math.abs(a[i+k]-b[i+k]);sum+=v;d=Math.max(d,v);max=Math.max(max,v);}if(d>8)changed++;}
   const samples={direct:[],cached:[]};
   for(let trial=0;trial<8;trial++){
    const order=trial%2?['cached','direct']:['direct','cached'];
    for(const kind of order){
     const fn=kind==='direct'?paintFloorTile:drawFloorTile;
     const t=performance.now();
     for(let j=0;j<20;j++)frame(fn,zoom,j*.37);
     // Synchronize raster work using identical readback on both variants.
     c.getImageData(0,0,canvas.width,canvas.height);
     samples[kind].push((performance.now()-t)/20);
    }
   }
   const median=a=>{const b=[...a].sort((x,y)=>x-y);return (b[3]+b[4])/2;};
   results.push({zoom,meanAbsoluteRGBError:sum/(a.length/4*3),pixelsOver8Fraction:changed/(a.length/4),maxChannelError:max,directMedianMs:median(samples.direct),cachedMedianMs:median(samples.cached),samples});
  }
  return results;
 },source.slice(start,end));
 assert.equal(rows.length,4);
 for(const row of rows)assert.ok(Object.values(row).filter(v=>typeof v==='number').every(Number.isFinite));
 fs.mkdirSync('qa-layout',{recursive:true});
 await page.locator('canvas').screenshot({path:'qa-layout/fieldgrid-floor-preview.png'});
 fs.writeFileSync('qa-layout/floor-comparison.json',JSON.stringify({scope:'Isolated 130-tile canvas stress fixture, headless Chromium; timings include readback; not full match FPS or physical acceptance',rows},null,2));
 console.log('SR_FLOOR_COMPARISON '+JSON.stringify(rows));
}finally{await browser.close();}
