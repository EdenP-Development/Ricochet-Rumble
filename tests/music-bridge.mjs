import assert from 'node:assert/strict';
import {resolveMusicContext,createMusicBridge} from '../web/music-bridge.mjs';
const base={mode:'idle',panel:'home',foreground:true,enabled:true,paused:false};
for(const [patch,expected] of [
 [{},'home'],[{panel:'help'},'home'],[{panel:'dossier'},'home'],[{panel:'hangar'},'hangar'],
 [{panel:'setup'},'setup'],[{panel:'lobby'},'lobby'],[{mode:'host',lobby:true},'lobby'],
 [{mode:'solo'},'match'],[{mode:'duel'},'match'],[{mode:'guest',connected:true,spectating:true},'spectator'],
 [{mode:'guest',connected:false},'recovery'],[{mode:'host',recovery:true},'recovery'],
 [{mode:'solo',finished:true},'result']])assert.equal(resolveMusicContext({...base,...patch}),expected);
assert.equal(createMusicBridge([],()=>{throw Error('empty manifest must not create policy')},()=>{}),null);
const events=[];
const bridge=createMusicBridge([{}],()=>({}),()=>({dispatch:e=>events.push(e),dispose:()=>events.push({type:'dispose'})}));
bridge.sync(base);assert.deepEqual(events.map(e=>e.type),['volume','context','pause','foreground']);
events.length=0;bridge.sync(base);assert.deepEqual(events,[]);
bridge.unlock();assert.equal(events.pop().type,'unlock');
bridge.sync({...base,foreground:false,mode:'solo',paused:true});assert.equal(events[0].type,'foreground');assert.equal(events[0].value,false);
events.length=0;bridge.sync({...base,mode:'solo',paused:true});assert.deepEqual(events,[{type:'foreground',value:true}]);
bridge.suspend();assert.equal(events.at(-1).value,false);
bridge.dispose();assert.equal(events.at(-1).type,'dispose');
console.log('SR-A04 game context and bridge dispatch fixtures PASS');
