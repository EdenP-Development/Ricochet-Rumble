import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync('web/game.js','utf8');
assert.equal(source,fs.readFileSync('android/app/src/main/assets/game.js','utf8'));
const start=source.indexOf('let renderHistory=null;');
const end=source.indexOf('function render(dt=STEP,alpha=1)',start);
assert.ok(start>=0&&end>start);
const ctx=vm.createContext({Math,clamp:(v,a,b)=>Math.min(b,Math.max(a,v))});
vm.runInContext('let state;'+source.slice(start,end)+`
globalThis.setup=()=>{state={tanks:[{x:0,y:0,a:3.1,onFoot:true,vehicleId:null,shield:0}],lives:[3]};captureRenderHistory();return state;};
globalThis.sample=a=>visualActor(state.tanks[0],0,a);
globalThis.capture=captureRenderHistory;
globalThis.cameraNeedsSnap=cameraNeedsSnap;
globalThis.reset=()=>{state={...state};};
`,ctx);
let s=ctx.setup(),t=s.tanks[0];t.x=6;t.y=3;t.a=-3.1;
assert.equal(ctx.sample(.5).x,3);assert.equal(ctx.sample(.5).y,1.5);
assert.ok(Math.abs(ctx.sample(.5).a-Math.PI)<.001);
assert.equal(t.x,6);assert.equal(t.a,-3.1);
assert.equal(ctx.sample(-1).x,0);assert.equal(ctx.sample(2).x,6);
for(const hz of [60,90,120,144]){
 s=ctx.setup();t=s.tanks[0];let accumulator=0,last=null,count=0;
 for(let i=0;i<hz*2;i++){accumulator+=1/hz;while(accumulator>=1/60-1e-10){ctx.capture();t.x+=4;accumulator-=1/60;count++;}const x=ctx.sample(accumulator*60).x;if(count>2&&last!==null)assert.ok(Math.abs(x-last-240/hz)<1e-6,`cadence ${hz}: ${x-last}`);last=x;}
}
for(const change of [t=>t.onFoot=false,t=>t.vehicleId=2,t=>t.shield=1.8,t=>t.x=100]){
 s=ctx.setup();t=s.tanks[0];t.x=4;change(t);assert.equal(ctx.sample(.5).x,t.x);
}
s=ctx.setup();s.tanks[0].x=4;s.lives[0]=2;assert.equal(ctx.sample(.5).x,4);
s=ctx.setup();s.tanks[0].x=4;ctx.reset();assert.equal(ctx.sample(.5).x,4);
s=ctx.setup();t=s.tanks[0];Object.assign(t,{vx:0,vy:0,trackLeft:10,trackRight:20});ctx.capture();
Object.assign(t,{x:4,vx:240,vy:60,trackLeft:14,trackRight:28});
const visual=ctx.sample(.25);
assert.equal(visual.vx,60);assert.equal(visual.vy,15);
assert.equal(visual.trackLeft,11);assert.equal(visual.trackRight,22);
assert.equal(t.trackLeft,14);assert.equal(t.vx,240);
assert.ok(source.includes('drawAlliedAimTrace(c,i,visualActor(state.tanks[i],i,alpha))'));
assert.ok(source.includes('drawEnemyBotCue(c,visual,{...cue,angle:visual.a})'));
const focus={matchId:1,actorIndex:0};
assert.equal(ctx.cameraNeedsSnap(focus,1,0,.94,false),false);
assert.equal(ctx.cameraNeedsSnap(focus,2,0,.94,false),true);
assert.equal(ctx.cameraNeedsSnap(focus,1,1,.94,false),true);
assert.equal(ctx.cameraNeedsSnap(focus,1,0,null,false),true);
assert.equal(ctx.cameraNeedsSnap(focus,1,0,.94,true),true);
assert.equal(ctx.cameraNeedsSnap(null,1,0,.94,false),true);
assert.ok(source.includes('paintFloorTile(c,x,y,tile,hash,x<0||y<0||x>=worldW||y>=worldH)'),'Live floor path must remain direct after benchmark regression');
// Exercise the actual cache with a recording canvas implementation.
let created=0,blits=0,paints=0;
const surface={scale(){},fillRect(){paints++},strokeRect(){},fillText(){}};
ctx.document={createElement(tag){assert.equal(tag,'canvas');created++;return {getContext(){return surface}}}};
ctx.target={drawImage(){blits++}};
vm.runInContext('for(let repeat=0;repeat<10;repeat++){for(let h=0;h<11;h++)drawFloorTile(target,h*132,0,132,h,false);drawFloorTile(target,-132,0,132,0,true);}',ctx);
assert.equal(created,12);assert.equal(blits,120);
assert.equal(vm.runInContext('floorTileCache.size',ctx),12);
assert.ok(paints>0);
let fallback=0;ctx.direct={fillRect(){fallback++},strokeRect(){},fillText(){}};
vm.runInContext('drawFloorTile(direct,0,0,132,0,false)',ctx);
assert.ok(fallback>0);
console.log('PASS: mirrored runtime, interpolation, 60/90/120/144 Hz cadence, angle wrap and discontinuities');
