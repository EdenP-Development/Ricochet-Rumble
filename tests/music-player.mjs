import assert from 'node:assert/strict';
import {createMusicPolicy} from '../web/music-policy.mjs';
import {createMusicPlayer} from '../web/music-player.mjs';
const manifest=[{id:'m',group:'menu',src:'menu',approved:true},{id:'c',group:'combat',src:'combat',approved:true}];
const media=[];
function factory(){
 const m={plays:0,pauses:0,releases:0,play(){this.plays++;return new Promise((resolve,reject)=>{this.reject=reject;});},pause(){this.pauses++;},removeAttribute(k){assert.equal(k,'src');delete this.src;},load(){this.releases++;}};
 media.push(m);return m;
}
const player=createMusicPlayer(createMusicPolicy(manifest),factory);
const send=(type,value)=>player.dispatch({type,value});
send('foreground',true);send('context','home');assert.equal(media.length,0);
send('unlock');assert.equal(media.length,1);assert.equal(media[0].plays,1);
const staleEnd=media[0].onended, staleReject=media[0].reject;
send('context','help');assert.equal(media.length,1);
send('context','match');assert.equal(media.length,2);assert.equal(media[0].releases,1);
staleEnd();staleReject(new Error('stale'));await Promise.resolve();await Promise.resolve();
assert.equal(media.length,2);assert.equal(media[1].releases,0);
send('pause',true);assert.equal(media[1].pauses,1);
send('pause',false);assert.equal(media[1].plays,2);
send('volume',.3);assert.equal(media[1].volume,.3);
send('foreground',false);assert.equal(media[1].releases,1);
send('foreground',true);assert.equal(media.length,3);
media[2].onerror();assert.equal(media[2].releases,1);
send('context','spectator');assert.equal(media.length,3);
send('context','home');assert.equal(media.length,4);
player.dispose();assert.equal(media[3].releases,1);
send('context','match');assert.equal(media.length,4);
console.log('SR-A02 single-owner adapter and stale callback fixtures PASS');
