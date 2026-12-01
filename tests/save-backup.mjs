// Release-readiness: real offline recovery, no cloud I/O or fabricated entitlements.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const w={};vm.runInNewContext(fs.readFileSync('web/dossier.js','utf8'),{window:w});
vm.runInNewContext(fs.readFileSync('web/save-backup.js','utf8'),{window:w});
const B=w.SectorBackup,P=w.SectorDossier;
const storage=(seed={})=>{const entries=new Map(Object.entries(seed));return {
 entries,getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,String(v)),removeItem:k=>entries.delete(k)
}};
const prefs=JSON.stringify({settings:{botCount:2,mapSize:'small'},comfort:{sound:true},playlist:{version:1,enabled:['survival_ffa']}});
const draft=JSON.stringify({version:1,rules:{modeId:'survival_ffa',mapSize:'small'}});
const presets=JSON.stringify({version:1,entries:[{name:'Maze Duel',rules:{modeId:'scored_tdm'}}]});
const profile=P.empty();
profile.matches=2;profile.wins=1;profile.losses=1;profile.kos=3;
const dossier=JSON.stringify(profile);
const original=storage({'rr-options-v06':prefs,'rr-custom-v1':draft,'rr-custom-presets-v1':presets,'rr-dossier-v1':dossier});
const exp=B.makeBackup(original);
assert.equal(exp.ok,true);assert.equal(exp.count,4);
assert.equal(exp.text.includes('rr-dossier-v1'),true);
assert.equal(exp.text.includes('rr-options-v06'),true);
const fresh=storage();
assert.equal(B.previewImport(fresh,exp.text).ok,true);
const imported=B.restore(fresh,exp.text);
assert.equal(imported.ok,true);assert.equal(imported.count,4);
assert.equal(fresh.getItem('rr-dossier-v1'),dossier,'exact raw stats preserved');
assert.equal(fresh.getItem('rr-options-v06'),prefs,'original prefs preserved');
assert.equal(fresh.getItem('rr-custom-presets-v1'),presets);
assert.ok(fresh.getItem(B.RECOVERY_KEY),'snapshot always precedes import');
assert.equal(B.makeBackup(fresh).ok,true);
assert.equal(B.previewImport(fresh,'{bad').ok,false);
assert.equal(B.previewImport(fresh,JSON.stringify({format:B.FORMAT,version:100,entries:{}})).ok,false);
const wrapped=JSON.parse(exp.text);
wrapped.entries['malicious'] = JSON.stringify({evil:true});
assert.equal(B.previewImport(fresh,JSON.stringify(wrapped)).ok,false,'unknown keys rejected');
delete wrapped.entries.malicious;
wrapped.entries['rr-dossier-v1']=JSON.stringify({schemaVersion:9});
assert.equal(B.previewImport(fresh,JSON.stringify(wrapped)).ok,false,'unknown future imported schema rejected');
const newer=storage({'rr-dossier-v1':JSON.stringify({schemaVersion:8,special:'must_preserve'})});
assert.equal(B.previewImport(newer,exp.text).ok,false,'future local save protected from downgrade');
assert.equal(B.restore(newer,exp.text).ok,false);
assert.equal(JSON.parse(newer.getItem('rr-dossier-v1')).schemaVersion,8);
const damaged=storage({'rr-custom-v1':'{broken'});
const beforeDamaged=damaged.getItem('rr-custom-v1');
assert.equal(B.restore(damaged,exp.text).ok,true,'damaged target also preserved in recovery snapshot');
assert.equal(JSON.parse(damaged.getItem(B.RECOVERY_KEY)).entries['rr-custom-v1'],beforeDamaged);
const quota=storage({'rr-options-v06':'old'});
let trigger=true;
const failing={getItem:quota.getItem,removeItem:quota.removeItem,setItem:(key,val)=>{
 if(key==='rr-custom-v1'&&trigger){trigger=false;throw new Error('quota')}
 quota.setItem(key,val);
}};
const fail=B.restore(failing,exp.text);
assert.equal(fail.ok,false);
assert.equal(quota.getItem('rr-options-v06'),'old','partial changes rolled back');
assert.equal(quota.getItem('rr-custom-v1'),null,'absent keys remain absent on rollback');
assert.ok(quota.getItem(B.RECOVERY_KEY),'recovery snapshot preserved even after failure');
const cannotSnapshot=storage({'rr-options-v06':prefs});
const blocked={getItem:cannotSnapshot.getItem,setItem:(k,v)=>{if(k===B.RECOVERY_KEY)throw Error('denied');cannotSnapshot.setItem(k,v)},removeItem:cannotSnapshot.removeItem};
assert.equal(B.restore(blocked,exp.text).ok,false);
assert.equal(cannotSnapshot.getItem('rr-options-v06'),prefs,'never mutate before recovery copy');
assert.equal(B.makeBackup(storage({'rr-dossier-v1':JSON.stringify({schemaVersion:9})})).ok,false,'cannot silently export unknown future data');
const badDossier=JSON.stringify({...profile,matches:1,wins:9});
assert.equal(B.validJson('rr-dossier-v1',badDossier),false,'inconsistent stats not restorable');
const unknownFormat=JSON.stringify({format:'other',version:1,entries:{'rr-options-v06':prefs}});
assert.equal(B.previewImport(fresh,unknownFormat).ok,false);
console.log('PASS v0.9.40 backup: full roundtrip, all four stores, future versions, corruption, restore snapshot, partial-write rollback, denied backup, invalid input.');

