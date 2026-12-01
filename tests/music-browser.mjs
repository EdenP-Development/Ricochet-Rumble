import assert from 'node:assert/strict';
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
// Generated silent PCM fixture, not a soundtrack asset. Served only by this test.
const samples=8000*8, wav=Buffer.alloc(44+samples*2);
wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
wav.writeUInt32LE(8000,24);wav.writeUInt32LE(16000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);
wav.write('data',36);wav.writeUInt32LE(samples*2,40);
const files=new Map();
for(const name of ['music-policy.mjs','music-player.mjs','music-manifest.mjs'])files.set('/'+name,await readFile(new URL('../web/'+name,import.meta.url)));
const server=http.createServer((req,res)=>{
 if(files.has(req.url)){res.writeHead(200,{'Content-Type':'text/javascript'});res.end(files.get(req.url));}
 else if(/^\/assets\/music\/(menu|combat)\.wav$/.test(req.url)){res.writeHead(200,{'Content-Type':'audio/wav','Content-Length':wav.length});res.end(wav);}
 else if(req.url==='/'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<button id="start">Start</button>');}
 else {res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 const page=await browser.newPage();const origin='http://127.0.0.1:'+server.address().port;
 const external=[];await page.route('**/*',route=>{if(!route.request().url().startsWith(origin+'/')){external.push(route.request().url());return route.abort();}return route.continue();});
 await page.goto(origin);
 await page.evaluate(async()=>{
  const {createMusicPolicy}=await import('/music-policy.mjs');
  const {createMusicPlayer}=await import('/music-player.mjs');
  const {approvedMusicEntries}=await import('/music-manifest.mjs');
  const manifest=approvedMusicEntries([{id:'sr.menu.fieldgrid',group:'menu',src:'assets/music/menu.wav',approved:true,sha256:'a'.repeat(64)},{id:'sr.combat.crossfire',group:'combat',src:'assets/music/combat.wav',approved:true,sha256:'b'.repeat(64)}]);
  window.media=[];window.policy=createMusicPolicy(manifest);
  window.player=createMusicPlayer(policy,()=>{const a=new Audio();media.push(a);return a;});
  window.send=(type,value)=>player.dispatch({type,value});
  send('foreground',true);send('context','home');
  document.querySelector('#start').onclick=()=>send('unlock');
 });
 assert.equal(await page.evaluate(()=>media.length),0);
 await page.click('#start');
 await page.waitForFunction(()=>media[0]?.currentTime>0.05&&!media[0].paused);
 await page.evaluate(()=>send('context','help'));
 assert.equal(await page.evaluate(()=>media.length),1);
 await page.evaluate(()=>send('context','match'));
 await page.waitForFunction(()=>media[1]?.currentTime>0.05&&!media[1].paused);
 assert.equal(await page.evaluate(()=>media[0].paused&&!media[0].hasAttribute('src')),true);
 await page.evaluate(()=>send('pause',true));assert.equal(await page.evaluate(()=>media[1].paused),true);
 await page.evaluate(()=>send('pause',false));await page.waitForFunction(()=>!media[1].paused);
 await page.evaluate(()=>send('volume',.3));assert.equal(await page.evaluate(()=>media[1].volume),.3);
 await page.evaluate(()=>send('foreground',false));assert.equal(await page.evaluate(()=>media[1].paused&&!media[1].hasAttribute('src')),true);
 await page.evaluate(()=>player.dispose());assert.deepEqual(external,[]);
 console.log('SR-A03 real Chromium HTMLAudioElement silent PCM fixture PASS');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
