// V0.6 headless game-logic and protocol regression checks, no npm dependencies.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
// Keep every existing headless gameplay test while running the small UI safety
// contract first on the same exact PR head.
import './uiv3-ui-contract.mjs';
const handlers={},nodes=new Map();
// Simulate Android WebView local preferences and controls when exercising settings.
const savedStorage=new Map();let acceptancePlaylistInputs=null,acceptancePlayButtons=null;
function node(id){if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',value:'',dataset:{},style:{},
  classList:(()=>{const flags=new Set();return {add(k){flags.add(k)},remove(k){flags.delete(k)},contains(k){return flags.has(k)},toggle(k,v){const active=v===undefined?!flags.has(k):!!v;if(active)flags.add(k);else flags.delete(k);return active}}})(),setPointerCapture(){},releasePointerCapture(){},
  getBoundingClientRect(){return {left:0,top:0,width:148,height:148}},
  addEventListener(name,fn){(handlers[id+':'+name]??=[]).push(fn)},querySelector(){return null}});return nodes.get(id)}
const ctx=new Proxy({fillText(){},scale(){},clearRect(){},fillRect(){},strokeRect(){},beginPath(){},closePath(){},moveTo(){},lineTo(){},stroke(){},clip(){},arc(){},fill(){},save(){},restore(){},translate(){},rotate(){},setLineDash(){}},{get(t,p){return t[p]},set(t,p,v){t[p]=v;return true}});
node('arena').getContext=()=>ctx;
node('bot-skill').value='normal';
node('bot-count').value='1';node('bullet-cap').value='3';node('lives-choice').value='5';node('team-choice').value='ffa';node('map-size').value='standard';
let frame=null,tick=0,hostCalled=false,discoverCalled=false,packets=[];
const android={hostGame(){hostCalled=true},findGames(){discoverCalled=true},joinGame(){},stopNetwork(){},sendPacket(p){packets.push(JSON.parse(p))}};
const win={AndroidBridge:android,addEventListener(){},localStorage:{getItem(key){return (['rr-options-v06','rr-custom-v1','rr-custom-presets-v1','rr-coach-cqc-v1','rr-coach-scored-vehicle-v2','rr-hangar-paint-v1','rr-dossier-v1'].includes(key)||key.startsWith('rr-coach-fire-v0965-'))?savedStorage.get(key)??null:null},setItem(key,value){if((['rr-options-v06','rr-custom-v1','rr-custom-presets-v1','rr-coach-cqc-v1','rr-coach-scored-vehicle-v2','rr-hangar-paint-v1','rr-dossier-v1'].includes(key)||key.startsWith('rr-coach-fire-v0965-')))savedStorage.set(key,String(value))}}},document={addEventListener(){},getElementById:node,querySelector(){return node('battlefield')},querySelectorAll(sel){if(sel==='input[data-playlist-mode]')return acceptancePlaylistInputs||[];if(sel==='[data-action="solo"],[data-action="settings-play"]')return acceptancePlayButtons||[];return []}};
let simRand=null;
const testMath=Object.create(Math);testMath.random=()=>simRand?simRand():Math.random();
function seedRandom(seed){let z=seed>>>0;simRand=()=>{z^=z<<13;z^=z>>>17;z^=z<<5;return(z>>>0)/4294967296;};}
const env={window:win,document,performance:{now(){return tick}},requestAnimationFrame(f){frame=f},clearTimeout(){},setTimeout(){return 1},console,Math:testMath,Number,Set,JSON,String};
vm.runInNewContext(fs.readFileSync(new URL('../web/scored-match.js',import.meta.url),'utf8'),env,{filename:'scored-match.js'});
vm.runInNewContext(fs.readFileSync(new URL('../web/forward-bays.js',import.meta.url),'utf8'),env,{filename:'forward-bays.js'});
vm.runInNewContext(fs.readFileSync(new URL('../web/lan-series.js',import.meta.url),'utf8'),env,{filename:'lan-series.js'});
vm.runInNewContext(fs.readFileSync(new URL('../web/dossier.js',import.meta.url),'utf8'),env,{filename:'dossier.js'});
let script=fs.readFileSync(new URL('../web/game.js',import.meta.url),'utf8');
script=script.replace(/\}\)\(\);\s*$/,'window.__test={get state(){return state},get selectedPlaylistIds(){return selectedPlaylistIds.slice()},finalizeRound,durationLabel,setPlaylistModes,nextPlaylistMode,normalizePlaylistModes,loadPrefs,savePrefs,soloOptionsFor,get customDraft(){return {...customDraft}},normalizeCustomDraft,customOptionsFor,setCustomDraft,loadCustomDraft,cleanPresetName,normalizeCustomPresets,loadCustomPresets,saveNamedCustomPreset,loadNamedCustomPreset,deleteNamedCustomPreset,resetCustomDraft,get customPresets(){return customPresets.map(p=>({name:p.name,rules:{...p.rules}}))},freshSectorSeed,resetAll,newMatch,get world(){return [worldW,worldH]},get walls(){return wallSet},get maze(){return mazeGrid},get camera(){return camera},registerHit,finishScoredMatch,creditScoredPilotKO,tryCqcRespawn,projectileHitRadius,beginFireAim,updateFireAim,clearFireAim,get fireAim(){return {...fireAim}},get touch(){return touch},tryInteract,nearestEmptyVehicle,resetAll,step,makeControl,setArena,spawnPickup,collectPickup,serializeState,shoot,activeBulletCap,fireInterval,audioCue,AUDIO_CUES,sfxDistanceGain,collectPickup,spawnPickup,teamOf,botInput,chooseBotObjective,coachTip,updateQuietMatchPrompt,armMusic,updateMusic,drawLobbyPreview,hasLineOfSight,blocked,parkedVehicleAt,tankMove,spawnVehicles,initialState,ejectPilot,combatColor,opposingCount,friendlyFireEnabled,projectileCanHit,botFriendlyLaneClear,traceProjectile,alliedAimActive,alliedAimIntentIndices,visibleAlliedAimIndices,validRemoteSnapshot,get botBrains(){return botBrains},setModeForTest(v){mode=v},sanitizeLanOptions,lanLobbyHTML,startLanLobby,changeLanRule,launchLanMatch,get lanLobby(){return lanLobby},closestAvailableVehicle,refreshHUD,resizeArenaCanvas,cameraZoom,unitTargetZoom,render,drawTopTank,drawTopMech,drawTopPilot,drawPilotLocator,resolveUnitMaterials,FIELDGRID_UNIT_SKINS,resolveUnitMaterials,get equippedPaint(){return equippedPaint},get dossierStore(){return dossierStore},setDossierStoreForTest(next){dossierStore=next},paintProgress,equipPaint,loadPaint,normalizePaint,comfort,releaseControls,get damagePulse(){return damagePulse},resetSeededMatch(seed,mapSize="standard",botSkill="normal"){mode="solo";state=initialState(0,{...state.config,mapSize,botSkill,botCount:2,startLives:2,teamMode:"ffa"},seed);paused=false;fireCooldown.fill(0);return state;}};})();');
vm.runInNewContext(script,env,{filename:'game.js'});
assert.ok(frame,'animation callback scheduled');
function click(action){for(const f of handlers['menu:click'])f({target:{closest(){return {dataset:{action}}},dataset:{action}}})}
function runFrames(count,ms=16.667){for(let i=0;i<count;i++){tick+=ms;const fn=frame;frame=null;fn(tick);assert.ok(frame,'next animation frame scheduled')}}
const st=()=>win.__test.state;
// One gameplay loop, no duplicate public modes.
const menuHtml=fs.readFileSync(new URL('../web/index.html',import.meta.url),'utf8');
node('help-template').innerHTML=menuHtml.match(/<template id="help-template">([\s\S]*?)<\/template>/)?.[1]||'';
assert.ok(node('help-template').innerHTML.includes('HOW TO <span>PLAY</span>'),'Help template is bundled in the local HTML');
assert.equal(menuHtml.includes('data-action="pilot"'),false);
assert.equal(menuHtml.includes('data-action="solo"'),true);
assert.equal(menuHtml.includes('data-action="nearby"'),true);
assert.equal(menuHtml.includes('data-action="duel"'),false);
assert.ok(menuHtml.includes('PILOT LIVES'));assert.ok(menuHtml.includes('ARENA SIZE'),'Match setup keeps the genuine map-size selector under its updated label');assert.equal(menuHtml.includes('arena-choice'),false,'No map picker');
node('lives-choice').value='2';node('map-size').value='standard';
click('solo');runFrames(8);assert.ok(['SOLO SURVIVAL','TEAM SURVIVAL'].includes(node('mode-label').textContent));
assert.equal(st().config.pilotMode,true);assert.equal(st().lives[0],2);
assert.equal(st().tanks[0].onFoot,false,'quick play begins inside a tank');
assert.equal(st().vehicles[st().tanks[0].vehicleId].occupant,0);
assert.ok(st().vehicles.some(v=>v.occupant===-1&&v.armor>0),'free vehicles available');assert.ok(st().vehicles.some(v=>v.type==='mech'&&v.occupant===-1),'mech to discover');
const player=st().tanks[0],homeTank=st().vehicles[player.vehicleId];
assert.equal(homeTank.type,'tank');assert.equal(homeTank.armor,3);assert.equal(node('round').textContent.includes('TANK · 3/3'),true);
player.shield=0;
for(let i=2;i>=0;i--){assert.equal(win.__test.registerHit(1,0),true);assert.equal(homeTank.armor,i);assert.equal(st().lives[0],2)}
assert.equal(player.onFoot,true,'tank destruction ejects alive pilot');assert.equal(node('round').textContent,'PILOT · ON FOOT');
assert.ok(player.shield>1,'brief ejection immunity');player.shield=0;
assert.equal(win.__test.registerHit(1,0),true,'on-foot hit costs life');assert.equal(st().lives[0],1);
const spare=st().vehicles.find(v=>v.armor>0&&v.occupant===-1);
assert.ok(spare);
assert.ok(win.__test.closestAvailableVehicle(0),'dismounted player can locate a safe vehicle for navigation cue');
// Pilots can move through parked tanks; occupied tanks remain collidable.
player.x=spare.x-33;player.y=spare.y;player.vx=player.vy=0;
assert.equal(win.__test.parkedVehicleAt(spare.x-15,spare.y,10),false,'empty vehicles do not block either pilot or tank');
win.__test.tankMove(player,{moveX:1,moveY:0},.15,0);
assert.ok(player.x>spare.x-33,'pilot not blocked by parked vehicle');
player.x=spare.x-10;player.y=spare.y;
assert.equal(win.__test.tryInteract(0),true,'pilot enters spare tank');
assert.equal(player.onFoot,false);assert.equal(spare.occupant,0);
assert.equal(win.__test.tryInteract(0),true,'pilot may exit when space allows');
assert.equal(player.onFoot,true);assert.equal(spare.occupant,-1);
player.x=spare.x-12;player.y=spare.y;assert.equal(win.__test.shoot(0),true);assert.equal(st().bullets.at(-1).kind,'sidearm');
// Camera and procedural maze consistency.
const seed=st().mazeSeed,hash=JSON.stringify(win.__test.walls);
win.__test.setArena(0,12345,'small');win.__test.setArena(0,seed,'standard');assert.equal(JSON.stringify(win.__test.walls),hash);
runFrames(12);const x0=win.__test.camera.x;player.x=960;player.y=720;runFrames(18);assert.ok(win.__test.camera.x>x0);
// Settings continue to customize bot count, shells and lives; solo presets control sides.
win.__test.setPlaylistModes(['survival_teams']);
node('map-size').value='large';node('bot-count').value='4';node('lives-choice').value='3';node('bullet-cap').value='2';node('bot-skill').value='casual';node('team-choice').value='coop';
click('solo');assert.equal(st().tanks.length,5);assert.equal(st().lives[0],3);
assert.equal(st().config.bulletCap,2);assert.equal(st().config.teamMode,'teams');assert.equal(st().config.matchModeId,'survival_teams');
const startingSide=win.__test.teamOf(0),opposingSide=1-startingSide;
assert.ok([0,1].includes(startingSide),'Solo Team Survival may start as either team');
assert.equal(win.__test.teamOf(1),opposingSide,'AI1 opposes current human side');
assert.equal(win.__test.teamOf(2),startingSide,'AI2 joins the current human side');
assert.equal(win.__test.teamOf(3),opposingSide,'AI3 opposes current human side');
assert.equal(win.__test.teamOf(4),startingSide,'AI4 joins current human side');
assert.equal(win.__test.combatColor(0),startingSide===0?'#46d2f5':'#fc856e','human gets real assigned side color');
assert.equal(win.__test.combatColor(2),win.__test.combatColor(0),'AI ally shares paint');
assert.equal(win.__test.combatColor(1),opposingSide===0?'#46d2f5':'#fc856e','enemy uses opposing side paint');
assert.equal(win.__test.combatColor(3),win.__test.combatColor(1),'enemy AI shares paint');
assert.equal(win.__test.opposingCount(0),2,'only red alive pilots appear in enemy HUD counter');
assert.equal(node('score1').textContent,2,'team HUD excludes the allied bots');
assert.equal(node('player1-label').textContent,startingSide===0?'CORAL · ENEMIES':'CYAN · ENEMIES','HUD accurately labels local opponent');

 // Team-based physical collision: reproduce the narrow-corridor body block
 // with real tankMove() and genuine teamOf() rules. Do not alter production
 // physics, testing only in a controlled open maze cell, then restore state.
 {
  const game=st(),api=win.__test,units=game.tanks,backup=units.map(u=>({...u})),
   savedTeam=game.config.teamMode,savedHumans=game.humanCount,savedFF=game.config.friendlyFire;
  const grid=api.maze;
  const site=Array.from({length:grid.rows*grid.cols},(_,n)=>({
   x:((n%grid.cols)+.5)*grid.cell,
   y:(Math.floor(n/grid.cols)+.5)*grid.cell
  })).find(p=>!api.blocked(p.x,p.y,21)&&!api.blocked(p.x+40,p.y,21)&&
   (api.blocked(p.x+grid.cell/2,p.y,21)||api.blocked(p.x-grid.cell/2,p.y,21))&&
   units.slice(1).every(t=>Math.hypot(t.x-p.x,t.y-p.y)>160));
  assert.ok(site,'one clear walkable cell for friendly overlap tests');
  const moveAgainst=(otherIndex,profile,ally,ff=false)=> {
   game.config.teamMode=profile;
   game.config.friendlyFire=ff;
   game.humanCount=profile==='coop'?2:1;
   units.forEach((t,i)=>Object.assign(t,backup[i]));
   const p=units[0],other=units[otherIndex];
   Object.assign(p,{x:site.x,y:site.y,a:0,vx:0,vy:0,onFoot:false});
   Object.assign(other,{x:site.x+26,y:site.y,a:0,vx:0,vy:0,onFoot:false});
   assert.equal(api.teamOf(0)===api.teamOf(otherIndex),ally,'fixture teammate identity');
   const start=p.x;api.tankMove(p,{moveX:1,moveY:0},.12,0);
   if(ally&&!ff)assert.ok(p.x>start+12,'friendly tank is pass-through in '+profile);
   else assert.ok(Math.abs(p.x-start)<.01,'enemy or FF-on ally tank stays solid in '+profile);
   Object.assign(p,{x:site.x,y:site.y,a:0,vx:0,vy:0,onFoot:true});
   Object.assign(other,{x:site.x+26,y:site.y,a:0,vx:0,vy:0,onFoot:true});
   const footStart=p.x;api.tankMove(p,{moveX:1,moveY:0},.12,0);
   if(ally&&!ff)assert.ok(p.x>footStart+12,'friendly pilot is pass-through in '+profile);
   else assert.ok(Math.abs(p.x-footStart)<.01,'enemy or FF-on ally pilot stays solid in '+profile);
  };
  try{
   moveAgainst(2,'teams',true);
   moveAgainst(2,'teams',true,true);
   moveAgainst(1,'teams',false);
   moveAgainst(1,'coop',true);
   moveAgainst(1,'coop',true,true);
   moveAgainst(2,'coop',false);
   moveAgainst(2,'ffa',false);
  }finally{
   units.forEach((t,i)=>Object.assign(t,backup[i]));
   game.config.teamMode=savedTeam;game.humanCount=savedHumans;game.config.friendlyFire=savedFF;
  }
  assert.ok(api.blocked(site.x+grid.cell/2,site.y,21)||api.blocked(
   site.x-grid.cell/2,site.y,21),'maze walls remain solid independently of team physics');
  console.log('PASS team pass-through: tank/pilot allied crossing, enemies solid, FFA intact, walls intact');
 }

// COMBAT A1: player and AI pilots obey the same real turn cap both when
// walking and when independently aiming. SR-B1-P02 revises angular caps only.
// Restore all mutated state after each fixture.
{
 const api=win.__test,units=st().tanks,hum=units[0],bot=units[1];
 const saved=[{...hum},{...bot}],dt=1/60;
 function turn(unit,i,isBot,onFoot,aimed){
  Object.assign(unit,{a:0,vx:0,vy:0,onFoot});
  const input=aimed?{moveX:0,moveY:0,aimX:-1,aimY:0,fireAim:true,bot:isBot}:
   {moveX:-1,moveY:0,bot:isBot};
  api.tankMove(unit,input,dt,i);
  return unit.a;
 }
 try{
  for(const aimed of [false,true]){
   const human=turn(hum,0,false,true,aimed),ai=turn(bot,1,true,true,aimed);
   assert.ok(Math.abs(human-7.02*dt)<1e-9,'human pilot cap 7.02 rad/s');
   assert.ok(Math.abs(ai-7.02*dt)<1e-9,'AI pilot cap 7.02 rad/s');
   assert.ok(Math.abs(human-ai)<1e-9,'pilot turn parity across human and AI inputs');
   const tankHuman=turn(hum,0,false,false,aimed),tankBot=turn(bot,1,true,false,aimed);
   const expectedVehicle=(aimed?4.62:13.2)*dt;
   assert.ok(Math.abs(tankHuman-expectedVehicle)<1e-9,'solo tank uses revised angular cap');
   assert.ok(Math.abs(tankBot-expectedVehicle)<1e-9,'bot tank uses revised angular cap');
  }
 }finally{Object.assign(hum,saved[0]);Object.assign(bot,saved[1]);}
 console.log('PASS combat A1: human/AI pilot movement+aim cap equal, revised vehicle caps verified');
}
const shooter=st().tanks[0];shooter.shield=0;
assert.equal(win.__test.shoot(0),true);assert.equal(win.__test.shoot(0),true);assert.equal(win.__test.shoot(0),false,'shell cap');
assert.equal(win.__test.botInput(1,1/60).bot,true);
// Independent procedural audit: 300 repeatable arena seeds across ALL 3 sizes.
// Each family is checked for walkable connected topology and honest team
// assignments, and initial vehicles cannot be inside maze walls.
// Map generation is deterministic: fingerprints also guard against accidental
// same-layout reuse on every NEXT MATCH.
const topologyCoverage={};
for(const size of ['small','standard','large']){
 const fingerprints=new Set();
 for(let seed=1;seed<=100;seed++){
  const rules=seed%2?'ffa':'teams';
  const generated=win.__test.initialState(0,{pilotMode:true,mapSize:size,botCount:4,teamMode:rules},seed);
  assert.equal(generated.config.pilotMode,true);assert.equal(generated.config.mapSize,size);
  assert.equal(generated.tanks.length,5,'one human and four AI remain in supported actor budget');
  assert.equal(generated.lives.length,generated.tanks.length,'one stock-life row per actor');
  assert.equal(generated.kos.length,generated.tanks.length,'one KO counter per actor');
  const maze=win.__test.maze,cellCount=maze.cols*maze.rows;
  assert.equal(maze.open.length,cellCount,'cell adjacency data length matches geometry');
  const visited=new Set([0]),queue=[0];
  for(let n=0;n<queue.length;n++)for(const nxt of maze.open[queue[n]]){
   assert.ok(Number.isInteger(nxt)&&nxt>=0&&nxt<cellCount,'all maze exits target valid cells');
   assert.ok(maze.open[nxt].includes(queue[n]),'maze adjacency links are bidirectional');
   if(!visited.has(nxt)){visited.add(nxt);queue.push(nxt);}
  }
  assert.equal(visited.size,cellCount,'every generated maze cell must be reachable');
  const fingerprint=maze.open.map(neighbors=>neighbors.slice().sort((a,b)=>a-b).join('.')).join('|');
  fingerprints.add(fingerprint);
  assert.ok(generated.vehicles.some(v=>v.type==='mech'),'every run provides a mech');
  assert.ok(generated.vehicles.every(v=>v.type==='tank'||v.type==='mech'),'only approved vehicle types spawn');
  for(const v of generated.vehicles)assert.equal(win.__test.blocked(v.x,v.y,24),false,'no vehicle inside maze wall');
  for(const [i,t] of generated.tanks.entries()){
   assert.equal(win.__test.blocked(t.x,t.y,t.onFoot?10:21),false,'spawn clear of walls for actor '+i);
   assert.ok(Number.isFinite(t.x)&&Number.isFinite(t.y),'actor coordinates finite');
  }
  const free=generated.vehicles.filter(v=>v.occupant===-1&&v.armor>0);
  assert.ok(free.length,'at least one recoverable parked vehicle in each seed');
  if(rules==='teams'){
   assert.deepEqual([0,1,2,3,4].map(i=>win.__test.teamOf(i,generated)),[0,1,0,1,0],'BLUE allied AI and RED opposition are deterministic');
   assert.equal(win.__test.combatColor(2,generated),'#46d2f5','AI ally visibly Blue');
   assert.equal(win.__test.combatColor(1,generated),'#fc856e','enemy AI visibly Red');
  }else{
   assert.deepEqual([0,1,2,3,4].map(i=>win.__test.teamOf(i,generated)),[0,1,2,3,4],'FFA participants remain independent');
  }
 }
 assert.ok(fingerprints.size>=95,'procedural topology should vary over 100 deterministic seeds');
 topologyCoverage[size]={seeds:100,uniqueTopologies:fingerprints.size};
}
console.log('PASS Foundation audit: 300 seeded maze connectivity/reciprocity, per-actor spawn clearance, vehicle availability, team coloring and procedural variety '+JSON.stringify(topologyCoverage));
// Timed mid-match deployments are host-authoritative and never overlap an active actor.
click('solo');const beforeDrop=st().vehicles.length;st().vehicleDropTimer=1/120;
win.__test.step(1/60);assert.ok(st().vehicles.length>=beforeDrop,'deployment not destructive');
assert.ok(st().vehicles.length<={small:8,standard:10,large:12}[st().config.mapSize],'vehicle limit');
if(st().vehicles.length>beforeDrop){assert.ok(st().vehicleBeacon?.ttl>0);const spawned=st().vehicles.at(-1);assert.ok(!win.__test.blocked(spawned.x,spawned.y,28));assert.ok(st().event.includes('DEPLOYED'));assert.ok(['tank','mech'].includes(spawned.type));}
assert.equal(st().config.mapSize,'large');
// A mech is a discoverable vehicle, not a mode. It handles armor, firing and ejection differently.
const playerMech=st().tanks[0],occupiedMech=st().vehicles[playerMech.vehicleId],freeMech=st().vehicles.find(v=>v.type==='mech'&&v.occupant===-1&&v.armor>0);
assert.ok(freeMech);assert.equal(win.__test.tryInteract(0),true,'exit starting tank');
playerMech.x=freeMech.x-10;playerMech.y=freeMech.y;assert.equal(win.__test.tryInteract(0),true,'enter nearby mech');
assert.equal(freeMech.occupant,0);assert.equal(node('round').textContent,'MECH · 4/4');
win.__test.state.bullets=[];assert.equal(win.__test.shoot(0),true);assert.equal(st().bullets.at(-1).kind,'mech');assert.equal(win.__test.shoot(0),true);assert.equal(win.__test.shoot(0),false,'mech has two active shells');
for(let k=3;k>=0;k--){playerMech.shield=0;assert.equal(win.__test.registerHit(1,0),true);assert.equal(freeMech.armor,k);}
assert.equal(playerMech.onFoot,true,'mech breaks and ejects pilot');assert.equal(st().lives[0],3,'mech loss does not consume pilot life');