const equipped=JSON.stringify({version:1,equipped:'fieldgrid.moss'});
const painted=storage({'rr-options-v06':prefs,'rr-dossier-v1':dossier,'rr-hangar-paint-v1':equipped});
const paintBackup=B.makeBackup(painted);
assert.equal(paintBackup.ok,true,'free offline Hangar appears in backup');
assert.equal(paintBackup.count,3);
const newPhone=storage();
assert.equal(B.restore(newPhone,paintBackup.text).ok,true);
assert.equal(newPhone.getItem('rr-hangar-paint-v1'),equipped,'export/restore preserves selected paint');
for(const invalid of [{version:2,equipped:'fieldgrid.moss'},{version:1,equipped:'fieldgrid.unknown'},{version:1,equipped:'fieldgrid.moss',admin:true}]){
 assert.equal(B.validJson('rr-hangar-paint-v1',JSON.stringify(invalid)),false,'reject invalid cosmetic IDs and unknown keys');
}
const futurePaint=storage({'rr-hangar-paint-v1':JSON.stringify({version:3,equipped:'fieldgrid.moss'})});
assert.equal(B.previewImport(futurePaint,paintBackup.text).ok,false,'future cosmetic schema never overwritten');
console.log('PASS local Hangar backup/restore, unknown IDs and future-version protection.');

assert.equal(B.validJson('rr-hangar-paint-v1',JSON.stringify({version:1,equipped:'fieldgrid.vanguard'})),true,'earned Vanguard allowed by strict offline backup');
assert.equal(B.validJson('rr-hangar-paint-v1',JSON.stringify({version:1,equipped:'fieldgrid.veteran'})),true,'earned Veteran allowed by strict offline backup');
const earnedBackup=B.makeBackup(storage({'rr-dossier-v1':dossier,'rr-hangar-paint-v1':JSON.stringify({version:1,equipped:'fieldgrid.vanguard'})}));
assert.equal(earnedBackup.ok,true);
const recoveredEarned=storage();
assert.equal(B.restore(recoveredEarned,earnedBackup.text).ok,true);
assert.equal(JSON.parse(recoveredEarned.getItem('rr-hangar-paint-v1')).equipped,'fieldgrid.vanguard','earned finish remains saveable and restorable');

