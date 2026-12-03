// Actual staged menu and controller, with test-only additional modes.
import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import http from 'node:http';
import {chromium} from 'playwright-core';
const root=path.resolve('web'),source=fs.readFileSync(path.join(root,'game.js'),'utf8');
const ending=/\}\)\(\);\s*$/;assert.ok(ending.test(source));
const hook=`window.__pagedQA={open(extra=0){
 setPanel(document.getElementById('modes-paged-template').innerHTML);
 const items=[...SOLO_MODE_TILES,...Array.from({length:extra},(_,i)=>({id:'fixture-'+i,label:'QA '+i,title:'Fixture '+i,detail:'Test only',icon:'flag',accent:'#b3c9ec'}))];
 const model=mountPagedModes(panel.querySelector('.mode-paged-screen'),items);
 this.snapshot=()=>model.snapshot();
},get match(){return state.matchId},get mode(){return mode},get config(){return state.config}};})();`;
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const server=http.createServer((req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
 const file=path.resolve(root,name);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
 res.writeHead(200,{'Content-Type':name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':name.endsWith('.svg')?'image/svg+xml':name.endsWith('.html')?'text/html':'application/octet-stream'});
 res.end(name==='index.html'?html:name==='game.js'?source.replace(ending,hook):fs.readFileSync(file));
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[],records=[];
try{
 const page=await browser.newPage({viewport:{width:740,height:360},hasTouch:true});
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port+'/');
 await page.locator('button[data-action="modes"]').click();
 assert.equal(await page.locator('#panel .mode-tile-grid button').count(),4,'production entry opens paged tiles');
 assert.equal(await page.locator('#panel .mode-selected-title').textContent(),'CLOSE QUARTERS');
 await page.evaluate(()=>window.__pagedQA.open(5));
 const screen=page.locator('#panel .mode-paged-screen'),grid=screen.locator('.mode-tile-grid');
 const snapshot=()=>page.evaluate(()=>window.__pagedQA.snapshot());
 const match=await page.evaluate(()=>window.__pagedQA.match);
 assert.equal((await snapshot()).count,3);
 assert.equal(await grid.locator('button').count(),4);
 await grid.locator('[data-mode-id="ctf"]').tap();
 assert.equal((await snapshot()).selected,'ctf');
 assert.equal(await page.evaluate(()=>window.__pagedQA.match),match,'selection cannot launch');
 await screen.locator('[data-page-step="1"]').click();
 assert.equal((await snapshot()).page,1);
 await screen.locator('[data-page="2"]').click();
 assert.equal((await snapshot()).page,2);
 assert.equal(await grid.locator('button').count(),1);
 assert.equal(await screen.locator('[data-page-step="1"]').isDisabled(),true);
 await screen.locator('[data-page-step="-1"]').click();
 assert.equal((await snapshot()).page,1);
 // Real pointer events via mouse drag; touch emulation covers tap above.
 const rect=await grid.boundingBox();
 await page.mouse.move(rect.x+rect.width*.8,rect.y+rect.height/2);await page.mouse.down();
 await page.mouse.move(rect.x+rect.width*.2,rect.y+rect.height/2,{steps:8});await page.mouse.up();
 assert.equal((await snapshot()).page,2,'horizontal swipe advances');
 assert.equal(await page.evaluate(()=>window.__pagedQA.match),match,'swipe cannot launch');
 await screen.locator('[data-page-step="-1"]').focus();await page.keyboard.press('ArrowLeft');
 assert.equal((await snapshot()).page,1);
 await grid.evaluate(el=>{el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,isPrimary:true,button:0,pointerId:12,clientX:200,clientY:50}));el.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true,pointerId:12}));el.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:12,clientX:20,clientY:50}));});
 assert.equal((await snapshot()).page,1,'cancelled pointer cannot page');
 // Chromium touch input through CDP, not manually dispatched DOM touch events.
 const cdp=await page.context().newCDPSession(page);
 const touchRect=await grid.boundingBox(),tx=touchRect.x+touchRect.width*.8,ty=touchRect.y+touchRect.height/2;
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:tx,y:ty}]});
 for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:tx-touchRect.width*.6*i/8,y:ty}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert.equal((await snapshot()).page,2,'actual Chromium touch swipe advances');
 assert.equal(await page.evaluate(()=>window.__pagedQA.match),match,'touch swipe cannot launch');
 await cdp.detach();
 await page.evaluate(()=>window.__pagedQA.open());
 for(const viewport of [{width:740,height:360},{width:915,height:412},{width:1280,height:720},{width:360,height:740},{width:412,height:915}]){
  await page.setViewportSize(viewport);
  const metrics=await screen.evaluate(el=>{const buttons=[...el.querySelectorAll('.mode-tile,.mode-deploy,.mode-paged-utilities button')];return buttons.map(b=>{const r=b.getBoundingClientRect();return {label:b.textContent.trim(),w:r.width,h:r.height,left:r.left,right:r.right,top:r.top,bottom:r.bottom}})});
  assert.ok(metrics.every(r=>r.w>=44&&r.h>=44),'minimum action touch geometry '+JSON.stringify({viewport,metrics}));
  assert.ok(metrics.every(r=>r.left>=-1&&r.right<=viewport.width+1),'no horizontal overflow');
  // Record vertical bounds separately, including the utility and exercise actions.
  const vertical=await screen.evaluate(el=>{
   const panel=el.closest('#panel'),p=panel.getBoundingClientRect();
   return {panel:{top:p.top,bottom:p.bottom,clientHeight:panel.clientHeight,scrollHeight:panel.scrollHeight},actions:[...el.querySelectorAll('.mode-back,.mode-tile,.mode-deploy,.mode-paged-utilities button,.bay-exercise-fold summary')].map(b=>{const r=b.getBoundingClientRect();return {label:b.textContent.trim(),top:r.top,bottom:r.bottom}})};
  });
  assert.ok(vertical.actions.every(r=>r.top>=-1&&r.bottom<=viewport.height+1),'actions fit vertically '+JSON.stringify({viewport,vertical}));
  records.push({viewport,metrics,vertical});
  fs.mkdirSync('qa-screens',{recursive:true});await page.screenshot({path:'qa-screens/paged-modes-'+viewport.width+'x'+viewport.height+'.png',animations:'disabled'});
 }
 await page.setViewportSize({width:740,height:360});
 await grid.locator('[data-mode-id="ctf"]').click();
 assert.equal(await page.evaluate(()=>window.__pagedQA.match),match);
 await screen.locator('.mode-deploy').click();
 await page.waitForFunction(()=>window.__pagedQA.mode==='solo'&&document.querySelector('#menu').classList.contains('hidden'));
 assert.notEqual(await page.evaluate(()=>window.__pagedQA.match),match);
 // Every production entry is exercised from a fresh page; no fixture-only launcher.
 const launches=[];
 for(const id of ['cqc','scored_ffa','scored_tdm','ctf','practice','daily','forwardbay']){
  await page.reload();await page.locator('button[data-action="modes"]').click();
  const prior=await page.evaluate(()=>window.__pagedQA.match);
  if(['practice','daily','forwardbay'].includes(id)){
   if(id==='forwardbay')await page.locator('.bay-exercise-fold summary').click();
   await page.locator('#panel button[data-action="'+id+'"]').click();
  }else{
   await page.locator('#panel button[data-mode-id="'+id+'"]').click();
   assert.equal(await page.evaluate(()=>window.__pagedQA.match),prior,'selection alone never deploys '+id);
   await page.locator('#panel .mode-deploy').click();
  }
  await page.waitForFunction(()=>window.__pagedQA.mode==='solo'&&document.querySelector('#menu').classList.contains('hidden'));
  const cfg=await page.evaluate(()=>window.__pagedQA.config);
  if(id==='ctf')assert.equal(cfg.ctfExercise,true);
  else if(id==='practice')assert.equal(cfg.botCount,0);
  else if(id==='daily')assert.equal(cfg.dailySector,true);
  else if(id==='forwardbay')assert.equal(cfg.forwardBayExercise,true);
  else assert.equal(cfg.matchModeId,id);
  launches.push(id);
 }
 await page.reload();await page.locator('button[data-action="modes"]').click();
 await page.locator('#panel button[data-action="custom"]').click();
 assert.equal(await page.locator('#panel .custom-screen').isVisible(),true,'custom editor opens');
 await page.reload();await page.locator('button[data-action="modes"]').click();
 await page.locator('#panel button[data-action="modes-back"]').click();
 assert.equal(await page.locator('#panel button[data-action="modes"]').isVisible(),true,'back returns home');
 // Hold the lazy asset response until the user leaves and reopens the menu.
 for(const [id,asset,ready] of [['ctf','ctf-rules.js','SectorCtfAI'],['daily','daily-sector.js','SectorDaily']]){
  await page.reload();await page.locator('button[data-action="modes"]').click();
  const prior=await page.evaluate(()=>window.__pagedQA.match);
  let release,requested;
  const gate=new Promise(ok=>{release=ok}),seen=new Promise(ok=>{requested=ok});
  const pattern='**/'+asset;
  const handler=async route=>{requested();await gate;await route.continue();};
  await page.route(pattern,handler);
  try{
   if(id==='ctf'){await page.locator('[data-mode-id="ctf"]').click();await page.locator('.mode-deploy').click();}
   else await page.locator('#panel button[data-action="daily"]').click();
   await seen;
   await page.locator('#panel button[data-action="modes-back"]').click();
   await page.locator('button[data-action="modes"]').click();
   release();
   await page.waitForFunction(name=>!!window[name],ready);
   // Script load handlers run after execution; wait two frames before checking.
   await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
   assert.equal(await page.evaluate(()=>window.__pagedQA.match),prior,'stale '+id+' request cannot deploy on a new menu instance');
   assert.equal(await page.locator('#panel .mode-paged-screen').isVisible(),true);
   if(id==='ctf'){await page.locator('[data-mode-id="ctf"]').click();await page.locator('.mode-deploy').click();}
   else await page.locator('#panel button[data-action="daily"]').click();
   await page.waitForFunction(()=>window.__pagedQA.mode==='solo'&&document.querySelector('#menu').classList.contains('hidden'));
   assert.notEqual(await page.evaluate(()=>window.__pagedQA.match),prior,'explicit retry deploys '+id);
  }finally{release();await page.unroute(pattern,handler);}
 }
 // A selection change cancels CTF; an explicit re-request adopts the in-flight fetch.
 for(const scenario of ['change-selection','reopen-retry']){
  await page.reload();await page.locator('button[data-action="modes"]').click();
  const prior=await page.evaluate(()=>window.__pagedQA.match);
  let release,requested,count=0;
  const gate=new Promise(ok=>{release=ok}),seen=new Promise(ok=>{requested=ok});
  const pattern='**/ctf-rules.js',handler=async route=>{count++;requested();await gate;await route.continue();};
  await page.route(pattern,handler);
  try{
   await page.locator('[data-mode-id="ctf"]').click();await page.locator('.mode-deploy').click();await seen;
   assert.equal(await page.locator('.mode-deploy').textContent(),'LOADING…');
   await page.locator('.mode-deploy').click();
   if(scenario==='change-selection'){
    await page.locator('[data-mode-id="cqc"]').click();
    assert.equal(await page.locator('.mode-deploy').textContent(),'DEPLOY');
   }else{
    await page.locator('#panel button[data-action="modes-back"]').click();
    await page.locator('button[data-action="modes"]').click();
    await page.locator('[data-mode-id="ctf"]').click();await page.locator('.mode-deploy').click();
   }
   release();await page.waitForFunction(()=>!!window.SectorCtfAI);
   await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
   assert.equal(count,1,'duplicate requests share one module fetch');
   if(scenario==='change-selection'){
    assert.equal(await page.evaluate(()=>window.__pagedQA.match),prior);
    await page.locator('.mode-deploy').click();
    assert.equal(await page.evaluate(()=>window.__pagedQA.config.matchModeId),'cqc');
   }else{
    await page.waitForFunction(()=>window.__pagedQA.mode==='solo'&&document.querySelector('#menu').classList.contains('hidden'));
    assert.equal(await page.evaluate(()=>window.__pagedQA.config.ctfExercise),true);
   }
   assert.notEqual(await page.evaluate(()=>window.__pagedQA.match),prior);
  }finally{release();await page.unroute(pattern,handler);}
 }
 console.log('PAGED_LATEST_INTENT_PASS: loading feedback, deduplicated fetch, selection cancel and in-flight retry');
 console.log('PAGED_LAZY_CANCEL_PASS: CTF and Daily stale requests cancelled, explicit retry works');
 console.log('PAGED_PRODUCTION_ACTIONS_PASS '+JSON.stringify(launches));
 assert.deepEqual(errors,[]);
 fs.mkdirSync('qa-results',{recursive:true});fs.writeFileSync('qa-results/paged-menu.json',JSON.stringify(records,null,2));
 console.log('PAGED_MENU_BROWSER_PASS: selection, pages, swipe, cancel, keyboard, viewport geometry and real CTF deploy');
}finally{await browser.close();await new Promise(done=>server.close(done));}