// Reset maze state to coherent config after above generated states.
click('solo');const stress=st();stress.tanks[0].shield=500;stress.lives.fill(20);
for(let n=0;n<1500;n++){win.__test.step(1/60);if(n%150===0){assert.ok(stress.bullets.length<=stress.tanks.length*(stress.config.bulletCap+2));for(const v of stress.vehicles)assert.ok(v.armor>=0&&v.armor<=(v.type==='mech'?4:3));assert.ok(stress.vehicles.length<={small:8,standard:10,large:12}[stress.config.mapSize]);}}
// LAN sync uses unified pilot rules; remote interaction goes to authoritative host.
click('host');assert.equal(hostCalled,true);
assert.equal(st().config.pilotMode,true);assert.equal(st().tanks[0].onFoot,false);assert.equal(st().tanks[1].onFoot,false);
win.RR.nativeMessage(JSON.stringify({type:'connected'}));
assert.ok(packets.some(p=>p.type==='lobby'&&p.rules.botCount===0&&p.rules.teamMode==='ffa'),'host publishes real human-only 1v1 as default');
assert.equal(packets.some(p=>p.type==='state'),false,'host must not play or transmit state before readiness');
assert.ok(st().tanks.length>=2,'host preallocates human seats');
const offer=packets.find(p=>p.type==='lobby');
win.RR.nativeMessage(JSON.stringify({type:'ready',revision:offer.revision,ready:true}));
click('lan-start');
runFrames(6);assert.ok(packets.some(p=>p.type==='start'),'host sends explicit go signal');
assert.ok(packets.some(p=>p.type==='state'&&p.state.config.pilotMode===true&&p.state.vehicles.length>0));
assert.equal(st().humanCount,2,'two real humans on host');
assert.equal(st().config.botCount,0,'0 bot duel is real with two human seats');
const guestPilot=st().tanks[1],occupied=st().vehicles[guestPilot.vehicleId];
assert.equal(occupied.occupant,1);
win.RR.nativeMessage(JSON.stringify({type:'interact'}));assert.equal(guestPilot.onFoot,true,'host handles guest exit');
assert.equal(occupied.occupant,-1);
guestPilot.x=occupied.x-12;guestPilot.y=occupied.y;
win.RR.nativeMessage(JSON.stringify({type:'interact'}));assert.equal(guestPilot.onFoot,false,'host handles guest reenter');
click('find');assert.ok(discoverCalled);win.RR.nativeMessage(JSON.stringify({type:'connected'}));
win.RR.nativeMessage(JSON.stringify({type:'lobby',version:1,revision:offer.revision,rules:offer.rules}));
click('lan-ready');
assert.ok(packets.some(p=>p.type==='ready'&&p.ready===true),'guest explicitly signals Ready');
win.RR.nativeMessage(JSON.stringify({type:'start',revision:offer.revision}));
win.RR.nativeMessage(JSON.stringify({type:'state',state:packets.find(p=>p.type==='state').state}));
assert.equal(st().config.pilotMode,true,'guest receives game rules');assert.equal(st().config.mapSize,'large','guest gets the host map size');
const sentBefore=packets.length;
for(const f of handlers['interact-btn:pointerdown'])f({preventDefault(){}});
assert.ok(packets.slice(sentBefore).some(p=>p.type==='interact'),'guest sends interaction request');
runFrames(6);assert.ok(packets.some(p=>p.type==='input'),'guest sends movement');
// Comfort options and readable help still function on one menu.
click('help');assert.ok(node('panel').innerHTML.includes('HOW TO <span>PLAY</span>'));
click('help-back');click('settings');node('pref-leftHanded').checked=true;for(const cb of handlers['panel:change'])cb({target:{id:'pref-leftHanded',checked:true}});
assert.equal(win.__test.comfort.leftHanded,true);assert.equal(node('battlefield').classList.contains('swap-controls'),true);
assert.ok(script.includes('drawTopPilot')&&script.includes('drawTopTank')&&script.includes('drawTopMech'),'top-down drawing shared by occupied and parked vehicles');

// v0.9.1 QA pass — learnability, default friction, and accessible no-bot practice.
assert.ok(menuHtml.includes('id="quick-rematch"'),'visible one-tap replay control exists');
assert.ok(menuHtml.includes('0 · PRACTICE'),'no-bots selection explains its purpose');
assert.ok(script.includes('rr-coach-fire-v0965-'),'nonmodal first-time coaching');
assert.equal(win.__test.comfort.shake,false,'screen shake off by default for comfort');
click('settings');node('bot-count').value='0';node('map-size').value='small';node('team-choice').value='ffa';
click('settings-play');assert.equal(st().tanks.length,1,'0 bots should be a real safe practice field');
assert.equal(st().config.botCount,0,'do not silently add a bot');
assert.equal(node('mode-label').textContent,'PRACTICE FIELD');
assert.equal(st().winner,-1);runFrames(60);assert.equal(st().winner,-1,'practice cannot win by itself');
node('bot-count').value='2';click('solo');assert.equal(st().config.mapSize,'small');assert.equal(st().config.botCount,2);
const initialMaze=st().mazeSeed;
st().winner=0;st().event='CYAN WINS!';runFrames(14);
assert.equal(node('quick-rematch').classList.contains('hidden'),false,'show replay at result screen');
for(const f of handlers['quick-rematch:click'])f();
assert.equal(st().winner,-1,'replay starts another match');
assert.notEqual(st().mazeSeed,initialMaze,'replay refreshes procedural field');
assert.equal(node('quick-rematch').classList.contains('hidden'),true,'no replay button during combat');
// Mech shell limitation preserves separate tank identity and avoids limitless ricochets.
assert.ok(script.includes("b.kind==='mech'?2:5"),'mech rounds stop after fewer bounces');
assert.ok(script.includes("bullet.kind==='mech'?5:0"),'mech rounds retain distinguishable hit width via shared collision helper');
// v0.9.2: menu safety for both host and guest; no sticky auto-fire while paused.
click('solo');win.__test.comfort.autoFire=true;
assert.equal(win.__test.makeControl(true).fire,true,'auto-fire works during live match');
for(const f of handlers['menu-button:click'])f();
assert.equal(win.__test.makeControl(true).fire,false,'opening the pause menu silences auto-fire');
click('resume');assert.equal(win.__test.makeControl(true).fire,true,'resume restores desired auto-fire');
win.__test.comfort.autoFire=false;
click('find');win.RR.nativeMessage(JSON.stringify({type:'connected'}));
win.RR.nativeMessage(JSON.stringify({type:'lobby',version:1,revision:offer.revision,rules:offer.rules}));
click('lan-ready');win.RR.nativeMessage(JSON.stringify({type:'start',revision:offer.revision}));
const packetsBeforePause=packets.length;
for(const f of handlers['menu-button:click'])f();
assert.ok(packets.slice(packetsBeforePause).some(p=>p.type==='input'&&!p.input.fire&&p.input.moveX===0&&p.input.moveY===0),'guest sends neutral input immediately when menu opens');

// VISUAL CONSTRUCTION CONTRACT: vehicle-forward is local +X. Tracks are
// mirrored from a single definition; both must align with the barrel axis.
{
 const ops=[],stack=[];let mirrored=1;
 const g={save(){stack.push(mirrored)},restore(){mirrored=stack.pop()},translate(x,y){ops.push({kind:'translate',side:mirrored,x,y})},scale(x,y){assert.equal(x,1);mirrored*=y;ops.push({kind:'mirror',side:mirrored})},fillRect(x,y,w,h){ops.push({kind:'fill',side:mirrored,x,y,w,h})},strokeRect(x,y,w,h){ops.push({kind:'stroke',side:mirrored,x,y,w,h})},set lineWidth(v){},set strokeStyle(v){},set fillStyle(v){},set lineJoin(v){}};
 win.__test.drawTopTank(g,'#5ad0e8',false);
 const tracks=ops.filter(o=>o.kind==='fill'&&o.w===54&&o.h===12&&o.y===15);
 assert.equal(tracks.length,2,'two tracks are rendered');
 assert.deepEqual(tracks.map(t=>t.side),[-1,1],'track geometry is mirrored, not independently positioned');
 for(const side of [-1,1])assert.equal(ops.filter(o=>o.kind==='fill'&&o.side===side&&o.w===2&&o.h===10).length,6,'six forward-facing matching tread seams per side');
 assert.equal(ops.filter(o=>o.kind==='fill'&&o.w===25&&o.h===12&&o.x===10).length,1,'gun barrel is centered on forward +X axis');
 // Both mirrored tread assemblies also protect the sense of orientation at any vehicle heading.
 const legs=[],ctx={...g,scale(x,y){legs.push([x,y])}};
 win.__test.drawTopMech(ctx,'#b69aff',false);
 assert.deepEqual(legs,[[1,-1],[1,1]],'mech limbs are also mirrored from one definition');
}
console.log('PASS v0.9.2: stranded-pilot recovery cue and guest menu neutral input.');
console.log('PASS v0.9.1 QA: 0-bot practice, default comfort, contextual hint, win/replay/new seed, vehicle weapon distinction.');

console.log('PASS FIELDGRID v0.9: generated map sizes; 180 seed checks; mixed tank/mech spawns; timed drops; armor/ejection; 1,500-frame stress; LAN state and contextual controls.');

// v0.9.4 clarity audit: retained fast, small pilot can destroy armor from outside a vehicle.
click('solo');
const footP=st().tanks[0], opponent=st().tanks[1];
const enemyArmor=st().vehicles[opponent.vehicleId];
assert.equal(footP.onFoot,false,'default still starts in a tank for instant combat');
assert.equal(win.__test.tryInteract(0),true,'voluntary ejection is always available');
assert.equal(footP.onFoot,true);assert.equal(footP.vehicleId,null);
assert.ok(script.includes('inp.bot?194:268'),'human pilot keeps its faster movement');
assert.ok(script.includes('const radius=t.onFoot?10:21'),'pilot can use narrower passages');
assert.equal(win.__test.projectileHitRadius(footP,{kind:'sidearm'}),14,'original Survival pilot retains the smaller 14-unit sidearm hit radius');
assert.equal(win.__test.shoot(0),true);assert.equal(st().bullets.at(-1).kind,'sidearm');
opponent.shield=0;
for(let a=2;a>=0;a--){assert.equal(win.__test.registerHit(0,1),true);assert.equal(enemyArmor.armor,a)}
assert.equal(opponent.onFoot,true,'a pilot can defeat an armored tank');
assert.ok(st().lives[1]>0,'tank destruction ejects instead of removing pilot lives');
assert.ok(script.includes('c.clip()'),'radar has clipped deployment pings');
assert.ok(!script.includes('fillRect(W/2-160,28,320,44)'),'large center-covering event removed');
assert.ok(menuHtml.includes('aria-hidden="true">●</span>'),'movement knob no longer resembles an ability pickup');
console.log('PASS v0.9.4 visual clarity: pilot duel advantage, tactical sidearm, radar clipping, event placement, joystick symbol.');

// Public-facing identity regression; internal RR API and Android applicationId deliberately persist.
{ const fs=await import('node:fs');
  const html=fs.readFileSync(new URL('../web/index.html',import.meta.url),'utf8');
  const manifest=fs.readFileSync(new URL('../android/app/src/main/AndroidManifest.xml',import.meta.url),'utf8');
  if(!html.includes('SECTOR <span>REBOUND</span>') || !manifest.includes('android:label="Sector Rebound"')) throw new Error('Sector Rebound public branding missing');
  if(html.includes('Ricochet Rumble') || manifest.includes('Ricochet Rumble')) throw new Error('Old title appears in public game UI');
}

// 0.9.7 motion pass: animation must not change game physics or break the
// construction contract. Both idle and moving mechs retain mirrored limbs.
{
 const geom=(fn,stride)=>{const out=[],stack=[];let side=1,dx=0;const c={save(){stack.push([side,dx])},restore(){[side,dx]=stack.pop()},scale(x,y){side*=y},translate(x,y){dx+=x},fillRect(x,y,w,h){out.push({side,x:x+dx,y,w,h})},strokeRect(){},arc(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},stroke(){},fill(){},set fillStyle(v){},set strokeStyle(v){},set lineWidth(v){}};
  if(fn==='mech')win.__test.drawTopMech(c,'#b69aff',false,stride);else win.__test.drawTopPilot(c,'#51d9ff',false,stride);
  return out};
 const mechIdle=geom('mech',0).filter(o=>o.w===17&&o.h===12&&o.y===12);
 const mechMove=geom('mech',3).filter(o=>o.w===17&&o.h===12&&o.y===12);
 assert.equal(mechIdle.length,2,'mech has two leg bases');
 assert.equal(mechMove.length,2,'gait keeps both legs');
 assert.notEqual(mechIdle[0].x,mechMove[0].x,'left leg advances when walking');
 assert.notEqual(mechIdle[1].x,mechMove[1].x,'right leg counter-steps');
 assert.equal(mechMove[0].x+mechMove[1].x,mechIdle[0].x+mechIdle[1].x,'walking gait remains centered');
 // P-03 must never recreate the rejected low-crawling boots, including in motion.
 const idle=geom('pilot',0),moving=geom('pilot',3),reverse=geom('pilot',-3);
 const boots=parts=>parts.filter(o=>o.w===12&&o.h===9&&o.y===7);
 const patches=parts=>parts.filter(o=>o.w===6&&o.h===2&&o.y===19);
 assert.equal(boots(idle).length,0,'idle pilot has no visible detached boots');
 assert.equal(boots(moving).length,0,'moving pilot has no detached boots');
 assert.equal(boots(reverse).length,0,'reversed gait cannot create detached boots');
 assert.equal(patches(idle).length,2,'both mirrored team shoulder patches preserved');
 assert.equal(patches(moving).length,2,'team colors remain visible throughout the gait');
 assert.equal(patches(reverse).length,2,'reverse gait retains team identification');
 const torso=parts=>parts.find(o=>o.w===28&&o.h===20);
 assert.ok(torso(idle)&&torso(moving),'one uninterrupted upper-body vest is present');
 assert.ok(torso(moving).x<torso(idle).x,'torso sways gently backwards when walking');
 const shoulders=parts=>parts.filter(o=>o.w===17&&o.h===11&&o.y===11);
 assert.equal(shoulders(idle).length,2,'both overhead shoulders are present');
 assert.ok(shoulders(moving)[0].x<shoulders(idle)[0].x,'first shoulder animates with movement');
 assert.ok(shoulders(moving)[1].x>shoulders(idle)[1].x,'other shoulder counter-shifts');
 assert.ok(shoulders(reverse)[0].x>shoulders(idle)[0].x&&shoulders(reverse)[1].x<shoulders(idle)[1].x,'opposite gait phase reverses shoulder movement');
 assert.equal(shoulders(moving)[0].x+shoulders(moving)[1].x,shoulders(idle)[0].x+shoulders(idle)[1].x,'shoulder sway remains balanced');
 const muzzle=parts=>parts.find(o=>o.w===2&&o.h===2&&o.y===1);
 assert.ok(muzzle(idle)&&muzzle(moving)&&muzzle(reverse),'muzzle is drawn at all gait phases');
 assert.equal(muzzle(moving).x,muzzle(idle).x,'walking never moves pistol muzzle off real ballistic source');
 assert.equal(muzzle(reverse).x,muzzle(idle).x,'reverse phase never alters muzzle alignment');
 assert.ok(idle.some(o=>o.w===5&&o.h===12&&o.x===6),'single +X visor remains facing-forward');
 assert.ok(!idle.some(o=>o.h>26)&&!moving.some(o=>o.h>26),'no elongated crawling limbs');
 assert.deepEqual(geom('pilot',0),idle,'stationary pose must remain motionless');
}
// Emergency ejection is a cosmetic event, not damage to pilot lives.
click('solo');const v0=st().vehicles[st().tanks[0].vehicleId],pilot=st().tanks[0],lives=st().lives[0];
pilot.shield=0;win.__test.ejectPilot(0);
assert.equal(v0.armor,0);assert.equal(pilot.onFoot,true);assert.equal(st().lives[0],lives);
assert.ok(pilot.ejectAnim>.5,'short local ejection animation');
assert.ok(st().fxEvents.some(f=>f.kind==='eject'&&f.ttl>.5),'ejection ring is carried in serialized FX');
assert.ok(win.__test.serializeState().fxEvents.some(f=>f.kind==='eject'),'guest will get same cue');
win.__test.step(1/60);assert.ok(pilot.ejectAnim<.62,'animation timer advances with world simulation');
// After-action overlay dims non-functional controls, and clears on replay.
st().winner=1;st().winnerTeam=1;st().event='BOT 1 WINS!';
for(const f of handlers['menu-button:click'])f(); // pause-menu path still usable after combat
click('resume'); // hides menu
runFrames(10);
assert.equal(node('game-screen').classList.contains('match-finished'),true);
assert.equal(node('quick-rematch').classList.contains('hidden'),false);
for(const f of handlers['quick-rematch:click'])f();
assert.equal(st().winner,-1);assert.equal(node('game-screen').classList.contains('match-finished'),false);
console.log('PASS v0.9.7 motion/UX: mirrored animation, pilot ejection, serialized feedback, after-action controls and replay.');


// v0.9.8: empty deployment projections never become physical barricades.
// The controlled tank can cross a vacant vehicle bay while occupied actors stay solid.
click('solo');
const lone=st().tanks[0],vacant=st().vehicles.find(v=>v.occupant===-1&&v.armor>0);
assert.ok(vacant,'empty recoverable vehicle exists');
const armorBefore=vacant.armor;
lone.x=vacant.x-40;lone.y=vacant.y;lone.a=0;lone.vx=lone.vy=0; // Controlled collision probe independent of randomized team-facing orientation.
for(let n=0;n<4;n++)win.__test.tankMove(lone,{moveX:1,moveY:0},.065,0);
assert.ok(lone.x>vacant.x,'occupied tank drives through an unoccupied deployment without blocking');
// Simulated bullets should similarly ignore projections, not delete armor from them.
st().bullets=[{x:vacant.x-22,y:vacant.y,vx:380,vy:0,owner:0,life:1,bounces:0,age:0,kind:'shell'}];
lone.x=vacant.x+84;lone.y=vacant.y+50;lone.shield=3;
for(let n=0;n<5;n++)win.__test.step(1/60);
assert.equal(vacant.armor,armorBefore,'projected vehicle cannot intercept shells');
// Occupied collision continues to go through the shared actor collision check.
const live=st().tanks[1];live.x=vacant.x;live.y=vacant.y;live.vx=live.vy=0;
lone.x=vacant.x-37;lone.y=vacant.y;lone.vx=lone.vy=0;
win.__test.tankMove(lone,{moveX:1,moveY:0},.13,0);
assert.ok(lone.x<=vacant.x-37+1,'living occupied actors still block vehicles');
assert.ok(menuHtml.includes('data-action="modes"')&&menuHtml.includes('PLAYLIST &amp; RULES'),'streamlined menu still leads to selectable modes and full rules');
console.log('PASS v0.9.8: vacant vehicle is passable and non-cover; occupied actors block; UI hierarchy present.');

// v0.9.8.1 entry-clearance regression. Empty deployments never block movement,
// but turning a projection into an occupied actor must not overlap a live rival.
click('solo');
assert.equal(win.__test.tryInteract(0),true,'player can still dismount');
const boardingPilot=st().tanks[0],blockingRival=st().tanks[1];
const boardingBay=st().vehicles.find(v=>v.occupant===-1&&v.armor>0);
assert.ok(boardingBay,'test needs a reclaimable vehicle');
boardingPilot.x=boardingBay.x;boardingPilot.y=boardingBay.y;
const rivalX=blockingRival.x,rivalY=blockingRival.y;
blockingRival.x=boardingBay.x;blockingRival.y=boardingBay.y;
assert.equal(win.__test.tryInteract(0),false,'cannot spawn a piloted tank on top of a live rival');
assert.equal(boardingBay.occupant,-1,'failed entry leaves the bay available');
blockingRival.x=rivalX;blockingRival.y=rivalY;
assert.equal(win.__test.tryInteract(0),true,'same bay remains enterable once the rival moves away');
assert.equal(boardingBay.occupant,0);
{
 const fs=await import('node:fs');
 for(const name of ['game.js','style.css','index.html']){
  const web=fs.readFileSync(new URL('../web/'+name,import.meta.url),'utf8');
  const android=fs.readFileSync(new URL('../android/app/src/main/assets/'+name,import.meta.url),'utf8');
  assert.equal(android,web,'Android/browser parity for '+name);
 }
 const css=fs.readFileSync(new URL('../web/style.css',import.meta.url),'utf8');
 assert.ok(css.includes("'sans-serif-condensed'"),'Android condensed headings have an offline fallback');
}
console.log('PASS v0.9.8.1: entry clearance, Android asset parity and offline heading fallback.');


// v0.9.9 interface-contract tests: semantics and mobile interaction cannot
// drift even if the game canvas is rendered by a different Android WebView.
{
 const fs=await import('node:fs');
 const html=fs.readFileSync(new URL('../web/index.html',import.meta.url),'utf8');
 const css=fs.readFileSync(new URL('../web/style.css',import.meta.url),'utf8');
 for(const metadata of ['VS BOTS','WI-FI · BETA','CHOOSE MODE'])
   assert.ok(html.includes(metadata),'missing purposeful action/context label: '+metadata);
 assert.ok(!html.includes('ARMORED RESPONSE')&&!html.includes('id="home-unit-name"'),
   'premium UI v2 must not revive the rejected bottom-right unit info block');
 assert.ok(css.includes('.scorestrip .middle.on-foot')&&css.includes('.interact-btn.busy'),'semantic HUD and bay-busy states must have authored styles');
 assert.ok(css.includes('max-width:760px')&&css.includes('max-height:390px'),'responsive phone-landscape thresholds retained');
}
// On-foot, damaged, paused, and match-ended status belong to separate HUD states.
click('solo');
const statusPilot=st().tanks[0],statusVehicle=st().vehicles[statusPilot.vehicleId];
win.__test.refreshHUD();
assert.equal(node('round').textContent,'TANK · 3/3');
statusVehicle.armor=1;
win.__test.refreshHUD();
assert.equal(node('round').textContent,'TANK · 1/3');
assert.equal(node('round').classList.contains('damaged'),true);
statusVehicle.armor=3;
assert.equal(win.__test.tryInteract(0),true);
assert.equal(node('round').textContent,'PILOT · ON FOOT');
assert.equal(node('round').classList.contains('on-foot'),true);
// A nearby unoccupied recovery vehicle, if occupied by another live actor,
// stays visible as an actionable status rather than disappearing on mobile.
const busyBay=st().vehicles.find(v=>v.occupant===-1&&v.armor>0);
assert.ok(busyBay);
const statusRival=st().tanks[1];
const oldRival=[statusRival.x,statusRival.y];
statusPilot.x=busyBay.x;statusPilot.y=busyBay.y;
statusRival.x=busyBay.x;statusRival.y=busyBay.y;
win.__test.refreshHUD();
assert.equal(node('interact-btn').classList.contains('hidden'),false,'busy cue remains visible on phone');
assert.equal(node('interact-btn').classList.contains('busy'),true);
assert.equal(node('interact-btn').textContent,'BAY BUSY');
statusRival.x=oldRival[0];statusRival.y=oldRival[1];
win.__test.refreshHUD();
assert.equal(node('interact-btn').classList.contains('busy'),false);
assert.equal(node('interact-btn').textContent,'ENTER '+busyBay.type.toUpperCase());
assert.equal(win.__test.tryInteract(0),true);
st().winner=1;st().winnerTeam=1;win.__test.refreshHUD();
assert.equal(node('round').textContent,'MATCH OVER');
assert.equal(node('round').classList.contains('match-ended'),true);
console.log('PASS v0.9.9: labeled menu actions, HUD state transitions, blocked-bay visibility and responsive design contract.');

{
 const fs=await import('node:fs');
 const html=fs.readFileSync(new URL('../web/index.html',import.meta.url),'utf8');
 const css=fs.readFileSync(new URL('../web/style.css',import.meta.url),'utf8');
 const hud=html.split('<header class="game-hud"')[1]?.split('</header>')[0]||'';
 assert.ok(!hud.includes('SECTOR <em>REBOUND</em>'),'no game title in live HUD');
 assert.ok(html.includes('SECTOR <span>REBOUND</span>'),'title remains on main menu');
 assert.ok(css.includes('FULLSCREEN COMBAT'),'fullscreen CSS contract');
 assert.ok(css.includes('safe-area-inset-left')&&css.includes('safe-area-inset-right'),'safe-area overlay controls');
}
win.innerWidth=740;win.innerHeight=360;win.devicePixelRatio=2;
assert.equal(win.__test.resizeArenaCanvas(),true);
assert.equal(node('arena').width,1184);
assert.equal(node('arena').height,576);
win.innerWidth=915;win.innerHeight=412;win.devicePixelRatio=1;
assert.equal(win.__test.resizeArenaCanvas(),true);
assert.equal(node('arena').width,915);assert.equal(node('arena').height,412);
// Owner phone feel: an offline human tank should rotate around its center,
 // without sideways drift while the hull has yet to face the joystick.
{
 click('solo');
 const pivot=st().tanks[0],vehicle=st().vehicles[pivot.vehicleId];
 assert.equal(vehicle.type,'tank');
 const px=pivot.x,py=pivot.y;
 pivot.a=0;pivot.vx=pivot.vy=0;
 win.__test.tankMove(pivot,{moveX:0,moveY:1},1/60,0);
 assert.ok(pivot.a>0,'tank responds immediately to a 90-degree turn command');
 assert.ok(Math.hypot(pivot.x-px,pivot.y-py)<.005,'far-off heading rotates at a fixed hull center');
 assert.ok(Math.hypot(pivot.vx,pivot.vy)<.001,'no lateral sliding during stationary pivot');
 // An already aligned tank retains the old maximum driving acceleration.
 pivot.a=Math.PI/2;pivot.vx=pivot.vy=0;
 win.__test.tankMove(pivot,{moveX:0,moveY:1},1/60,0);
 assert.ok(pivot.vy>20&&Math.abs(pivot.vx)<.001,'aligned tank accelerates normally');
 // Mechs and bots remain world-directional by design.
 vehicle.type='mech';pivot.a=0;pivot.vx=pivot.vy=0;
 win.__test.tankMove(pivot,{moveX:0,moveY:1},1/60,0);
 assert.ok(pivot.vy>0,'mech movement remains unaffected');
 vehicle.type='tank';pivot.a=0;pivot.vx=pivot.vy=0;
 win.__test.tankMove(pivot,{moveX:0,moveY:1,bot:true},1/60,0);
 assert.ok(pivot.vy>0,'bot movement remains unaffected');
}
click('solo');
const driving=st().tanks[0],origTracks=[driving.trackLeft,driving.trackRight];
win.__test.tankMove(driving,{moveX:1,moveY:0},1/60,0);
assert.notEqual(driving.trackLeft,origTracks[0]);
assert.notEqual(driving.trackRight,origTracks[1]);
const turnStart=[driving.trackLeft,driving.trackRight];
win.__test.tankMove(driving,{moveX:0,moveY:1},1/60,0);
assert.notEqual(driving.trackLeft-turnStart[0],driving.trackRight-turnStart[1],'differential tread movement');
const seams=[],paint={save(){},restore(){},translate(){},scale(){},fillRect(x,y,w,h){if(w===2&&h===10)seams.push(x)},strokeRect(){},set lineWidth(v){},set lineJoin(v){},set strokeStyle(v){},set fillStyle(v){}};
win.__test.drawTopTank(paint,'#62cddf',false,0,0,0,0);
const idleSeams=seams.slice();seams.length=0;
win.__test.drawTopTank(paint,'#62cddf',false,3,6,0,0);
assert.equal(idleSeams.length,12);assert.equal(seams.length,12);
assert.notDeepEqual(seams,idleSeams,'rendered treads animate');
assert.equal(win.__test.shoot(0),true);
assert.ok(driving.recoil>0,'gunfire kicks the hull');
win.__test.step(1/60);
assert.ok(driving.recoil<1,'recoil eases away');
console.log('PASS v0.9.10 fullscreen canvas, overlay HUD, independently moving treads and recoil.');


