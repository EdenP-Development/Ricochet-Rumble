import assert from 'node:assert/strict';
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright-core';
const samples=8000*30,wav=Buffer.alloc(44+samples*2);
wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
wav.writeUInt32LE(8000,24);wav.writeUInt32LE(16000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);
wav.write('data',36);wav.writeUInt32LE(samples*2,40);
const hash=createHash('sha256').update(wav).digest('hex');
const manifest=[['sr.menu.fieldgrid','menu'],['sr.prep.rearm-reload','prep'],['sr.combat.crossfire','combat']].map(([id,group])=>({id,group,approved:true,src:'assets/music/'+group+'.wav',sha256:hash}));
const files=new Map();
for(const name of ['menu-pages.js','index.html','style.css','game.js','music-runtime.js','save-backup.js','dossier.js','scored-match.js','forward-bays.js','lan-series.js','lan-room.js','ctf-rules.js','ctf-ai.js','daily-sector.js']){
 let content=await readFile(new URL('../web/'+name,import.meta.url),'utf8');
 if(name==='music-runtime.js'){
  assert.ok(content.includes('const MUSIC_MANIFEST=Object.freeze([]);'));
  content=content.replace('const MUSIC_MANIFEST=Object.freeze([]);','const MUSIC_MANIFEST=Object.freeze('+JSON.stringify(manifest)+');');
 }
 files.set('/'+name,content);
}
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost').pathname;
 if(/^\/assets\/music\/(menu|prep|combat)\.wav$/.test(url)){res.writeHead(200,{'Content-Type':'audio/wav','Content-Length':wav.length});return res.end(wav);}
 const name=url==='/'?'/index.html':url;
 if(!files.has(name)){res.writeHead(404);return res.end();}
 res.writeHead(200,{'Content-Type':name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html'});res.end(files.get(name));
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:915,height:412}});
 const errors=[],external=[];const origin='http://127.0.0.1:'+server.address().port;
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{if(!r.request().url().startsWith(origin+'/')){external.push(r.request().url());return r.abort();}return r.continue();});
 await page.addInitScript(()=>{const NativeAudio=window.Audio;window.musicMedia=[];window.Audio=function(...args){const a=new NativeAudio(...args);musicMedia.push(a);return a;};});
 await page.goto(origin);
 assert.equal(await page.evaluate(()=>musicMedia.length),0);
 const click=action=>page.locator('#menu [data-action="'+action+'"]').click();
 const playing=group=>page.waitForFunction(group=>musicMedia.some(a=>a.src.endsWith('/'+group+'.wav')&&!a.paused&&a.currentTime>.03),group);
 await click('dossier');await playing('menu');
 await click('dossier-back');await playing('menu');
 assert.equal(await page.evaluate(()=>musicMedia.length),1);
 await click('hangar');await playing('prep');
 await click('hangar-back');await playing('menu');
 await click('settings');
 await page.locator('#menu .mission-comfort-details summary').click();
 const slider=page.locator('#menu #music-volume');
 assert.equal(await slider.inputValue(),'100');
 const fx=page.locator('#menu #sfx-volume');assert.equal(await fx.inputValue(),'100');await fx.fill('45');await fx.dispatchEvent('change');assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('rr-options-v06')).sfxVolume),45);
 const preview=page.locator('#sfx-preview');assert.equal(await preview.isEnabled(),true);
 await fx.fill('0');await fx.dispatchEvent('change');assert.equal(await preview.isDisabled(),true);
 await fx.fill('45');await fx.dispatchEvent('change');assert.equal(await preview.isEnabled(),true);
 await page.locator('#pref-sound').uncheck();assert.equal(await preview.isDisabled(),true);
 await page.locator('#pref-sound').check();assert.equal(await preview.isEnabled(),true);
 await preview.click();
 await slider.fill('35');await slider.dispatchEvent('change');
 await playing('prep');await page.waitForFunction(()=>musicMedia.at(-1)?.volume===.35);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('rr-options-v06')).musicVolume),35);
 await click('settings-back');
 await click('solo');await playing('combat');
 assert.equal(await page.evaluate(()=>musicMedia.at(-1).volume),.35);
 await page.locator('#menu-button').click();
 await page.waitForFunction(()=>musicMedia.at(-1)?.paused);
 const count=await page.evaluate(()=>musicMedia.length);
 await click('resume');await playing('combat');
 assert.equal(await page.evaluate(()=>musicMedia.length),count);
 await page.locator('#menu-button').click();await click('toggle-music');
 await page.waitForFunction(()=>musicMedia.every(a=>a.paused&&!a.hasAttribute('src')));
 await click('resume');
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('rr-options-v06')).comfort.music),false);
 await page.reload();assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('rr-options-v06')).musicVolume),35);assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('rr-options-v06')).sfxVolume),45);await click('dossier');await page.waitForTimeout(250);
 assert.equal(await page.evaluate(()=>musicMedia.length),0);
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('SR-A04 real game navigation, media continuity and persisted mute PASS');
 await page.close();
 const native=await browser.newPage({viewport:{width:915,height:412}});
 native.on('pageerror',e=>errors.push(e.message));
 await native.route('**/*',r=>{if(!r.request().url().startsWith(origin+'/')){external.push(r.request().url());return r.abort();}return r.continue();});
 await native.addInitScript(()=>{
  const A=window.Audio;window.musicMedia=[];window.Audio=function(...args){const a=new A(...args);musicMedia.push(a);return a;};
  window.nativeReady=false;
  window.AndroidBridge={musicReady(){return window.nativeReady;},stopNetwork(){},sendPacket(){}};
 });
 await native.goto(origin);
 await native.locator('#menu [data-action="dossier"]').click();
 await native.waitForTimeout(250);
 assert.equal(await native.evaluate(()=>musicMedia.length),0,'startup gate blocks playback and unlock');
 await native.evaluate(()=>{window.nativeReady=true;});
 await native.waitForTimeout(250);
 assert.equal(await native.evaluate(()=>musicMedia.length),0,'readiness alone does not unlock');
 await native.locator('#menu [data-action="dossier-back"]').click();
 await native.waitForFunction(()=>musicMedia[0]?.currentTime>.03&&!musicMedia[0].paused);
 await native.evaluate(()=>{window.nativeReady=false;window.SRMusic.suspend();});
 await native.waitForFunction(()=>musicMedia.every(a=>a.paused&&!a.hasAttribute('src')));
 await native.evaluate(()=>{window.nativeReady=true;});
 await native.waitForFunction(()=>musicMedia.length===2&&!musicMedia[1].paused);
 await native.evaluate(()=>{window.AndroidBridge.musicReady=()=>{throw Error('bridge unavailable');};});
 await native.waitForFunction(()=>musicMedia.every(a=>a.paused&&!a.hasAttribute('src')));
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('SR-A05 simulated Android readiness, focus loss and fail-closed bridge PASS');
 await native.close();
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
