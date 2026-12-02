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
},get match(){return state.matchId},get mode(){return mode}};})();`;
const html=fs.readFileSync(path.join(root,'index.html'),'utf8').replace('<script src="game.js">','<script src="menu-pages.js"></script><script src="game.js">');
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
 await page.evaluate(()=>window.__pagedQA.open());
 for(const viewport of [{width:740,height:360},{width:915,height:412},{width:1280,height:720},{width:360,height:740},{width:412,height:915}]){
  await page.setViewportSize(viewport);
  const metrics=await screen.evaluate(el=>{const buttons=[...el.querySelectorAll('.mode-tile,.mode-deploy,.mode-paged-utilities button')];return buttons.map(b=>{const r=b.getBoundingClientRect();return {label:b.textContent.trim(),w:r.width,h:r.height,left:r.left,right:r.right,top:r.top,bottom:r.bottom}})});
  assert.ok(metrics.every(r=>r.w>=44&&r.h>=44),'minimum action touch geometry '+JSON.stringify({viewport,metrics}));
  assert.ok(metrics.every(r=>r.left>=-1&&r.right<=viewport.width+1),'no horizontal overflow');
  records.push({viewport,metrics});
  fs.mkdirSync('qa-screens',{recursive:true});await page.screenshot({path:'qa-screens/paged-modes-'+viewport.width+'x'+viewport.height+'.png',animations:'disabled'});
 }
 await page.setViewportSize({width:740,height:360});
 await grid.locator('[data-mode-id="ctf"]').click();
 assert.equal(await page.evaluate(()=>window.__pagedQA.match),match);
 await screen.locator('.mode-deploy').click();
 await page.waitForFunction(()=>window.__pagedQA.mode==='solo'&&document.querySelector('#menu').classList.contains('hidden'));
 assert.notEqual(await page.evaluate(()=>window.__pagedQA.match),match);
 assert.deepEqual(errors,[]);
 fs.mkdirSync('qa-results',{recursive:true});fs.writeFileSync('qa-results/paged-menu.json',JSON.stringify(records,null,2));
 console.log('PAGED_MENU_BROWSER_PASS: selection, pages, swipe, cancel, keyboard, viewport geometry and real CTF deploy');
}finally{await browser.close();await new Promise(done=>server.close(done));}