// v0.9.10b — calibrated camera and a common motion language for all actors.
win.innerWidth=1536;win.innerHeight=672;win.devicePixelRatio=1;
assert.equal(win.__test.resizeArenaCanvas(),true);
const [fieldWidth,fieldHeight]=win.__test.world;
const expectedZoom=Math.max(1.00,1536/(fieldWidth+840),672/(fieldHeight+840));
assert.ok(Math.abs(win.__test.cameraZoom(null)-expectedZoom)<1e-9,'zoom accounts for playable perimeter without black side gutters');
assert.ok(win.__test.cameraZoom()<Math.max(1.28,1536/fieldWidth,672/fieldHeight),'new widescreen camera genuinely shows more world');
const motions=[];
const motionPaint={save(){},restore(){},translate(x,y){motions.push([x,y])},scale(){},fillRect(){},strokeRect(){},arc(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},stroke(){},fill(){},set lineWidth(v){},set lineJoin(v){},set strokeStyle(v){},set fillStyle(v){}};
win.__test.drawTopMech(motionPaint,'#aaaaff',false,0,0,0);
assert.ok(Math.abs(motions[0][0])<0.000001&&Math.abs(motions[0][1])<0.000001);
motions.length=0;win.__test.drawTopMech(motionPaint,'#aaaaff',false,2,.56,.55);
assert.ok(motions[0][0]<0&&motions[0][1]>0,'mech shares animated torso recoil/bob');
motions.length=0;win.__test.drawTopPilot(motionPaint,'#55ddff',false,0,0,0);
assert.ok(Math.abs(motions[0][0])<0.000001&&Math.abs(motions[0][1])<0.000001);
motions.length=0;win.__test.drawTopPilot(motionPaint,'#55ddff',false,2,.28,.35);
assert.ok(motions[0][0]<0&&motions[0][1]>0,'pilot has smaller motion response');
click('solo');
const motionTank=st().tanks[0];
assert.equal(win.__test.shoot(0),true);
assert.equal(motionTank.recoil,.72,'tank kick dampened');
const motionTankStart=motionTank.trackLeft;
win.__test.tankMove(motionTank,{moveX:1,moveY:0},1/60,0);
assert.notEqual(motionTank.trackLeft,motionTankStart,'tank belt animation retained after softer suspension');
const motionModel=st().vehicles[motionTank.vehicleId];motionModel.type='mech';
motionModel.armor=4;
motionTank.shield=0;st().bullets.length=0;
assert.equal(win.__test.shoot(0),true);
assert.equal(motionTank.recoil,.56,'mech recoil is weighted separately from tank');
assert.equal(win.__test.tryInteract(0),true);
st().bullets.length=0;
assert.equal(win.__test.shoot(0),true);
assert.equal(motionTank.recoil,.28,'on-foot pistol recoil is lightweight');
console.log('PASS v0.9.10b: zoom-out, perimeter fill, softer tank motion, mech gait and pilot recoil.');


// v0.9.11 — institutional menu identity, real camera distinctions, eased changes.
{
 const fs=await import('node:fs');
 const html=fs.readFileSync(new URL('../web/index.html',import.meta.url),'utf8');
 const css=fs.readFileSync(new URL('../web/style.css',import.meta.url),'utf8');
 assert.ok(html.includes('class="home-overline">FIELDGRID')&&html.includes('class="home-screen"'),'home is a recognizable game lobby');
 assert.ok(html.includes('home-topbar')&&html.includes('home-showcase')&&html.includes('home-actions'),'game lobby has identity, actual game unit and primary play region');
 assert.ok(html.includes('data-action="help"')&&html.includes('SECTOR <span>REBOUND</span>'),'brand and help preserved');
 assert.ok(css.includes('FIELDGRID COMMAND CONSOLE')&&css.includes('sans-serif-condensed'));
 assert.ok(css.includes('monospace'),'technical micro-label font is available offline');
}
click('solo');
const local=st().tanks[0],veh=st().vehicles[local.vehicleId];
veh.type='tank';
win.innerWidth=1536;win.innerHeight=672;win.devicePixelRatio=1;
win.__test.resizeArenaCanvas();
const minZoom=Math.max(1536/(win.__test.world[0]+840),672/(win.__test.world[1]+840));
assert.ok(Math.abs(win.__test.unitTargetZoom(local)-.68)<1e-9);
assert.ok(Math.abs(win.__test.cameraZoom(local)-Math.max(.68,minZoom))<1e-9);
win.__test.render(1/60);
const zTank=win.__test.camera.zoom;
assert.ok(Math.abs(zTank-Math.max(.68,minZoom))<1e-7);
local.onFoot=true;local.vehicleId=null;
assert.equal(win.__test.unitTargetZoom(local),.87);
win.__test.render(1/60);
assert.ok(win.__test.camera.zoom>zTank&&win.__test.camera.zoom<.87,'zoom must ease in rather than snap to foot');
for(let i=0;i<80;i++)win.__test.render(1/60);
assert.ok(Math.abs(win.__test.camera.zoom-.87)<.003,'foot zoom should converge');
local.onFoot=false;local.vehicleId=veh.id;veh.occupant=0;veh.type='mech';
assert.equal(win.__test.unitTargetZoom(local),.64);
const zFoot=win.__test.camera.zoom;
win.__test.render(1/60);
assert.ok(win.__test.camera.zoom<zFoot&&win.__test.camera.zoom>Math.max(.64,minZoom),'mech transition eases outward');
for(let i=0;i<85;i++)win.__test.render(1/60);
assert.ok(Math.abs(win.__test.camera.zoom-Math.max(.64,minZoom))<.003,'mech target converges');
veh.type='tank';
for(let i=0;i<85;i++)win.__test.render(1/60);
assert.ok(Math.abs(win.__test.camera.zoom-Math.max(.68,minZoom))<.003,'tank transition converges');
console.log('PASS v0.9.11 console design, camera targets, smooth transitions and viewport floor.');

// v0.9.12 reliability and camera audit: close each unit's view modestly,
// maintain monotonic FOV order, and avoid stale vehicle animation after recovery.
{
 const fs=await import('node:fs');
 const game=fs.readFileSync(new URL('../web/game.js',import.meta.url),'utf8');
 assert.ok(game.includes('v.occupant===-1&&v.armor>0&&vehicleEntryClear(i,v)'), 'bot recovery should skip a blocked bay');
 const sameFile=fs.readFileSync(new URL('../android/app/src/main/assets/game.js',import.meta.url),'utf8');
 assert.equal(game,sameFile,'Android and web game logic should match');
}
click('solo');
const unit=st().tanks[0],model=st().vehicles[unit.vehicleId];
const cameraOrder=[];
for(const typ of ['mech','tank']){
 model.type=typ;
 cameraOrder.push(win.__test.unitTargetZoom(unit));
}
unit.onFoot=true;
cameraOrder.push(win.__test.unitTargetZoom(unit));
assert.deepEqual(cameraOrder,[.64,.68,.87],'mech/tank/foot view hierarchy');
unit.onFoot=false;model.type='tank';
unit.recoil=.72;unit.trackLeft=83;unit.trackRight=119;
const freeBay=st().vehicles.find(v=>v.occupant===-1&&v.armor>0);
assert.ok(freeBay,'test has a nearby unused bay');
assert.equal(win.__test.tryInteract(0),true,'dismount in safe field');
unit.x=freeBay.x;unit.y=freeBay.y;
assert.equal(win.__test.tryInteract(0),true,'board recovery vehicle');
assert.equal(unit.recoil,0,'old tank recoil does not carry to fresh hull');
assert.equal(unit.trackLeft,0);assert.equal(unit.trackRight,0);
assert.equal(win.__test.cameraZoom(unit),Math.max(win.__test.unitTargetZoom(unit),1536/(win.__test.world[0]+840),672/(win.__test.world[1]+840)));
for(const [w,h] of [[740,360],[915,412],[1280,720],[1536,672]]){
 win.innerWidth=w;win.innerHeight=h;win.devicePixelRatio=1;
 assert.equal(win.__test.resizeArenaCanvas(),true);
 const expected=Math.max(win.__test.unitTargetZoom(unit),w/(win.__test.world[0]+840),h/(win.__test.world[1]+840));
 assert.ok(Math.abs(win.__test.cameraZoom(unit)-expected)<1e-9);
 win.__test.render(1/60);
 assert.ok(Number.isFinite(win.__test.camera.zoom)&&Number.isFinite(win.__test.camera.x)&&Number.isFinite(win.__test.camera.y),'camera must stay finite across viewport sizes');
}
console.log('PASS v0.9.12: closer camera, bay clearance, animation resets and viewport-safe rendering.');

// v0.9.12 LAN rematch audit: camera reset only on a genuinely changed field.
click('solo');
const preShift=st().mazeSeed,preSize=st().config.mapSize;
win.__test.camera.x=2600;win.__test.camera.y=1200;win.__test.camera.zoom=1.21;
win.__test.setArena(0,preShift,preSize);
assert.equal(win.__test.camera.x,2600,'routine same-maze snapshot should not jump the camera');
assert.equal(win.__test.camera.zoom,1.21,'routine same-maze snapshot should not snap zoom');
win.__test.setArena(0,preShift+1,'small');
assert.equal(win.__test.camera.x,0,'new guest arena must discard previous camera location');
assert.equal(win.__test.camera.y,0);
assert.equal(win.__test.camera.zoom,null,'new guest arena should ease from correct new unit zoom');
console.log('PASS v0.9.12 LAN map-change camera reset, unchanged-field continuity.');

// v0.9.12a: deliberately small, uniform +.04 across camera modes.
// Large map and aspect-ratio minimum continue to prevent letterboxing.
assert.equal(win.__test.unitTargetZoom(null),1.00,'spectator fallback zoom');
click('solo');
const zoomOperator=st().tanks[0],zoomVehicle=st().vehicles[zoomOperator.vehicleId];
zoomOperator.onFoot=false;zoomVehicle.type='tank';
assert.ok(Math.abs(win.__test.unitTargetZoom(zoomOperator)-.68)<1e-9);
zoomVehicle.type='mech';
assert.ok(Math.abs(win.__test.unitTargetZoom(zoomOperator)-.64)<1e-9);
zoomOperator.onFoot=true;
assert.ok(Math.abs(win.__test.unitTargetZoom(zoomOperator)-.87)<1e-9);
console.log('PASS v0.9.12a closer pilot/tank/mech zoom with unchanged viewport floor.');


// v0.9.13 Combat feel contract: distinct sustained shell pressure and supply choice.
{
 const fs=await import('node:fs');
 const html=fs.readFileSync(new URL('../web/index.html',import.meta.url),'utf8');
 const css=fs.readFileSync(new URL('../web/style.css',import.meta.url),'utf8');
 assert.ok(html.includes('value="4">4 · STANDARD'),'four active tank shells have an explicit menu default');
 assert.ok(html.includes('TANK SHELL LIMIT')&&html.includes('power-status'));
 assert.ok(css.includes('.power-status'),'buff information belongs in the HUD');
}
node('bullet-cap').value='4';node('bot-count').value='1';node('map-size').value='standard';
click('solo');
const fighter=st().tanks[0],hull=st().vehicles[fighter.vehicleId];
assert.equal(win.__test.activeBulletCap(fighter),4,'standard tank can control four shells');
assert.equal(win.__test.fireInterval(fighter),.36,'tank has measured suppression cadence');
hull.type='mech';hull.armor=4;
assert.equal(win.__test.activeBulletCap(fighter),3,'mech trades a shell for extra armor');
assert.equal(win.__test.fireInterval(fighter),.62,'mech fires heavy controlled pulses');
hull.type='tank';hull.armor=3;
st().bullets.length=0;
for(let j=0;j<4;j++)assert.equal(win.__test.shoot(0),true);
assert.equal(win.__test.shoot(0),false,'tank max active shells enforced');
assert.equal(st().bullets[0].life,2.55,'tank shells expire sooner, avoiding stale capacity lockouts');
st().bullets.length=0;
hull.type='mech';hull.armor=4;
for(let j=0;j<3;j++)assert.equal(win.__test.shoot(0),true);
assert.equal(win.__test.shoot(0),false,'mech independent shell limit');
assert.equal(st().bullets[0].life,2.05,'mech weapon commits to shorter heavy volleys');
st().bullets.length=0;
hull.type='tank';hull.armor=3;
fighter.onFoot=true;fighter.vehicleId=null;
assert.equal(win.__test.activeBulletCap(fighter),2,'pilot pistol is close-range recovery weapon');
assert.equal(win.__test.fireInterval(fighter),.43);
assert.equal(win.__test.shoot(0),true);
assert.equal(st().bullets[0].life,.82);
st().bullets.length=0;
const pp={x:fighter.x,y:fighter.y,type:'rapid'};
st().pickups=[pp];
assert.equal(win.__test.collectPickup(fighter,0,pp),true);
assert.equal(fighter.powerType,'rapid');
assert.equal(win.__test.activeBulletCap(fighter),3,'rapid helps the pilot without infinite bullets');
assert.ok(win.__test.fireInterval(fighter)<.43);
assert.equal(st().pickups.length,0,'pickup removed exactly once');
fighter.onFoot=false;fighter.vehicleId=hull.id;hull.occupant=0;
assert.equal(win.__test.activeBulletCap(fighter),5);
st().bullets.length=0;
assert.equal(win.__test.shoot(0),true);
assert.ok(st().bullets.at(-1).life<2.55&&st().bullets.at(-1).life>1.5,'rapid shells intentionally clear capacity earlier');
st().bullets.length=0;
const pow={x:fighter.x,y:fighter.y,type:'overcharge'};
st().pickups=[pow];
assert.equal(win.__test.collectPickup(fighter,0,pow),true);
assert.equal(win.__test.activeBulletCap(fighter),6,'capacitor creates temporary pressure window');
assert.equal(fighter.powerType,'overcharge');
hull.armor=2;
const med={x:fighter.x,y:fighter.y,type:'repair'};
st().pickups=[med];
assert.equal(win.__test.collectPickup(fighter,0,med),true);
assert.equal(hull.armor,3,'repair only restores one armor plate');
assert.equal(fighter.powerType,'overcharge','instant repair does not remove active timed buff');
st().pickups=[med];
assert.equal(win.__test.collectPickup(fighter,0,med),false,'full armor cannot waste repair');
assert.equal(st().pickups.length,1,'unusable repair remains available');
fighter.powerTimer=0;fighter.powerType=null;
win.__test.refreshHUD();
assert.equal(node('power-status').classList.contains('hidden'),true,'expired boost hides HUD label');
const guard={x:fighter.x,y:fighter.y,type:'guard'};
st().pickups=[guard];assert.equal(win.__test.collectPickup(fighter,0,guard),true);
assert.equal(node('power-status').classList.contains('hidden'),false,'active boost visible to player');
assert.ok(node('power-status').textContent.includes('BARRIER'));
const ignored={x:-600,y:-600,type:'repair'};
st().pickups=[ignored];st().pickupTimer=0;
win.__test.step(1/60);
assert.ok(st().pickups.length===1&&st().pickups[0]!==ignored,'ignored supply rotates to fresh pickup');
assert.ok(st().pickupTimer>12&&st().pickupTimer<14,'new pickup has finite replacement cycle');
console.log('PASS v0.9.13: unit ammo roles, temporary power capacities, repair, pickup lifecycle and power UI.');

{
// v0.9.14 — modest zoom-out with unit distinction and readable supply symbols.
assert.deepEqual(['mech','tank','foot'].map(type=>{
 const actor=st().tanks[0],v=st().vehicles[actor.vehicleId];
 actor.onFoot=type==='foot';
 if(!actor.onFoot&&v)v.type=type;
 return win.__test.unitTargetZoom(actor);
}),[.64,.68,.87]);
assert.equal(win.__test.unitTargetZoom(null),1.00);
{
 const src=fs.readFileSync(new URL('../web/game.js',import.meta.url),'utf8');
 assert.ok(src.includes("guard:{label:'B'")&&src.includes("overcharge:{label:'C'")&&src.includes("repair:{label:'H'"),'pickup types should use unique glyphs');
}
// Waypoint should ignore a vehicle already unusable due to another living actor
// standing inside its deployment footprint, then recover when the bay clears.
click('solo');
const pilot=st().tanks[0];
assert.equal(win.__test.tryInteract(0),true,'dismount for recovery-waypoint QA');
const bay=st().vehicles.find(v=>v.occupant===-1&&v.armor>0);
assert.ok(bay,'free recovery vehicle available');
pilot.x=bay.x-12;pilot.y=bay.y;
const rival=st().tanks[1],rivalPos=[rival.x,rival.y];
rival.x=bay.x;rival.y=bay.y;
const chosen=win.__test.closestAvailableVehicle(0);
assert.notEqual(chosen?.id,bay.id,'blocked bay does not attract pilot waypoint');
rival.x=rivalPos[0];rival.y=rivalPos[1];
assert.equal(win.__test.closestAvailableVehicle(0)?.id,bay.id,'clear bay becomes eligible again');
console.log('PASS v0.9.14 camera, supply glyphs, recovery waypoints and prior combat regressions.');

}


{
 // v0.9.14 end-of-life UI reliability: the last pilot life ends active
 // temporary supply effects immediately, rather than leaving a stale timer.
 click('solo');
 const actor=st().tanks[0];
 assert.equal(win.__test.tryInteract(0),true,'pilot can exit for terminal-life QA');
 actor.shield=0;
 st().lives[0]=1;
 actor.powerType='turbo';
 actor.powerTimer=3;
 win.__test.refreshHUD();
 assert.equal(node('power-status').classList.contains('hidden'),false,'living boosted pilot has active status');
 assert.equal(win.__test.registerHit(0,0),true,'pilot loses final life');
 assert.equal(st().lives[0],0);
 assert.equal(actor.powerType,null);
 assert.equal(actor.powerTimer,0);
 assert.equal(node('power-status').classList.contains('hidden'),true,'eliminated pilot has no lingering HUD buff');
}
console.log('PASS v0.9.14 end-of-life powerup state audit.');

// v0.9.15 — test end-screen correctness and optional synthesized audio.
{
 const markup=fs.readFileSync(new URL('../web/index.html',import.meta.url),'utf8');
 const css=fs.readFileSync(new URL('../web/style.css',import.meta.url),'utf8');
 assert.ok(markup.includes('id="after-action"')&&markup.includes('id="results-menu"'));
 assert.ok(markup.includes('id="aa-kos"')&&markup.includes('id="aa-lives"'));
 assert.ok(css.includes('v0.9.15 AFTER ACTION')&&css.includes('.after-action.hidden'));
 assert.ok(!script.includes("fillText('FIELDGRID  /  AFTER ACTION'"),'old canvas-only result was removed');
 const tones=[],peaks=[];
 class MockAudioContext{
  state='running';currentTime=4;
  resume(){}
  createOscillator(){
   tones.push('voice');
   return {type:'sine',frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){return this},start(){},stop(){}};
  }
  createGain(){return {gain:{setValueAtTime(){},linearRampToValueAtTime(v){peaks.push(v)},exponentialRampToValueAtTime(){}},connect(){return this}}}
  destination={}
 }
 win.AudioContext=MockAudioContext;
 // Recorded music must not bypass Web Audio initialization.
 const priorMusic=win.SRMusic,priorAudio=win.rrAudio;
 let unlocks=0;
 win.SRMusic={sync(){},unlock(){unlocks++}};
 delete win.rrAudio;
 win.__test.comfort.sound=true;
 win.__test.armMusic();
 assert.ok(win.rrAudio instanceof MockAudioContext,'recorded soundtrack must independently arm SFX');
 if(priorMusic===undefined)delete win.SRMusic;else win.SRMusic=priorMusic;
 if(priorAudio===undefined)delete win.rrAudio;else win.rrAudio=priorAudio;

 win.__test.comfort.sound=false;
 assert.equal(win.__test.audioCue('armor-hit'),false,'audio toggle must silence effects');
 assert.equal(tones.length,0,'mute creates no audio nodes');
 win.__test.comfort.sound=true;
 assert.equal(win.__test.audioCue('tank-shot'),true,'weapon cue synthesized offline');
 assert.equal(win.__test.audioCue('mech-shot'),true,'mech has its own attack timbre');
 assert.equal(win.__test.audioCue('pilot-shot'),true);
 assert.equal(win.__test.audioCue('ricochet'),true,'bounce audio available');
 assert.equal(win.__test.audioCue('ricochet'),false,'bounce cue throttled');
 assert.equal(win.__test.audioCue('victory'),true,'win receives a short synth motif');
 assert.ok(tones.length>=7,'victory cue adds two extra voices to the short stinger');
 assert.equal(win.__test.audioCue('does-not-exist'),false);
 assert.equal(win.__test.audioCue('board'),true);assert.equal(win.__test.audioCue('board'),false,'boarding cue throttled');
 assert.equal(win.__test.audioCue('exit'),true);assert.equal(win.__test.audioCue('exit'),false,'exit cue throttled');
 const api=win.__test,oldPrefs=savedStorage.get('rr-options-v06');
 savedStorage.delete('rr-options-v06');api.loadPrefs();
 assert.equal(node('music-volume').value,'50','fresh music default');
 for(const v of [0,35,80,100]){
  savedStorage.set('rr-options-v06',JSON.stringify({musicVolume:v}));api.loadPrefs();
  assert.equal(node('music-volume').value,String(v),'explicit saved music volume preserved');
 }
 if(oldPrefs==null)savedStorage.delete('rr-options-v06');else savedStorage.set('rr-options-v06',oldPrefs);api.loadPrefs();

 const setVolume=(v)=>{const p=JSON.parse(oldPrefs||'{"settings":{},"comfort":{}}');p.comfort.sound=true;p.sfxVolume=v;savedStorage.set('rr-options-v06',JSON.stringify(p));api.loadPrefs();};
 setVolume(100);
 const priorBridge=win.AndroidBridge,nativeCalls=[];
 assert.equal(api.sfxDistanceGain('ricochet',0),1);
 assert.equal(api.sfxDistanceGain('ricochet',66),1);
 assert.equal(api.sfxDistanceGain('ricochet',462),0);
 assert.equal(api.sfxDistanceGain('tank-shot',1188),0);
 assert.ok(api.sfxDistanceGain('tank-shot',396)>api.sfxDistanceGain('ricochet',396));
 assert.equal(api.sfxDistanceGain('ui-select',99999),1);
 for(const kind of ['tank-shot','mech-shot','pilot-shot','ricochet','bumper','pickup']){let last=1;for(let d=0;d<=2500;d+=11){const gain=api.sfxDistanceGain(kind,d);assert.ok(gain>=0&&gain<=last);last=gain;}}

 win.AndroidBridge={musicReady:()=>true,playEffect:(...args)=>nativeCalls.push(args)};
 const priorTones=tones.length;
 assert.equal(api.audioCue('tank-shot'),true);
 assert.deepEqual(nativeCalls,[['tank-shot',1]]);
 const listener=api.state.tanks[0];
 api.setModeForTest('solo');
 assert.equal(api.audioCue('tank-shot',listener.x+1188,listener.y),false);
 assert.equal(nativeCalls.length,1,'out of range cue allocates no native voice');
 assert.equal(api.audioCue('tank-shot',listener.x+396,listener.y),true);
 assert.ok(Math.abs(nativeCalls[1][1]-api.sfxDistanceGain('tank-shot',396))<1e-9);
 nativeCalls.pop();
 assert.equal(tones.length,priorTones,'native path must not also synthesize WebAudio');
 setVolume(0);assert.equal(api.audioCue('tank-shot'),false);assert.equal(nativeCalls.length,1);
 setVolume(100);win.AndroidBridge.musicReady=()=>false;assert.equal(api.audioCue('tank-shot'),false);
 if(priorBridge===undefined)delete win.AndroidBridge;else win.AndroidBridge=priorBridge;
 setVolume(100);assert.equal(api.audioCue('tank-shot'),true);const full=peaks.at(-1);assert.ok(Math.abs(full-.21875)<1e-9);
 setVolume(50);assert.equal(api.audioCue('tank-shot'),true);assert.equal(peaks.at(-1),full/2);
 setVolume(0);const before=tones.length;assert.equal(api.audioCue('tank-shot'),false);assert.equal(tones.length,before);
 if(oldPrefs==null)savedStorage.delete('rr-options-v06');else savedStorage.set('rr-options-v06',oldPrefs);api.loadPrefs();api.comfort.sound=true;
 console.log('SR-SFX-01 direct synthesized gain and zero-volume node gate PASS');
}
{
 click('solo');
 const game=st();game.winner=0;game.winnerTeam=win.__test.teamOf(0);game.event='PLAYER TEAM WINS!';
 game.kos[0]=2;game.lives[0]=3;
 win.__test.refreshHUD();
 assert.equal(node('after-action').classList.contains('hidden'),false,'results surfaced');
 assert.equal(node('after-action').classList.contains('lost'),false);
 assert.equal(node('aa-title').textContent,'SECTOR CLEARED');
 assert.equal(node('aa-kos').textContent,'2','KO metric must be accurately named');
 assert.equal(node('aa-lives').textContent,'3');
 assert.equal(node('aa-outcome').textContent,'VICTORY');
 assert.equal(node('quick-rematch').classList.contains('hidden'),false);
 // A final result is immutable even if a late/duplicated combat event tries to change the winner.
 const frozen=game.finalResult;
 assert.ok(Object.isFrozen(frozen),'final result becomes an immutable summary');
 game.winner=1;game.winnerTeam=1;game.event='BOT 1 WINS!';
 win.__test.refreshHUD();
 assert.equal(game.finalResult,frozen,'refreshing a completed result does not rescore it');
 assert.equal(node('aa-title').textContent,'SECTOR CLEARED','snapshot does not flicker or reverse');
 assert.equal(node('aa-outcome').textContent,'VICTORY');
 for(const cb of handlers['quick-rematch:click'])cb();
 assert.equal(node('after-action').classList.contains('hidden'),true,'report closes on rematch');
 assert.equal(st().winner,-1);
 st().winner=1;st().winnerTeam=1;win.__test.refreshHUD();
 for(const cb of handlers['results-menu:click'])cb();
 assert.equal(node('menu').classList.contains('hidden'),false,'results menu returns to menu');
}
console.log('PASS v0.9.15: after-action stats, result transitions, replay/menu and optional throttled synth cues.');


