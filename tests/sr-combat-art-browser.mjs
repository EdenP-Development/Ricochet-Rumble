// Render the production impact loop in Chromium, including fade and canvas-state restoration.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright-core';
const source=fs.readFileSync('web/game.js','utf8');
const start=source.indexOf('// Short, readable impact rings;'),end=source.indexOf(' for(const p of particles)',start);
assert.ok(start>=0&&end>start);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const page=await browser.newPage({viewport:{width:960,height:500}});
 await page.setContent('<body style="margin:0"><canvas width="960" height="500"></canvas></body>');
 const rows=await page.evaluate(code=>{
  const draw=new Function('c','state','clamp',code);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),c=document.querySelector('canvas').getContext('2d');
  c.fillStyle='#142733';c.fillRect(0,0,960,500);
  const cases=[['bounce',.4,'ricochet'],['bounce',.4,'bumper'],['armor',.55],['guard',.5],['hit',.75],['eject',.8]];
  const rows=[];
  c.font='bold 15px monospace';
  cases.forEach(([kind,span,cue],i)=>{
   const x=80+i*160;
   c.fillStyle='#d1e5eb';c.textAlign='center';c.fillText(cue||kind,x,30);
   [.1,.45,.8,1].forEach((progress,j)=>{
    const y=90+j*105;const before=c.getImageData(x-75,y-45,150,90).data;
    draw(c,{fxEvents:[{kind,cue,x,y,ttl:span*(1-progress)}]},clamp);
    const after=c.getImageData(x-75,y-45,150,90).data;
    let changed=0;for(let p=0;p<after.length;p+=4)if(before[p]!==after[p]||before[p+1]!==after[p+1]||before[p+2]!==after[p+2])changed++;
    rows.push({kind,cue,progress,changed,alpha:c.globalAlpha});
   });
  });return rows;
 },source.slice(start,end));
 assert.equal(rows.length,24);
 for(const row of rows){assert.equal(row.alpha,1);if(row.progress===1)assert.equal(row.changed,0);else assert.ok(row.changed>0);}
 fs.mkdirSync('qa-layout',{recursive:true});
 await page.locator('canvas').screenshot({path:'qa-layout/fieldgrid-combat-effects.png'});
 fs.writeFileSync('qa-layout/fieldgrid-combat-effects.json',JSON.stringify(rows,null,2));
 console.log('SR_COMBAT_ART_PASS '+JSON.stringify({samples:rows.length}));
}finally{await browser.close();}
