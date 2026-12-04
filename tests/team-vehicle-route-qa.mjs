// Real procedural mazes + production engine: measure neutral vehicle route fairness
// and timed drops relative to each team base. No synthetic movement/teleportation.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {chromium} from 'playwright-core';

const chrome=process.env.CHROME_BIN;
assert.ok(chrome,'CHROME_BIN required for real-browser vehicle audit');
const root=path.resolve('web'),source=fs.readFileSync(path.join(root,'game.js'),'utf8');
const ending=/\}\)\(\);\s*$/;assert.ok(ending.test(source));

function install(){
 window.__vehicleRouteQA={
  sample(seed,mapSize,kind){
   const original=state,wasMode=mode;let result;
   try{
    mode='solo';paused=true;
    state=initialState(0,{mapSize,botCount:kind==='coop'?4:3,botSkill:'normal',
     pilotMode:true,teamMode:kind==='ffa'?'ffa':kind==='coop'?'coop':'teams',
     matchModeId:kind==='scored_tdm'||kind==='ctf'?'scored_tdm':null,
     ctfExercise:kind==='ctf',startLives:3,quickPlayMatch:false},seed);
    const bays=state.forwardBays?.bays||[];
    const distances=bays.map(b=>window.SectorForwardBays.routeDistances(mazeGrid.open,b.cellIndex));
    const index=p=>Math.floor(p.y/mazeGrid.cell)*mazeGrid.cols+Math.floor(p.x/mazeGrid.cell);
    const measure=v=>{
     const d=distances.map(route=>route[index(v)]);return {
      id:v.id,x:v.x,y:v.y,type:v.type,occupant:v.occupant,
      wall:blocked(v.x,v.y,24),
      distances:d,gap:d.length===2?Math.abs(d[0]-d[1]):null,
      nearestActor:Math.min(...state.tanks.map(t=>Math.hypot(t.x-v.x,t.y-v.y))),
      nearestBase:Math.min(...bays.map(b=>Math.hypot(b.x-v.x,b.y-v.y)),Infinity)};
    };
    const starting=state.vehicles.filter(v=>v.occupant===-1&&v.armor>0);
    const garages=bays.map(b=>measure(state.vehicles[b.vehicleId]));
    const neutral=starting.filter(v=>!bays.some(b=>b.vehicleId===v.id)).map(measure);
    const before=state.vehicles.length;
    const deployed=deployVehicle();
    const drop=deployed?measure(state.vehicles.at(-1)):null;
    // A second call tests spacing against the first drop, if max permits.
    const deployedAgain=deployVehicle();
    const secondDrop=deployedAgain?measure(state.vehicles.at(-1)):null;
    const live=state.vehicles.filter(v=>v.armor>0);
    let closePair=null;
    for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){
     const a=live[i],b=live[j],d=Math.hypot(a.x-b.x,a.y-b.y);
     // Spawned and occupied vehicles share actors; all distinct vehicles
     // still need physical separation even when non-solid at rest.
     if(d<50&&(!closePair||d<closePair.d))closePair={a:a.id,b:b.id,d};
    }
    // Probe a destroyed neutral slot against live actors and all other vehicles.
    const victim=starting.find(v=>!bays.some(b=>b.vehicleId===v.id));
    let replacement=null;
    if(victim){
     victim.armor=0;
     const others=state.vehicles.filter(v=>v.id!==victim.id&&v.armor>0);
     const site=replacementVehicleSite(victim,others,state.tanks);
     if(site){
      const probe={...victim,x:site[0],y:site[1]};
      replacement={...measure(probe),nearestVehicle:Math.min(...others.map(v=>Math.hypot(v.x-probe.x,v.y-probe.y)))};
     }
    }
    // Independently enumerate the same bounded local search domain, then
    // verify recovery never rejects a valid alternate after the preferred slot fails.
    const garageRecovery=bays.map(b=>{
     const v=state.vehicles[b.vehicleId],others=state.vehicles.filter(o=>o.id!==v.id&&o.armor>0);
     const {x,y}=b.parking,offsets=[[0,0],[-44,0],[0,-44],[0,44],[44,0],[-44,-44],[-44,44],[44,-44],[44,44],[-88,0],[0,88],[0,-88],[88,0]];
     const candidates=offsets.map(([dx,dy])=>[x+dx,y+dy]);
     for(let row=0;row<mazeGrid.rows;row++)for(let col=0;col<mazeGrid.cols;col++)candidates.push([(col+.5)*mazeGrid.cell,(row+.5)*mazeGrid.cell]);
     const baseValid=([px,py])=>Math.hypot(px-b.x,py-b.y)<=220&&!blocked(px,py,24)&&others.every(o=>Math.hypot(px-o.x,py-o.y)>=58);
     const available=candidates.filter(baseValid);
     // Synthetic occupancy probes; do not mutate actual actors or match state.
     const probes=[state.tanks,[{x,y}],available.map(([x,y])=>({x,y})),[]];
     return probes.map((actors,i)=>{
      const eligible=available.filter(([px,py])=>actors.every(t=>Math.hypot(t.x-px,t.y-py)>=180));
      const site=replacementVehicleSite(v,others,actors);
      const valid=!!site&&baseValid(site)&&actors.every(t=>Math.hypot(t.x-site[0],t.y-site[1])>=180);
      const oldSite=vehicleSite(x,y,others,actors);
      const oldAccepted=!!oldSite&&baseValid(oldSite)&&actors.every(t=>Math.hypot(t.x-oldSite[0],t.y-oldSite[1])>=180);
      return {probe:i,eligible:eligible.length,found:!!site,valid,oldAccepted};
     });
    }).flat();
    const limit=vehicleLimit(mapSize,state.tanks.length,false);
    if(vehicleLimit('small',6,false)!==9||vehicleLimit('large',6,true)!==10)throw Error('full roster/LAN cap mismatch');
    const lanLimit=vehicleLimit(mapSize,state.tanks.length,true);
    for(let k=0;k<limit+2;k++)deployVehicle();
    const saturatedCount=state.vehicles.length;
    const atCap=saturatedCount===limit;
    const capBlocks=atCap?!deployVehicle():null;
    // Destroyed slots reserve capacity even when active count falls below cap.
    const destroyedSlotBlocks=atCap?!deployVehicle():null;
    result={seed,mapSize,kind,replacement,garageRecovery,limit,lanLimit,saturatedCount,atCap,capBlocks,destroyedSlotBlocks,hasBays:!!state.forwardBays,
     garages,neutral,drop,secondDrop,deployed,deployedAgain,
     initialVehicleCount:before,finalVehicleCount:state.vehicles.length,closePair};
   }finally{state=original;mode=wasMode;setArena(0,original.mazeSeed,original.config.mapSize);}
   return result;
  }
 };
}
const game=source.replace(ending,'\n('+install.toString()+')();\n})();');
const allowed=new Set(['menu-pages.js','index.html','style.css','game.js','forward-bays.js','ctf-rules.js',
 'ctf-ai.js','scored-match.js','dossier.js','save-backup.js','daily-sector.js','music-runtime.js','lan-room.js','lan-series.js']);