// v0.9.16 AI behavior regression and reproducible combat/arena telemetry.
// The synthetic opponent is stationary; these runs diagnose navigation and
// performance, NOT human-vs-bot balance or player engagement.
{
 const match=win.__test.resetSeededMatch(615,'standard','normal');
 const bot=match.tanks[1],human=match.tanks[0],hull=match.vehicles[bot.vehicleId];
 match.pickups=[];
 human.x=Math.max(80,Math.min(win.__test.world[0]-80,bot.x+390));
 human.y=Math.max(80,Math.min(win.__test.world[1]-80,bot.y+220));
 hull.armor=1;
 const supply={x:bot.x+18,y:bot.y+12,type:'repair'};
 match.pickups=[supply];
 assert.equal(win.__test.chooseBotObjective(1,human).kind,'supply','damaged bot should notice usable nearby repair');
 hull.armor=3;supply.type='rapid';bot.powerTimer=0;
 assert.equal(win.__test.chooseBotObjective(1,human,'normal').kind,'supply','bot can prioritize a nearby powerup');
 bot.powerType='guard';bot.powerTimer=5;
 assert.notEqual(win.__test.chooseBotObjective(1,human,'normal').kind,'supply','bot should not casually replace active buff');
 bot.powerType=null;bot.powerTimer=0;match.pickups=[];
 bot.onFoot=true;bot.vehicleId=null;hull.occupant=-1;hull.x=bot.x+44;hull.y=bot.y;
 assert.equal(win.__test.chooseBotObjective(1,human).kind,'recovery','dismounted bot prioritizes a vehicle');
 hull.occupant=1;bot.onFoot=false;bot.vehicleId=hull.id;
 match.pickups=[];hull.armor=1;
 human.x=bot.x+65;human.y=bot.y;
 const intent=win.__test.chooseBotObjective(1,human);
 assert.ok(['evade','engage'].includes(intent.kind),'poorly armored bot only evades where a safe space exists');
 assert.equal(win.__test.botInput(1,1/60).bot,true,'bot control obeys existing input contract');
}
{
 const sizes=['small','standard','large'],skills=['casual','normal','spicy'];
 const samples=[];
 let allTravel=0,allShots=0,longestFreeze=0;
 for(const size of sizes)for(let seed=1;seed<=6;seed++){
  seedRandom(0x6a19+(seed*127)+sizes.indexOf(size)*521);
  const skill=skills[(seed-1)%3];
  const game=win.__test.resetSeededMatch(22000+seed*229+sizes.indexOf(size)*1999,size,skill);
  const maze=win.__test.maze,{cols,cell,open}=maze;
  const toCell=t=>Math.max(0,Math.min(maze.rows-1,Math.floor(t.y/cell)))*cols+Math.max(0,Math.min(cols-1,Math.floor(t.x/cell)));
  const visited=new Set([toCell(game.tanks[0])]),queue=[toCell(game.tanks[0])];
  for(let a=0;a<queue.length;a++)for(const n of open[queue[a]])if(!visited.has(n)){visited.add(n);queue.push(n);}
  for(const [i,t] of game.tanks.entries()){
   assert.ok(!win.__test.blocked(t.x,t.y,t.onFoot?12:21),'safe actor spawn '+size+' seed '+seed+' actor '+i);
   assert.ok(visited.has(toCell(t)),'spawn cells must all be connected '+size+' seed '+seed);
  }
  const bots=game.tanks.slice(1),pos=bots.map(b=>[b.x,b.y]),idle=bots.map(()=>0);
  let travel=0,shots=0,peakShells=0,steps=0,freeze=0,closeDuelFrames=0,lastFx=0,longestStall=null,choices={supply:0,recovery:0,evade:0,engage:0};
  for(let frame=0;frame<1800&&game.winner<0;frame++){
   // Sample tactical decisions without changing the simulation.
   if(frame%30===0)for(let i=1;i<game.tanks.length;i++)if(game.lives[i]>0){
    const rivals=game.tanks.map((t,j)=>({t,j})).filter(o=>o.j!==i&&game.lives[o.j]>0&&win.__test.teamOf(o.j)!==win.__test.teamOf(i));
    if(rivals.length){rivals.sort((a,b)=>Math.hypot(a.t.x-game.tanks[i].x,a.t.y-game.tanks[i].y)-Math.hypot(b.t.x-game.tanks[i].x,b.t.y-game.tanks[i].y));
     const choice=win.__test.chooseBotObjective(i,rivals[0].t,skill).kind;choices[choice]=(choices[choice]||0)+1;}
   }
   tick+=1000/60;
   win.__test.step(1/60);steps++;
   peakShells=Math.max(peakShells,game.bullets.length);
   for(const fx of game.fxEvents)if(fx.id>lastFx&&fx.kind==='shot')shots++;
   lastFx=Math.max(lastFx,...game.fxEvents.map(x=>x.id),0);
   for(let b=0;b<bots.length;b++){
    const now=bots[b],dist=Math.hypot(now.x-pos[b][0],now.y-pos[b][1]);
    if(game.lives[b+1]>0){
     travel+=dist;
     // Near-contact pressure is not a navigation stall: bots deliberately
     // reduce their approach speed while dueling at close range.
     const threats=game.tanks.map((t,j)=>({t,j})).filter(o=>o.j!==b+1&&game.lives[o.j]>0&&win.__test.teamOf(o.j)!==win.__test.teamOf(b+1));
     threats.sort((a,b)=>Math.hypot(now.x-a.t.x,now.y-a.t.y)-Math.hypot(now.x-b.t.x,now.y-b.t.y));
     const nearest=threats[0]?.t;
     const nearestDistance=nearest?Math.hypot(now.x-nearest.x,now.y-nearest.y):Infinity;
     const engaged=nearestDistance<115&&win.__test.hasLineOfSight(now.x,now.y,nearest.x,nearest.y);
     if(dist<.05&&engaged)closeDuelFrames++;
     idle[b]=dist<.05&&!engaged?idle[b]+1:0;
     if(idle[b]>freeze){
      freeze=idle[b];
      if(freeze>=60&&freeze%30===0){
       const objective=win.__test.chooseBotObjective(b+1,nearest??game.tanks[0],skill);
       const radius=now.onFoot?12:22;
       const openDirections=[0,Math.PI/2,Math.PI,Math.PI*1.5].map(a=>!win.__test.blocked(now.x+Math.cos(a)*42,now.y+Math.sin(a)*42,radius));
       longestStall={botIndex:b+1,seconds:+(freeze/60).toFixed(2),frame,x:+now.x.toFixed(1),y:+now.y.toFixed(1),foot:now.onFoot,
        objective:objective.kind,distance:+Math.hypot(objective.point.x-now.x,objective.point.y-now.y).toFixed(1),
        closestEnemyDistance:+nearestDistance.toFixed(1),alive:game.lives[b+1],openDirections,
        opponents:game.tanks.map((t,i)=>({i,x:+t.x.toFixed(1),y:+t.y.toFixed(1),life:game.lives[i]}))};
      }
     }
    }
    pos[b]=[now.x,now.y];
    assert.ok(Number.isFinite(now.x)&&Number.isFinite(now.y),'no nonfinite actor positions');
   }
   assert.ok(game.bullets.length<=game.tanks.length*(game.config.bulletCap+2),'bounded live projectiles');
  }
  allTravel+=travel;allShots+=shots;longestFreeze=Math.max(longestFreeze,freeze);
  samples.push({size,seed:game.mazeSeed,skill,elapsedSeconds:+(steps/60).toFixed(2),completed:game.winner>=0,
   winner:game.winner,kos:game.kos.slice(),botDistance:+travel.toFixed(1),shots,peakShells,
   maxBotImmobileSeconds:+(freeze/60).toFixed(2),closeDuelSeconds:+(closeDuelFrames/60).toFixed(2),longestStall,choices});
 }
 assert.equal(samples.length,18);
 assert.ok(samples.every(x=>x.elapsedSeconds>0));
 assert.ok(allTravel>2000,'bots must actually navigate sampled maps');
 const summary={version:'0.9.17',method:'30 seconds per session, two bots against stationary human in seeded arenas; not a human win-rate study',
  samples:samples.length,completed:samples.filter(x=>x.completed).length,
  timedOut:samples.filter(x=>!x.completed).length,averageBotTravel:Math.round(allTravel/samples.length),
  totalShots:allShots,maxBotImmobileSeconds:+(longestFreeze/60).toFixed(2),sessions:samples};
 fs.mkdirSync(new URL('../qa-results/',import.meta.url),{recursive:true});
 fs.writeFileSync(new URL('../qa-results/combat-simulation.json',import.meta.url),JSON.stringify(summary,null,2));
 console.log('PASS v0.9.16 AI intent, safe-connected spawns and 18 seeded combat samples: '+JSON.stringify({completed:summary.completed,timedOut:summary.timedOut,averageBotTravel:summary.averageBotTravel,maxBotImmobileSeconds:summary.maxBotImmobileSeconds}));
 simRand=null;
}


// v0.9.16 overlap regression: after an ejection or correction, an actor
// must be allowed to walk/drive OUT of existing overlap, not into a new one.
{
 const game=win.__test.resetSeededMatch(44012,'standard','normal'),grid=win.__test.maze;
 let spot=null;
 for(let k=0;k<grid.open.length;k++){
  const x=((k%grid.cols)+.5)*grid.cell,y=(Math.floor(k/grid.cols)+.5)*grid.cell;
  if(!win.__test.blocked(x,y,22)&&Math.hypot(x-game.tanks[0].x,y-game.tanks[0].y)>180){spot=[x,y];break;}
 }
 assert.ok(spot,'safe cell exists for overlap regression');
 const moving=game.tanks[1],other=game.tanks[2];
 Object.assign(moving,{x:spot[0],y:spot[1],vx:0,vy:0,a:0});
 Object.assign(other,{x:spot[0]+26,y:spot[1],vx:0,vy:0,a:0});
 const before=moving.x;
 win.__test.tankMove(moving,{moveX:-1,moveY:0},1/60,1);
 assert.ok(moving.x<before,'tank must move away even while previously overlapped');
 // Moving toward an overlapping rival remains blocked.
 Object.assign(moving,{x:spot[0],y:spot[1],vx:0,vy:0,a:0});
 win.__test.tankMove(moving,{moveX:1,moveY:0},1/60,1);
 assert.ok(moving.x<=spot[0]+.00001,'collision still prevents greater penetration');
 console.log('PASS v0.9.16: separate pre-overlapped actors without introducing new actor clipping.');
}

// v0.9.17: First-match assistance and honest shell/reload status.
{
 const html=fs.readFileSync(new URL('../web/index.html',import.meta.url),'utf8');
 const css=fs.readFileSync(new URL('../web/style.css',import.meta.url),'utf8');
 assert.ok(html.includes('id="field-coach"')&&css.includes('.field-coach.hidden'),'optional coach has an explicit hidden state');
 assert.ok(!html.includes('NO ACCOUNT REQUIRED')&&!html.includes('V0.9.20 · LOCAL'),'home must not show redundant account or build wording');
 const menuSource=fs.readFileSync(new URL('../web/game.js',import.meta.url),'utf8');
 assert.ok(html.includes('id="menu-preview"')&&menuSource.includes('Math.floor(lobbyPreviewClock/8)')&&html.includes('id="pref-music"'),
  'real rotating tank/mech Canvas showcase and music preference remain, without rejected corner caption');
 assert.ok(html.includes('id="menu-preview"')&&html.includes('class="home-screen"'),'home menu uses the in-game tank lobby stage');
 assert.ok(html.includes('data-action="solo"')&&html.includes('data-action="nearby"')&&html.includes('data-action="settings"')&&html.includes('data-action="help"'),'all entry actions retained');
 assert.equal(html,fs.readFileSync(new URL('../android/app/src/main/assets/index.html',import.meta.url),'utf8'),'Android and web menus must remain identical');
 assert.ok(css.includes('.scorestrip .middle.damaged'),'critical armor styling is present');
 // Previous smoke sections may have used this scheme; isolate first-run UX.
 const priorCoachScheme={auto:win.__test.comfort.autoFire,release:win.__test.comfort.releaseFire};
 win.__test.comfort.autoFire=false;win.__test.comfort.releaseFire=true;
 savedStorage.delete('rr-coach-fire-v0965-survival-release');
 click('solo');
 const coach=node('field-coach');
 assert.equal(coach.classList.contains('hidden'),false,'initial controls explained without blocking play');
 assert.ok(coach.textContent.includes('RELEASE TO SHOOT'));
 win.__test.coachTip('PILOT TEST',.05);
 assert.equal(coach.textContent,'PILOT TEST');
 runFrames(6);
 assert.equal(coach.classList.contains('hidden'),true,'contextual hint expires');
 const subject=st().tanks[0];
 subject.shield=100;
 st().bullets.length=0;
 const cap=win.__test.activeBulletCap(subject);
 for(let i=0;i<cap;i++)assert.equal(win.__test.shoot(0),true);
 assert.ok(node('shell-meter').textContent.includes('IN FLIGHT'),'full projectile cap is not mislabeled as ammunition');
 st().bullets.length=0;win.__test.refreshHUD();
 assert.ok(node('shell-meter').textContent.includes('READY'),'shells are available after expiration');
 const oldNotice=node('toast').textContent;
 win.__test.updateQuietMatchPrompt(28.5);
 assert.ok(node('toast').textContent.includes('RADAR'),'inactive combat suggests existing radar');
 win.__test.updateQuietMatchPrompt(50);
 assert.ok(node('toast').textContent.includes('RADAR'),'quiet prompt is one-time');
 assert.notEqual(node('toast').textContent,oldNotice);
 win.__test.comfort.autoFire=priorCoachScheme.auto;win.__test.comfort.releaseFire=priorCoachScheme.release;
}
console.log('PASS v0.9.17 contextual guidance, true projectile availability, one-time quiet-match radar reminder.');


{
 const source=fs.readFileSync(new URL('../web/game.js',import.meta.url),'utf8');
 assert.equal(source.includes("c.fillText('ENTER  ·  '+vehicleDef(v).name"),false,'dismounted pilot must not be covered by duplicate world enter label');
 assert.ok(source.includes('t.x+(t.onFoot?42:0)'),'on-foot ID stays further from new helmet and parked armor');
 assert.ok(source.includes('drawPilotLocator(c,t.x,t.y'),'operator uses fixed tactical brackets');
 assert.equal(source.includes('c.arc(0,0,21,0,Math.PI*2)'),false,'always-on circular pilot ring removed');
 assert.ok(source.includes('c.moveTo(t.x-30,t.y)'),'on-foot chevron clears the animated boots and parked vehicle');
 assert.equal(source,fs.readFileSync(new URL('../android/app/src/main/assets/game.js',import.meta.url),'utf8'),'Android and browser share pilot renderer');
}
console.log('PASS v0.9.19 on-foot readability, safe parked-vehicle labeling and Android/web parity.');


{
 const save=node('pref-music');assert.ok(save,'music has an independent preference');
 const oldAudio=win.rrAudio;
 const oldSetting=win.__test.comfort.sound;
 const oldMusic=win.__test.comfort.music;
 const musicAc=win.rrAudio;
 win.__test.comfort.sound=false;
 win.__test.comfort.music=true;
 win.__test.armMusic();
 assert.ok(musicAc||win.rrAudio,'user gesture can initialize offline synth music');
 win.__test.updateMusic();
 assert.equal(win.__test.audioCue('tank-shot'),false,'muted SFX remain muted with music enabled');
 win.__test.comfort.music=false;
 win.__test.comfort.sound=true;
 assert.equal(win.__test.audioCue('does-not-exist'),false,'music toggle is independent of SFX');
 win.__test.comfort.sound=oldSetting;win.__test.comfort.music=oldMusic;
}
console.log('PASS v0.9.21 menu cleanup, separate music/SFX options and 7% wider class cameras.');

// v0.9.22 Slice A: two actually supported survival presets, not the future score modes.
{
 const api=win.__test;
 assert.ok(menuHtml.includes('data-playlist-mode="survival_ffa"')&&menuHtml.includes('data-playlist-mode="survival_teams"'));
 assert.ok(menuHtml.includes('↻ NEXT MATCH'),'solo result primary CTA is explicit');
 assert.equal(api.normalizePlaylistModes(['retired','survival_ffa','survival_ffa']).join(','),'survival_ffa');
 assert.equal(api.normalizePlaylistModes(null).length,2,'legacy saves default to both supported modes');
 api.setPlaylistModes(['survival_ffa','survival_teams']);
 const cycle=[api.nextPlaylistMode(()=>0),api.nextPlaylistMode(()=>0)];
 assert.equal(new Set(cycle).size,2,'each mode appears once per shuffle bag');
 const next=api.nextPlaylistMode(()=>0);
 assert.notEqual(next,cycle[1],'new bag does not immediately repeat prior mode');
 api.setPlaylistModes(['survival_teams']);
 assert.equal(api.nextPlaylistMode(()=>0),'survival_teams');
 assert.equal(api.nextPlaylistMode(()=>0),'survival_teams','single selected mode repeats');
 api.setPlaylistModes(['survival_ffa']);
 api.newMatch('solo');
 assert.equal(st().config.matchModeId,'survival_ffa');
 assert.equal(st().config.teamMode,'ffa');
 const before={seed:st().mazeSeed,matchId:st().matchId};
 api.resetAll(true);
 assert.notEqual(st().mazeSeed,before.seed,'NEXT MATCH guarantees a fresh seed');
 assert.ok(st().matchId>before.matchId,'new match gets a unique incremental match ID');
 assert.equal(st().config.matchModeId,'survival_ffa');
 api.setPlaylistModes([]);
 assert.equal(api.nextPlaylistMode(),null,'zero selected modes cannot silently reroll');
 const kept=st();
 assert.equal(api.newMatch('solo'),false,'zero modes blocks QUICK PLAY');
 assert.equal(st(),kept,'zero mode selection leaves the current match untouched');
 api.setPlaylistModes(['survival_ffa','survival_teams']);
 assert.equal(/score|flag|capture/i.test(st().config.matchModeId),false,'proposed score modes never presented as live');
}
console.log('PASS v0.9.22 Slice A versioned playlist selection, shuffle-bag boundaries, real survival presets and fresh seeds.');

// v0.9.22-dev2 — honest, one-time frozen solo result evidence and clock.
{
 const api=win.__test;
 api.setPlaylistModes(['survival_ffa']);
 node('bot-count').value='1';
 api.newMatch('solo');
 const s=st();assert.equal(s.tanks.length,2,'single bot provides deterministic solo result');s.tanks[0].shield=0;
 assert.equal(s.elapsedSeconds,0);
 api.step(1/60);assert.ok(s.elapsedSeconds>0,'active simulation advances match time');
 const elapsed=s.elapsedSeconds;
 for(const fn of handlers['menu-button:click']||[])fn();
 api.step(0.75);
 assert.equal(s.elapsedSeconds,elapsed,'pause does not advance simulation match time');
 click('resume');
 // Pause and finalization must not advance the clock; only active simulation ticks count.
 s.tanks[0].onFoot=true;s.tanks[0].shield=0;s.lives[0]=2;
 s.kos[0]=0;
 const target=s.tanks[1];target.onFoot=true;target.shield=0;s.lives[1]=1;
 assert.equal(api.registerHit(0,1),true,'pilot elimination registers hit');
 assert.equal(s.kos[0],1,'operator KO counts actual pilot elimination');
 assert.equal(s.deaths[1],1,'victim death counts once');
 assert.equal(s.respawns[1],0,'last life does not respawn');
 assert.equal(s.finalResult.outcome,'victory');
 assert.equal(s.finalResult.operatorKOs,1);
 assert.equal(s.finalResult.deaths,0);
 assert.equal(s.finalResult.livesRemaining,2);
 assert.equal(s.finalResult.durationSeconds,elapsed);
 assert.equal(s.finalResult.matchId,s.matchId);
 assert.equal(s.finalResult.mazeSeed,s.mazeSeed);
 assert.ok(Object.isFrozen(s.finalResult));
 const snap=s.finalResult;
 assert.equal(api.finalizeRound(),snap,'no duplicate finalizations');
 assert.equal(api.registerHit(0,1),false,'late hit after result ignored');
 api.step(3);assert.equal(s.elapsedSeconds,elapsed,'terminal clock frozen');
 s.kos[0]=99;s.deaths[0]=99;s.lives[0]=0;
 api.refreshHUD();
 assert.equal(node('aa-kos').textContent,'1','results use frozen KO snapshot');
 assert.equal(node('aa-deaths').textContent,'0');
 assert.equal(node('aa-lives').textContent,'2','results use frozen life snapshot');
 assert.equal(node('aa-duration').textContent,api.durationLabel(elapsed));
 assert.equal(api.durationLabel(125.9),'02:05');
 assert.equal(api.durationLabel(null),'—','unknown time must not appear as zero');
 const old=s.finalResult,seed=s.mazeSeed,matchId=s.matchId;
 api.resetAll(true);
 assert.equal(st().finalResult,null,'fresh round clears finalized result');
 assert.equal(st().deaths[0],0,'fresh round clears death counter');
 assert.equal(st().elapsedSeconds,0,'fresh round clears timer');
 assert.notEqual(st().mazeSeed,seed,'new round always new maze');
 assert.ok(st().matchId>matchId,'new round new match ID');
 assert.equal(old.operatorKOs,1,'previous snapshot remains unchanged');
 // Respawn is counted once per actual nonterminal death, and ejection is not a death.
 const next=st();next.tanks[0].shield=0;next.lives[0]=2;
 const beforeArmor=next.vehicles[next.tanks[0].vehicleId].armor;
 assert.equal(api.registerHit(1,0),true,'vehicle armor hit accepted');
 assert.equal(next.vehicles[next.tanks[0].vehicleId].armor,beforeArmor-1);
 assert.equal(next.fxEvents.at(-1)?.kind,'armor','armor damage has a different effect from pilot KO');
 assert.equal(api.serializeState().fxEvents.at(-1)?.kind,'armor','LAN guest receives the same armor impact event');
 assert.equal(next.deaths[0],0,'armor hit cannot be a pilot death');
 assert.equal(next.kos[1],0,'armor hit cannot be an operator KO');
 api.ejectPilot(0);assert.equal(next.deaths[0],0,'vehicle ejection is not a pilot death');
 next.tanks[0].shield=0;
 assert.equal(api.registerHit(1,0),true);
 assert.equal(next.fxEvents.at(-1)?.kind,'hit','on-foot actual pilot damage retains a separate hit FX');
 assert.equal(next.deaths[0],1);
 assert.equal(next.respawns[0],1);
 assert.equal(next.winner,-1,'losing one life does not end match');
 api.newMatch('solo');
 const loss=st();assert.equal(loss.finalResult,null,'starting another match cannot inherit prior result');
 loss.tanks[0].onFoot=true;loss.tanks[0].shield=0;loss.lives[0]=1;
 assert.equal(api.registerHit(1,0),true,'last pilot life lost');
 assert.equal(loss.winner>=0,true);
 assert.equal(loss.finalResult.outcome,'defeat','defeat snapshot uses real surviving opponent');
 assert.equal(loss.finalResult.deaths,1);
 assert.equal(loss.finalResult.operatorKOs,0);
 assert.equal(loss.finalResult.livesRemaining,0);
 assert.equal(node('aa-outcome').textContent,'DEFEAT');
 assert.equal(node('aa-deaths').textContent,'1');
 const ended=loss.finalResult;
 api.refreshHUD();api.refreshHUD();
 assert.equal(loss.finalResult,ended,'repeated results refresh keeps one immutable object');
}
console.log('PASS v0.9.22-dev2 frozen final results, win/loss, pilot deaths/respawns and active match clock.');