const operatorChoice=JSON.stringify({version:1,equipped:'fieldgrid.moss',emblem:'mark.vector'});
const operatorStorage=storage({'rr-dossier-v1':dossier,'rr-hangar-paint-v1':operatorChoice});
assert.equal(B.validJson('rr-hangar-paint-v1',operatorChoice),true,'strict v1 backup supports optional identity');
const operatorExport=B.makeBackup(operatorStorage);
assert.equal(operatorExport.ok,true);
const operatorRestored=storage();
assert.equal(B.restore(operatorRestored,operatorExport.text).ok,true);
assert.equal(operatorRestored.getItem('rr-hangar-paint-v1'),operatorChoice,'backup roundtrip retains paint and identity');
assert.equal(B.validJson('rr-hangar-paint-v1',JSON.stringify({version:1,equipped:'fieldgrid.moss'})),true,'legacy paint-only backup accepted');
for(const bad of [
 {version:1,equipped:'fieldgrid.moss',emblem:'mark.unowned'},
 {version:1,equipped:'fieldgrid.moss',emblem:'mark.vector',extra:true},
 {version:1,equipped:'fieldgrid.moss',emblem:42}
]) assert.equal(B.validJson('rr-hangar-paint-v1',JSON.stringify(bad)),false,'unknown emblem fields never accepted');
console.log('PASS Phase 4C backup optional emblem, v1 paint-only compatibility and unknown-badge rejection');


// Quality audit regression: exporter must never produce valid-looking text that
// its own checkedEntries rejects because of the 60,000-character import cap.
const oversizedEntries={
 'rr-options-v06':JSON.stringify({settings:{extra:'A'.repeat(23000)},comfort:{sound:true}}),
 'rr-custom-v1':JSON.stringify({version:1,rules:{modeId:'survival_ffa',extra:'B'.repeat(23000)}}),
 'rr-custom-presets-v1':JSON.stringify({version:1,entries:[],extra:'C'.repeat(23000)})
};
const oversizedStore=storage(oversizedEntries);
for(const [key,raw] of Object.entries(oversizedEntries))assert.equal(B.validJson(key,raw),true,'individual large record is structurally valid');
const rejected=B.makeBackup(oversizedStore);
assert.equal(rejected.ok,false,'oversized export must fail closed rather than creating nonimportable text');
assert.match(rejected.error,/TOO LARGE TO RESTORE SAFELY/);
for(const [key,raw] of Object.entries(oversizedEntries))assert.equal(oversizedStore.getItem(key),raw,'oversized export never mutates existing progress');
const modestEntries={
 'rr-options-v06':JSON.stringify({settings:{extra:'A'.repeat(14000)},comfort:{sound:true}}),
 'rr-custom-v1':JSON.stringify({version:1,rules:{modeId:'survival_ffa',extra:'B'.repeat(14000)}}),
 'rr-custom-presets-v1':JSON.stringify({version:1,entries:[],extra:'C'.repeat(14000)})
};
const modest=B.makeBackup(storage(modestEntries));
assert.equal(modest.ok,true,'within-limit backup continues to work');
assert.equal(B.checkedEntries(modest.text).ok,true,'generated backup must be accepted by the same importer');
console.log('PASS fail-closed export cap: no un-restorable oversized backup, saved values intact and regular large records roundtrip.');