const server=http.createServer((req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
 if(!allowed.has(name)){res.writeHead(404);res.end();return;}
 res.writeHead(200,{'Content-Type':name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html'});
 res.end(name==='game.js'?game:fs.readFileSync(path.join(root,name)));
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const browser=await chromium.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[],failures=[],cases=[],stats={cases:0,teamCases:0,ffaCases:0,
 teamGarageCount:0,neutralMechCount:0,drops:0,secondDrops:0,ffaDrops:0,
 neutralGapHistogram:{},dropGapHistogram:{},secondGapHistogram:{},
 worstNeutralGap:0,worstDropGap:0,worstSecondGap:0,
 neutralWithinTwo:0,dropsWithinTwo:0,neutralTooClose:0,dropTooClose:0,
 vehicleOverlapCount:0,replacementCount:0,replacementDeferred:0,garageProbes:0,garageRecovered:0,garageDeferred:0,garageFalseDeferralsFixed:0};
const bump=(key,n)=>{const bucket=String(n);stats[key][bucket]=(stats[key][bucket]||0)+1;};
try{
 const page=await browser.newPage({viewport:{width:740,height:360}});
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'load'});
 await page.locator('button[data-action="modes"]').click();

 await page.locator('button[data-mode-id="ctf"]').click();
 await page.locator('.mode-deploy').click();
 await page.waitForFunction(()=>!!window.__vehicleRouteQA&&!!window.SectorForwardBays);
 const modes=['teams','coop','scored_tdm','ctf','ffa'];
 for(const kind of modes)for(const mapSize of ['small','standard','large'])for(let seed=1;seed<=30;seed++){
  const x=await page.evaluate(v=>window.__vehicleRouteQA.sample(v.seed,v.mapSize,v.kind),{seed,mapSize,kind});
  stats.cases++;cases.push(x);
  for(const p of x.garageRecovery){
   stats.garageProbes++;
   if(p.found)stats.garageRecovered++;else stats.garageDeferred++;
   if(p.found&&!p.oldAccepted)stats.garageFalseDeferralsFixed++;
   if(p.found!==!!p.eligible||(p.found&&!p.valid))failures.push({seed,mapSize,kind,problem:'garage replacement candidate search',p});
  }
  if(x.closePair){stats.vehicleOverlapCount++;failures.push({seed,mapSize,kind,problem:'overlap',pair:x.closePair});}
  const isTeam=kind!=='ffa';
  const expectedLimit={small:8,standard:10,large:12}[mapSize];
  if(x.limit!==expectedLimit||x.lanLimit!==Math.min(expectedLimit,10)||x.saturatedCount>x.limit||(x.atCap&&(!x.capBlocks||!x.destroyedSlotBlocks)))failures.push({seed,mapSize,kind,problem:'vehicle slot limit',limit:x.limit,count:x.saturatedCount});
  if(x.replacement){
   stats.replacementCount++;
   const p=x.replacement;
   if(p.wall||p.nearestVehicle<150||p.nearestActor<180||
      (isTeam&&(p.gap>2||p.distances.some(d=>d<3))))
    failures.push({seed,mapSize,kind,problem:'unsafe destroyed vehicle replacement',p});
  }else stats.replacementDeferred++;
  if(!isTeam){stats.ffaCases++;
   if(x.hasBays||x.garages.length||x.neutral.length!==3)failures.push({seed,mapSize,kind,problem:'FFA leaked team vehicle rules'});
   if(x.drop)stats.ffaDrops++;
   continue;
  }
  stats.teamCases++;stats.teamGarageCount+=x.garages.length;
  if(!x.hasBays||x.garages.length!==2||x.garages.some(g=>g.occupant!==-1||g.type!=='tank'||g.wall||g.distances[g.id]===-1))
   failures.push({seed,mapSize,kind,problem:'team garages',garages:x.garages});
  if(x.neutral.length!==1||x.neutral[0].type!=='mech'||x.neutral[0].wall)
   failures.push({seed,mapSize,kind,problem:'neutral reserve',neutral:x.neutral});
  const neutral=x.neutral[0];
  if(neutral){bump('neutralGapHistogram',neutral.gap);stats.worstNeutralGap=Math.max(stats.worstNeutralGap,neutral.gap);
   stats.neutralWithinTwo+=(neutral.gap<=2);
   stats.neutralTooClose+=(neutral.distances.some(v=>v<3));
  }
  for(const [v,key,max,near] of [[x.drop,'dropGapHistogram','worstDropGap','dropTooClose'],
   [x.secondDrop,'secondGapHistogram','worstSecondGap','dropTooClose']]){
   if(!v)continue;
   bump(key,v.gap);stats[max]=Math.max(stats[max],v.gap);
   if(v.distances.some(d=>d<3))stats[near]++;
   if(key==='dropGapHistogram'){stats.drops++;stats.dropsWithinTwo+=(v.gap<=2);}
   else stats.secondDrops++;
  }
 }
 fs.mkdirSync('qa-results',{recursive:true});
 fs.writeFileSync('qa-results/team-vehicle-route-audit.json',JSON.stringify({stats,failures,cases},null,2));
 console.log('TEAM_VEHICLE_ROUTE_AUDIT '+JSON.stringify(stats));
 if(failures.length)console.log('TEAM_VEHICLE_GEOMETRY_FAILURES '+JSON.stringify(failures.slice(0,12)));
 assert.deepEqual(errors,[],'no browser exceptions');
 assert.deepEqual(failures.slice(0,12),[],'no vehicle overlaps or missing team reserve');
 assert.equal(stats.cases,450,'30 seeds * 3 map sizes * 5 match types');
 assert.equal(stats.garageProbes,2880,'four occupancy probes per garage across 360 team setups');
 assert.ok(stats.garageFalseDeferralsFixed>0,'exercise real alternate-site improvement');
 assert.ok(stats.garageDeferred>0&&stats.garageRecovered>0,'both recovery and deferral exercised');
 if(process.env.VEHICLE_BALANCE_ENFORCE==='1'){
  assert.equal(stats.worstNeutralGap<=2,true,'neutral mech remains within two corridor steps of equal-access');
  assert.equal(stats.neutralTooClose,0,'neutral reserve never placed within 3 corridor steps of a base');
  assert.equal(stats.worstDropGap<=2,true,'periodic first vehicle drop neutral and fair');
  assert.equal(stats.worstSecondGap<=2,true,'periodic second vehicle drop remains fair');
  assert.equal(stats.dropTooClose,0,'new drops avoid base approach lanes');
  assert.ok(stats.drops>=45,'new vehicle drops available for at least half the seeded team setups');
 }
 console.log('TEAM_VEHICLE_ROUTE_AUDIT_PASS '+(process.env.VEHICLE_BALANCE_ENFORCE?'enforced':'baseline telemetry'));
}finally{await browser.close();await new Promise(done=>server.close(done));}