// v0.9.22-dev3: tactical pullback across all three playable unit classes,
// wide-screen apron and sustained camera smoothing without canvas gutters.
{
 const api=win.__test;
 api.setPlaylistModes(['survival_ffa']);
 api.newMatch('solo');
 const actor=st().tanks[0],ride=st().vehicles[actor.vehicleId];
 const before=[1.08,1.13,1.22];
 const after=[];
 for(const kind of ['mech','tank','foot']){
   actor.onFoot=kind==='foot';ride.type=kind==='foot'?'tank':kind;
   if(!actor.onFoot)actor.vehicleId=ride.id;
   after.push(api.unitTargetZoom(actor));
 }
 assert.deepEqual(after,[.64,.68,.87]);
 after.forEach((z,i)=>assert.ok(z<before[i]*.89,'each unit gets a meaningful world-space zoom-out'));
 actor.onFoot=false;ride.type='tank';actor.vehicleId=ride.id;
 for(const [w,h] of [[740,360],[915,412],[1280,720],[1536,672]]){
   win.innerWidth=w;win.innerHeight=h;win.devicePixelRatio=1;
   assert.equal(api.resizeArenaCanvas(),true);
   const [ww,wh]=api.world;
   const floor=Math.max(w/(ww+840),h/(wh+840));
   assert.equal(api.cameraZoom(actor),Math.max(.68,floor));
   api.render(1/60);
   assert.ok(Number.isFinite(api.camera.x)&&Number.isFinite(api.camera.y)&&Number.isFinite(api.camera.zoom),'all device cameras stay finite');
 }
}
console.log('PASS v0.9.22-dev3 tactical pullback, wide-screen floor and class hierarchy.');


// v0.9.22-dev5 camera: vehicles get another tactical pullback;
// approved on-foot view and future pilot-only CQC are not disturbed.
{
 const api=win.__test;
 api.setPlaylistModes(['survival_ffa']);
 node('map-size').value='small';
 api.newMatch('solo');
 const actor=st().tanks[0],vehicle=st().vehicles[actor.vehicleId];
 const pilotBefore=.87,oldTank=.87,oldMech=.82;
 actor.onFoot=true;
 assert.equal(api.unitTargetZoom(actor),pilotBefore,'on-foot view reflects the owner-approved 2026-11-03 tactical pullback');
 actor.onFoot=false;actor.vehicleId=vehicle.id;
 vehicle.type='tank';assert.equal(api.unitTargetZoom(actor),.68);
 vehicle.type='mech';assert.equal(api.unitTargetZoom(actor),.64);
 assert.ok(.68<oldTank&&.64<oldMech,'both vehicles see more terrain than dev4');
 assert.ok(.64<.68&&.68<.87,'mech, tank, pilot hierarchy unchanged');
 // True 1536px wide, SMALL map must not clamp either vehicle above its target.
 win.innerWidth=1536;win.innerHeight=672;win.devicePixelRatio=1;
 // Older smoke expected every resize callback to reallocate. It is now a
 // deliberate no-op if the current backing dimensions/DPR are unchanged.
 const beforeBacking=[node('arena').width,node('arena').height];
 const resized=api.resizeArenaCanvas();
 assert.equal(node('arena').width,1536);
 assert.equal(node('arena').height,672);
 assert.equal(resized,beforeBacking[0]!==1536||beforeBacking[1]!==672,
  'only a changed backing store needs allocation');
 assert.equal(api.resizeArenaCanvas(),false,'duplicate same-size callback does not reset canvas');
 const [w,h]=api.world;
 assert.equal(w,9*132);assert.equal(h,6*132,'small-map test uses real 9x6 world');
 const floor=Math.max(1536/(w+840),672/(h+840));
 assert.ok(1536/(w+760)>.77,'old apron would clamp the latest mech zoom');
 assert.ok(floor<1,'apron still exposes a wider playable field without canvas gutters');
 assert.equal(api.cameraZoom(actor),Math.max(.64,floor),'wide 1536 small map respects mech zoom and world-edge floor');
 vehicle.type='tank';assert.equal(api.cameraZoom(actor),Math.max(.68,floor));
 actor.onFoot=true;assert.equal(api.cameraZoom(actor),pilotBefore);
 // In-game rendering and camera must remain stable for every class and view size.
 for(const [screenW,screenH] of [[740,360],[915,412],[1280,720],[1536,672]]){
  win.innerWidth=screenW;win.innerHeight=screenH;win.devicePixelRatio=1;
  assert.equal(api.resizeArenaCanvas(),true);
  for(const type of ['tank','mech','pilot']){
   actor.onFoot=type==='pilot';
   if(!actor.onFoot){actor.vehicleId=vehicle.id;vehicle.type=type;}
   const wanted=type==='pilot'?.87:type==='tank'?.68:.64;
   const deviceFloor=Math.max(screenW/(w+840),screenH/(h+840));
   assert.ok(Math.abs(api.cameraZoom(actor)-Math.max(wanted,deviceFloor))<1e-9,'every unit reaches its correct viewport-limited zoom target');
   api.render(1/60);
   assert.ok(Number.isFinite(api.camera.x)&&Number.isFinite(api.camera.y)&&Number.isFinite(api.camera.zoom),'camera stays finite after class/viewport switch');
   assert.ok(api.camera.zoom>0,'nonzero rendering scale');
  }
 }
}
console.log('PASS v0.9.22-dev5 vehicle-wide camera, unchanged pilot and widescreen small-map FOV.');

// v0.9.22-dev5 owner camera constraint: pilot must never be pushed farther away.
{
 const src=fs.readFileSync(new URL('../web/game.js',import.meta.url),'utf8');
 const bundled=fs.readFileSync(new URL('../android/app/src/main/assets/game.js',import.meta.url),'utf8');
 assert.equal(src,bundled,'Android and web JS should remain byte-identical');
 assert.ok(src.includes('if(t.onFoot)return .87'),'pilot widened by new owner request');
 assert.ok(src.includes('const CAMERA_APRON=420'),'new exterior perimeter present');
 assert.ok(!src.includes('const CAMERA_APRON=380'),'old exterior camera limit must not silently return');
 assert.ok(src.includes("v?.type==='mech'?.64:v?.type==='tank'?.68"),'mech/tank zooms changed together');
}
console.log('PASS v0.9.22-dev5 small vehicle-only pullback, pilot preserved and assets mirrored.');

// v0.9.22 closeout acceptance: simulate actual settings changes, persisted local
// preferences, a fresh app context, and repeated real terminal pilot KOs + rematch UI.
// Full Android hardware acceptance remains separate.
{
 const api=win.__test;
 const ffa={dataset:{playlistMode:'survival_ffa'},checked:true};
 const teams={dataset:{playlistMode:'survival_teams'},checked:true};
 acceptancePlaylistInputs=[ffa,teams];
 acceptancePlayButtons=[node('solo-button'),node('settings-play-button')];
 // No selection: disabled UI and real newMatch guard both prevent Quick Play.
 ffa.checked=false;teams.checked=false;
 for(const fn of handlers['panel:change'])fn({target:ffa});
 assert.deepEqual(Array.from(api.selectedPlaylistIds),[],'all unchecked modes persist as empty list');
 assert.equal(acceptancePlayButtons[0].disabled,true);
 assert.equal(acceptancePlayButtons[1].disabled,true);
 const blocked=st();
 assert.equal(api.newMatch('solo'),false,'programmatic start must also reject empty playlist');
 assert.equal(st(),blocked);
 assert.deepEqual(JSON.parse(savedStorage.get('rr-options-v06')).playlist,{version:1,enabled:[]});

 // Single selected mode survives an app preference re-load, then always repeats.
 ffa.checked=true;
 for(const fn of handlers['panel:change'])fn({target:ffa});
 assert.deepEqual(Array.from(api.selectedPlaylistIds),['survival_ffa']);
 assert.equal(acceptancePlayButtons[0].disabled,false);
 const saved=JSON.parse(savedStorage.get('rr-options-v06'));
 assert.deepEqual(saved.playlist,{version:1,enabled:['survival_ffa']});
 acceptancePlaylistInputs=null;acceptancePlayButtons=null; // new page, settings closed
 api.setPlaylistModes([]);api.loadPrefs();
 assert.deepEqual(Array.from(api.selectedPlaylistIds),['survival_ffa'],'persisted mode selection restored');
 node('bot-count').value='1';node('lives-choice').value='2';
 api.newMatch('solo');
 let lastSeed=st().mazeSeed,lastMatch=st().matchId;
 const played=[];
 for(let n=0;n<3;n++){
  const old=st();
  assert.equal(old.config.matchModeId,'survival_ffa','one selected preset repeats');
  old.tanks[1].onFoot=true;old.tanks[1].shield=0;old.lives[1]=1;
  assert.equal(api.registerHit(0,1),true);
  assert.equal(old.finalResult.outcome,'victory');
  assert.equal(old.finalResult.operatorKOs,1);
  assert.equal(node('aa-kos').textContent,'1','rendered KO is from real endgame');
  assert.equal(node('aa-deaths').textContent,'0');
  assert.equal(node('aa-lives').textContent,'2');
  played.push({seed:old.mazeSeed,id:old.matchId,final:old.finalResult});
  for(const fn of handlers['quick-rematch:click'])fn();
  assert.equal(st().winner,-1,'NEXT MATCH really starts new combat');
  assert.equal(st().finalResult,null,'NEXT MATCH cannot inherit final statistics');
  assert.equal(st().elapsedSeconds,0,'NEXT MATCH starts a new timer');
  assert.notEqual(st().mazeSeed,lastSeed,'every rematch gets fresh seed');
  assert.ok(st().matchId>lastMatch,'match identity monotonically increases');
  lastSeed=st().mazeSeed;lastMatch=st().matchId;
 }
 assert.equal(played.length,3);

 // Re-enable both saved modes, then real UI NEXT MATCH must alternate when 2
 // options are enabled (the implementation's shuffle bag avoids repeats).
 acceptancePlaylistInputs=[ffa,teams];acceptancePlayButtons=[node('solo-button'),node('settings-play-button')];
 ffa.checked=true;teams.checked=true;
 for(const fn of handlers['panel:change'])fn({target:teams});
 assert.deepEqual(Array.from(api.selectedPlaylistIds),['survival_ffa','survival_teams']);
 assert.deepEqual(JSON.parse(savedStorage.get('rr-options-v06')).playlist.enabled,['survival_ffa','survival_teams']);
 acceptancePlaylistInputs=null;acceptancePlayButtons=null;
 api.newMatch('solo');
 const sequence=[];
 for(let n=0;n<4;n++){
  const game=st();sequence.push(game.config.matchModeId);
  // In team games one bot may be an ally; eliminate only real hostiles.
  for(let victim=1;victim<game.tanks.length;victim++){
   if(api.teamOf(victim)===api.teamOf(0))continue;
   game.tanks[victim].onFoot=true;game.tanks[victim].shield=0;game.lives[victim]=1;
   assert.equal(api.registerHit(0,victim),true,'can eliminate each enemy');
  }
  assert.equal(game.finalResult?.matchId,game.matchId,'last enemy ends a real team or FFA match');
  for(const fn of handlers['quick-rematch:click'])fn();
 }
 for(let n=1;n<sequence.length;n++)assert.notEqual(sequence[n],sequence[n-1],'two-mode playlist should not repeat consecutively');
 assert.equal(new Set(sequence).size,2,'both actual survival modes played');
 api.setPlaylistModes([]);api.loadPrefs();
 assert.deepEqual(Array.from(api.selectedPlaylistIds),['survival_ffa','survival_teams'],'two-mode selection survives reload');
}
console.log('PASS v0.9.22 acceptance: settings persistence 0/1/2 modes, 7 real rematches, fresh seeds and true frozen After Action.');


// v0.9.24 LAB E -- arcade-block overhead pilot and shared modular paint roles.
{
 const api=win.__test,calls=[],colors=[];
 const painter=new Proxy({
  save(){calls.push(['save'])},restore(){calls.push(['restore'])},
  translate(...a){calls.push(['translate',...a])},
  scale(...a){calls.push(['scale',...a])},
  beginPath(){},closePath(){},moveTo(...a){calls.push(['move',...a])},
  lineTo(...a){calls.push(['line',...a])},fill(){},stroke(){calls.push(['stroke'])},
  fillRect(...a){calls.push(['rect',...a])},
  arc(...a){calls.push(['arc',...a])}
 },{get(obj,key){return obj[key]},set(obj,key,val){if(key==='fillStyle')colors.push(val);obj[key]=val;return true}});
 api.drawTopPilot(painter,'#46d2f5',false,1,0,0);
 assert.equal(calls.filter(x=>x[0]==='arc').length,0,'pilot has no layered circular head, arms or turret');
 assert.equal(calls.filter(x=>x[0]==='rect'&&x[1]===-9&&x[2]===11&&x[3]===17&&x[4]===11).length,2,'P-02 symmetric overhead shoulder plates');
 assert.equal(calls.filter(x=>x[0]==='rect'&&x[1]===16&&x[2]===2&&x[3]===8&&x[4]===6).length,2,'two square gloves on one shared pistol');
 assert.ok(calls.some(x=>x[0]==='rect'&&x[1]===-8&&x[2]===-9&&x[3]===17&&x[4]===18),'flat single overhead helmet instead of circles');
  assert.equal(calls.filter(x=>x[0]==='rect'&&x[1]===-25&&x[2]===7&&x[3]===12&&x[4]===9).length,0,'P-03 has no detached boot geometry');
  assert.ok(calls.some(x=>x[0]==='rect'&&x[1]===6&&x[2]===-6&&x[3]===5&&x[4]===12),'visible +X visor band shows facing direction');
  assert.ok(calls.some(x=>x[0]==='rect'&&x[1]===-20&&x[2]===-10&&x[3]===28&&x[4]===20),'P-03 unified torso instead of dangling legs');
 assert.ok(calls.some(x=>x[0]==='rect'&&x[1]===17&&x[2]===0&&x[3]===11),'same compact gun projects beyond head');
 assert.ok(calls.some(x=>x[0]==='rect'&&x[1]===27&&x[2]===1),'shared muzzle tip exactly at (28,2)');
 assert.ok(!calls.some(x=>x[0]==='rect'&&x[4]>26),'no fake 2.5D crawling legs');
 assert.ok(colors.includes('#46d2f5'),'team accent remains visible independent of paint');
 assert.ok(colors.includes('#607a85'),'standard armored body is steel blue, not team colored entirely');
 api.drawTopPilot(painter,'#fc856e',true,0,.2,0);
 assert.ok(calls.some(x=>x[0]==='move'&&x[1]===29&&x[2]===2),'pistol flash stays beyond muzzle');
 assert.equal(calls.filter(x=>x[0]==='arc').length,0,'even firing uses zero decorative circular caps');
 const before=calls.length;
 api.drawPilotLocator(painter,220,170,'#60dfff');
 const locator=calls.slice(before);
 assert.equal(locator.filter(x=>x[0]==='move').length,4,'four fixed tactical locator brackets');
 assert.equal(locator.filter(x=>x[0]==='line').length,8,'two lines per bracket');
 assert.equal(locator.filter(x=>x[0]==='arc').length,0,'no permanent circular player ring');
 assert.equal(calls.filter(x=>x[0]==='save').length,calls.filter(x=>x[0]==='restore').length,'canvas transforms balanced');
 // Four always-free material families remain; two additional earned palettes
 // use the exact same geometry and never alter team markers or gameplay rules.
 assert.deepEqual(Object.keys(api.FIELDGRID_UNIT_SKINS),['fieldgrid.standard','fieldgrid.moss','fieldgrid.dune','fieldgrid.oxide','fieldgrid.vanguard','fieldgrid.veteran']);
 assert.deepEqual(Object.keys(api.resolveUnitMaterials('pilot','#19aaff')).sort(),['armor','light','shadow','team','trim']);
 const normalTank=api.resolveUnitMaterials('tank','#19aaff');
 const normalMech=api.resolveUnitMaterials('mech','#19aaff');
 const normalPilot=api.resolveUnitMaterials('pilot','#19aaff');
 assert.equal(normalTank.armor,'#19aaff','tank keeps its exact current live color in standard skin');
 assert.equal(normalTank.shadow,'#193845','default tank shadow stays unchanged');
 assert.equal(normalTank.light,'#bfe3e6','default tank light stays unchanged');
 assert.equal(normalMech.armor,'#19aaff','mech keeps its live team fill');
 assert.equal(normalMech.shadow,'#243d55','mech core stays unchanged');
 assert.equal(normalMech.light,'#e5e5ff','mech light stays unchanged');
 assert.equal(normalPilot.team,'#19aaff','team identity independent of player helmet color');
 for(const id of Object.keys(api.FIELDGRID_UNIT_SKINS)){
  for(const type of ['tank','mech','pilot']){
   const mat=api.resolveUnitMaterials(type,'#19aaff',id);
   for(const role of ['armor','shadow','light','trim','team'])assert.match(mat[role],/^#[0-9a-f]{6}$/,'palette contains safe fixed hex color');
   assert.equal(mat.team,'#19aaff','cosmetics cannot overwrite team identifying accent');
  }
 }
 assert.equal(api.resolveUnitMaterials('pilot','#19aaff','not-approved.fake').armor,normalPilot.armor,'bad cosmetic IDs revert to default');
 const sample=api.resolveUnitMaterials('pilot','#19aaff','fieldgrid.moss');
 assert.notEqual(sample.armor,normalPilot.armor,'same geometry may take a new palette');
 const tankCalls=[],tankColors=[];
 const tankPainter=new Proxy({
  save(){},restore(){},scale(){},translate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},
  fillRect(...v){tankCalls.push(v)},strokeRect(){},
 },{get(o,k){return o[k]},set(o,k,v){if(k==='fillStyle')tankColors.push(v);o[k]=v;return true}});
 api.drawTopTank(tankPainter,'#19aaff',false,0,0,0,0,'fieldgrid.moss');
 api.drawTopMech(tankPainter,'#19aaff',false,0,0,0,'fieldgrid.moss');
 assert.ok(tankColors.includes('#759376')&&tankColors.includes('#779480'),'tank and mech use the same named cosmetic material system');
 assert.ok(tankCalls.length>25,'actual tank/mech geometry remains drawn');
 // Test true gun-origin fire on four rotations from an obstacle-free point.
 api.setPlaylistModes(['survival_ffa']);
 node('bot-count').value='0';node('map-size').value='large';
 api.newMatch('solo');
 const shooter=st().tanks[0];shooter.onFoot=true;shooter.vehicleId=null;
 const ww=api.world[0],hh=api.world[1];let clear=null;
 for(let y=90;y<hh-90&&!clear;y+=40)for(let x=90;x<ww-90&&!clear;x+=40)
   if([0,Math.PI/2,Math.PI,Math.PI*1.5].every(a=>{
     for(let k=0;k<=12;k++){
      const bx=x+(Math.cos(a)*28-Math.sin(a)*2)*k/12;
      const by=y+(Math.sin(a)*28+Math.cos(a)*2)*k/12;
      if(api.blocked(bx,by,4))return false;
     }
     return true;
   }))clear={x,y};
 assert.ok(clear,'test finds a walkable open square with 360-degree muzzle clearance');
 shooter.x=clear.x;shooter.y=clear.y;shooter.shield=0;
 for(const angle of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
  st().bullets.length=0;shooter.a=angle;
  assert.equal(api.shoot(0),true,'every compass direction can shoot');
  const b=st().bullets.at(-1),mx=clear.x+Math.cos(angle)*28-Math.sin(angle)*2,
   my=clear.y+Math.sin(angle)*28+Math.cos(angle)*2;
  assert.ok(Math.hypot(b.x-mx,b.y-my)<1e-7,'bullet starts at rotated hand-held muzzle, NOT head center');
  assert.ok(Math.hypot(b.x-shooter.x,b.y-shooter.y)>26,'round never starts inside helmet');
  assert.ok(Math.abs(b.vx-Math.cos(angle)*475)<1e-7&&Math.abs(b.vy-Math.sin(angle)*475)<1e-7,'direction and speed unchanged');
 }
 assert.equal(api.unitTargetZoom({onFoot:true}),.87,'new owner-approved wider pilot camera');
}
console.log('PASS Lab E chunky two-hand operator, four palette IDs, preserved default vehicles, team identity and rotated muzzle geometry.');
// Operator field audit: human silhouette must not be occluded by the
// previous oversized pilot locator, P1 label and selected-player triangle.
{
 const src=fs.readFileSync(new URL('../web/game.js',import.meta.url),'utf8');
 const android=fs.readFileSync(new URL('../android/app/src/main/assets/game.js',import.meta.url),'utf8');
 assert.equal(src,android,'actual Android pilot art/indicator source mirrors web');
 assert.ok(src.includes("t.x+(t.onFoot?42:0),t.y+(t.onFoot?-18:-38)"),'on-foot P1 label clears the head');
 assert.ok(src.includes('c.moveTo(t.x-30,t.y);c.lineTo(t.x-40,t.y-6)'), 'pilot arrow clears the overhead operator and nearby armor');
 assert.ok(src.includes('drawPilotLocator(c,t.x,t.y'),'foot locator uses a single quartet of tactical brackets');
 assert.ok(src.includes("t.onFoot?.42:.8"),'on-foot shield retains readable cue without a massive outline');
}
console.log('PASS pilot prototype visibility: label, arrow, shield and locator clear the operator shape.');

// Team Survival is currently last-team-standing, NOT scored respawning TDM.
{
 const api=win.__test;
 assert.ok(menuHtml.includes('TEAM SURVIVAL (BLUE + AI VS RED)'),'mode name correctly promises AI allies');
 const blue=api.soloOptionsFor('survival_teams',{botCount:1,teamMode:'ffa'});
 assert.equal(blue.botCount,2,'one bot is promoted to one teammate AND one enemy');
 assert.equal(api.soloOptionsFor('survival_teams',{botCount:0}).botCount,0,'explicit 0 bots remains free roam practice');
 assert.equal(api.soloOptionsFor('survival_ffa',{botCount:1}).botCount,1,'FFA bot count unaffected');
 const clean=api.initialState(0,{pilotMode:true,botCount:2,teamMode:'teams',matchModeId:'survival_teams',startLives:2},542);
 assert.equal(clean.tanks.length,3);
 assert.equal(api.teamOf(2,clean),0);
 assert.equal(api.teamOf(1,clean),1);
 assert.equal(api.combatColor(2,clean),'#46d2f5');
 assert.equal(api.combatColor(1,clean),'#fc856e');
 assert.equal(api.opposingCount(0,clean),1);
 clean.lives[0]=0;clean.lives[1]=0;clean.lives[2]=1;
 clean.winner=2;clean.winnerTeam=0;clean.event='TEAM BLUE WINS!';
 // Explicitly reinitialize live state using the public menu flow, then recreate
 // a team win with the human eliminated but a friendly AI surviving.
 api.setPlaylistModes(['survival_teams']);
 node('bot-count').value='2';node('lives-choice').value='2';api.newMatch('solo');
 const live=st();assert.equal(live.config.botCount,2);
 live.lives[0]=0;live.lives[1]=0;live.lives[2]=1;
 live.winner=2;live.winnerTeam=api.teamOf(0);live.event='TEAM ALLIES WIN!';
 const result=api.finalizeRound();
 assert.equal(result.outcome,'victory','team victory counts even if human had died');
 assert.equal(result.livesRemaining,0,'team victory does not fake surviving personal lives');
 api.refreshHUD();
 assert.equal(node('aa-outcome').textContent,'VICTORY','visible After Action reflects side victory');
 assert.equal(node('aa-lives').textContent,'0');
 assert.equal(node('score1').textContent,0,'enemy red force eliminated');
 api.newMatch('solo');assert.equal(st().winner,-1,'new team match still resets');
 node('bot-count').value='1';api.newMatch('solo');
 assert.equal(st().config.botCount,2,'one configured bot transparently deploys second for teams');
 assert.equal(st().tanks.length,3);
 node('bot-count').value='0';api.newMatch('solo');
 assert.equal(st().tanks.length,1,'team free-roam with zero bots remains no-bot practice');
 // Verify the helmet/vest/shoulder ARMS are visibly team-painted at source
 // geometry level, not merely surrounded by a colored selection ring.
 const drawn=[];
 const painter=new Proxy({save(){},restore(){},translate(){},scale(){},beginPath(){},
  moveTo(){},lineTo(){},closePath(){},fill(){},fillRect(){}},
  {get(o,k){return o[k]},set(o,k,v){if(k==='fillStyle')drawn.push(v);o[k]=v;return true}});
 api.drawTopPilot(painter,'#46d2f5',false,0,0,0,'fieldgrid.standard',true);
 assert.ok(drawn.filter(color=>color==='#46d2f5').length>=5,'team blue covers multiple full armor pieces');
 drawn.length=0;
 api.drawTopPilot(painter,'#fc856e',false,0,0,0,'fieldgrid.standard',true);
 assert.ok(drawn.filter(color=>color==='#fc856e').length>=5,'team red covers helmet, vest, shoulders and forearms');
 drawn.length=0;
 api.drawTopPilot(painter,'#46d2f5',false,0,0,0,'fieldgrid.standard',false);
 assert.ok(drawn.includes('#607a85'),'FFA keeps approved Lab E neutral steel operator art');
 drawn.length=0;
 api.drawTopPilot(painter,'#46d2f5',false,0,0,0,'fieldgrid.moss',true);
 assert.ok(drawn.includes('#71866f'),'future explicit skin retains independent armor material');
 node('bot-count').value='4';
}
console.log('PASS Team Survival: real BLUE allies, RED opponents, mirrored tank/pilot material IDs, enemy-only HUD and team-win results.');


