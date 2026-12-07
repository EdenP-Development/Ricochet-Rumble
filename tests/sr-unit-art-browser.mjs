// Real renderer contact sheets: six skins, two team colors, three classes,
 // idle and animated poses. Test-only extraction, no runtime hooks.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright-core';
const source=fs.readFileSync('web/game.js','utf8');
const start=source.indexOf('const FIELDGRID_UNIT_SKINS='),end=source.indexOf('function drawPilotLocator',start);
assert.ok(start>=0&&end>start);
const code=source.slice(start,end);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const page=await browser.newPage({viewport:{width:1200,height:960},deviceScaleFactor:1});
 await page.setContent('<body style="margin:0;background:#10232d"><canvas id="sheet" width="1200" height="960"></canvas></body>');
 const results=await page.evaluate(code=>{
  const {drawTopTank,drawTopMech,drawTopPilot,skins}=new Function('const PILOT_MUZZLE_X=28,PILOT_MUZZLE_Y=2;const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));'+code+';return {drawTopTank,drawTopMech,drawTopPilot,skins:FIELDGRID_UNIT_SKINS};')();
  const c=document.querySelector('canvas').getContext('2d'),rows=[];
  c.fillStyle='#10232d';c.fillRect(0,0,1200,960);
  c.font='bold 20px system-ui';c.fillStyle='#d0e2e5';c.fillText('FIELDGRID / ACTUAL UNIT RENDERERS',24,30);
  const labels=['PILOT','TANK','MECH'];
  for(let k=0;k<6;k++){c.fillText(labels[k%3]+(k<3?' / IDLE':' / MOTION'),180+k*166,60);}
  Object.keys(skins).forEach((id,row)=>{
   const y=140+row*145,team=row%2?'#ff9b85':'#64d5e9';
   c.fillStyle='#1a333e';c.fillRect(15,y-65,1170,132);
   c.fillStyle='#c5d9df';c.font='bold 16px system-ui';c.fillText(id.split('.')[1].toUpperCase(),24,y);
   for(let k=0;k<6;k++){
    const x=235+k*166,moving=k>=3,role=k%3;
    c.save();c.translate(x,y);c.scale(1.5,1.5);c.rotate(-Math.PI/2);
    if(role===0)drawTopPilot(c,team,moving,moving?2.4:0,moving?.3:0,0,id);
    if(role===1)drawTopTank(c,team,false,moving?5:0,moving?2:0,moving?.3:0,0,id);
    if(role===2)drawTopMech(c,team,false,moving?3:0,moving?.3:0,0,id);
    c.restore();
    const data=c.getImageData(x-60,y-60,120,120).data;let changed=0;
    for(let i=0;i<data.length;i+=4)if(data[i]!==26||data[i+1]!==51||data[i+2]!==62)changed++;
    rows.push({id,role:labels[role],moving,changed});
   }
  });return rows;
 },code);
 assert.equal(results.length,36);assert.ok(results.every(r=>r.changed>100),'Each unit must paint visible pixels');
 fs.mkdirSync('qa-layout',{recursive:true});
 await page.locator('canvas').screenshot({path:'qa-layout/fieldgrid-unit-sheet.png'});
 fs.writeFileSync('qa-layout/fieldgrid-unit-sheet.json',JSON.stringify(results,null,2));
 console.log('SR_UNIT_ART_PASS '+JSON.stringify({poses:results.length,skins:6}));
}finally{await browser.close();}