// M5 mainline reliability: local storage failures must fail closed, without
// touching user records or pretending a truncated safety copy is complete.
{
 const probe=storage({'rr-options-v06':prefs,'rr-dossier-v1':dossier});
 const reads=new Map();
 const observed={
  getItem(key){reads.set(key,(reads.get(key)||0)+1);return probe.getItem(key)},
  setItem:probe.setItem,removeItem:probe.removeItem
 };
 const backup=B.makeBackup(probe);
 const plan=B.previewImport(observed,backup.text);
 assert.equal(plan.ok,true,'ordinary preview remains supported');
 assert.equal(plan.willReplace.length,2);
 assert.equal(reads.get('rr-options-v06'),1,'preview reads each target only once');
 assert.equal(reads.get('rr-dossier-v1'),1,'preview reads each target only once');
 assert.equal(probe.getItem(B.RECOVERY_KEY),null,'preview never writes recovery');

 const unreadable=storage({'rr-options-v06':prefs,'rr-dossier-v1':dossier});
 const unreadableTarget={
  getItem(k){if(k==='rr-dossier-v1')throw new Error('Android storage read failed');return unreadable.getItem(k)},
  setItem:unreadable.setItem,removeItem:unreadable.removeItem
 };
 const blockedPreview=B.previewImport(unreadableTarget,backup.text);
 assert.equal(blockedPreview.ok,false,'storage read faults cannot escape as uncaught errors');
 assert.match(blockedPreview.error,/CANNOT READ EXISTING DATA/);
 assert.equal(B.restore(unreadableTarget,backup.text).ok,false,'cannot restore with unreadable target');
 assert.equal(unreadable.getItem('rr-options-v06'),prefs,'no data touched on failed preview');
 assert.equal(unreadable.getItem('rr-dossier-v1'),dossier,'no dossier touched on failed preview');

 const silentlyShortened=storage({'rr-options-v06':prefs,'rr-dossier-v1':dossier});
 const tamperSnapshot={
  getItem:silentlyShortened.getItem,
  setItem(k,v){silentlyShortened.setItem(k,k===B.RECOVERY_KEY?String(v).slice(0,24):v)},
  removeItem:silentlyShortened.removeItem
 };
 const aborted=B.restore(tamperSnapshot,backup.text);
 assert.equal(aborted.ok,false,'truncated recovery copy blocks all import writes');
 assert.match(aborted.error,/COULD NOT SAVE PRE-RESTORE RECOVERY COPY/);
 assert.equal(silentlyShortened.getItem('rr-options-v06'),prefs,'original options preserved');
 assert.equal(silentlyShortened.getItem('rr-dossier-v1'),dossier,'original dossier preserved');

 const partiallyWritten=storage({'rr-options-v06':prefs,'rr-dossier-v1':dossier});
 let corruptOnce=true;
 const tamperData={
  getItem:partiallyWritten.getItem,
  setItem(k,v){
   if(k==='rr-dossier-v1'&&corruptOnce){corruptOnce=false;partiallyWritten.setItem(k,'{truncated');return}
   partiallyWritten.setItem(k,v);
  },
  removeItem:partiallyWritten.removeItem
 };
 const rolledBack=B.restore(tamperData,backup.text);
 assert.equal(rolledBack.ok,false,'silent target corruption must trigger verification and rollback');
 assert.match(rolledBack.error,/PREVIOUS DATA RECOVERED/);
 assert.equal(partiallyWritten.getItem('rr-options-v06'),prefs);
 assert.equal(partiallyWritten.getItem('rr-dossier-v1'),dossier);
 const safety=JSON.parse(partiallyWritten.getItem(B.RECOVERY_KEY));
 assert.equal(safety.entries['rr-options-v06'],prefs,'verified recovery copy preserved');
 assert.equal(safety.entries['rr-dossier-v1'],dossier);
 console.log('PASS M5 restore safety: single guarded read per target, denied reads, exact recovery verification and silent-write rollback.');
}

// Music volume is an optional field in the existing preferences record.
for(const musicVolume of [0,35,100])for(const music of [false,true]){
 const raw=JSON.stringify({...JSON.parse(prefs),musicVolume,comfort:{sound:true,music}});
 const exported=B.makeBackup(storage({'rr-options-v06':raw}));
 assert.equal(exported.ok,true);
 const target=storage();assert.equal(B.restore(target,exported.text).ok,true);
 assert.equal(target.getItem('rr-options-v06'),raw,'volume and mute roundtrip without coercion');
}
console.log('SR-A05 portable music volume and mute roundtrip PASS');

for(const sfxVolume of [0,45,100])for(const sound of [false,true]){
 const raw=JSON.stringify({...JSON.parse(prefs),sfxVolume,musicVolume:35,comfort:{sound,music:true}});
 const exported=B.makeBackup(storage({'rr-options-v06':raw}));assert.equal(exported.ok,true);
 const target=storage();assert.equal(B.restore(target,exported.text).ok,true);assert.equal(target.getItem('rr-options-v06'),raw);
}
console.log('Independent SFX volume backup roundtrip PASS');