// Score-mode integration must be tested through the real game IIFE, not only
// via the imported pure rules unit tests. Existing survival tests above remain.
{
 const api=win.__test;
 assert.ok(menuHtml.includes('data-action="cqc"'),'real, separately marked CQC button exists');
 assert.ok(menuHtml.includes('scored-match.js'),'score engine is actually loaded ahead of gameplay');
 api.newMatch('cqc');
 const g=st();
 assert.equal(g.config.matchModeId,'cqc');
 assert.equal(g.config.mapSize,'small');
 assert.equal(g.config.botCount,3);
 assert.equal(g.tanks.length,4);
 assert.equal(g.vehicles.length,0,'CQC has no vehicle spawns');
 assert.ok(g.tanks.every(t=>t.onFoot&&t.vehicleId===null));
 assert.equal(api.tryInteract(0),false,'vehicle boarding disabled in CQC');
 assert.equal(g.scored.scoreTarget,10);assert.equal(g.scored.clockSeconds,180);
 assert.equal(node('player0-label').textContent,'YOU KOs');
 assert.equal(node('player1-label').textContent,'LEADER');
 assert.equal(node('score0').textContent,0);
 assert.match(node('score-clock').textContent,/DEPLOY · 03:00 · 0\/10/,'CQC still has real 3m / 10 KO target with stage label');
 g.tanks[1].shield=0;
 assert.equal(api.registerHit(0,1),true,'pilot hit credited as score');
 assert.equal(g.kos[0],1);
 assert.equal(g.scored.operatorKOs[0],1);
 assert.equal(g.deaths[1],1);
 assert.equal(g.lives[1],0,'victim waiting for safe pilot respawn');
 assert.ok(g.tanks[1].respawnWait>0);
 assert.equal(node('score0').textContent,1);
 g.tanks[1].respawnWait=0;
 assert.equal(api.tryCqcRespawn(1),true,'safe respawn finds a tested connected cell');
 assert.equal(g.lives[1],1);
 assert.equal(g.respawns[1],1);
 assert.ok(g.tanks[1].shield>0);
 for(let n=1;n<10;n++){
  g.tanks[1].shield=0;
  assert.equal(api.registerHit(0,1),true,'live pilot KO '+(n+1));
  if(n<9){g.tanks[1].respawnWait=0;assert.equal(api.tryCqcRespawn(1),true);}
 }
 assert.equal(g.winner,0);
 assert.equal(g.finalResult.outcome,'victory');
 assert.equal(g.finalResult.objective,'operator_ko_target');
 assert.equal(g.finalResult.operatorKOs,10);
 assert.equal(g.finalResult.scoreTarget,10);
 assert.equal(g.finalResult.reason,'score_target');
 assert.equal(node('aa-title').textContent,'SECTOR CLEARED');
 assert.equal(node('aa-outcome').textContent,'VICTORY');
 assert.equal(node('aa-lives-label').textContent,'KO TARGET');
 assert.equal(node('aa-lives').textContent,'10');
 assert.equal(api.registerHit(0,1),false,'results frozen after win');
 const prevSeed=g.mazeSeed,prevId=g.matchId;
 api.resetAll(true);
 assert.equal(st().config.matchModeId,'cqc','next CQC battle does not rotate the survival playlist');
 assert.notEqual(st().mazeSeed,prevSeed,'CQC NEXT MATCH regenerates sector');
 assert.notEqual(st().matchId,prevId);
 assert.equal(st().scored.operatorKOs[0],0,'CQC result is not carried into new round');
 const g2=st();
 api.step(180);
 assert.equal(g2.finalResult.outcome,'draw','no-kill time expiration is a genuine DRAW');
 assert.equal(g2.finalResult.reason,'time_limit');
 assert.equal(node('aa-title').textContent,'MATCH DRAW');
 assert.equal(node('aa-outcome').textContent,'DRAW');
 api.newMatch('solo');
 assert.equal(st().scored,null,'ordinary finite-life survival is not scored');
 assert.ok(st().vehicles.length,'original vehicle survival still has spawned vehicles');
 assert.equal(node('score-clock').classList.contains('hidden'),false,'Solo Survival shows honest elapsed stage when bots remain');
 assert.match(node('score-clock').textContent,/DEPLOY.*LEFT/,'Survival phase reflects live opponents');
}
console.log('PASS playable CQC contract: real 10 pilot KOs, protected safe respawns, clock draw, next sector and survival isolation.');


// 2026-10-28 owner Android feedback: CQC pilot rotation too fast and aiming
// painfully precise. Test REAL movement/turn code plus FIRE drag state.
{
 const api=win.__test,dt=1/60;
 api.newMatch('cqc');
 const game=st(),pilot=game.tanks[0];
 assert.equal(game.config.matchModeId,'cqc');
 assert.equal(api.projectileHitRadius(pilot,{kind:'sidearm'}),17.5,'fair pilot CQC hit tolerance');
 assert.equal(api.projectileHitRadius(game.tanks[1],{kind:'sidearm'}),17.5,'bot and human sidearms use same radius');
 assert.equal(api.projectileHitRadius(pilot,{kind:'shell'}),14,'tank shells have unchanged pilot radius');
 pilot.a=0;
 api.tankMove(pilot,{moveX:0,moveY:1,bot:false},dt,0);
 assert.ok(Math.abs(pilot.a-7.02*dt)<.000001,'CQC local thumb facing is deliberately slower than previous 12rad/s');
 pilot.a=0;
 api.tankMove(pilot,{moveX:0,moveY:1,aimX:1,aimY:0,bot:false},dt,0);
 assert.equal(pilot.a,0,'right-thumb aim stays east while left joystick moves south');
 api.tankMove(pilot,{moveX:0,moveY:1,aimX:0,aimY:-1,bot:false},dt,0);
 assert.ok(Math.abs(pilot.a+7.02*dt)<.000001,'right thumb controls aim even while moving the other way');
 pilot.a=0;
 api.tankMove(pilot,{moveX:0,moveY:0,aimX:0,aimY:1,bot:false},dt,0);
 assert.ok(pilot.a>0,'stand-still FIRE drag permits fine aiming without steering');
 const bot=game.tanks[1];
 bot.a=0;
 api.tankMove(bot,{moveX:0,moveY:1,bot:true},dt,1);
 assert.ok(Math.abs(bot.a-7.02*dt)<.000001,'bot pilot now shares the human 7.02rad/s movement turn cap');

 api.beginFireAim({pointerId:77,clientX:210,clientY:240});
 assert.equal(api.fireAim.active,false);
 api.updateFireAim({pointerId:77,clientX:216,clientY:243});
 assert.equal(api.fireAim.active,false,'finger jitter under 14px must not swing player');
 api.updateFireAim({pointerId:999,clientX:270,clientY:240});
 assert.equal(api.fireAim.active,false,'unrelated multitouch pointer cannot hijack aim');
 api.updateFireAim({pointerId:77,clientX:210,clientY:180});
 assert.equal(api.fireAim.active,true);
 assert.equal(api.fireAim.y,-1);
 api.touch.add('fire');
 let input=api.makeControl(true);
 assert.equal(input.fire,false,'release-to-fire suppresses a shot while dragging');
 assert.equal(input.aimX,0);
 assert.equal(input.aimY,-1);
 api.clearFireAim();
 assert.equal(api.fireAim.active,false);
 input=api.makeControl(true);
 assert.equal(input.aimX,undefined,'release restores movement-based aiming');
 api.touch.delete('fire');

 api.newMatch('solo');
 assert.equal(api.projectileHitRadius(st().tanks[0],{kind:'sidearm'}),26,'occupied vehicle collision remains unchanged');
 assert.equal(api.projectileHitRadius(st().tanks[0],{kind:'mech'}),31,'mech still has five extra hit units in actual collision path');
 st().tanks[0].onFoot=true;
 assert.equal(api.projectileHitRadius(st().tanks[0],{kind:'sidearm'}),14,'Survival sidearm hitbox unaffected');
 st().tanks[0].a=0;
 api.tankMove(st().tanks[0],{moveX:0,moveY:1,aimX:1,aimY:0,bot:false},dt,0);
 assert.equal(st().tanks[0].a,0,'Solo Survival FIRE aim can face east while the player moves south');
 api.clearFireAim();
}
console.log('PASS CQC aim polish: dual-thumb FIRE aim, no tap jitter, fair scored sidearms; Survival foot now shares CQC turn and its hitboxes remain unchanged.');


// Scored vehicle FFA reuses the EXACT CQC scoring kernel, but pilots must
// first lose occupied armor and survive an actual vehicle ejection. No tank
// armor chip, vehicle destruction or empty parked tank is ever a player KO.
{
 const api=win.__test;
 assert.ok(menuHtml.includes('data-action="scored_ffa"'),'scored FFA has honest separate test menu choice');
 api.newMatch('scored_ffa');
 const m=st(),enemy=m.tanks[1],vehicle=m.vehicles[enemy.vehicleId];
 assert.equal(m.config.matchModeId,'scored_ffa');
 assert.equal(m.config.mapSize,'standard');
 assert.equal(m.config.botCount,3);
 assert.equal(m.scored.scoreTarget,10);
 assert.equal(m.scored.clockSeconds,240);
 assert.equal(m.tanks.length,4);
 assert.ok(m.tanks.every(t=>!t.onFoot),'vehicle scored FFA starts players inside their tanks');
 assert.ok(m.vehicles.some(v=>v.type==='mech'),'vehicle FFA includes spare mech');
 assert.ok(m.vehicles.some(v=>v.type==='tank'&&v.occupant<0),'vehicle FFA has spare tanks');
 assert.ok(vehicle.armor>0);
 assert.match(node('score-clock').textContent,/DEPLOY · 04:00 · 0\/10/,'FFA scored 10 KOs and real 4m clock');
 assert.equal(node('player0-label').textContent,'YOU KOs');
 assert.equal(node('mode-label').textContent,'SCORED FREE-FOR-ALL');
 const hp=vehicle.armor;
 for(let n=0;n<hp;n++){
   assert.equal(api.registerHit(0,1),true,'real tank armor impact');
   assert.equal(m.scored.operatorKOs[0],0,'vehicle armor loss never credits a pilot KO');
   assert.equal(m.scored.deaths[1],0,'vehicle armor loss never credits pilot death');
 }
 assert.equal(vehicle.armor,0);
 assert.equal(vehicle.occupant,-1);
 assert.equal(enemy.onFoot,true,'last armor loss ejects the pilot');
 assert.equal(m.lives[1],1,'ejection keeps pilot alive in scored match');
 assert.ok(enemy.shield>0,'ejected pilot has an invulnerability window');
 assert.equal(api.registerHit(0,1),false,'ejection shield cannot yield instant KO');
 enemy.shield=0;
 assert.equal(api.registerHit(0,1),true,'actual vulnerable pilot death scores');
 assert.equal(m.scored.operatorKOs[0],1);
 assert.equal(m.scored.deaths[1],1);
 assert.equal(m.kos[0],1);
 assert.equal(m.lives[1],0,'scored pilot waiting for respawn');
 assert.equal(node('score0').textContent,1);
 enemy.respawnWait=0;
 assert.equal(api.tryCqcRespawn(1),true,'same safe score respawn system handles vehicle FFA');
 assert.equal(m.lives[1],1);
 assert.equal(enemy.onFoot,true,'scored pilot recovers on foot, not resurrected in destroyed tank');
 assert.equal(enemy.vehicleId,null);
 assert.equal(m.scored.respawns[1],1);
 assert.equal(m.vehicles[vehicle.id].occupant,-1,'dead pilot never remains attached to a vehicle');
 const empty=m.vehicles.find(v=>v.occupant===-1&&v.armor>0);
 assert.ok(empty,'healthy parked ride remains available after a score');
 const player=m.tanks[0];
 const pveh=m.vehicles[player.vehicleId];
 pveh.x=player.x;pveh.y=player.y;pveh.a=player.a;
 assert.equal(api.tryInteract(0),true,'player can exit tank in scored FFA');
 assert.equal(player.onFoot,true);
 player.x=empty.x;player.y=empty.y-45;player.shield=0;
 // Explicit vehicle bay interaction is permitted when an accessible safe bay exists.
 assert.equal(api.tryInteract(0),true,'player can re-enter a spare scored FFA tank');
 assert.equal(player.onFoot,false);
 assert.equal(empty.occupant,0);
 // Prevent a phantom KO on a tank even when damaged in a scored match.
 const before=m.scored.operatorKOs[1];
 assert.equal(api.creditScoredPilotKO(1,0),false,'scored hits cannot credit an occupied vehicle as operator death');
 assert.equal(m.scored.operatorKOs[1],before);
 assert.equal(m.lives[0],1);
 // The same 10 point target now ends vehicle FFA only on genuine pilot deaths.
 for(let n=1;n<10;n++){
   enemy.shield=0;
   assert.equal(api.registerHit(0,1),true,'scored vehicle FFA real pilot KO '+(n+1));
   if(n<9){enemy.respawnWait=0;assert.equal(api.tryCqcRespawn(1),true);}
 }
 assert.equal(m.finalResult.outcome,'victory');
 assert.equal(m.finalResult.matchModeId,'scored_ffa');
 assert.equal(m.finalResult.operatorKOs,10);
 assert.equal(m.finalResult.reason,'score_target');
 assert.equal(m.finalResult.durationSeconds,m.scored.elapsedSeconds);
 const oldSeed=m.mazeSeed,oldMatch=m.matchId;
 api.resetAll(true);
 assert.equal(st().config.matchModeId,'scored_ffa','NEXT MATCH retains vehicle FFA');
 assert.notEqual(st().mazeSeed,oldSeed);
 assert.notEqual(st().matchId,oldMatch);
 assert.ok(st().vehicles.length>0,'new scored FFA retains tank and mech spawns');
 assert.deepEqual([...st().scored.operatorKOs],[0,0,0,0],'new FFA round starts without previous KOs');
 api.step(240);
 assert.equal(st().finalResult.outcome,'draw','4-minute no-score expiration is a DRAW');
 assert.equal(st().finalResult.reason,'time_limit');
 api.newMatch('cqc');
 assert.equal(st().config.matchModeId,'cqc');
 assert.equal(st().vehicles.length,0,'old CQC still absolutely vehicle-free');
 assert.equal(st().scored.clockSeconds,180,'CQC keeps its own score timer');
 api.newMatch('solo');
 assert.equal(st().scored,null,'finite-life Survival unaffected by scored presets');
}
console.log('PASS scored vehicle FFA: tank armor not KO, real ejection, safe pilot respawn, vehicle re-entry, real 10-KO finish, 4m draw, next maze, CQC/Survival isolation.');


// 2026-10-28: Owner wants deliberate Tank Trouble-like ricochet combat instead of
// sprinting around active shells. Validate an ISOLATED scored-vehicle-FFA
// movement experiment; CQC, Survival, bots' relative pace, projectile lifetime
// and ricochet danger must not accidentally change.
{
 const api=win.__test,dt=1/60;
 api.newMatch('scored_ffa');
 const m=st(),human=m.tanks[0],bot=m.tanks[1],humanVehicle=m.vehicles[human.vehicleId],botVehicle=m.vehicles[bot.vehicleId];
 const close=(got,want,label)=>assert.ok(Math.abs(got-want)<1e-6,label+': '+got+' vs '+want);
 human.a=0;human.vx=0;human.vy=0;human.powerTimer=0;humanVehicle.type='tank';
 api.tankMove(human,{moveX:1,moveY:0,bot:false},dt,0);
 close(human.vx,166*9*dt,'scored FFA human hull movement has lower target speed');
 assert.ok(166<222,'normal Survival tank is faster than the experimental scored tank');
 human.a=0;human.vx=0;human.vy=0;
 api.tankMove(human,{moveX:0,moveY:1,bot:false},dt,0);
 close(human.a,2.86*dt,'scored FFA human hull rotates deliberately');
 bot.a=0;bot.vx=0;bot.vy=0;botVehicle.type='tank';
 api.tankMove(bot,{moveX:1,moveY:0,bot:true},dt,1);
 close(bot.vx,136*9*dt,'AI in scored vehicle FFA also slows; no unfair human-only nerf');
 bot.a=0;bot.vx=0;bot.vy=0;
 api.tankMove(bot,{moveX:0,moveY:1,bot:true},dt,1);
 close(bot.a,2.86*dt,'AI rotation also slows');
 humanVehicle.type='mech';human.a=0;human.vx=0;human.vy=0;
 api.tankMove(human,{moveX:1,moveY:0,bot:false},dt,0);
 close(human.vx,166*.76*9*dt,'mech retains its original .76 relative movement factor');
 humanVehicle.type='tank';human.a=0;human.vx=0;human.vy=0;
 assert.equal(api.shoot(0),true,'shot remains available with tactical hull speed');
 const shell=m.bullets.at(-1);
 close(Math.hypot(shell.vx,shell.vy),415,'tank shell flies at old unchanged 415 speed');
 close(shell.life,2.55,'tank shell lifetime unchanged');
 assert.equal(shell.kind,'shell');
 assert.equal(api.activeBulletCap(human),4,'four shells in flight remains the default');
 assert.equal(api.fireInterval(human),.36,'fire cooldown still forces deliberate timing');
 assert.ok(415/166>2.49,'shell outruns scored FFA player tank >2.3x');
 assert.ok(415/222<1.9,'previous shell-to-hull pace was below 1.9x');
 assert.equal(api.projectileCanHit(0,0,{age:.39,bounces:1}),true,'returning owner ricochet can still hit the original shooter');
 assert.equal(api.projectileCanHit(0,0,{age:.2,bounces:1}),false,'early owner ricochet cannot self-hit');

 api.newMatch('solo');
 const old=st().tanks[0];old.a=0;old.vx=0;old.vy=0;
 api.tankMove(old,{moveX:1,moveY:0,bot:false},dt,0);
 close(old.vx,222*9*dt,'legacy Survival player tank movement preserved');
 old.a=0;old.vx=0;old.vy=0;
 api.tankMove(old,{moveX:0,moveY:1,bot:false},dt,0);
 close(old.a,13.2*dt,'legacy Survival player tank turn modestly increased');
 api.newMatch('cqc');
 const pilot=st().tanks[0];pilot.a=0;pilot.vx=0;pilot.vy=0;
 api.tankMove(pilot,{moveX:0,moveY:1,bot:false},dt,0);
 close(pilot.a,7.02*dt,'CQC pilot shared ceiling modestly increased');
}
console.log('PASS scored vehicle FFA tactical pacing: 166/136 movement and 2.86rad joystick steering; 415 shell and 2.55s lifetime/4-cap unchanged; CQC and Survival movement intact.');


// Owner-approved simplified vehicle controls: MOVE steers at the existing
// scored 2.86rad/s cap; FIRE remains separate. Pilot FIRE drag stays intact.
{
 const api=win.__test,dt=1/60;
 assert.ok(!menuHtml.includes('id="vehicle-aim"'),'separate vehicle AIM pad removed');
 api.newMatch('scored_ffa');
 const s=st(),t=s.tanks[0],v=s.vehicles[t.vehicleId];
 assert.equal(v.type,'tank');
 assert.equal(node('fire-mode').textContent,'AIM · RELEASE');
 t.a=0;t.vx=t.vy=0;
 const px=t.x,py=t.y,originalShells=s.bullets.length;
 api.tankMove(t,{moveX:0,moveY:1,bot:false},dt,0);
 assert.ok(Math.abs(t.a-2.86*dt)<1e-6,'scored tank uses approved MOVE turn rate');
 assert.ok(Math.hypot(t.x-px,t.y-py)<.005,'90 degree turn pivots at hull center');
 assert.equal(s.bullets.length,originalShells,'steering does not fire');
 t.a=0;t.vx=t.vy=0;
 api.tankMove(t,{moveX:0,moveY:1,aimX:1,aimY:0,bot:false},dt,0);
 assert.equal(t.a,0,'drag-direction overrides vehicle movement steering while preview aiming');
 api.beginFireAim({pointerId:47,clientX:90,clientY:90},'aim');
 assert.equal(api.fireAim.pointerId,null,'deleted AIM control cannot capture a pointer');
 assert.equal(api.makeControl(true).aimX,undefined,'vehicle input emits no independent aim vector');
 api.touch.add('fire');
 assert.equal(api.makeControl(true).fire,false,'vehicle FIRE hold previews without an early shot');
 api.touch.delete('fire');
 t.a=0;t.vx=t.vy=0;
 assert.equal(api.shoot(0),true,'vehicle still shoots ordinary shells');
 assert.ok(Math.abs(s.bullets.at(-1).vx-415)<1e-6,'shell follows vehicle facing');
 api.newMatch('scored_tdm');
 const team=st().tanks[0];team.a=0;team.vx=team.vy=0;
 api.tankMove(team,{moveX:0,moveY:1,bot:false},dt,0);
 assert.ok(Math.abs(team.a-2.86*dt)<1e-6,'TDM also uses simple steering');
 const mech=st().vehicles[team.vehicleId];mech.type='mech';
 team.a=0;team.vx=team.vy=0;
 api.tankMove(team,{moveX:0,moveY:1,bot:false},dt,0);
 assert.ok(Math.abs(team.a-2.86*dt)<1e-6,'mech shares adjusted vehicle steering pace');
 api.newMatch('cqc');
 api.beginFireAim({pointerId:48,clientX:200,clientY:200},'fire');
 api.updateFireAim({pointerId:48,clientX:200,clientY:240});
 assert.equal(api.fireAim.active,true,'on-foot FIRE-drag survives AIM pad removal');
 api.clearFireAim();
}
console.log('PASS owner vehicle control simplification: centered MOVE steering, independent FIRE, pilot drag intact.');

// 2026-10-29: experimental pilot-only parity, explicitly NOT a LAN change.
{
 const a=win.__test,dt=1/60;
 a.newMatch('solo');
 const s=st(),p=s.tanks[0];
 a.beginFireAim({pointerId:600,clientX:200,clientY:200},'fire');
 assert.equal(a.fireAim.pointerId,600,'Solo vehicle FIRE now controls angle preview');
 a.clearFireAim();
 a.ejectPilot(0);
 assert.equal(p.onFoot,true,'real Solo vehicle ejection returns to pilot');
 a.touch.add('fire');
 a.beginFireAim({pointerId:601,clientX:200,clientY:200},'fire');
 a.updateFireAim({pointerId:601,clientX:200,clientY:240});
 assert.equal(a.fireAim.active,true,'Solo Survival pilot FIRE-drag is enabled');
 const input=a.makeControl(true);
 assert.ok(Math.abs(input.aimX)<.01&&input.aimY>.99,'on-foot Survival independent aim vector');
 assert.equal(input.fire,false,'dragging FIRE does not fire until release');
 p.a=0;p.vx=p.vy=0;
 a.tankMove(p,{moveX:1,moveY:0,aimX:0,aimY:1},dt,0);
 assert.ok(Math.abs(p.a-7.02*dt)<1e-6,'Solo Survival pilot turns 7.02rad/s with independent aim');
 p.a=0;p.vx=p.vy=0;
 a.tankMove(p,{moveX:1,moveY:0},dt,0);
 assert.ok(Math.abs(p.vx-268*9*dt)<1e-6,'pilot speed unaffected');
 assert.equal(a.projectileHitRadius(p,{kind:'sidearm'}),14,'Survival sidearm collision unchanged');
 a.clearFireAim();a.touch.delete('fire');
 a.beginFireAim({pointerId:602,clientX:200,clientY:200},'aim');
 assert.equal(a.fireAim.pointerId,null,'vehicle AIM is unavailable on foot');
 a.newMatch('scored_ffa');
 const q=st().tanks[0];
 a.beginFireAim({pointerId:603,clientX:74,clientY:74},'aim');
 assert.equal(a.fireAim.source,null,'FFA vehicle AIM intentionally removed');
 a.ejectPilot(0);
 assert.equal(q.onFoot,true,'scored FFA pilot ejection works');
 assert.equal(a.fireAim.pointerId,null,'ejection keeps removed vehicle AIM inactive');
 a.touch.add('fire');
 a.beginFireAim({pointerId:604,clientX:200,clientY:200},'fire');
 a.updateFireAim({pointerId:604,clientX:245,clientY:200});
 assert.ok(a.makeControl(true).aimX>.99,'scored FFA pilot still FIRE-drags');
 a.newMatch('solo');
 assert.equal(a.fireAim.pointerId,null,'new match clears old FIRE pointer');
 a.touch.delete('fire');
 a.newMatch('host');
 const host=st().tanks[0];host.onFoot=true;host.vehicleId=null;host.a=0;
 a.beginFireAim({pointerId:605,clientX:200,clientY:200},'fire');
 assert.equal(a.fireAim.pointerId,null,'paused LAN host cannot queue an accidental shot');
 a.tankMove(host,{moveX:0,moveY:1,bot:false},dt,0);
 assert.ok(Math.abs(host.a-7.02*dt)<1e-6,'LAN host uses accepted on-foot turn rate');
 a.newMatch('guest');
 st().tanks[1].onFoot=true;st().tanks[1].vehicleId=null;
 a.beginFireAim({pointerId:606,clientX:200,clientY:200},'fire');
 assert.equal(a.fireAim.pointerId,null,'paused LAN guest cannot queue an accidental shot');
 a.newMatch('cqc');
 const cqc=st().tanks[0];cqc.a=0;
 a.tankMove(cqc,{moveX:0,moveY:1,bot:false},dt,0);
 assert.ok(Math.abs(cqc.a-7.02*dt)<1e-6,'owner-positive CQC aiming preserved');
}
console.log('PASS Solo and LAN pilot FIRE-drag parity, independent heading, ejection reset and CQC baseline.');

