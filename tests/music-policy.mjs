import assert from 'node:assert/strict';
import {createMusicPolicy} from '../web/music-policy.mjs';
const manifest=[
{id:'m1',group:'menu',src:'fixture1',approved:true},
{id:'m2',group:'menu',src:'fixture2',approved:true},
{id:'p1',group:'prep',src:'fixture3',approved:true},
{id:'c1',group:'combat',src:'fixture4',approved:true},
{id:'c2',group:'combat',src:'fixture5',approved:false}];
const p=createMusicPolicy(manifest), send=(type,value)=>p.dispatch({type,value});
assert.deepEqual(send('foreground',true),[]);
assert.deepEqual(send('context','home'),[]);
let e=send('unlock')[0];assert.equal(e.id,'m1');
assert.deepEqual(send('context','help'),[]);
assert.deepEqual(send('context','dossier'),[]);
assert.equal(send('context','hangar')[0].id,'p1');
assert.equal(p.isCurrent(e.generation),false);
assert.equal(send('context','match')[0].id,'c1');
assert.deepEqual(send('context','spectator'),[]);
assert.equal(send('pause',true)[0].type,'pause');
assert.deepEqual(send('context','spectator'),[]);
assert.deepEqual(send('context','match'),[]);
assert.equal(p.snapshot().paused,true);
assert.equal(send('pause',false)[0].type,'resume');
assert.equal(send('volume',.4)[0].value,.4);
assert.equal(send('foreground',false)[0].type,'stop');
assert.equal(send('foreground',true)[0].id,'c1');
assert.equal(send('context','home')[0].id,'m2');
assert.deepEqual(p.dispatch({type:'ended',generation:e.generation}),[]);
assert.equal(p.dispatch({type:'ended',generation:p.snapshot().generation})[0].id,'m1');
assert.equal(send('volume',0)[0].type,'stop');
assert.deepEqual(send('context','match'),[]);
assert.equal(send('volume',.5)[0].id,'c1');
assert.equal(p.dispatch({type:'error',generation:p.snapshot().generation})[0].type,'stop');
assert.equal(send('context','result').length,0);
assert.equal(send('context','home')[0].id,'m2');
assert.equal(send('dispose')[0].type,'stop');
assert.deepEqual(send('context','match'),[]);
assert.deepEqual(createMusicPolicy([]).dispatch({type:'unlock'}),[]);
console.log('SR-A01 synthetic policy assertions PASS');

const q=createMusicPolicy([...manifest,null,{id:'m1',group:'menu',approved:true,src:'duplicate'}, {id:'bad',group:'menu',approved:true,src:''}]);
q.dispatch({type:'foreground',value:true});q.dispatch({type:'unlock'});
let first=q.dispatch({type:'context',value:'home'})[0];
assert.equal(first.id,'m1');
let second=q.dispatch({type:'error',generation:first.generation})[0];
assert.equal(second.id,'m2');
assert.deepEqual(q.dispatch({type:'error',generation:first.generation}),[]);
assert.equal(q.dispatch({type:'error',generation:second.generation})[0].type,'stop');
assert.deepEqual(q.dispatch({type:'context',value:'help'}),[]);
assert.deepEqual(q.dispatch({type:'volume',value:.7}),[]);
assert.equal(q.dispatch({type:'foreground',value:false}).length,0);
assert.equal(q.dispatch({type:'foreground',value:true})[0].id,'m1');
assert.doesNotThrow(()=>createMusicPolicy(null));
console.log('SR-A02 bounded fallback and manifest fixtures PASS');