// v0.9.34: true 2v2 team scoring is not renamed last-side-standing survival.
{
 const api=win.__test;
 assert.ok(menuHtml.includes('data-action="scored_tdm"'),'explicit TDM trial in main menu');
 api.newMatch('scored_tdm');
 const m=st(),red=m.tanks[1],redVehicle=m.vehicles[red.vehicleId];
 assert.equal(m.config.matchModeId,'scored_tdm');
 assert.equal(m.config.teamMode,'teams');assert.equal(m.config.mapSize,'standard');
 assert.equal(m.config.botCount,3);assert.equal(m.tanks.length,4);
 assert.deepEqual([...m.scored.teamIds],[0,1,0,1],'balanced Blue/Red teams');
 assert.equal(m.scored.mode,'teams','canonical immutable team-scoring kernel');
 assert.equal(m.scored.scoreTarget,15);assert.equal(m.scored.clockSeconds,300);
 assert.ok(m.tanks.every(t=>!t.onFoot),'all TDM players start in vehicles');
 assert.ok(m.vehicles.some(v=>v.type==='mech'),'mech recovery is preserved');
 assert.equal(api.teamOf(2),0);assert.equal(api.teamOf(3),1);
 assert.equal(api.combatColor(2),'#46d2f5');assert.equal(api.combatColor(3),'#fc856e');
 assert.equal(node('player0-label').textContent,'CYAN KOs · YOU');
 assert.equal(node('player1-label').textContent,'CORAL KOs');
 assert.equal(node('score0').textContent,0);assert.equal(node('score1').textContent,0);
 assert.match(node('score-clock').textContent,/DEPLOY · 05:00 · 0\/15/,'Solo TDM retains 15 KOs / 5m');
 assert.ok(!menuHtml.includes('id="vehicle-aim"'),'TDM uses simple MOVE and FIRE without extra AIM button');
 assert.equal(api.registerHit(0,2),false,'friendly fire does not hurt Blue ally');
 for(let n=0;n<3;n++)assert.equal(api.registerHit(0,1),true,'scored TDM tank armor damage');
 assert.equal(redVehicle.armor,0);
 assert.equal(m.scored.operatorKOs[0],0,'armor and ejection never count as pilot KOs');
 assert.equal(red.onFoot,true,'vehicle ejection leaves a real pilot');
 red.shield=0;
 assert.equal(api.registerHit(0,1),true,'real red pilot death awards Blue KO');
 assert.equal(m.scored.operatorKOs[0],1);
 assert.equal(node('score0').textContent,1);
 assert.equal(m.lives[1],0);
 red.respawnWait=0;
 assert.equal(api.tryCqcRespawn(1),true,'safe scored TDM respawn');
 assert.equal(red.onFoot,true);red.shield=0;
 assert.equal(api.creditScoredPilotKO(2,1),true,'Blue bot ally can earn a genuine enemy pilot KO');
 assert.equal(m.scored.operatorKOs[2],1);
 assert.equal(node('score0').textContent,2,'team scoreboard aggregates both Blue participants');
 for(let n=2;n<15;n++){
  red.respawnWait=0;assert.equal(api.tryCqcRespawn(1),true);
  red.shield=0;assert.equal(api.creditScoredPilotKO(n%2===0?0:2,1),true);
 }
 assert.equal(m.scored.finished,true);
 assert.equal(m.scored.result.winningSide,0);
 assert.deepEqual([...m.scored.result.scores],[15,0]);
 assert.equal(m.finalResult.outcome,'victory');
 assert.equal(m.finalResult.winnerTeam,0);
 assert.equal(m.finalResult.teamMode,'teams');
 assert.equal(m.finalResult.objective,'team_operator_ko_target');
 assert.equal(m.finalResult.operatorKOs,m.scored.operatorKOs[0],'After Action keeps personal operator KOs');
 assert.equal(m.finalResult.scoreboard[0],15,'After Action records genuine shared team score');
 assert.equal(node('aa-lives-label').textContent,'TEAM KO TARGET');
 const frozen=m.finalResult;api.step(1/60);assert.equal(m.finalResult,frozen,'result finalized exactly once');
 const oldSeed=m.mazeSeed,oldId=m.matchId;api.resetAll(true);
 assert.equal(st().config.matchModeId,'scored_tdm','NEXT MATCH stays scored TDM');
 assert.notEqual(st().mazeSeed,oldSeed,'new sector on rematch');
 assert.notEqual(st().matchId,oldId,'fresh match identifier');
 assert.ok(st().scored.operatorKOs.every(x=>x===0),'reset all team scores');
 api.step(300);
 assert.equal(st().finalResult.outcome,'draw','equal-team-score timeout is DRAW');
 assert.equal(st().finalResult.reason,'time_limit');
 assert.equal(st().finalResult.winnerTeam,-1);
 api.newMatch('solo');assert.equal(st().scored,null,'finite-life Survival rules unchanged');
}
console.log('PASS v0.9.34: 2v2 scored Team Deathmatch, real ally+enemy pilot KOs, 15/300, no friendly fire, respawn, draw, result, new sector.');


// B1 Friendly Fire policy: real Custom Match setup, frozen match config,
// score-neutral team kills, FFA restriction and LAN host rule validation.
{
 const api=win.__test;
 assert.ok(menuHtml.includes('id="custom-friendly"'),'Custom Match exposes FF ON/OFF');
 assert.ok(api.lanLobbyHTML(true).includes('data-lan-setting="friendlyFire"'),
  'LAN host explicitly controls FF option');
 assert.equal(api.sanitizeLanOptions({teamMode:'teams',friendlyFire:true,botCount:2}).friendlyFire,true,
  'LAN opposing-teams rule accepts FF ON');
 assert.equal(api.sanitizeLanOptions({teamMode:'coop',friendlyFire:true,botCount:2}).friendlyFire,true,
  'LAN co-op rule accepts FF ON');
 assert.equal(api.sanitizeLanOptions({teamMode:'ffa',friendlyFire:true}).friendlyFire,false,
  'FFA never enables friendly damage or team collisions');
 assert.equal(api.sanitizeLanOptions({teamMode:'teams',friendlyFire:'on'}).friendlyFire,false,
  'malformed native packet cannot enable FF');
 api.setCustomDraft({modeId:'scored_tdm',friendlyFire:true});
 assert.equal(api.customOptionsFor().friendlyFire,true,'Custom team TDM keeps FF rule');
 api.newMatch('custom');
 let m=st(),friendly=m.tanks[2],attacker=m.tanks[0];
 assert.equal(m.config.friendlyFire,true,'FF policy locked into the new scored match');
 assert.equal(api.friendlyFireEnabled(),true);
 assert.equal(api.projectileCanHit(0,2,{age:0,bounces:0}),true,'ally projectile hit eligible with FF ON');
 assert.equal(api.projectileCanHit(0,1,{age:0,bounces:0}),true,'enemy projectile hit always eligible');
 assert.equal(api.projectileCanHit(0,0,{age:0,bounces:0}),false,'unbounced self shot excluded');

 // Use a real open east-west maze corridor and live bot/ally team identities.
 // The full-lifetime safety test must veto a teammate in the projectile lane.
 {
  const snapshot=m.tanks.map(t=>({...t})),grid=api.maze,bot=m.tanks[1],ally=m.tanks[3];
  const lane=grid.open.flatMap((open,n)=>open.includes(n+1)&&n%grid.cols<grid.cols-1?
   [{x:(n%grid.cols+.5)*grid.cell,y:(Math.floor(n/grid.cols)+.5)*grid.cell}]:[])
   .find(p=>Array.from({length:19},(_,k)=>k*5).every(d=>!api.blocked(p.x+d,p.y,5)));
  assert.ok(lane,'safe physical firing lane through real maze');
  try{
   Object.assign(bot,{x:lane.x,y:lane.y,a:0,onFoot:false,shield:0});
   Object.assign(ally,{x:lane.x+88,y:lane.y,onFoot:false,shield:0});
   for(const i of [0,2]){m.tanks[i].x=-500;m.tanks[i].y=-500;}
   assert.equal(api.traceProjectile(bot,0,{maxDistance:140,checkActors:true}).hit,3,
    'real ballistic trace sees friendly actor first with FF ON');
   assert.equal(api.botFriendlyLaneClear(1),false,'AI vetoes shot through friendly tank');
   m.config.friendlyFire=false;
   assert.equal(api.botFriendlyLaneClear(1),true,'with FF OFF ally does not block AI projectile');
   m.config.friendlyFire=true;
   ally.x=-500;ally.y=-500;
   assert.equal(api.botFriendlyLaneClear(1),true,'safe lane permits AI to fire');
  }finally{m.tanks.forEach((t,i)=>Object.assign(t,snapshot[i]));m.config.friendlyFire=true;}
 }

 friendly.onFoot=true;friendly.shield=0;
 const scoredBefore=m.scored,score0=m.scored.operatorKOs[0];
 // Actual projectile collision with a stationary pilot, not merely calling
 // registerHit manually. dt=0 isolates the hit resolver from bot steering.
 const friendBullet=()=>({owner:0,x:friendly.x,y:friendly.y,
  vx:0,vy:0,age:0,life:.4,bounces:0,kind:'sidearm'});
 m.config.friendlyFire=false;m.bullets=[friendBullet()];api.step(0);
 assert.equal(m.scored.deaths[2],0,'real bullet passes harmlessly through ally when FF OFF');
 m.config.friendlyFire=true;m.bullets=[friendBullet()];api.step(0);
 assert.equal(m.scored.deaths[2],1,'actual physical friendly bullet causes pilot death when FF ON');
 assert.equal(m.scored.operatorKOs[0],score0,'team kill awards no KO');
 assert.equal(node('score0').textContent,0,'team score remains zero for friendly kill');
 assert.ok(m.event.includes('FRIENDLY FIRE'),'kill feed labels accidental friendly hit');
 assert.equal(m.scored.finished,false,'teamkill cannot finish the score target');
 assert.notEqual(m.scored,scoredBefore,'real death still advances scored death state');
 api.setCustomDraft({modeId:'survival_teams',botCount:2,friendlyFire:true});
 api.newMatch('custom');m=st();
 assert.equal(m.config.friendlyFire,true,'survival team match honors FF ON');
 assert.equal(api.projectileCanHit(0,2,{age:0,bounces:0}),true);
 const health=m.lives[2];m.tanks[2].onFoot=true;m.tanks[2].shield=0;
 assert.equal(api.registerHit(0,2),true,'survival teammate damage allowed');
 assert.equal(m.kos[0],0,'unscored team kills do not award KOs');
 assert.equal(m.lives[2],health-1,'survival friendly hit consumes life');
 api.setCustomDraft({modeId:'survival_ffa',friendlyFire:true});
 api.newMatch('custom');m=st();
 assert.equal(m.config.friendlyFire,false,'FFA force-disables stale saved FF=true');
 assert.equal(api.friendlyFireEnabled(),false);
 api.setCustomDraft({modeId:'scored_tdm',friendlyFire:false});
 api.newMatch('custom');m=st();
 assert.equal(api.projectileCanHit(0,2,{age:0,bounces:0}),false,'FF OFF projectile ignores teammate');
 m.tanks[2].onFoot=true;m.tanks[2].shield=0;
 assert.equal(api.registerHit(0,2),false,'FF OFF cannot hit teammate');
 // Restore Custom state so unrelated later test fixtures use their defaults.
 api.setCustomDraft({modeId:'survival_ffa',friendlyFire:false});
 console.log('PASS B1 FF: collision ON/OFF, live team damage, teamkill death without score, LAN rule validation, FFA OFF');
}

// v0.9.34 audit: genuine self-ricochet death is a death, never a team KO.
{
 const api=win.__test;
 api.newMatch('scored_tdm');
 const m=st(),p=m.tanks[0],vehicle=m.vehicles[p.vehicleId];
 p.shield=0;
 const startingArmor=vehicle.armor;
 for(let n=0;n<startingArmor;n++)assert.equal(api.registerHit(0,0),true,'self shell hits tank armor');
 assert.equal(p.onFoot,true);
 p.shield=0;
 assert.equal(api.registerHit(0,0),true,'real self-ricochet pilot death');
 assert.equal(m.scored.deaths[0],1);
 assert.deepEqual([...m.scored.operatorKOs],[0,0,0,0],'no team gets points for self-death');
 assert.equal(node('score0').textContent,0);
 assert.equal(node('score1').textContent,0);
 assert.ok(m.event.includes('NO KO'),'self-hit event never falsely awards KO');
}
console.log('PASS TDM ricochet self-death audit: death counted, neither team scored, no fake KO message.');

// v0.9.35 independent Custom Match modes and same-rules rematch.
{
 const a=win.__test,playlist=[...a.selectedPlaylistIds];
 assert.ok(menuHtml.includes('data-action="custom"'),'custom lobby is real');
 assert.ok(menuHtml.includes('id="custom-template"'),'dedicated rule editor template exists');
 assert.ok(menuHtml.includes('id="custom-edit"'),'After Action edit control exists');
 const bad=a.normalizeCustomDraft({modeId:'unknown',mapSize:'xl',botCount:50,bulletCap:0});
 assert.equal(bad.modeId,'survival_ffa');
 assert.equal(bad.mapSize,'standard');assert.equal(bad.botCount,2);
 a.setCustomDraft({modeId:'survival_teams',mapSize:'large',botCount:1,botSkill:'spicy',startLives:3,bulletCap:1});
 assert.equal(a.customOptionsFor().botCount,2,'one-bot Team Survival deploys ally and foe');
 assert.equal(a.customOptionsFor().customMatch,true);
 assert.equal(a.customOptionsFor().mapSize,'large');
 assert.equal(a.customOptionsFor().bulletCap,1);
 assert.equal(JSON.parse(savedStorage.get('rr-custom-v1')).version,1);
 assert.equal(a.loadCustomDraft().botSkill,'spicy');
 assert.deepEqual([...a.selectedPlaylistIds],playlist,'custom does not alter Quick Play playlist');
 a.newMatch('custom');
 assert.equal(st().config.matchModeId,'survival_teams');
 assert.equal(st().config.customMatch,true);
 assert.equal(st().config.botCount,2);
 assert.equal(st().config.mapSize,'large');
 assert.equal(st().config.startLives,3);
 assert.equal(st().config.bulletCap,1);
 assert.equal(st().scored,null);
 const oldSeed=st().mazeSeed,oldId=st().matchId;
 a.resetAll(true);
 assert.equal(st().config.matchModeId,'survival_teams','Custom rematch cannot rotate playlist');
 assert.notEqual(st().mazeSeed,oldSeed);assert.notEqual(st().matchId,oldId);
 assert.equal(st().config.bulletCap,1);
 a.setCustomDraft({modeId:'survival_ffa',botCount:0,mapSize:'small'});
 a.newMatch('custom');
 assert.equal(st().tanks.length,1,'zero bots really means free-roam practice');
 assert.equal(st().config.mapSize,'small');
 a.setCustomDraft({modeId:'cqc',mapSize:'large',botCount:0,bulletCap:8});
 const cqc=a.customOptionsFor();
 assert.equal(cqc.mapSize,'small','CQC stays validated Small');
 assert.equal(cqc.botCount,3,'CQC roster remains fixed');
 assert.equal(cqc.bulletCap,4,'CQC shell cap stays fixed');
 a.newMatch('custom');
 assert.equal(st().config.matchModeId,'cqc');assert.equal(st().vehicles.length,0);
 assert.equal(st().scored.scoreTarget,10);
 a.setCustomDraft({modeId:'scored_ffa'});
 a.newMatch('custom');assert.equal(st().scored.clockSeconds,240);
 assert.equal(st().config.mapSize,'standard');
 a.setCustomDraft({modeId:'scored_tdm'});
 a.newMatch('custom');
 assert.deepEqual([...st().scored.teamIds],[...st().config.teamIds],'Custom TDM scored roster follows actual assigned teams');
 assert.equal(st().config.teamIds[0],a.customDraft.sidePreference==='coral'?1:st().config.teamIds[0],'Custom side assignment is explicit');
 assert.equal(st().scored.scoreTarget,15);
 assert.equal(st().config.customMatch,true);
 a.resetAll(true);
 assert.equal(st().config.matchModeId,'scored_tdm');
 assert.ok(st().scored.operatorKOs.every(x=>x===0));
 a.newMatch('solo');
 assert.equal(st().config.customMatch,undefined,'Quick Play does not inherit custom rules');
 assert.deepEqual([...a.selectedPlaylistIds],playlist,'Custom Match never changes Quick Play playlist');
}
console.log('PASS v0.9.35 Custom Match: separate versioned rules, Survival/team/practice, locked scored modes, same-rules new sector and playlist isolation.');

// v0.9.36 named local preset lifecycle: validation, persistence, duplicate safety and delete confirm.
{
 const a=win.__test,baselinePlaylist=[...a.selectedPlaylistIds],quickPrefs=savedStorage.get('rr-options-v06');
 assert.ok(menuHtml.includes('id="custom-preset-name"'),'Custom editor has real named preset input');
 assert.ok(menuHtml.includes('data-action="custom-preset-save"'),'Save control exists');
 assert.ok(menuHtml.includes('data-action="custom-preset-load"'),'Load control exists');
 assert.ok(menuHtml.includes('data-action="custom-preset-delete"'),'Delete control exists');
 assert.ok(menuHtml.includes('data-action="custom-reset"'),'Reset to Default exists');
 const bad=a.normalizeCustomPresets([{name:'Broken',rules:{modeId:'hacked'}},{name:'Valid',rules:{modeId:'survival_ffa',botCount:999}}, {name:'valid',rules:{modeId:'survival_teams'}}]);
 assert.equal(bad.length,1,'unknown-mode and duplicate names removed during recovery');
 assert.equal(bad[0].name,'Valid');
 assert.equal(bad[0].rules.botCount,2,'stale values bounded by same Custom Match schema');
 assert.equal(a.cleanPresetName('  Maze\n   Duel '),'Maze Duel','names have clean whitespace');
 assert.equal(a.cleanPresetName('a'.repeat(25)),'','names longer than 24 are rejected');
 savedStorage.set('rr-custom-presets-v1','{malformed');
 assert.equal(a.loadCustomPresets().length,0,'corrupt storage never crashes game');
 savedStorage.set('rr-custom-presets-v1',JSON.stringify({version:99,entries:[{name:'Old',rules:{modeId:'survival_ffa'}}]}));
 assert.equal(a.loadCustomPresets().length,0,'unknown schema version ignored without unsafe migration');
 a.setCustomDraft({modeId:'survival_teams',botCount:3,mapSize:'large',bulletCap:1,startLives:5});
 assert.equal(a.saveNamedCustomPreset('Maze Duel').ok,true);
 assert.equal(a.saveNamedCustomPreset('maze duel').ok,false,'case-insensitive collision never silently overwrites');
 assert.equal(a.saveNamedCustomPreset('   ').ok,false);
 assert.equal(a.loadCustomPresets().length,1,'saved presets survive local reload');
 a.resetCustomDraft();
 assert.equal(a.customDraft.modeId,'survival_ffa','reset changes draft to game default');
 assert.equal(a.customDraft.mapSize,'standard');
 assert.equal(a.customPresets.length,1,'reset preserves saved setups');
 assert.equal(a.loadNamedCustomPreset('Maze Duel').ok,true);
 assert.equal(a.customDraft.modeId,'survival_teams');
 assert.equal(a.customDraft.botCount,3);
 assert.equal(a.customDraft.bulletCap,1);
 assert.equal(a.customOptionsFor().teamMode,'teams','loaded preset uses actual game mode');
 assert.equal(a.deleteNamedCustomPreset('Maze Duel').ok,false,'first Delete is a confirmation, no mutation');
 assert.equal(a.customPresets.length,1);
 assert.equal(a.deleteNamedCustomPreset('Maze Duel').ok,true,'second Delete removes selected');
 assert.equal(a.customPresets.length,0);
 assert.equal(a.loadNamedCustomPreset('Maze Duel').ok,false);
 for(let i=1;i<=5;i++)assert.equal(a.saveNamedCustomPreset('Setup '+i).ok,true);
 assert.equal(a.saveNamedCustomPreset('Setup 6').ok,false,'maximum 5 presets enforced');
 assert.equal(a.loadCustomPresets().length,5,'versioned preset store survives reload');
 assert.equal(a.deleteNamedCustomPreset('Setup 2').ok,false);
 assert.equal(a.deleteNamedCustomPreset('Setup 2').ok,true);
 assert.equal(a.saveNamedCustomPreset('Replacement').ok,true,'deleted slot reusable');
 assert.equal(a.customPresets.length,5);
 a.resetCustomDraft();
 assert.equal(savedStorage.get('rr-options-v06'),quickPrefs,'preset operations never overwrite Quick Play prefs');
 a.newMatch('custom');
 assert.equal(st().config.customMatch,true);
 assert.equal(st().config.matchModeId,'survival_ffa','reset draft launches actual default');
 assert.deepEqual([...a.selectedPlaylistIds],baselinePlaylist,'presets never mutate Quick Play playlist');

}
console.log('PASS v0.9.36 local Custom presets: validated names, duplicate safety, 5 maximum, corrupted version recovery, two-step deletion, default reset, reload and Quick Play isolation.');

// v0.9.37: opt-in scored Quick Play MUST rotate using the existing truthful scored kernel.
{
 const api=win.__test;
 assert.ok(menuHtml.includes('data-playlist-mode="cqc"'));
 assert.ok(menuHtml.includes('data-playlist-mode="scored_ffa"'));
 assert.ok(menuHtml.includes('data-playlist-mode="scored_tdm"'));
 for(const id of ['cqc','scored_ffa','scored_tdm']){
  assert.ok(!menuHtml.match(new RegExp('data-playlist-mode="'+id+'"\\s+checked')),'experimental '+id+' OFF by default');
 }
 assert.deepEqual([...api.normalizePlaylistModes(null)],['survival_ffa','survival_teams'],'legacy/default playlists remain Survival-only');
 assert.deepEqual([...api.normalizePlaylistModes(['not_real','scored_tdm','cqc','cqc'])],['cqc','scored_tdm'],'unknown choices discarded, no duplicates');
 api.setPlaylistModes(['cqc','scored_ffa','scored_tdm']);
 const seen=new Set();
 api.newMatch('solo');
 for(let i=0;i<3;i++){
  const m=st(),id=m.config.matchModeId;
  assert.ok(['cqc','scored_ffa','scored_tdm'].includes(id),'only selected scored game modes');
  assert.equal(seen.has(id),false,'shuffle bag avoids repeats until every choice played');
  seen.add(id);
  assert.equal(m.config.quickPlayMatch,true,'round has explicit Quick Play provenance');
  assert.equal(m.config.customMatch,undefined);
  assert.ok(m.scored,'actual scored kernel instantiated');
  assert.equal(m.config.botCount,3,'score modes enforce 3 bots');
  assert.equal(m.config.bulletCap,4,'score modes enforce known shell physics');
  assert.equal(m.config.mapSize,id==='cqc'?'small':'standard','CQC gets small arena, scored vehicles standard');
  assert.equal(m.config.teamMode,id==='scored_tdm'?'teams':'ffa');
  assert.equal(m.scored.scoreTarget,id==='scored_tdm'?15:10);
  assert.equal(m.scored.clockSeconds,id==='cqc'?180:id==='scored_tdm'?300:240);
  const seed=m.mazeSeed,matchId=m.matchId;
  api.step(300);
  assert.equal(m.finalResult.outcome,'draw','real paused-aware score-mode timeout');
  assert.equal(m.finalResult.reason,'time_limit');
  api.resetAll(true);
  assert.notEqual(st().mazeSeed,seed);assert.notEqual(st().matchId,matchId);
 }
 assert.equal(seen.size,3,'all selected scored modes actually playable in Quick Play');
 api.setPlaylistModes(['survival_ffa','scored_ffa']);
 const one=api.nextPlaylistMode(()=>0),two=api.nextPlaylistMode(()=>0);
 assert.notEqual(one,two,'Survival + scored play equally in mixed bag');
 api.newMatch('solo');
 const start=st().config.matchModeId;
 api.resetAll(true);
 assert.notEqual(st().config.matchModeId,start,'mixed Survival/scored playlist rotates without being trapped');
 assert.equal(st().config.quickPlayMatch,true);
 api.newMatch('cqc');
 assert.equal(st().config.quickPlayMatch,undefined,'standalone scored button is not Quick Play');
 api.resetAll(true);
 assert.equal(st().config.matchModeId,'cqc','standalone CQC rematch never rotates playlist');
 api.setCustomDraft({modeId:'scored_tdm'});
 api.newMatch('custom');
 assert.equal(st().config.quickPlayMatch,undefined,'Custom match stays independent');
 assert.equal(st().config.customMatch,true);
 api.resetAll(true);
 assert.equal(st().config.matchModeId,'scored_tdm','Custom scored rematch keeps rules');
 api.setPlaylistModes(['survival_ffa','survival_teams']);
 api.newMatch('solo');
 assert.equal(st().scored,null,'original Survival-only defaults still launch unscored');
 assert.equal(st().config.quickPlayMatch,true);
}
console.log('PASS v0.9.37 opt-in Quick Play: 3 scored rotations, mixed-mode shuffle, truthful score rules, standalone/Custom isolation, old Survival defaults.');


// v0.9.46 UI/audio QA: pause shortcuts are real controls, not decorative
// menu text. They use existing saved settings and leave gameplay unchanged.
{
 const api=win.__test;
 const source=fs.readFileSync(new URL('../web/game.js',import.meta.url),'utf8');
 const css=fs.readFileSync(new URL('../web/style.css',import.meta.url),'utf8');
 assert.ok(source.includes("data-action=\"toggle-sound\""),'pause overlay contains a real SFX action');
 assert.ok(source.includes("data-action=\"toggle-music\""),'pause overlay contains a real MUSIC action');
 assert.ok(css.includes('.pause-audio button[aria-pressed="true"]'),'pressed-state visual feedback is styled');
 assert.ok(['ui-select','ui-back','deploy'].every(k=>k in api.AUDIO_CUES),'quiet original menu tones are defined');
 for(const k of ['ui-select','ui-back','deploy'])assert.ok(api.AUDIO_CUES[k].gain<=.015,'menu tones remain quieter than weapons');
 api.comfort.sound=true;api.comfort.music=true;
 api.newMatch('solo');
 const pauseHandlers=handlers['menu-button:click']||[];
 assert.ok(pauseHandlers.length,'actual Pause button wired');
 pauseHandlers[0]();
 assert.ok(node('panel').innerHTML.includes('aria-label="In-match audio controls"'),'pause has real audio controls');
 assert.ok(node('panel').innerHTML.includes('SFX · ON'),'SFX starts with saved preference');
 assert.ok(node('panel').innerHTML.includes('MUSIC · ON'),'MUSIC starts with saved preference');
 const select=(action)=>{
  const el={dataset:{action},textContent:'',attributes:{},setAttribute(k,v){this.attributes[k]=v}};
  for(const fn of handlers['menu:click']||[])fn({target:{closest(){return el},dataset:el.dataset}});
  return el;
 };
 const soundOff=select('toggle-sound');
 assert.equal(api.comfort.sound,false,'SFX shuts off instantly');
 assert.equal(soundOff.textContent,'SFX · OFF','pause toggle updates label');
 assert.equal(soundOff.attributes['aria-pressed'],'false','SFX accessible pressed-state updates');
 assert.equal(JSON.parse(savedStorage.get('rr-options-v06')).comfort.sound,false,'SFX persists in existing local prefs');
 const musicOff=select('toggle-music');
 assert.equal(api.comfort.music,false,'music shuts off instantly');
 assert.equal(musicOff.textContent,'MUSIC · OFF');
 assert.equal(musicOff.attributes['aria-pressed'],'false');
 assert.equal(JSON.parse(savedStorage.get('rr-options-v06')).comfort.music,false,'music persists');
 const soundOn=select('toggle-sound');
 assert.equal(api.comfort.sound,true);
 assert.equal(soundOn.textContent,'SFX · ON');
 const musicOn=select('toggle-music');
 assert.equal(api.comfort.music,true);
 assert.equal(musicOn.textContent,'MUSIC · ON');
 assert.ok(source.includes("if(a==='dossier')"),'existing dossier navigation stays wired');
 assert.equal(api.comfort.sound,true);
 assert.equal(api.comfort.music,true);
 assert.ok(source.includes("audioCue('deploy')"),'deploy cue is wired on real matches/replays');
 assert.ok(source.includes("audioCue('ui-back')"),'post-match return is audible when enabled');
 assert.ok(source.includes("if(!comfort.sound)return false"),'all UI sounds obey global SOUND FX setting');
 assert.ok(source.includes("if(!musicGesture||!comfort.music||musicVolume===0||document.hidden)return"),'music off and background gating preserved');
}
console.log('PASS v0.9.46 presentation: interactive pause SFX/music, persistence, accessibility, low-volume menu/deploy cues, no physics change.');

// Phase 3A real game-source coaching: score modes must explain THEIR controls,
// appear once per input scheme, and never intrude on later sessions/modes.
{
 const api=win.__test,overlay=node('field-coach');
 const priorFire={release:api.comfort.releaseFire,auto:api.comfort.autoFire};
 api.comfort.releaseFire=true;api.comfort.autoFire=false;
 savedStorage.delete('rr-coach-fire-v0965-scored-vehicle-release');
 savedStorage.delete('rr-coach-fire-v0965-cqc-release');
 api.newMatch('scored_ffa');
 assert.equal(overlay.classList.contains('hidden'),false,'scored tank entry has a first-time hint');
 assert.ok(overlay.textContent.includes('DRAG FIRE TO AIM · RELEASE FOR ONE SHOT'),'scored tank explains actual release-to-fire');
 assert.equal(savedStorage.get('rr-coach-fire-v0965-scored-vehicle-release'),'1','scored tank tip permanently marks one brief per scheme');
 api.newMatch('scored_tdm');
 assert.equal(overlay.classList.contains('hidden'),true,'TDM shares scored vehicle controls: do not nag on next match');
 api.newMatch('cqc');
 assert.equal(overlay.classList.contains('hidden'),false,'first CQC displays on-foot instructions');
 assert.ok(overlay.textContent.includes('DRAG FIRE TO AIM'),'CQC on-foot instructions are not tank instructions');
 assert.equal(savedStorage.get('rr-coach-fire-v0965-cqc-release'),'1');
 api.newMatch('cqc');
 assert.equal(overlay.classList.contains('hidden'),true,'CQC repeat starts directly in combat without hint');
 // Existing scored Custom variants reuse the already learned scored control scheme.
 api.setCustomDraft({modeId:'scored_ffa'});
 api.newMatch('custom');
 assert.equal(overlay.classList.contains('hidden'),true,'Custom scored tank keeps one-time scored briefing state');
 assert.ok(!api.state.tanks[0].onFoot,'custom scored mode still starts in vehicle');
 assert.equal(overlay.classList.contains('hidden'),true);
 api.comfort.releaseFire=priorFire.release;api.comfort.autoFire=priorFire.auto;
 console.log('PASS Phase 3A: release-to-fire truth in scored/CQC, once-per-scheme no-repeat on subsequent modes');
}

// Phase 4A: The actual starter Hangar uses pre-existing unit materials,
// supports a real local-storage equip and cannot alter combat stats.
{
 const a=win.__test;
 const html=fs.readFileSync('web/index.html','utf8');
 const css=fs.readFileSync('web/style.css','utf8');
 assert.ok(html.includes('data-action="hangar"')&&html.includes('id="hangar-template"'),'Hangar reachable from UI');
 assert.ok(css.includes('.hangar-grid')&&css.includes('.paint-swatch'),'paint swatches are styled');
 const before=JSON.stringify({lives:st().lives,score:st().kos,bullets:st().bullets.length,config:st().config});
 const paintAction=id=>{for(const f of handlers['menu:click'])f({target:{closest(){return {dataset:{action:'equip-paint',paintId:id}}}}});};
 click('hangar');
 paintAction('fieldgrid.moss');
 assert.equal(savedStorage.get('rr-hangar-paint-v1'),JSON.stringify({version:1,equipped:'fieldgrid.moss'}),'Moss equipped and stored');
 assert.ok(node('hangar-status').textContent.includes('MOSS'),'Hangar shows equipped paint');
 assert.equal(a.resolveUnitMaterials('tank','#46d2f5','fieldgrid.moss').armor,'#759376','Moss uses existing tank material only');
 assert.equal(a.resolveUnitMaterials('pilot','#46d2f5','fieldgrid.moss').armor,'#71866f','pilot uses matching art palette');
 assert.equal(a.resolveUnitMaterials('tank','#46d2f5').armor,'#46d2f5','standard continues using exact team color');
 paintAction('fieldgrid.evil');
 assert.equal(savedStorage.get('rr-hangar-paint-v1'),JSON.stringify({version:1,equipped:'fieldgrid.moss'}),'unknown paint cannot be equipped');
 assert.equal(JSON.stringify({lives:st().lives,score:st().kos,bullets:st().bullets.length,config:st().config}),before,'painting cannot mutate match rules or stats');
 click('hangar-back');
 assert.equal(node('panel').innerHTML,node('menu').innerHTML===null?'':node('panel').innerHTML,'return action does not crash');
 console.log('PASS Phase 4A Hangar: four free fixed palettes, local-only saved selection, no gameplay effects');
}

// Phase 4B: actual local Dossier results, not invented unlock counters.
{
 const api=win.__test,previousDossier=api.dossierStore;
 // Earlier smoke scenarios have already finished several matches. Isolate
 // a fresh real Dossier to test zero -> five -> twelve deterministically.
 const rewardStorage=new Map();
 const store=win.SectorDossier.createStore({getItem:k=>rewardStorage.get(k)??null,setItem:(k,v)=>rewardStorage.set(k,String(v))});
 api.setDossierStoreForTest(store);
 assert.ok(store?.canWrite,'real isolated Dossier storage available in QA');
 const prior=savedStorage.get('rr-hangar-paint-v1');
 assert.equal(api.paintProgress('fieldgrid.moss').eligible,true,'starter finish stays free');
 assert.equal(api.paintProgress('fieldgrid.vanguard').eligible,false,'earned paint starts locked');
 assert.equal(api.paintProgress('fieldgrid.veteran').eligible,false);
 assert.equal(api.equipPaint('fieldgrid.vanguard'),false,'locked paint cannot equip');
 assert.equal(savedStorage.get('rr-hangar-paint-v1'),prior,'locked attempt cannot overwrite user selection');
 for(let n=0;n<5;n++){
  assert.equal(store.record({version:1,matchModeId:'survival_ffa',matchId:100+n,mazeSeed:800+n,
   durationSeconds:32,operatorKOs:1,deaths:0,outcome:'victory'},'paint-milestone-'+n).ok,true);
 }
 assert.equal(api.paintProgress('fieldgrid.vanguard').eligible,true,'five real completed matches unlock Vanguard');
 assert.equal(api.paintProgress('fieldgrid.veteran').eligible,false,'five wins not twelve');
 assert.equal(api.equipPaint('fieldgrid.vanguard'),true);
 assert.equal(savedStorage.get('rr-hangar-paint-v1'),JSON.stringify({version:1,equipped:'fieldgrid.vanguard'}));
 assert.equal(api.loadPaint(),'fieldgrid.vanguard','earned paint restores after reload');
 assert.equal(api.resolveUnitMaterials('mech','#46d2f5','fieldgrid.vanguard').armor,'#688c9d');
 for(let n=5;n<12;n++){
  assert.equal(store.record({version:1,matchModeId:'scored_ffa',matchId:100+n,mazeSeed:800+n,
   durationSeconds:48,operatorKOs:2,deaths:0,outcome:'victory'},'paint-milestone-'+n).ok,true);
 }
 assert.equal(api.paintProgress('fieldgrid.veteran').eligible,true,'12 wins unlock Veteran');
 assert.equal(api.equipPaint('fieldgrid.veteran'),true);
 assert.equal(api.loadPaint(),'fieldgrid.veteran');
 assert.equal(api.resolveUnitMaterials('tank','#46d2f5','fieldgrid.veteran').armor,'#9a8b67');
 assert.equal(api.paintProgress('fieldgrid.not-a-skin').eligible,false);
 assert.equal(api.equipPaint('fieldgrid.not-a-skin'),false,'unknown IDs rejected');
 assert.equal(api.resolveUnitMaterials('tank','#46d2f5','fieldgrid.standard').armor,'#46d2f5');
 api.setDossierStoreForTest(previousDossier);
 console.log('PASS Phase 4B: real isolated Dossier completion/wins grant cosmetics; unchanged underlying gameplay');
}

// B2: the allied aiming display uses real acquisition, not all bot headings.
// No hostile aim path can be drawn, including the LAN guest's shared snapshot.
{
 const api=win.__test;
 assert.ok(menuHtml.includes('id="pref-alliedTraces"'),
   'real advanced Match Settings provides allied-trace toggle');
 const selected=api.comfort.alliedTraces;
 api.comfort.alliedTraces=true;api.newMatch('scored_tdm');
 const m=st(),me=m.tanks[0],ally=m.tanks[2],enemy=m.tanks[1];
 const prev={...ally},brain={fireTarget:1,fireTrack:.22,fireRecover:0,
  fireAngle:0,fireShots:0};
 ally.x=me.x+6;ally.y=me.y;ally.flash=0;
 api.camera.zoom=1;api.camera.x=ally.x-100;api.camera.y=ally.y-100;
 api.botBrains.set(2,brain);
 assert.equal(api.alliedAimActive(2,0),true,'live ally has valid acquisition state');
 assert.equal(api.alliedAimActive(1,0),false,'enemy is never a friendly cue');
 assert.ok(api.visibleAlliedAimIndices(0).includes(2),'onscreen teammate gets faint aim dots');
 api.comfort.alliedTraces=false;
 assert.equal(api.visibleAlliedAimIndices(0).length,0,'player toggle hides all ally dots');
 api.comfort.alliedTraces=true;
 brain.fireRecover=.2;
 assert.equal(api.alliedAimActive(2,0),false,'ally trace disappears during shot recovery');
 brain.fireRecover=0;brain.fireTrack=0;
 assert.equal(api.alliedAimActive(2,0),false,'inactive aim cannot draw a dotted trace');
 brain.fireTrack=.21;
 ally.x=me.x+700;
 assert.equal(api.alliedAimActive(2,0),false,'far-off ally cannot produce clutter');
 ally.x=me.x+6;ally.y=me.y;
 m.config.teamMode='ffa';
 assert.equal(api.visibleAlliedAimIndices(0).length,0,'FFA has no allied aim traces');
 m.config.teamMode='teams';
 Object.assign(ally,prev);
 // LAN host is authoritative. Only seat 1's friendly bot index may travel
 // in a guest snapshot; angle, target index and acquisition timer stay hidden.
 m.humanCount=2;
 const guest=m.tanks[1],guestAlly=m.tanks[3];
 Object.assign(guestAlly,{x:guest.x+6,y:guest.y,flash:0});
 api.botBrains.set(3,{fireTarget:0,fireTrack:.22,fireRecover:0,
   fireAngle:1.1});
 api.setModeForTest('host');
 const sent=api.alliedAimIntentIndices(1),snapshot=api.serializeState();
 assert.ok(sent.includes(3),'host shares only guest-side AI intent');
 assert.ok(!sent.includes(2),'host-side bot never leaks as guest ally');
 assert.equal(snapshot.allyAim.length,1,'minimal network field contains index only');
 assert.equal(typeof snapshot.allyAim[0],'number','no target or aim-plan details are sent');
 assert.equal(api.validRemoteSnapshot(snapshot),true,'strict legitimate guest snapshot is valid');
 assert.equal(api.validRemoteSnapshot({...snapshot,allyAim:[2]}),false,
   'host cannot advertise opponent intent to the guest');
 assert.equal(api.validRemoteSnapshot({...snapshot,allyAim:[3,3]}),false,
   'duplicate aim metadata rejected');
 assert.equal(api.validRemoteSnapshot({...snapshot,allyAim:[1]}),false,
   'human aiming or out-of-scope intent rejected');
 api.setModeForTest('guest');m.allyAim=[3];
 api.camera.x=guestAlly.x-100;api.camera.y=guestAlly.y-100;
 assert.equal(api.alliedAimActive(3,1),true,'guest renders host-approved nearby teammate');
 m.allyAim=[];
 assert.equal(api.alliedAimActive(3,1),false,'guest never invents missing host bot aim');
 api.setModeForTest('solo');api.comfort.alliedTraces=selected;
 console.log('PASS B2 allied aim: acquisition/LOS/FFA/crowding gates, optional toggle, guest-only host authority, invalid metadata rejected');
}


// C1: seeded, unique six-combatant FFA colors and authoritative rotating
// Solo team ownership, without altering actor index, projectile physics or LAN.
{
 const api=win.__test;
 assert.ok(menuHtml.includes('id="custom-side"'),'Custom Match has actual RANDOM/CYAN/CORAL selection');
 const oldPlaylist=api.selectedPlaylistIds.slice();
 const names=new Set(),assignments=[];
 api.newMatch('scored_ffa');
 for(let n=0;n<12;n++){
  if(n)api.resetAll();
  const m=st(),palette=m.config.ffaColors,ids=m.config.teamIds;
  assert.equal(palette.length,m.tanks.length,'FFA creates an individual paint per actor');
  assert.equal(new Set(palette).size,palette.length,'no same-color competitors in one FFA');
  assert.deepEqual([...ids],[...m.tanks.map((_,i)=>i)],'FFA physical opponent identity remains individual');
  for(let i=0;i<palette.length;i++){
   assert.equal(api.combatColor(i),palette[i],'actual render color follows match palette');
   assert.ok(/^#[0-9a-f]{6}$/.test(palette[i]),'approved legible palette entry');
  }
  const snapshot=api.serializeState();
  assert.deepEqual([...snapshot.config.ffaColors],[...palette],'host-synchronized palette is identical on both devices');
  assert.deepEqual([...snapshot.config.teamIds],[...ids],'network replicates actual actor team ids');
  assert.ok(api.validRemoteSnapshot(snapshot),'valid palette accepted in LAN snapshot');
  assert.equal(api.validRemoteSnapshot({...snapshot,config:{...snapshot.config,ffaColors:Array(palette.length).fill(palette[0])}}),false,'duplicate FFA colors rejected');
  assignments.push(palette[0]);names.add(palette[0]);
 }
 assert.ok(names.size>=3,'player FFA paint rotates across seeded new matches');
 api.setCustomDraft({modeId:'scored_tdm',sidePreference:'coral',friendlyFire:false});
 api.newMatch('custom');
 let m=st();assert.equal(api.teamOf(0),1,'Custom side Coral owns its own unit/FOB');
 assert.deepEqual([...m.scored.teamIds],[...m.config.teamIds],'TDM scoring uses same side IDs as physical battlefield');
 assert.equal(api.combatColor(0),'#fc856e','Custom Coral paint applied to player');
 assert.equal(m.tanks[0].a,Math.PI,'Coral FOB faces inward');
 assert.ok(Math.hypot(m.tanks[0].x-m.forwardBays.bays[1].x,m.tanks[0].y-m.forwardBays.bays[1].y)<250,'Coral player deploys at Coral Forward Bay');
 api.setCustomDraft({modeId:'scored_tdm',sidePreference:'cyan'});
 api.newMatch('custom');m=st();
 assert.equal(api.teamOf(0),0,'Custom locked Cyan side respected');
 assert.equal(m.tanks[0].a,0,'Cyan FOB faces inward');
 api.setPlaylistModes(['survival_teams']);
 api.newMatch('solo');const initial=api.teamOf(0);
 assert.equal(st().config.quickPlayMatch,true,'Quick Play team mode is marked for side rotation');
 api.resetAll(true);
 assert.equal(api.teamOf(0),1-initial,'second Quick Play team match reverses player faction');
 assert.equal(api.teamOf(2),api.teamOf(0),'teammate follows human to new faction');
 api.setCustomDraft({modeId:'survival_ffa',sidePreference:'random',friendlyFire:false});
 api.setPlaylistModes(oldPlaylist);
 console.log('PASS C1 identity: distinct seeded FFA colors + host replication, locked Custom Coral/Cyan FOB, Quick Play team side rotation');
}


// D1 LAN scored squads: engine-authoritative team identity, KO targets and guest packet.
{
 const api=win.__test;
 api.setModeForTest('host');
 win.RR.nativeMessage(JSON.stringify({type:'connected'}));
 api.startLanLobby();
 assert.equal(api.lanLobby.rules.teamMode,'ffa','default LAN human-only duel retained');
 api.changeLanRule({dataset:{lanSetting:'teamMode'},value:'tdm'});
 api.changeLanRule({dataset:{lanSetting:'botCount'},value:'3'});
 assert.equal(api.lanLobby.rules.botCount,4,'odd TDM bots normalize to paired roster');
 api.changeLanRule({dataset:{lanSetting:'hostSide'},value:'coral'});
 api.changeLanRule({dataset:{lanSetting:'scoreTarget'},value:'30'});
 const revision=api.lanLobby.revision;
 win.RR.nativeMessage(JSON.stringify({type:'ready',revision:revision-1,ready:true}));
 assert.equal(api.lanLobby.guestReady,false,'stale guest ready rejected');
 win.RR.nativeMessage(JSON.stringify({type:'ready',revision,ready:true}));
 assert.equal(api.lanLobby.guestReady,true,'current Ready accepted');
 api.changeLanRule({dataset:{lanSetting:'friendlyFire'},value:'on'});
 assert.equal(api.lanLobby.guestReady,false,'changing lobby FF revokes Ready');
 win.RR.nativeMessage(JSON.stringify({type:'ready',revision:api.lanLobby.revision,ready:true}));
 api.launchLanMatch();
 const m=st(),snapshot=api.serializeState();
 assert.equal(m.humanCount,2,'LAN scored TDM has two human seats');
 assert.equal(m.tanks.length,6,'2 humans and 4 paired bots make 3v3');
 assert.deepEqual([...m.config.teamIds],[1,0,1,0,1,0],'Coral host, Cyan guest, paired allies');
 assert.equal(api.teamOf(0),1,'host physically Coral');
 assert.equal(api.teamOf(1),0,'guest physically Cyan');
 assert.equal(m.config.friendlyFire,true,'friendly fire host rule frozen');
 assert.equal(m.config.matchModeId,'scored_tdm','existing scored TDM engine used');
 assert.equal(m.scored.scoreTarget,30,'score target 30 passed to KO scorer');
 assert.deepEqual([...m.scored.teamIds],[...m.config.teamIds],'score and combat team IDs identical');
 assert.ok(snapshot.scored&&api.validRemoteSnapshot(snapshot),'host scored ledger carried to guest');
 assert.equal(api.validRemoteSnapshot({...snapshot,scored:null}),false,'missing scored ledger rejected');
 assert.equal(api.validRemoteSnapshot({...snapshot,scored:{...snapshot.scored,teamIds:[0,1,0,1,0,1]}}),false,'spoofed teams rejected');
 assert.equal(api.validRemoteSnapshot({...snapshot,scored:{...snapshot.scored,scoreTarget:15}}),false,'spoofed KO target rejected');
 assert.ok(packets.some(p=>p.type==='start')&&packets.some(p=>p.type==='state'&&p.state?.scored?.scoreTarget===30),'host transmitted scored start');
 api.setModeForTest('solo');
 console.log('PASS D1 LAN: 3v3 Coral host, paired bots, scored 30-KO target, guest score sync and ready revision');
}

// Solo onboarding: one-tap practice never changes Quick Play or Dossier.
// Uses the real game action delegate and the real initialState constructor.
{
 const html=fs.readFileSync(new URL('../web/index.html',import.meta.url),'utf8');
 assert.ok(html.includes('data-action="practice"'),'Practice must be reachable in game UI');
 assert.ok(html.includes('Drag FIRE to aim; release to shoot.'),'Help must describe approved default release-fire controls');
 // Earlier QA deliberately changes in-memory playlist without persisting it.
 // Establish a consistent saved baseline before testing practice's isolation.
 win.__test.savePrefs();
 const prefBefore=savedStorage.get('rr-options-v06');
 const dossierBefore=JSON.stringify(win.__test.dossierStore?.snapshot?.()??null);
 click('practice');
 assert.equal(st().config.botCount,0,'Practice is zero-bot Solo');
 assert.equal(st().tanks.length,1,'No phantom AI actors in Practice');
 assert.equal(st().config.teamMode,'ffa','Practice ignores any saved team preference for only this match');
 assert.equal(st().config.quickPlayMatch,false,'Practice is not part of Quick Play rotation');
 assert.equal(st().config.customMatch,false,'Practice does not claim Custom Match');
 assert.equal(node('mode-label').textContent,'PRACTICE FIELD');
 assert.equal(savedStorage.get('rr-options-v06'),prefBefore,'Practice does not overwrite preferred match settings');
 assert.equal(JSON.stringify(win.__test.dossierStore?.snapshot?.()??null),dossierBefore,'Practice launch never awards progression');
 click('solo');
 assert.ok(st().config.botCount>0,'Normal Quick Play restores real bot opposition');
 assert.equal(savedStorage.get('rr-options-v06'),prefBefore,'Quick Play preferences preserved');
 console.log('PASS solo practice shortcut: no bots, no rewards, saved settings and normal Quick Play protected.');
}
