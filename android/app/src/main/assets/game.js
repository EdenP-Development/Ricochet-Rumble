(()=>{'use strict';
let W=960,H=600;const START_LIVES=5,STEP=1/60;
const PREF_KEY='rr-options-v06'; // Preserve existing options across this patch.
const CUSTOM_PREF_KEY='rr-custom-v1';
const DOSSIER_SESSION=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
let dossierStore=null,dossierAttemptedKey='',roundUnlocks=[];
function currentDossier(){return dossierStore?.snapshot()||window.SectorDossier?.empty()||null;}
function dossierLines(){
 const info=currentDossier(),modes=window.SectorDossier?.MODE_LABELS||{};
 if(!info)return;
 for(const key of ['matches','wins','losses','draws','kos','deaths']){const el=document.getElementById('dossier-'+key);if(el)el.textContent=String(info[key]||0)}
 const note=document.getElementById('dossier-record-note');if(note)note.textContent=(info.matches||0)>0?'SOLO HISTORY':'FIRST MATCH AWAITS';
 const time=document.getElementById('dossier-time');if(time)time.textContent=Math.floor((info.seconds||0)/60)+' MIN';
 const availability=document.getElementById('dossier-save-status');if(availability)availability.textContent=dossierStore?.status||'STORAGE NOT AVAILABLE';
 const list=document.getElementById('dossier-modes');if(list){list.replaceChildren();for(const [id,label] of Object.entries(modes)){
  const row=document.createElement('div');row.className='dossier-mode';const name=document.createElement('span');name.textContent=label;
  const score=document.createElement('strong'),stats=info.byMode[id]||{};score.textContent=(stats.matches||0)+' MATCHES · '+(stats.wins||0)+' WINS';
  row.append(name,score);list.appendChild(row);
 }}

}
function openDossier(){setPanel(document.getElementById('dossier-template').innerHTML);dossierLines();
 const mark=document.getElementById('dossier-emblem-mark'),name=document.getElementById('dossier-emblem-name');
 const markUse=mark?.querySelector('use');
 if(markUse)markUse.setAttribute('href','#sr-mark-'+equippedEmblem.slice(5));
 if(name)name.textContent=OPERATOR_EMBLEMS[equippedEmblem].label;
 mark?.closest('.dossier-emblem')?.setAttribute('aria-label','Equipped operator insignia: '+OPERATOR_EMBLEMS[equippedEmblem].label);
 const intro=document.getElementById('dossier-intro');
 if(intro)intro.textContent=(currentDossier()?.matches||0)>0?'YOUR RECORDED SOLO MATCH HISTORY':'FINISH A SOLO MATCH TO START YOUR RECORD';
}
let hangarPreviewUnit='tank'; // Visual inspection only; actual match vehicle is unchanged.
function drawHangarUnitPreview(){
 const canvas=document.getElementById('hangar-unit-preview');
 const paint=HANGAR_PAINTS[equippedPaint]?.label||'STANDARD';
 const label=document.getElementById('hangar-unit-label');
 const readout=document.getElementById('hangar-preview-paint');
 const unit=hangarPreviewUnit==='mech'?'mech':'tank';
 const toggle=document.querySelector('.hangar-unit-toggle');
 const unitLabel=document.getElementById('hangar-preview-unit-label');
 if(label)label.textContent=paint+' / '+(unit==='mech'?'MECH':'TANK')+' PREVIEW';
 if(unitLabel)unitLabel.textContent='PREVIEW ONLY · COSMETIC';
 if(toggle){toggle.textContent=unit==='mech'?'VIEW TANK':'VIEW MECH';toggle.setAttribute?.('aria-label','Preview '+(unit==='mech'?'tank':'mech')+' instead of '+unit);}
 if(readout)readout.textContent=equippedPaint==='fieldgrid.standard'?'PAINT · FACTORY':'PAINT · '+paint;
 if(!canvas?.getContext)return;
 // Presentation-only: render the SAME art and paint renderer as gameplay.
 // A canvas context failure must never prevent equipping saved paint.
 try{
  const rect=canvas.getBoundingClientRect?.();
  const width=Math.max(1,Math.round(rect?.width||400));
  const height=Math.max(1,Math.round(rect?.height||240));
  const dpr=Math.min(2,Math.max(1,Number(window.devicePixelRatio)||1));
  const pw=Math.round(width*dpr),ph=Math.round(height*dpr);
  if(canvas.width!==pw)canvas.width=pw;
  if(canvas.height!==ph)canvas.height=ph;
  const c=canvas.getContext('2d');
  if(!c)return;
  c.setTransform(dpr,0,0,dpr,0,0);
  c.clearRect(0,0,width,height);
  const x=width*.51,y=height*.525;
  c.fillStyle='rgba(2,12,19,.32)';
  c.beginPath();c.ellipse(x+4,y+20,width*.28,height*.105,-.22,0,Math.PI*2);c.fill();
  c.strokeStyle='rgba(124,194,201,.20)';c.lineWidth=1.3;
  c.beginPath();c.ellipse(x,y,Math.min(width*.32,height*.44),Math.min(width*.32,height*.44),0,0,Math.PI*2);c.stroke();
  c.save();c.translate(x,y);c.rotate(-.24);
  // Use conservative model bounds; never crop tracks or mech legs.
  const scale=Math.max(.5,Math.min(3.15,width*.36/48,height*.255/48));
  canvas.dataset.previewScale=scale.toFixed(3);
  c.scale(scale,scale);
  if(unit==='mech')drawTopMech(c,'#d5bb77',false,0,0,0,equippedPaint);
  else drawTopTank(c,'#6bcde0',false,0,0,0,0,equippedPaint);
  c.restore();
  canvas.dataset.paintId=equippedPaint;
  canvas.dataset.unit=unit;
  canvas.setAttribute('aria-label',(equippedPaint==='fieldgrid.standard'?'Standard factory color':' '+paint+' paint')+' preview on Sector Rebound '+unit);
 }catch(error){
  console.warn?.('Optional Hangar vehicle preview unavailable',error);
 }
}
function refreshHangar(){
 const status=document.getElementById('hangar-status');
 if(status)status.textContent='EQUIPPED · '+HANGAR_PAINTS[equippedPaint].label+' · SOLO ONLY';
 for(const el of document.querySelectorAll('[data-action="equip-paint"]')){
  const id=el.dataset.paintId,selected=id===equippedPaint,unlock=paintProgress(id);
  el.classList.toggle('selected',selected);
  el.classList.toggle('locked',!unlock.eligible);
  el.disabled=!unlock.eligible;
  if(typeof el.setAttribute==='function'){
   el.setAttribute('aria-pressed',String(selected));
   el.setAttribute('aria-label',HANGAR_PAINTS[id]?.label+(id==='fieldgrid.standard'?' · FACTORY COLORS (cyan tank, gold mech)':'')+' · '+(unlock.eligible?'AVAILABLE':'LOCKED · '+unlock.current+' OF '+unlock.target+' '+unlock.metric.toUpperCase()));
  }
  const label=el.querySelector?.('small');
  if(label&&unlock.target)label.textContent=unlock.eligible?'UNLOCKED':unlock.current+' / '+unlock.target+' '+unlock.metric.toUpperCase();
 }
 const emblemStatus=document.getElementById('emblem-status');
 if(emblemStatus){emblemStatus.textContent='';emblemStatus.hidden=true;}
 const detailIcon=document.getElementById('insignia-detail-use');
 if(typeof detailIcon?.setAttribute==='function')detailIcon.setAttribute('href','#sr-mark-'+equippedEmblem.slice(5));
 const detailName=document.getElementById('insignia-detail-name');
 if(detailName)detailName.textContent=OPERATOR_EMBLEMS[equippedEmblem].label;
 const nextProgress=document.getElementById('insignia-next-progress');
 if(nextProgress){
  const next=Object.entries(OPERATOR_EMBLEMS).find(([id,def])=>def.metric&&!emblemProgress(id).eligible);
  if(!next)nextProgress.textContent='ALL FOUR INSIGNIAS EARNED';
  else{
   const [id,def]=next,progress=emblemProgress(id);
   nextProgress.textContent='UNLOCK PROGRESS · '+def.label+' · '+progress.current+' / '+progress.target+' '+progress.metric.toUpperCase();
  }
 }
 for(const el of document.querySelectorAll('[data-action="equip-emblem"]')){
  const id=el.dataset.emblemId,def=OPERATOR_EMBLEMS[id],progress=emblemProgress(id),selected=id===equippedEmblem;
  el.classList.toggle('selected',selected);
  el.classList.toggle('locked',!progress.eligible);
  el.disabled=!progress.eligible;
  el.setAttribute?.('aria-pressed',String(selected));
  el.setAttribute?.('aria-label',def.label+' · '+(progress.eligible?'AVAILABLE':'LOCKED · '+progress.current+' OF '+progress.target+' '+progress.metric.toUpperCase()));
  const small=el.querySelector?.('small');
  if(small)small.textContent=progress.target?(progress.eligible?'UNLOCKED':progress.current+' / '+progress.target+' '+progress.metric.toUpperCase()):'STANDARD ISSUE';
 }
 drawHangarUnitPreview();
}
let hangarReturnToDossier=false;
function showHangarTab(which){
 const selected=which==='insignia'?'insignia':'paint';
 for(const tab of document.querySelectorAll('.hangar-tabs [data-hangar-tab]')){
  const active=tab.dataset.hangarTab===selected;
  tab.classList.toggle('active',active);tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;
 }
 for(const [name,id] of [['paint','hangar-paints'],['insignia','hangar-insignia']]){
  const el=document.getElementById(id);if(el)el.hidden=name!==selected;
 }
 const p=document.getElementById('panel');if(p)p.scrollTop=0;
}
// After Action unlocks should open the exact Hangar category they earned.
 // Only this transient result-navigation path is emphasized; ordinary Hangar
 // and Dossier visits always use the familiar Paint tab without extra copy.
function rewardHangarTab(unlocks){
 if(!Array.isArray(unlocks))return 'paint';
 return unlocks.some(name=>typeof name==='string'&&name.endsWith(' PAINT'))?'paint':
  unlocks.some(name=>typeof name==='string'&&name.endsWith(' INSIGNIA'))?'insignia':'paint';
}
function openHangar(fromDossier=false,newUnlocks=[]){
 hangarReturnToDossier=!!fromDossier;
 hangarPreviewUnit='tank';
 setPanel(document.getElementById('hangar-template').innerHTML);
 // M5 procedural blueprint is a review-only alternative, never stored as a preference.
 const study=/(?:^|[?&])hangarStudy=blueprint(?:&|$)/.test(String(window.location?.search||''))?'blueprint':'warm';
 const dock=document.querySelector('.hangar-bay');
 if(dock)dock.dataset.hangarStudy=study==='blueprint'?'blueprint':'warm';
 refreshHangar();
 const rewards=Array.isArray(newUnlocks)?newUnlocks.filter(s=>typeof s==='string').slice(0,5):[];
 showHangarTab(rewardHangarTab(rewards));
 if(rewards.length){
  const banner=document.getElementById('hangar-new-unlocks');
  if(banner){banner.hidden=false;banner.textContent='NEW UNLOCK · '+rewards.join(' · ')+' · SELECT TO EQUIP';}
  for(const tab of document.querySelectorAll('.hangar-tabs [data-hangar-tab]')){
   const kind=tab.dataset.hangarTab;
   tab.classList.toggle('new-reward',rewards.some(s=>s.endsWith(kind==='paint'?' PAINT':' INSIGNIA')));
  }
  for(const item of document.querySelectorAll('[data-action="equip-paint"],[data-action="equip-emblem"]')){
   const paint=HANGAR_PAINTS[item.dataset.paintId];
   const emblem=OPERATOR_EMBLEMS[item.dataset.emblemId];
   const label=paint?paint.label+' PAINT':emblem?emblem.glyph+' '+emblem.label+' INSIGNIA':'';
   item.classList.toggle('new-reward-item',rewards.includes(label));
  }
 }
 const back=document.querySelector('.hangar-screen button[data-action="hangar-back"]');
 back?.setAttribute?.('aria-label',hangarReturnToDossier?'Back to Dossier':'Back to main menu');
}
const SOLO_MODE_TILES=Object.freeze([
 {id:'cqc',label:'CQC',title:'CLOSE QUARTERS',detail:'Pilots only · 10 KOs',icon:'cqc',accent:'#e4ad73'},
 {id:'scored_ffa',label:'FFA',title:'FREE-FOR-ALL',detail:'Vehicle combat · 10 KOs',icon:'ffa',accent:'#7ac9e0'},
 {id:'scored_tdm',label:'TEAM DM',title:'TEAM DEATHMATCH',detail:'2 teams · 15 KOs',icon:'tdm',accent:'#a5d4b1'},
 {id:'ctf',label:'CTF',title:'CAPTURE THE FLAG',detail:'Solo · 3 captures · 6 minutes · no Dossier progress',icon:'flag',accent:'#b3c9ec'}
]);
function mountPagedModes(screen,items=SOLO_MODE_TILES){
 const model=window.SectorMenuPages.create(items,4),grid=screen.querySelector('.mode-tile-grid'),dots=screen.querySelector('.mode-page-dots');
 const prev=screen.querySelector('[data-page-step="-1"]'),next=screen.querySelector('[data-page-step="1"]'),deploy=screen.querySelector('.mode-deploy');
 let gesture=null,ignoreClickUntil=0;
 function cancelSelectionLoad(){if(pendingModeLaunch?.screen===screen&&pendingModeLaunch.id==='ctf')clearModeLaunch(pendingModeLaunch);}
 function render(){
  const s=model.snapshot(),active=items.find(i=>i.id===s.selected);
  grid.replaceChildren();
  for(const item of s.items){
   const b=document.createElement('button');b.type='button';b.className='mode-tile';b.dataset.modeId=item.id;
   b.setAttribute('aria-label',item.title);b.setAttribute('aria-pressed',String(item.id===s.selected));b.style.setProperty('--mode-accent',item.accent);
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','sr-ui-icon');svg.setAttribute('aria-hidden','true');
   const use=document.createElementNS('http://www.w3.org/2000/svg','use');use.setAttribute('href','#sr-icon-'+item.icon);svg.append(use);
   const label=document.createElement('strong');label.textContent=item.label;b.append(svg,label);grid.append(b);
  }
  prev.disabled=!s.canPrevious;next.disabled=!s.canNext;dots.replaceChildren();
  dots.hidden=s.count<=1;prev.hidden=s.count<=1;next.hidden=s.count<=1;
  for(let p=0;s.count>1&&p<s.count;p++){const b=document.createElement('button');b.type='button';b.dataset.page=String(p);b.setAttribute('aria-label','Page '+(p+1)+' of '+s.count);if(p===s.page)b.setAttribute('aria-current','page');dots.append(b);}
  screen.querySelector('.mode-selected-title').textContent=active?.title||'NO MODES';
  screen.querySelector('.mode-selected-detail').textContent=active?.detail||'';
  deploy.disabled=!active;
  deploy.textContent=pendingModeLaunch?.screen===screen&&pendingModeLaunch.id===active?.id?'LOADING…':'DEPLOY';
 }
 function page(delta){if(delta===-1?model.previous():model.next()){cancelSelectionLoad();render();audioCue('ui-select');return true;}return false;}
 grid.addEventListener('click',e=>{const b=e.target.closest('button[data-mode-id]');if(!b||performance.now()<ignoreClickUntil)return;if(model.select(b.dataset.modeId)){if(b.dataset.modeId!=='ctf')cancelSelectionLoad();render();grid.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});audioCue('ui-select');}});
 prev.addEventListener('click',()=>page(-1));next.addEventListener('click',()=>page(1));
 dots.addEventListener('click',e=>{const b=e.target.closest('button[data-page]');if(b&&model.go(Number(b.dataset.page))){cancelSelectionLoad();render();audioCue('ui-select');}});
 grid.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0)gesture={id:e.pointerId,x:e.clientX,y:e.clientY};});
 grid.addEventListener('pointerup',e=>{if(gesture?.id!==e.pointerId)return;const d=window.SectorMenuPages.swipeDirection(e.clientX-gesture.x,e.clientY-gesture.y);gesture=null;if(d){ignoreClickUntil=performance.now()+350;page(d);}});
 grid.addEventListener('pointercancel',()=>{gesture=null;});grid.addEventListener('pointerleave',()=>{gesture=null;});
 screen.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();page(e.key==='ArrowLeft'?-1:1);}});
 deploy.addEventListener('click',()=>{const id=model.snapshot().selected;if(id==='ctf')launchCtfExercise();else if(['cqc','scored_ffa','scored_tdm'].includes(id))newMatch(id);});
 render();return model;
}
function openModes(){setPanel(document.getElementById('modes-paged-template').innerHTML);mountPagedModes(panel.querySelector('.mode-paged-screen'));}
function currentModeScreen(screen){return !!screen&&screen===panel.querySelector('.mode-screen')&&!menu.classList.contains('hidden');}
let pendingModeLaunch=null;
function clearModeLaunch(intent){if(pendingModeLaunch!==intent)return false;pendingModeLaunch=null;const b=intent?.screen?.querySelector('.mode-deploy');if(b)b.textContent='DEPLOY';return true;}
function requestModeLaunch(id){clearModeLaunch(pendingModeLaunch);const intent={id,screen:panel.querySelector('.mode-screen')};pendingModeLaunch=intent;if(id==='ctf'){const b=intent.screen?.querySelector('.mode-deploy');if(b)b.textContent='LOADING…';}return intent;}
function finishModeLoad(id,retry,error){const intent=pendingModeLaunch;if(intent?.id!==id)return;const valid=currentModeScreen(intent.screen);clearModeLaunch(intent);if(valid){if(error)notice(error);else retry();}}
let loadingForwardBay=false;
let loadingCtf=false;
function launchCtfExercise(){
 if(window.SectorFlags&&window.SectorForwardBays&&window.SectorCtfAI)return newMatch('ctf');
 requestModeLaunch('ctf');
 if(loadingCtf)return false;
 loadingCtf=true;
 const load=(src,done)=>{
  const tag=document.createElement('script');tag.src=src;
  tag.onload=done;tag.onerror=()=>{loadingCtf=false;finishModeLoad('ctf',null,'CTF FILE UNAVAILABLE');};
  document.head.appendChild(tag);
 };
 const done=()=>{loadingCtf=false;
  finishModeLoad('ctf',launchCtfExercise);
 };
 const rulesReady=()=>window.SectorCtfAI?done():load('ctf-ai.js',done);
 const baysReady=()=>window.SectorFlags?rulesReady():load('ctf-rules.js',rulesReady);
 if(window.SectorForwardBays)baysReady();
 else load('forward-bays.js',baysReady);
 return false;
}
function launchForwardBayExercise(){
 if(window.SectorForwardBays)return newMatch('forwardbay');
 requestModeLaunch('forwardbay');
 if(loadingForwardBay)return false;
 loadingForwardBay=true;
 const tag=document.createElement('script');tag.src='forward-bays.js';
 tag.onload=()=>{loadingForwardBay=false;finishModeLoad('forwardbay',launchForwardBayExercise);};
 tag.onerror=()=>{loadingForwardBay=false;finishModeLoad('forwardbay',null,'FORWARD BAY MODULE UNAVAILABLE');};
 document.head.appendChild(tag);return false;
}
// Lazy-load Daily Sector only when explicitly chosen. Ordinary Quick Play,
// native LAN, and pre-existing browser QA boot without a sixth script.
let dailyScriptLoading=false;
function launchDailySector(){
 if(window.SectorDaily){const day=window.SectorDaily.utcDay(),options=window.SectorDaily.rulesFor(day);
  if(!options){notice('DAILY SECTOR UTC DATE IS UNAVAILABLE');return false;}
  return newMatch('daily',options);
 }
 requestModeLaunch('daily');
 if(dailyScriptLoading)return false;
 dailyScriptLoading=true;
 const script=document.createElement('script');script.src='daily-sector.js';
 script.onload=()=>{dailyScriptLoading=false;finishModeLoad('daily',launchDailySector);};
 script.onerror=()=>{dailyScriptLoading=false;finishModeLoad('daily',null,'DAILY SECTOR MODULE UNAVAILABLE');};
 document.head.appendChild(script);return false;
}
let pendingRestoreText='';
function openBackupScreen(){pendingRestoreText='';setPanel(document.getElementById('backup-template').innerHTML);}
function backupNotice(message){const el=document.getElementById('backup-message');if(el)el.textContent=message;}
function localBackupStorage(){try{return window.localStorage}catch(_){return null}}
function doBackupAction(action){
 const backups=window.SectorBackup;
 if(!backups){backupNotice('BACKUP MODULE NOT AVAILABLE');return}
 if(action==='backup-export'){
  const result=backups.makeBackup(localBackupStorage());
  const el=document.getElementById('backup-output');
  if(!result.ok){if(el)el.value='';backupNotice(result.error);return}
  if(el)el.value=result.text;
  backupNotice('READY: '+result.count+' SAVED RECORDS · COPY AND STORE THIS TEXT BEFORE UNINSTALL');
 }
 if(action==='backup-copy'){
  const el=document.getElementById('backup-output');if(!el||!el.value){backupNotice('GENERATE BACKUP TEXT FIRST');return}
  el.focus();el.select();
  let copied=false;try{copied=!!document.execCommand('copy')}catch(_){}
  backupNotice(copied?'COPIED · SAVE THE TEXT OUTSIDE THE GAME':'TEXT SELECTED · USE YOUR DEVICE COPY MENU');
 }
 if(action==='backup-share'){
  const el=document.getElementById('backup-output'),code=el?.value||'';
  if(!code){backupNotice('GENERATE BACKUP TEXT FIRST');return}
  // Never hand unvalidated or oversized data to an external share target.
  const checked=backups.checkedEntries(code);
  if(!checked.ok){backupNotice(checked.error);return}
  if(typeof window.AndroidBridge?.shareBackup==='function'){
   try{window.AndroidBridge.shareBackup(code);backupNotice('CHOOSE AN APP TO SAVE YOUR BACKUP · NOTHING SHARED AUTOMATICALLY')}
   catch(_){backupNotice('SHARE UNAVAILABLE · USE COPY SELECTED TEXT')}
   return;
  }
  if(typeof navigator!=='undefined'&&typeof navigator.share==='function'){
   try{
    const request=navigator.share({title:'Sector Rebound backup',text:code});
    Promise.resolve(request).catch(()=>backupNotice('SHARE NOT COMPLETED · USE COPY SELECTED TEXT'));
    backupNotice('CHOOSE WHERE TO SAVE YOUR BACKUP');
   }catch(_){backupNotice('SHARE UNAVAILABLE · USE COPY SELECTED TEXT')}
   return;
  }
  backupNotice('SHARE NOT SUPPORTED · USE COPY SELECTED TEXT');
 }
 if(action==='backup-preview'){
  pendingRestoreText='';
  const btn=document.getElementById('backup-restore');if(btn)btn.disabled=true;
  const code=document.getElementById('backup-import')?.value||'';
  const result=backups.previewImport(localBackupStorage(),code);
  if(!result.ok){backupNotice(result.error);return}
  pendingRestoreText=code;if(btn)btn.disabled=false;
  backupNotice('VALID BACKUP: '+result.names.length+' RECORDS · '+result.willReplace.length+' EXISTING WILL BE REPLACED. SAVE CURRENT DATA FIRST, THEN CONFIRM.');
 }
 if(action==='backup-restore'){
  const current=document.getElementById('backup-import')?.value||'';
  if(!pendingRestoreText||current!==pendingRestoreText){backupNotice('BACKUP TEXT CHANGED · PREVIEW IT AGAIN');pendingRestoreText='';const btn=document.getElementById('backup-restore');if(btn)btn.disabled=true;return}
  pendingRestoreText='';
  const btn=document.getElementById('backup-restore');if(btn)btn.disabled=true;
  const result=backups.restore(localBackupStorage(),current);
  backupNotice(result.ok?'RESTORE COMPLETE · RELOADING LOCAL DATA':result.error);
  if(result.ok)window.location.reload();
 }
}


const CUSTOM_PRESETS_KEY='rr-custom-presets-v1';
const DEFAULT_MUSIC_VOLUME=35;
let musicVolume=DEFAULT_MUSIC_VOLUME,sfxVolume=100;
let comfort={sound:true,music:true,shake:false,autoFire:false,leftHanded:false,pilotAssist:false,pilotRelease:false,releaseFire:true,alliedTraces:true},fixedAccumulator=0;
let selectedRules={botCount:2,bulletCap:4,startLives:2,teamMode:'ffa',botSkill:'normal',mapSize:'small'};
// v0.9.22 / Slice A: stable solo presets backed by CURRENT survival combat, not proposed score modes.
const MATCH_MODE_PRESETS=Object.freeze({
 survival_ffa:Object.freeze({id:'survival_ffa',label:'SOLO SURVIVAL',teamMode:'ffa',objective:'last_side_standing',vehiclePolicy:'existing',allowedSizes:Object.freeze(['small','standard','large'])}),
 survival_teams:Object.freeze({id:'survival_teams',label:'TEAM SURVIVAL',teamMode:'teams',objective:'last_side_standing',vehiclePolicy:'existing',allowedSizes:Object.freeze(['small','standard','large'])})
});
const RELEASED_MATCH_MODES=Object.freeze(Object.keys(MATCH_MODE_PRESETS)); // Defaults remain existing Survival modes.
// CQC is an EXPLICIT test button, NOT silently added to approved survival playlists.
const CQC_RULES=Object.freeze({mode:'ffa',scoreTarget:10,clockSeconds:180,vehiclePolicy:'none'});
const VEHICLE_FFA_RULES=Object.freeze({mode:'ffa',scoreTarget:10,clockSeconds:240,vehiclePolicy:'standard'});
const VEHICLE_TDM_RULES=Object.freeze({mode:'teams',scoreTarget:15,clockSeconds:300,vehiclePolicy:'standard'});
const SCORED_MATCH_RULES=Object.freeze({cqc:CQC_RULES,scored_ffa:VEHICLE_FFA_RULES,scored_tdm:VEHICLE_TDM_RULES});
// V1 Survival selections remain valid. Scored modes are deliberate opt-in, never default.
const QUICK_PLAY_OPT_IN_MODES=Object.freeze(['cqc','scored_ffa','scored_tdm']);
const QUICK_PLAY_MODE_IDS=Object.freeze([...RELEASED_MATCH_MODES,...QUICK_PLAY_OPT_IN_MODES]);
let selectedPlaylistIds=RELEASED_MATCH_MODES.slice(),playlistBag=[],lastSoloModeId=null,matchSerial=0;

const CUSTOM_MODE_IDS=Object.freeze(['survival_ffa','survival_teams','cqc','scored_ffa','scored_tdm']);
const CUSTOM_DEFAULT=Object.freeze({modeId:'survival_ffa',mapSize:'standard',botCount:2,botSkill:'normal',startLives:2,bulletCap:4,friendlyFire:false,sidePreference:'random'});
let customDraft={...CUSTOM_DEFAULT};

const CUSTOM_PRESET_LIMIT=5,CUSTOM_PRESET_NAME_LIMIT=24;
let customPresets=[],pendingPresetDelete='';
function cleanPresetName(raw){
 if(typeof raw!=='string')return '';
 const name=raw.replace(/[\u0000-\u001f\u007f-\u009f]/g,'').replace(/\s+/g,' ').trim();
 return [...name].length<=CUSTOM_PRESET_NAME_LIMIT?name:'';
}
function normalizeCustomPresets(raw){
 if(!Array.isArray(raw))return [];
 const safe=[],seen=new Set();
 for(const entry of raw){
  if(!entry||typeof entry!=='object'||Array.isArray(entry))continue;
  const name=cleanPresetName(entry.name),key=name.toLocaleLowerCase();
  if(!name||seen.has(key)||!entry.rules||typeof entry.rules!=='object'||Array.isArray(entry.rules))continue;
  // Explicitly require a supported mode ID; other stale/invalid fields fall back
  // to the existing bounded custom rule validator on load.
  if(!CUSTOM_MODE_IDS.includes(entry.rules.modeId))continue;
  safe.push({name,rules:normalizeCustomDraft(entry.rules)});seen.add(key);
  if(safe.length===CUSTOM_PRESET_LIMIT)break;
 }
 return safe;
}
function loadCustomPresets(){
 try{const saved=JSON.parse(window.localStorage?.getItem(CUSTOM_PRESETS_KEY)||'null');
  customPresets=saved?.version===1?normalizeCustomPresets(saved.entries):[];
 }catch(_){customPresets=[]}
 pendingPresetDelete='';return customPresets.map(p=>({name:p.name,rules:{...p.rules}}));
}
function persistCustomPresets(entries){
 try{if(!window.localStorage?.setItem)return false;window.localStorage.setItem(CUSTOM_PRESETS_KEY,JSON.stringify({version:1,entries}));return true}catch(_){return false}
}
function saveNamedCustomPreset(rawName){
 const name=cleanPresetName(rawName);
 if(!name)return {ok:false,message:'ENTER A NAME (1–24 CHARACTERS)'};
 const key=name.toLocaleLowerCase();
 if(customPresets.some(p=>p.name.toLocaleLowerCase()===key))return {ok:false,message:'NAME ALREADY SAVED · CHOOSE ANOTHER'};
 if(customPresets.length>=CUSTOM_PRESET_LIMIT)return {ok:false,message:'FIVE PRESETS MAX · DELETE ONE FIRST'};
 const next=[...customPresets,{name,rules:normalizeCustomDraft(customDraft)}];
 if(!persistCustomPresets(next))return {ok:false,message:'SAVE FAILED · DEVICE STORAGE UNAVAILABLE'};
 customPresets=next;pendingPresetDelete='';return {ok:true,message:'SAVED · '+name};
}
function loadNamedCustomPreset(name){
 const item=customPresets.find(p=>p.name===name);
 if(!item)return {ok:false,message:'CHOOSE A SAVED PRESET'};
 setCustomDraft(item.rules);pendingPresetDelete='';
 return {ok:true,message:'LOADED · '+item.name};
}
function deleteNamedCustomPreset(name){
 const item=customPresets.find(p=>p.name===name);
 if(!item)return {ok:false,message:'CHOOSE A SAVED PRESET'};
 if(pendingPresetDelete!==name){pendingPresetDelete=name;return {ok:false,message:'TAP DELETE AGAIN TO REMOVE · '+name};}
 const next=customPresets.filter(p=>p.name!==name);
 if(!persistCustomPresets(next))return {ok:false,message:'DELETE FAILED · DEVICE STORAGE UNAVAILABLE'};
 customPresets=next;pendingPresetDelete='';return {ok:true,message:'DELETED · '+name};
}
function resetCustomDraft(){pendingPresetDelete='';return setCustomDraft({...CUSTOM_DEFAULT})}
function customPresetStatus(message){const el=document.getElementById('custom-preset-status');if(el)el.textContent=message;}
function refreshCustomPresetUI(preferredName){
 const select=document.getElementById('custom-preset-select');if(!select)return;
 const current=preferredName??select.value;
 select.replaceChildren();
 const empty=document.createElement('option');empty.value='';empty.textContent=customPresets.length?'CHOOSE SAVED PRESET':'NO PRESETS SAVED';select.appendChild(empty);
 for(const p of customPresets){const opt=document.createElement('option');opt.value=p.name;opt.textContent=p.name;select.appendChild(opt)}
 select.value=customPresets.some(p=>p.name===current)?current:'';
 const chosen=!!select.value;
 for(const id of ['custom-preset-load','custom-preset-delete']){const button=document.getElementById(id);if(button)button.disabled=!chosen}
 const count=document.getElementById('custom-preset-count');if(count)count.textContent=customPresets.length+'/'+CUSTOM_PRESET_LIMIT+' SAVED ON THIS DEVICE';
}

function normalizeCustomDraft(raw){
 const p=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
 const choose=(key,values)=>values.includes(p[key])?p[key]:CUSTOM_DEFAULT[key];
 return {modeId:choose('modeId',CUSTOM_MODE_IDS),mapSize:choose('mapSize',['small','standard','large']),
 botCount:choose('botCount',[0,1,2,3,4]),botSkill:choose('botSkill',['casual','normal','spicy','varied']),
 startLives:choose('startLives',[2,3,5]),bulletCap:choose('bulletCap',[1,2,3,4,5,8]),
  friendlyFire:p.friendlyFire===true,sidePreference:choose('sidePreference',['random','cyan','coral'])};
}
function saveCustomDraft(){try{window.localStorage?.setItem(CUSTOM_PREF_KEY,JSON.stringify({version:1,rules:customDraft}))}catch(_){}return {...customDraft}}
function loadCustomDraft(){try{const p=JSON.parse(window.localStorage?.getItem(CUSTOM_PREF_KEY)||'null');if(p?.version===1)customDraft=normalizeCustomDraft(p.rules)}catch(_){}return {...customDraft}}
function setCustomDraft(patch){customDraft=normalizeCustomDraft({...customDraft,...patch});pendingPresetDelete='';return saveCustomDraft()}
function customOptionsFor(raw=customDraft){
 const d=normalizeCustomDraft(raw),scored=SCORED_MATCH_RULES[d.modeId];
 if(scored)return {...selectedRules,matchModeId:d.modeId,customMatch:true,pilotMode:true,
  mapSize:d.modeId==='cqc'?'small':'standard',botCount:3,botSkill:d.botSkill,
  bulletCap:4,startLives:2,teamMode:scored.mode==='teams'?'teams':'ffa',
   friendlyFire:scored.mode==='teams'&&d.friendlyFire,sidePreference:d.sidePreference};
 const base={...selectedRules,mapSize:d.mapSize,botCount:d.botCount,botSkill:d.botSkill,
  bulletCap:d.bulletCap,startLives:d.startLives,teamMode:d.modeId==='survival_teams'?'teams':'ffa',
   friendlyFire:d.modeId==='survival_teams'&&d.friendlyFire,sidePreference:d.sidePreference};
 return {...soloOptionsFor(d.modeId,base),customMatch:true};
}
function refreshCustomUI(){
 const root=document.getElementById('custom-match');if(!root)return;
 const ids={modeId:'custom-mode',mapSize:'custom-size',botCount:'custom-bots',botSkill:'custom-skill',startLives:'custom-lives',bulletCap:'custom-shells',friendlyFire:'custom-friendly',sidePreference:'custom-side'};
 const scored=!!SCORED_MATCH_RULES[customDraft.modeId],options=customOptionsFor();
 for(const [key,id] of Object.entries(ids)){
  const el=document.getElementById(id);
  if(el)el.value=key==='friendlyFire'?(customDraft.friendlyFire?'on':'off'):String(scored&&['mapSize','botCount','startLives','bulletCap'].includes(key)?options[key]:customDraft[key]);
 }
 for(const id of ['custom-size','custom-bots','custom-lives','custom-shells']){const el=document.getElementById(id);if(el)el.disabled=scored}
 const ff=document.getElementById('custom-friendly'),team=options.teamMode!=='ffa';
 const sideEl=document.getElementById('custom-side');if(sideEl)sideEl.disabled=!team;
 if(ff){ff.disabled=!team;ff.value=team&&customDraft.friendlyFire?'on':'off';}
 const ffNote=document.getElementById('custom-friendly-note');
 if(ffNote)ffNote.textContent=team?(options.friendlyFire?'ON · ALLIES SOLID · TEAM DAMAGE ENABLED · NO TEAM-KILL POINTS':'OFF · ALLIES PASS THROUGH · NO TEAM DAMAGE'):'FFA · NO ALLIED UNITS';
 const count=options.botCount,p=document.getElementById('custom-preview');
 if(p)p.textContent=soloModeLabel(options)+' · '+options.mapSize.toUpperCase()+' · '+(count?count+1+' COMBATANTS':'PRACTICE · NO OPPONENTS')+' · '+(scored?'SCORE '+SCORED_MATCH_RULES[customDraft.modeId].scoreTarget+' KOs / '+SCORED_MATCH_RULES[customDraft.modeId].clockSeconds/60+' MIN':'LAST SIDE STANDING');
 const note=document.getElementById('custom-rule-note');
 if(note)note.textContent=scored?'SCORED TEST PRESET: MAP, BOTS, LIVES AND SHELLS LOCKED; BOT AI ADJUSTABLE.':customDraft.modeId==='survival_teams'&&customDraft.botCount===1?'TEAM SURVIVAL: 1 BOT SETTING DEPLOYS 2 (ALLY + ENEMY).':customDraft.botSkill==='varied'?'EXPERIMENT · HUNTER / SENTINEL / SCAVENGER · SAME AIM & DAMAGE':'CASUAL · SAVED SEPARATELY FROM QUICK PLAY';
}
function readCustomScreen(){
 if(!document.getElementById('custom-match'))return {...customDraft};
 const ids={modeId:'custom-mode',mapSize:'custom-size',botCount:'custom-bots',botSkill:'custom-skill',startLives:'custom-lives',bulletCap:'custom-shells',friendlyFire:'custom-friendly',sidePreference:'custom-side'},patch={};
 for(const [key,id] of Object.entries(ids)){const el=document.getElementById(id);if(!el||el.disabled)continue;patch[key]=key==='friendlyFire'?el.value==='on':['botCount','startLives','bulletCap'].includes(key)?Number(el.value):el.value}
 return setCustomDraft(patch);
}
function openCustomScreen(){setPanel(document.getElementById('custom-template').innerHTML);refreshCustomUI();refreshCustomPresetUI();}

function normalizePlaylistModes(ids){
 if(!Array.isArray(ids))return RELEASED_MATCH_MODES.slice();
 return QUICK_PLAY_MODE_IDS.filter(id=>ids.includes(id));
}
function setPlaylistModes(ids){
 const next=normalizePlaylistModes(ids);
 if(next.join('|')!==selectedPlaylistIds.join('|')){selectedPlaylistIds=next;playlistBag=[];}
 return selectedPlaylistIds.slice();
}
function nextPlaylistMode(random=Math.random){
 if(!selectedPlaylistIds.length)return null;
 playlistBag=playlistBag.filter(id=>selectedPlaylistIds.includes(id));
 if(!playlistBag.length){
  playlistBag=selectedPlaylistIds.slice();
  for(let i=playlistBag.length-1;i>0;i--){
   const raw=Number(random());const j=Math.min(i,Math.max(0,Math.floor((Number.isFinite(raw)?raw:0)* (i+1))));
   [playlistBag[i],playlistBag[j]]=[playlistBag[j],playlistBag[i]];
  }
  if(playlistBag.length>1&&playlistBag[0]===lastSoloModeId){
   const index=playlistBag.findIndex(id=>id!==lastSoloModeId);
   [playlistBag[0],playlistBag[index]]=[playlistBag[index],playlistBag[0]];
  }
 }
 const id=playlistBag.shift();
 lastSoloModeId=id;
 return id;
}
// Make the very first default Quick Play approachable: one human versus bots,
// before alternating in allied Team Survival. Keep the saved playlist and the
// original shuffle bag intact (the displaced mode remains queued), and never
// override a player's deliberate Team-only or scored-only selection.
function firstQuickPlayMode(){
 let freshSolo=false;
 try{freshSolo=window.localStorage?.getItem('rr-coach-v0917')===null}
 catch(_){} // If storage is blocked, retain normal randomized selection.
 const preferBasic=freshSolo&&lastSoloModeId===null&&
  selectedPlaylistIds.includes('survival_ffa')&&!(currentDossier()?.matches>0);
 const rolled=nextPlaylistMode();
 if(!preferBasic||rolled==='survival_ffa')return rolled;
 const position=playlistBag.indexOf('survival_ffa');
 if(position<0)return rolled;
 // We already consumed the first shuffled slot. Swap the basic mode into it,
 // placing the originally rolled option back into its old, unplayed slot.
 playlistBag[position]=rolled;
 lastSoloModeId='survival_ffa';
 return 'survival_ffa';
}
function soloOptionsFor(id,base=selectedRules){
 const preset=MATCH_MODE_PRESETS[id];if(!preset)return null;
 // Team Survival needs an ally AND a foe. Preserve intentionally empty
 // zero-bot practice instead of silently creating opposition.
 const teamBotMinimum=preset.teamMode==='teams'&&base.botCount>0?Math.max(2,base.botCount):base.botCount;
 return {...base,botCount:teamBotMinimum,teamMode:preset.teamMode,matchModeId:id,pilotMode:true};
}
function quickPlayOptionsFor(id,base=selectedRules){
 const scored=SCORED_MATCH_RULES[id];
 if(scored)return {...base,matchModeId:id,pilotMode:true,quickPlayMatch:true,
  mapSize:id==='cqc'?'small':'standard',botCount:3,bulletCap:4,startLives:2,
  teamMode:scored.mode==='teams'?'teams':'ffa'};
 const survival=soloOptionsFor(id,base);
 return survival?{...survival,quickPlayMatch:true}:null;
}
function freshSectorSeed(previous=0){
 let s=Math.floor(Math.random()*0x7fffffff)||1;
 if(s===previous)s=s===0x7ffffffe?1:s+1;
 return s;
}
function soloModeLabel(config){return config?.matchModeId==='cqc'?'CLOSE QUARTERS':config?.matchModeId==='scored_ffa'?'SCORED FREE-FOR-ALL':config?.matchModeId==='scored_tdm'?'TEAM DEATHMATCH':MATCH_MODE_PRESETS[config?.matchModeId]?.label||'SURVIVAL';}

// M5.1: actual runtime mode, not the menu selection or a fabricated title.
// Returns a compact screenshot-friendly code plus its readable accessible name.
// Custom and LAN have explicit prefixes; competitive FFA is distinct from Survival.
function hudModeDetails(st=state,session=mode){
 const cfg=st?.config||{};
 let code='SURV',name='Survival';
 if(session==='duel'){code='DUEL';name='Local Dual Operations';}
 else if(cfg.ctfExercise){code='CTF';name='Capture the Flag';}
 else if(cfg.forwardBayExercise){code='BAYS';name='Forward Bays (experimental)';}
 else if(cfg.dailySector){code='DAILY';name='Daily Sector';}
 else if(session==='solo'&&cfg.botCount===0&&!st?.scored){code='PRACTICE';name='Practice, no bots';}
 else if(cfg.matchModeId==='cqc'){code='CQC';name='Close Quarters';}
 else if(cfg.matchModeId==='scored_tdm'||st?.scored?.mode==='teams'||cfg.teamMode==='tdm'){
  code='TDM';name='Team Deathmatch';
 }
 else if(cfg.matchModeId==='scored_ffa'||st?.scored?.mode==='ffa'){
  code='FFA';name='Scored Free-for-All';
 }
 else if(cfg.teamMode==='coop'){code='CO-OP';name='Cooperative vs Bots';}
 else if(cfg.matchModeId==='survival_teams'||cfg.teamMode==='teams'){
  code='S-TEAM';name='Team Survival';
 }
 else if(cfg.matchModeId==='survival_ffa'||cfg.teamMode==='ffa'){
  code='S-FFA';name='Survival Free-for-All';
 }
 if(cfg.customMatch&&session==='solo'){
  code='C:'+code;name='Custom Match · '+name;
 }
 if(session==='host'||session==='guest'){
  code='LAN:'+code;name='Local Wi-Fi · '+name;
 }
 return {code,name};
}
function refreshHudModeChip(){
 const chip=document.getElementById('hud-mode-chip');
 if(!chip)return;
 const info=hudModeDetails();
 if(chip.textContent!==info.code)chip.textContent=info.code;
 const label='Current game mode: '+info.name;
 if(typeof chip.setAttribute==='function'){
  if(typeof chip.getAttribute!=='function'||chip.getAttribute('aria-label')!==label)chip.setAttribute('aria-label',label);
  if(typeof chip.getAttribute!=='function'||chip.getAttribute('title')!==info.name)chip.setAttribute('title',info.name);
 }
}
function isScoredMatch(){return !!state?.scored&&!!SCORED_MATCH_RULES[state?.config?.matchModeId];}
function isCqcMatch(){return state?.config?.matchModeId==='cqc'&&isScoredMatch();}
function isCtfMatch(){return !!state?.ctf&&state.config?.ctfExercise===true;}
function ctfActors(){return state.tanks.map((t,i)=>({x:t.x,y:t.y,team:teamOf(i),
 onFoot:!!t.onFoot,alive:state.lives[i]>0,canCarry:true}));}
function applyCtf(next){
 if(!isCtfMatch()||!next)return;
 const previous=state.ctf;state.ctf=next;
 if(next.seq===previous.seq)return;
 const e=next.event,team=e.team===0?'CYAN':'CORAL';
 state.event=e.kind==='picked'?team+' FLAG TAKEN':e.kind==='dropped'?team+' FLAG DROPPED':
  e.kind==='returned'?team+' FLAG RETURNED':team+' FLAG CAPTURED · '+next.scores[e.team]+'/'+next.target;
 state.eventTimer=2.1;
}
function finishCtf(){
 if(!isCtfMatch()||!state.ctf.finished||state.winner>=0)return;
 state.winnerTeam=state.ctf.winner??-1;
 state.winner=state.ctf.winner??2; // Draw sentinel, not an actual winner.
 state.event=state.ctf.reason==='capture_target'?'FLAG TARGET REACHED':'CTF TIME LIMIT';
 state.eventTimer=0;finalizeRound();refreshHUD();
}
function isScoredVehicleMatch(){return isScoredMatch()&&(state.config.matchModeId==='scored_ffa'||state.config.matchModeId==='scored_tdm');}

// W/H are the camera canvas resolution. Mazes have much larger world coordinates.
let worldW=W,worldH=H,mazeGrid=null,currentArena=-1,currentSeed=0,currentMapSize='';const camera={x:0,y:0,zoom:null};
// Spatial buckets keep projectile and bot collision checks local, even in Maze XL.
const WALL_BUCKET=128;let wallLookup=new Map();
function rebuildWallLookup(){wallLookup=new Map();for(const w of wallSet){const x0=Math.floor(w.x/WALL_BUCKET),x1=Math.floor((w.x+w.w)/WALL_BUCKET),y0=Math.floor(w.y/WALL_BUCKET),y1=Math.floor((w.y+w.h)/WALL_BUCKET);for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const key=x+','+y;if(!wallLookup.has(key))wallLookup.set(key,[]);wallLookup.get(key).push(w)}}}
function nearWall(x,y,r){const x0=Math.floor((x-r)/WALL_BUCKET),x1=Math.floor((x+r)/WALL_BUCKET),y0=Math.floor((y-r)/WALL_BUCKET),y1=Math.floor((y+r)/WALL_BUCKET);for(let yb=y0;yb<=y1;yb++)for(let xb=x0;xb<=x1;xb++){const nearby=wallLookup.get(xb+','+yb);if(nearby)for(const w of nearby){const nx=Math.max(w.x,Math.min(x,w.x+w.w)),ny=Math.max(w.y,Math.min(y,w.y+w.h));if((x-nx)**2+(y-ny)**2<r*r)return true}}return false}
const PALETTE=['#46d2f5','#fc856e','#ffdc77','#b69aff','#82e6a1','#fc8bde'];
const COLOR_NAMES=['CYAN','CORAL','AMBER','VIOLET','MINT','PINK'];
// Seeded per-match identity; never use actor number as a color or team rule.
function shuffledMatchColors(seed,count){
 const order=Array.from({length:PALETTE.length},(_,i)=>i),rnd=mazeRandom((seed^0x4c7db9e3)>>>0);
 for(let i=order.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
 return order.slice(0,count).map(i=>PALETTE[i]);
}
function matchColorName(hex){const i=PALETTE.indexOf(hex);return COLOR_NAMES[i]||'UNASSIGNED';}
let lastQuickPlayTeamSide=null;
function assignMatchTeams(config,humans,total,seed){
 if(config.teamMode==='ffa')return Array.from({length:total},(_,i)=>i);
 if(config.teamMode==='coop')return Array.from({length:total},(_,i)=>i<humans?0:1);
 // D1: two human seats followed by pairs of AI (host side, guest side).
 if(config.lanSquads===true&&config.teamMode==='teams'&&humans===2){
  const hostSide=config.lanHostSide==='coral'?1:0;
  return Array.from({length:total},(_,i)=>(i%2)^hostSide);
 }
 let side=0;
 // Explicit Custom preference; only Quick Play/opt-in random sides rotate.
 if(config.sidePreference==='coral')side=1;
 else if(config.sidePreference==='random'||config.quickPlayMatch===true){
  const initial=(Math.imul(seed^(seed>>>16),0x45d9f3b)>>>0)&1;
  side=config.quickPlayMatch===true&&lastQuickPlayTeamSide!==null?
   1-lastQuickPlayTeamSide:initial;
  if(config.quickPlayMatch===true)lastQuickPlayTeamSide=side;
 }
 // LAN remains host Cyan, guest Coral until Stage D's explicit team roster.
 return Array.from({length:total},(_,i)=>(i%2)^side);
}
const gameNames=['CYAN','CORAL','GOLD','VIOLET','MINT','PINK'];
// No map picker: every match is a newly generated connected battlefield.
const MAP_SIZES={small:{cols:9,rows:6,cell:132},standard:{cols:13,rows:9,cell:132},large:{cols:18,rows:12,cell:132}};
const ARENAS=[{name:'FIELDGRID',maze:MAP_SIZES.standard}];
const VEHICLE_TYPES={tank:{name:'TANK',armor:3,speed:1,fireCooldown:.36,projectileSpeed:415,bulletCap:4},mech:{name:'MECH',armor:4,speed:.76,fireCooldown:.62,projectileSpeed:355,bulletCap:3}};
const MAX_LAN_VEHICLES=10;
const VEHICLE_MAP_LIMITS=Object.freeze({small:8,standard:10,large:12});
function vehicleLimit(mapSize,participants,networked=false){
 const base=Object.hasOwn(VEHICLE_MAP_LIMITS,mapSize)?VEHICLE_MAP_LIMITS[mapSize]:10;
 const slots=Math.max(base,Math.min(6,Math.max(1,participants))+3);
 return networked?Math.min(MAX_LAN_VEHICLES,slots):slots;
}
const PICKUPS={rapid:{label:'R',name:'RAPID FIRE',color:'#ffd46d',duration:7},turbo:{label:'»',name:'TURBO',color:'#76efaf',duration:6},guard:{label:'B',name:'BARRIER',color:'#b59aff',duration:4},overcharge:{label:'C',name:'CAPACITOR',color:'#7bdbff',duration:6},repair:{label:'H',name:'FIELD REPAIR',color:'#f6ba8b',duration:0}};
const pickupSpots=[[480,300],[195,300],[765,300],[372,300],[587,300],[390,90],[570,510],[395,520],[560,90]];
const canvas=document.getElementById('arena'),ctx=canvas.getContext('2d');
// Viewport owns the arena resolution, not a fixed 960:600 content window.
// Clamp render pixel density for stable Android GPU memory/frame pacing.
// Don't clear/reallocate the drawing buffer for a duplicate resize event:
// notification overlays and orientation callbacks can report unchanged bounds.
let canvasPixelRatio=NaN;
function resizeArenaCanvas(){
 const vw=Number(window.innerWidth),vh=Number(window.innerHeight);
 if(!Number.isFinite(vw)||!Number.isFinite(vh)||vw<280||vh<200)return false;
 W=Math.round(vw);H=Math.round(vh);
 const dpr=Math.min(1.6,Math.max(1,Number(window.devicePixelRatio)||1));
 const pixelW=Math.round(W*dpr),pixelH=Math.round(H*dpr);
 const resized=canvas.width!==pixelW||canvas.height!==pixelH;
 if(!resized&&canvasPixelRatio===dpr)return false;
 // Each HTMLCanvasElement dimension write resets its state and backing store.
 // Only touch the dimensions that actually changed, then restore the scale.
 if(canvas.width!==pixelW)canvas.width=pixelW;
 if(canvas.height!==pixelH)canvas.height=pixelH;
 if(typeof ctx.setTransform==='function')ctx.setTransform(dpr,0,0,dpr,0,0);
 canvasPixelRatio=dpr;
 return true;
}
window.addEventListener('resize',resizeArenaCanvas);
window.addEventListener('orientationchange',resizeArenaCanvas);
const menu=document.getElementById('menu'),panel=document.getElementById('panel'),toast=document.getElementById('toast');
let wallSet=[],bumpers=[];
const colors=PALETTE,pressed=new Set(),touch=new Set();
const stick={x:0,y:0,pointerId:null};
// CQC mobile: right FIRE thumb can drag to aim while left thumb steers.
const fireAim={pointerId:null,source:null,startX:0,startY:0,x:0,y:0,active:false};
let releaseShot=null,remoteReleaseShot=null,guestFireSeq=0,lastGuestFireSeq=0;
function releaseMode(){
 const seat=mode==='guest'?1:0;
 return !lanSpectating&&comfort.releaseFire&&['solo','host','guest'].includes(mode)&&!!state?.tanks?.[seat]&&
  state.lives[seat]>0&&state.winner<0&&!paused&&menu.classList.contains('hidden')&&
  !(mode==='guest'&&state.hostPaused);
}
function queuePilotRelease(){
 if(!releaseMode()||fireAim.pointerId===null)return false;
 const seat=mode==='guest'?1:0,t=state.tanks[seat];
 const x=fireAim.active?fireAim.x:Math.cos(t.a),y=fireAim.active?fireAim.y:Math.sin(t.a);
 const mag=Math.hypot(x,y);if(mag<.6)return false;
 const shot={x:x/mag,y:y/mag,ttl:1.6,matchId:state.matchId,seat};
 releaseShot=shot;
 if(mode==='guest'){
  if(!connected||!Number.isInteger(state.matchId)){releaseShot=null;return false;}
  guestFireSeq=(guestFireSeq%2147483600)+1;
  nativePacket({type:'fire-request',seq:guestFireSeq,matchId:shot.matchId,
   revision:lanLobby?.revision,aimX:shot.x,aimY:shot.y});
 }
 return true;
}
// Tactical scored-FFA test: let bounced shells work ahead of the tank.
// Other modes and all shell speeds, bounce rules and caps remain untouched.
// Thumb-comfort experiment: modestly slower hull, much calmer maximum slew.
// Keep CQC pilot, shells, normal Survival and LAN on their accepted rules.
// This pass deliberately slows FFA hulls a little, but aims more than it moves:
// No separate AIM pad now the movement joystick's center-pivot steering is approved.
// Preserve the slower scored vehicle pace, turn cap and existing shell mechanics.
const SCORED_FFA_VEHICLE_PACE=Object.freeze({human:166,bot:136,turnRate:2.86});
const SOLO_PILOT_TURN_RATE=7.02; // SR-B1-P02 +8% shared pilot ceiling; physical acceptance pending
const CQC_PILOT_HIT_RADIUS=17.5; // modestly forgiving for ALL CQC pilots, not homing
// Separate local-player visibility and input assist from bot accuracy/damage.
// 5-degree acquisition, at most 2 degrees per correction, short on-screen range.
const PILOT_ASSIST_RANGE=200,PILOT_ASSIST_CONE=5*Math.PI/180,PILOT_ASSIST_MAX=2*Math.PI/180;
let mode='idle',connected=false,paused=true,lastTime=performance.now(),sendTimer=0,snapshotTimer=0,toastTimer=0,botTimer=0,hudTimer=0;
const botBrains=new Map();
let state=null,dailyAttemptedKey='',dailyLastRecord=null;let guestInput={moveX:0,moveY:0,fire:false};
// LAN input arrives ~20 times/sec. If packets stop without a TCP disconnect,
// the host must not keep applying the last guest's movement/FIRE indefinitely.
// 0.4s tolerates several delayed messages without granting ghost controls.
const LAN_GUEST_INPUT_TIMEOUT=.4;
let guestInputAge=Infinity;
function neutralizeGuestInput(){
 guestInput={moveX:0,moveY:0,fire:false};
 guestInputAge=Infinity;remoteReleaseShot=null;
}
// Host-authoritative LAN pilot input. Explicit axes are accepted only as a
// finite unit vector; malformed/partial aim can NEVER cause NaN rotation.
function normalizeLanInput(raw){
 const axis=k=>Number.isFinite(raw?.[k])?clamp(raw[k],-1,1):0;
 let moveX=axis('moveX'),moveY=axis('moveY');
 const mag=Math.hypot(moveX,moveY);if(mag>1){moveX/=mag;moveY/=mag;}
 const input={moveX,moveY,fire:raw?.fire===true};
 if(Number.isFinite(raw?.aimX)&&Number.isFinite(raw?.aimY)){
  const x=clamp(raw.aimX,-1,1),y=clamp(raw.aimY,-1,1),size=Math.hypot(x,y);
  if(size>.6){input.aimX=x/size;input.aimY=y/size;}
 }
 return input;
}
let particles=[],screenKick=0,damagePulse=0,fxSeq=0,lastRemoteFxId=0,visualClock=0;
const keys1={up:'KeyW',down:'KeyS',left:'KeyA',right:'KeyD',fire:'Space'},keys2={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',fire:'Enter'};
const fireCooldown=Array(6).fill(0);
let resultCuePlayed=false;
let coachEnabled=false,coachRemaining=0,coachPilotShown=false,coachSupplyShown=false;
let quietContactSeconds=0,radarReminderShown=false;
function value(id,fallback,min,max){const raw=document.getElementById(id)?.value;const n=Number(raw);return raw!==''&&raw!=null&&Number.isInteger(n)&&n>=min&&n<=max?n:fallback;}
function readSettings(){const prev=selectedRules;return {mapSize:MAP_SIZES[document.getElementById('map-size')?.value]?document.getElementById('map-size').value:prev.mapSize,botCount:value('bot-count',prev.botCount,0,4),bulletCap:value('bullet-cap',prev.bulletCap,1,8),startLives:value('lives-choice',prev.startLives,1,10),teamMode:['ffa','coop','teams'].includes(document.getElementById('team-choice')?.value)?document.getElementById('team-choice').value:prev.teamMode,botSkill:['casual','normal','spicy'].includes(document.getElementById('bot-skill')?.value)?document.getElementById('bot-skill').value:prev.botSkill};}
function savePrefs(){selectedRules=readSettings();
 const inputs=[...document.querySelectorAll('input[data-playlist-mode]')];
 if(inputs.length)setPlaylistModes(inputs.filter(el=>el.checked).map(el=>el.dataset.playlistMode));
 try{window.localStorage?.setItem(PREF_KEY,JSON.stringify({settings:selectedRules,comfort,musicVolume,sfxVolume,playlist:{version:1,enabled:selectedPlaylistIds}}));}catch(_){}
 applyPlaylistUI();
}
function applyPlaylistUI(){
 for(const el of document.querySelectorAll('input[data-playlist-mode]'))el.checked=selectedPlaylistIds.includes(el.dataset.playlistMode);
 for(const button of document.querySelectorAll('[data-action="solo"],[data-action="settings-play"]'))button.disabled=!selectedPlaylistIds.length;
 const status=document.getElementById('playlist-status');
 if(status){const count=selectedPlaylistIds.length,scored=selectedPlaylistIds.filter(id=>QUICK_PLAY_OPT_IN_MODES.includes(id)).length;
   status.textContent=!count?'SELECT AT LEAST ONE MODE':count+' SELECTED · '+(scored?scored+' SCORING TRIAL'+(scored===1?'':'S')+' ENABLED':'SURVIVAL MODES ONLY');
 }
}
function loadPrefs(){musicVolume=DEFAULT_MUSIC_VOLUME;sfxVolume=100;try{const p=JSON.parse(window.localStorage?.getItem(PREF_KEY)||'null');if(p){if(Number.isInteger(p.musicVolume)&&p.musicVolume>=0&&p.musicVolume<=100)musicVolume=p.musicVolume;if(Number.isInteger(p.sfxVolume)&&p.sfxVolume>=0&&p.sfxVolume<=100)sfxVolume=p.sfxVolume;const st=p.settings||{};selectedRules={mapSize:MAP_SIZES[st.mapSize]?st.mapSize:'small',botCount:Number.isInteger(st.botCount)&&st.botCount>=0&&st.botCount<=4?st.botCount:2,bulletCap:[1,2,3,4,5,8].includes(st.bulletCap)?st.bulletCap:4,startLives:[2,3,5].includes(st.startLives)?st.startLives:2,teamMode:['ffa','coop','teams'].includes(st.teamMode)?st.teamMode:'ffa',botSkill:['casual','normal','spicy'].includes(st.botSkill)?st.botSkill:'normal'};for(const key of Object.keys(comfort))if(typeof p.comfort?.[key]==='boolean')comfort[key]=p.comfort[key];if(p.playlist?.version===1&&Array.isArray(p.playlist.enabled))setPlaylistModes(p.playlist.enabled)}}catch(_){}loadCustomDraft();loadCustomPresets();applyPrefsToUI()}
function applyPrefsToUI(){const picks={mapSize:selectedRules.mapSize,botCount:selectedRules.botCount,bulletCap:selectedRules.bulletCap,startLives:selectedRules.startLives,teamMode:selectedRules.teamMode,botSkill:selectedRules.botSkill};const ids={mapSize:'map-size',botCount:'bot-count',bulletCap:'bullet-cap',startLives:'lives-choice',teamMode:'team-choice',botSkill:'bot-skill'};for(const [key,id] of Object.entries(ids)){const el=document.getElementById(id);if(el&&el.options&&[...el.options].some(o=>o.value===String(picks[key])))el.value=String(picks[key])}for(const key of Object.keys(comfort)){const el=document.getElementById('pref-'+key);if(el)el.checked=comfort[key]}const preview=document.getElementById('sfx-preview');if(preview)preview.disabled=!comfort.sound||sfxVolume===0;const sfxSlider=document.getElementById('sfx-volume');if(sfxSlider){sfxSlider.value=String(sfxVolume);sfxSlider.disabled=!comfort.sound;}const sfxLabel=document.getElementById('sfx-volume-value');if(sfxLabel)sfxLabel.textContent=sfxVolume+'%';const musicSlider=document.getElementById('music-volume');if(musicSlider){musicSlider.value=String(musicVolume);musicSlider.disabled=!comfort.music;}const musicLabel=document.getElementById('music-volume-value');if(musicLabel)musicLabel.textContent=musicVolume+'%';const el=document.getElementById('fire-mode');if(el)el.textContent=comfort.autoFire?'AUTO ON':comfort.releaseFire?'AIM · RELEASE':'HOLD TO FIRE';document.querySelector('.battlefield')?.classList.toggle('swap-controls',comfort.leftHanded);applyPlaylistUI();}
function releaseControls(){touch.clear();pressed.clear();releaseShot=null;remoteReleaseShot=null;clearStick();clearFireAim();for(const el of document.querySelectorAll('[data-key]'))el.classList.remove('active')}

function mazeRandom(seed){let x=(seed>>>0)||1;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296};}
function createMaze(def,seed){const {cols,rows,cell}=def,rng=mazeRandom(seed),open=Array.from({length:cols*rows},()=>[]),visited=new Set([0]),stack=[0];
 const adjacent=(i)=>{const x=i%cols,y=Math.floor(i/cols),a=[];if(x>0)a.push(i-1);if(x<cols-1)a.push(i+1);if(y>0)a.push(i-cols);if(y<rows-1)a.push(i+cols);return a};
 const link=(a,b)=>{if(!open[a].includes(b)){open[a].push(b);open[b].push(a)}};
 while(stack.length){const a=stack.at(-1),candidates=adjacent(a).filter(i=>!visited.has(i));if(!candidates.length){stack.pop();continue}const b=candidates[Math.floor(rng()*candidates.length)];link(a,b);visited.add(b);stack.push(b)}
 // Braided loops prevent the map from turning into a single tedious corridor.
 for(let i=0;i<open.length;i++)for(const j of adjacent(i)){if(j<=i||open[i].includes(j))continue;if(rng()<.16)link(i,j)}
 const walls=[],thick=19;for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const i=y*cols+x;
 if(x<cols-1&&!open[i].includes(i+1))walls.push({x:(x+1)*cell-thick/2,y:y*cell,w:thick,h:cell});
 if(y<rows-1&&!open[i].includes(i+cols))walls.push({x:x*cell,y:(y+1)*cell-thick/2,w:cell,h:thick});}
 return {cols,rows,cell,open,walls};}
function setArena(id=0,seed=1,size=selectedRules.mapSize){const sizeId=MAP_SIZES[size]?size:'standard';
 if(currentArena===0&&currentSeed===seed&&currentMapSize===sizeId)return 0;
 // A host-authoritative LAN rematch can replace a large map with a small
 // one while the guest camera still points far outside the new world.
 // Reset only when the arena actually changes, never on regular snapshots.
 if(currentArena===0){camera.x=0;camera.y=0;camera.zoom=null;}
 currentArena=0;currentSeed=seed;currentMapSize=sizeId;
 mazeGrid=createMaze(MAP_SIZES[sizeId],seed);wallSet=mazeGrid.walls;bumpers=[];
 worldW=mazeGrid.cols*mazeGrid.cell;worldH=mazeGrid.rows*mazeGrid.cell;rebuildWallLookup();return 0;}
function selectArena(){return 0;}
function startingPosition(i){if(mazeGrid){const {cols,rows,cell}=mazeGrid,spots=[[0,Math.floor(rows/2)],[cols-1,Math.floor(rows/2)],[Math.floor(cols/2),0],[Math.floor(cols/2),rows-1],[2,2],[cols-3,rows-3]];
 const [x,y]=spots[i%spots.length];return [(x+.5)*cell,(y+.5)*cell];}
 const spots=[[130,300],[830,300],[480,96],[480,500],[130,100],[830,500]];return spots[i%spots.length]}
function freshTank(i){const [x,y]=startingPosition(i);return {x,y,a:i%2?Math.PI:0,vx:0,vy:0,shield:0,powerType:null,powerTimer:0,flash:0,onFoot:false,vehicleId:null,trackLeft:0,trackRight:0,recoil:0};}
// All players are pilots. Tank and mech share one enter/exit/armor framework.
const TANK_ARMOR=3,EJECTION_SHIELD=1.35;
function vehicleDef(v){return VEHICLE_TYPES[v?.type]||VEHICLE_TYPES.tank;}
function currentVehicle(t){return t&&!t.onFoot?state?.vehicles?.[t.vehicleId]:null;}
// The cap is for shells simultaneously airborne, NOT an ammo clip.
// A short lifetime keeps holding FIRE responsive even on open maps.
function activeBulletCap(t){if(!t)return 2;const base=t.onFoot?2:currentVehicle(t)?.type==='mech'?Math.max(1,Math.ceil((state.config?.bulletCap||4)*.75)):(state.config?.bulletCap||4);return base+(t.powerTimer>0&&t.powerType==='rapid'?1:0)+(t.powerTimer>0&&t.powerType==='overcharge'?2:0);}
function fireInterval(t){const base=t.onFoot?.43:vehicleDef(currentVehicle(t)).fireCooldown;return t.powerTimer>0&&t.powerType==='rapid'?base*.66:base;}
function deploymentSeed(seed,index){return ((seed>>>0)^(Math.imul(index+1,0x9e3779b1)>>>0))>>>0;}
// A neutral supply vehicle is a *route-balanced* objective, not a random
// Euclidean midpoint. Reuse the real connected maze; no walls or instant moves.
function teamNeutralVehicleSite(vehicles,actors,bays,seed,ordinal=0,actorClearance=150,vehicleClearance=150){
 if(!mazeGrid||!Array.isArray(bays)||bays.length!==2)return null;
 const {cols,cell,open}=mazeGrid,span=open.length;
 const routes=bays.map(b=>window.SectorForwardBays.routeDistances(open,b.cellIndex));
 const travel=routes[0][bays[1].cellIndex];
 const rand=mazeRandom(deploymentSeed(seed,810+ordinal));
 let best=null;
 for(let i=0;i<span;i++){
  const d0=routes[0][i],d1=routes[1][i];
  if(d0<3||d1<3)continue; // leave bay mouths clear
  const x=((i%cols)+.5)*cell,y=(Math.floor(i/cols)+.5)*cell;
  if(blocked(x,y,28)||actors.some(t=>Math.hypot(t.x-x,t.y-y)<actorClearance)||
   vehicles.some(v=>v.armor>0&&Math.hypot(v.x-x,v.y-y)<vehicleClearance))continue;
  const gap=Math.abs(d0-d1),detour=Math.max(0,d0+d1-travel);
  // First minimize unfair route access; then prefer the actual connected
  // cross-map corridor over a remote cul-de-sac. Stable seeded tie-breaking.
  const rank=gap*100000+detour*50+Math.max(d0,d1)*2+rand()*.5;
  if(!best||rank<best.rank)best={x,y,cellIndex:i,d0,d1,gap,rank};
 }
 return best;
}
function deployVehicle(forceType=null){if(!isPilotMatch()||isCqcMatch()||state.winner>=0)return false;
 const available=state.vehicles.filter(v=>v.armor>0).length;
 const limit=vehicleLimit(state.config.mapSize,state.tanks.length,mode==='host'||mode==='guest');
 if(available>=limit||state.vehicles.length>=limit)return false;
 const rng=mazeRandom(deploymentSeed(state.mazeSeed,state.dropIndex++));
 const type=forceType|| (rng()<.32?'mech':'tank');
 if(state.forwardBays){
  // Supply drops are neutral, never materialize in a base, on a pilot, or
  // clustered around the team garage. If no safe fair cell exists, defer.
  const site=teamNeutralVehicleSite(
   state.vehicles,state.tanks.filter((_,i)=>state.lives[i]>0),
   state.forwardBays.bays,state.mazeSeed,state.dropIndex,180,150);
  if(!site||site.gap>2)return false;
  const {x,y}=site,v={id:state.vehicles.length,x,y,
   a:Math.floor(rng()*4)*Math.PI/2,type,armor:VEHICLE_TYPES[type].armor,
   occupant:-1,respawn:0};
  state.vehicles.push(v);state.vehicleBeacon={x,y,type,ttl:7};
  state.event=type==='mech'?'MECH DEPLOYED':'TANK DEPLOYED';state.eventTimer=2.25;
  emitFx('pickup',x,y,type==='mech'?'#e5a8ff':'#7df1c8');return true;
 }
 const cells=Array.from({length:mazeGrid.cols*mazeGrid.rows},(_,i)=>i);
 for(let i=cells.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[cells[i],cells[j]]=[cells[j],cells[i]];}
 for(const i of cells){const x=((i%mazeGrid.cols)+.5)*mazeGrid.cell,y=(Math.floor(i/mazeGrid.cols)+.5)*mazeGrid.cell;
   if(blocked(x,y,28)||state.vehicles.some(v=>v.armor>0&&Math.hypot(x-v.x,y-v.y)<150)||state.tanks.some((t,j)=>state.lives[j]>0&&Math.hypot(t.x-x,t.y-y)<180))continue;
   const v={id:state.vehicles.length,x,y,a:Math.floor(rng()*4)*Math.PI/2,type,armor:VEHICLE_TYPES[type].armor,occupant:-1,respawn:0};
   state.vehicles.push(v);state.vehicleBeacon={x,y,type,ttl:7};state.event=type==='mech'?'MECH DEPLOYED':'TANK DEPLOYED';state.eventTimer=2.25;
   emitFx('pickup',x,y,type==='mech'?'#e5a8ff':'#7df1c8');return true;}
 return false;}

// An empty deployment is a non-solid recovery opportunity, not improvised cover.
// Keep this helper for compatibility with older test hooks. Occupied actors and
// maze walls still collide through tankMove(). All players/bots share this rule.
function parkedVehicleAt(x,y,r=12,exceptId=null){return false;}
// Destroyed slots retain their ID/type; replacement is a new safe deployment.
function replacementVehicleSite(vehicle,others,actors){
 const bays=state.forwardBays?.bays;
 if(bays){
  const garage=bays.find(b=>b.vehicleId===vehicle.id);
  if(garage){
   const p=vehicleSite(garage.parking.x,garage.parking.y,others,actors,{actorClearance:180,within:point=>Math.hypot(point[0]-garage.x,point[1]-garage.y)<=220});
   if(p)return p;
   // Garage slots may wait but must not permanently migrate to neutral territory.
   return null;
  }
  const site=teamNeutralVehicleSite(others,actors,bays,state.mazeSeed,vehicle.id+state.dropIndex,180,150);
  return site&&site.gap<=2?[site.x,site.y]:null;
 }
 if(!mazeGrid)return null;
 const {cols,rows,cell}=mazeGrid,candidates=[];
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const x=(col+.5)*cell,y=(row+.5)*cell;
  if(blocked(x,y,28)||others.some(v=>v.armor>0&&Math.hypot(v.x-x,v.y-y)<150)||
    actors.some(t=>Math.hypot(t.x-x,t.y-y)<180))continue;
  candidates.push([x,y]);
 }
 candidates.sort((a,b)=>Math.hypot(a[0]-vehicle.x,a[1]-vehicle.y)-Math.hypot(b[0]-vehicle.x,b[1]-vehicle.y));
 return candidates[0]||null;
}
function vehicleSite(x,y,vehicles=[],pilots=[],{actorClearance=38,within=()=>true}={}){
 // Try positions close to the requested garage first, then search safe cell centers.
 const offsets=[[0,0],[-44,0],[0,-44],[0,44],[44,0],[-44,-44],[-44,44],[44,-44],[44,44],[-88,0],[0,88],[0,-88],[88,0]];
 const candidates=offsets.map(([dx,dy])=>[x+dx,y+dy]);
 if(mazeGrid)for(let row=0;row<mazeGrid.rows;row++)for(let col=0;col<mazeGrid.cols;col++)candidates.push([(col+.5)*mazeGrid.cell,(row+.5)*mazeGrid.cell]);
 const valid=([px,py])=>within([px,py])&&!blocked(px,py,24)&&vehicles.every(v=>v.armor<=0||Math.hypot(px-v.x,py-v.y)>=58)&&pilots.every(t=>Math.hypot(px-t.x,py-t.y)>=actorClearance);
 // Prefer the requested location, without allowing a tank to materialize in a wall or another actor.
 const near=candidates.slice(0,offsets.length).find(valid);
 if(near)return near;
 return candidates.slice(offsets.length).filter(valid).sort((a,b)=>Math.hypot(a[0]-x,a[1]-y)-Math.hypot(b[0]-x,b[1]-y))[0]||null;
}
// v0.9.51 preview-only policy: real corridor distance (not minimap straight line).
// Deterministic and bounded to <=2 spare relocations. Legacy remains selectable.
function corridorSteps(start){
 const open=mazeGrid.open,cols=mazeGrid.cols,cell=mazeGrid.cell;
 const index=Math.floor(start.y/cell)*cols+Math.floor(start.x/cell);
 const distance=new Int16Array(open.length).fill(-1),queue=[index];distance[index]=0;
 for(let i=0;i<queue.length;i++)for(const adjacent of open[queue[i]])
  if(distance[adjacent]===-1){distance[adjacent]=distance[queue[i]]+1;queue.push(adjacent);}
 return distance;
}
function balanceSpareRecovery(vehicles,tanks,config,shuffledCells){
 const free=vehicles.filter(v=>v.occupant===-1&&v.armor>0);
 if(!mazeGrid||free.length<2||!tanks.length)return;
 const {cell,cols,rows}=mazeGrid,seatRoutes=tanks.map(t=>corridorSteps(t));
 const at=p=>Math.floor(p.y/cell)*cols+Math.floor(p.x/cell);
 const nearest=sites=>seatRoutes.map(routes=>Math.min(...sites.map(v=>routes[at(v)])));
 const worst=values=>Math.max(...values),sum=values=>values.reduce((a,b)=>a+b,0);
 const competitive=!!SCORED_MATCH_RULES[config.matchModeId]||mode==='host'||mode==='duel';
 const maxPasses=competitive?2:1;
 const original=nearest(free);
 // Solo already has a reachable spare within a reasonable corridor walk.
 // Don't turn a dangerous on-foot recovery into an instant two-cell bailout.
 if(!competitive&&original[0]<=8)return;
 const candidates=shuffledCells.map(index=>({x:((index%cols)+.5)*cell,y:(Math.floor(index/cols)+.5)*cell}))
  .filter(p=>!blocked(p.x,p.y,28)&&tanks.every(t=>Math.hypot(t.x-p.x,t.y-p.y)>=150)
    &&seatRoutes.every(routes=>routes[at(p)]>=4));
 const eligible=(candidate,k)=>free.every((v,j)=>j===k||Math.hypot(v.x-candidate.x,v.y-candidate.y)>=150);
 let current=nearest(free);
 const evaluation=values=>competitive?worst(values)*100+sum(values):Math.abs(values[0]-6)*100+worst(values)*2+sum(values);
 for(let pass=0;pass<maxPasses;pass++){
  let best=evaluation(current),bestMove=null;
  for(let k=0;k<free.length;k++)for(const p of candidates){
   if(!eligible(p,k))continue;
   const draft=free.slice();draft[k]=p;
   const distances=nearest(draft);
   if(!competitive){
    if(distances[0]<4||distances[0]>8||distances[0]>=current[0])continue;
    if(worst(distances)>worst(original)+2)continue;
   }
   const score=evaluation(distances);
   if(score<best){best=score;bestMove={k,p,distances};}
  }
  if(!bestMove)break;
  const vehicle=free[bestMove.k];vehicle.x=bestMove.p.x;vehicle.y=bestMove.p.y;
  current=bestMove.distances;
 }
}
function spawnVehicles(tanks,humans,seed=1,config=null){const vehicles=[];
 for(let i=0;i<tanks.length;i++){const t=tanks[i];t.onFoot=false;t.vehicleId=vehicles.length;
  vehicles.push({id:vehicles.length,x:t.x,y:t.y,a:t.a,type:'tank',armor:VEHICLE_TYPES.tank.armor,occupant:i,respawn:0});}
 const rng=mazeRandom(deploymentSeed(seed,42)),cells=Array.from({length:mazeGrid.cols*mazeGrid.rows},(_,i)=>i);
 for(let i=cells.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[cells[i],cells[j]]=[cells[j],cells[i]];}
 // One accessible vehicle near the human starting point; remaining vehicles spread around the map.
 const first=tanks[0],nearCells=cells.filter(i=>Math.hypot(((i%mazeGrid.cols)+.5)*mazeGrid.cell-first.x,(Math.floor(i/mazeGrid.cols)+.5)*mazeGrid.cell-first.y)<440);
 const place=index=>{const x=((index%mazeGrid.cols)+.5)*mazeGrid.cell,y=(Math.floor(index/mazeGrid.cols)+.5)*mazeGrid.cell;
   if(blocked(x,y,28)||vehicles.some(v=>Math.hypot(v.x-x,v.y-y)<150)||tanks.some(t=>Math.hypot(t.x-x,t.y-y)<90))return false;
   const type=vehicles.some(v=>v.type==='mech')||rng()>=.38?'tank':'mech';
   vehicles.push({id:vehicles.length,x,y,a:Math.floor(rng()*4)*Math.PI/2,type,armor:VEHICLE_TYPES[type].armor,occupant:-1,respawn:0});return true;};
 // First spare is discoverable without a long hike. Others use the wider map.
 for(const index of nearCells){if(place(index))break;}
 for(const index of cells){if(vehicles.filter(v=>v.occupant===-1).length>=3)break;
   const x=((index%mazeGrid.cols)+.5)*mazeGrid.cell,y=(Math.floor(index/mazeGrid.cols)+.5)*mazeGrid.cell;
   if(Math.hypot(first.x-x,first.y-y)>500)place(index);}
 for(const index of cells){if(vehicles.filter(v=>v.occupant===-1).length>=3)break;place(index);}
 // Guarantee a mech appears among the spare vehicles when feasible, without forcing the player to select it.
 const free=vehicles.filter(v=>v.occupant===-1);if(free.length&&!free.some(v=>v.type==='mech')){const v=free.at(-1);v.type='mech';v.armor=VEHICLE_TYPES.mech.armor;}
 if(config?.recoveryPolicy==='corridor-v1')balanceSpareRecovery(vehicles,tanks,config,cells);
 return vehicles;
}
function isPilotMatch(){return state?.config?.pilotMode===true;}
// A directional hint is only needed while on foot. Unlike ENTER range, this
// considers all healthy unoccupied vehicles (even around maze corners).
function closestAvailableVehicle(i){
 if(!isPilotMatch()||!state?.tanks[i]||state.lives[i]<=0)return null;
 const pilot=state.tanks[i];let best=null,distance=Infinity;
 for(const v of state.vehicles||[]){if(v.armor<=0||v.occupant!==-1||!vehicleEntryClear(i,v))continue;
  const d=Math.hypot(v.x-pilot.x,v.y-pilot.y);
  if(d<distance){best=v;distance=d;}}
 return best;
}
// Empty vehicles are pass-through, but must have a clear deployment footprint
// before a new driver materializes. Otherwise two live actors can overlap.
function vehicleEntryClear(i,v){return !state.tanks.some((other,j)=>solidOpponent(i,j)&&state.lives[j]>0&&Math.hypot(other.x-v.x,other.y-v.y)<(other.onFoot?37:47));}
function nearestEmptyVehicle(i){if(!isPilotMatch()||state.lives[i]<=0)return null;const t=state.tanks[i];let best=null,bestD=58;
 for(const v of state.vehicles||[]){if(v.occupant!==-1||v.armor<=0||!vehicleEntryClear(i,v))continue;const d=Math.hypot(v.x-t.x,v.y-t.y);if(d<bestD&&hasLineOfSight(t.x,t.y,v.x,v.y)){best=v;bestD=d}}
 return best;}
// Use the same safe exit search for manual exits and forced ejections.
// Search a compact ring before falling back to the vacated tank's position.
function pilotExitSite(i,vehicleId){const t=state.tanks[i];
 for(const radius of [46,57,70])for(let n=0;n<16;n++){
   const a=n*Math.PI/8,px=t.x+Math.cos(a)*radius,py=t.y+Math.sin(a)*radius;
   if(blocked(px,py,11)||!hasLineOfSight(t.x,t.y,px,py))continue;
   if(state.tanks.some((other,j)=>solidOpponent(i,j)&&state.lives[j]>0&&Math.hypot(other.x-px,other.y-py)<(other.onFoot?27:39)))continue;
   return [px,py];
 }
 return null;
}
function tryInteract(i=0){if(!isPilotMatch()||isCqcMatch()||paused||state.winner>=0||state.lives[i]<=0)return false;const t=state.tanks[i];
 if(t.onFoot){const v=nearestEmptyVehicle(i);if(!v){if(i===0){const bay=(state.vehicles||[]).some(q=>q.occupant===-1&&q.armor>0&&Math.hypot(q.x-t.x,q.y-t.y)<58&&hasLineOfSight(t.x,t.y,q.x,q.y)&&!vehicleEntryClear(i,q));notice(bay?'Vehicle bay occupied · clear the area':'Find a parked tank and move closer');}return false}
  if(isCtfMatch())applyCtf(window.SectorFlags.drop(state.ctf,i,t.x,t.y));
  v.occupant=i;t.vehicleId=v.id;t.onFoot=false;Object.assign(t,{x:v.x,y:v.y,a:v.a,vx:0,vy:0,recoil:0,trackLeft:0,trackRight:0});state.event=vehicleDef(v).name+' ONLINE · '+v.armor+' ARMOR';state.eventTimer=.9;emitFx('pickup',v.x,v.y,combatColor(i),i,-1,'board');if(i===0)audioCue('board');}
 else{const v=state.vehicles?.[t.vehicleId];if(!v)return false;
  const spot=pilotExitSite(i,v.id);
  if(!spot){if(i===0)notice('Need space beside the tank to exit');return false}
  v.x=t.x;v.y=t.y;v.a=t.a;v.occupant=-1;t.onFoot=true;t.vehicleId=null;Object.assign(t,{x:spot[0],y:spot[1],vx:0,vy:0,shield:Math.max(t.shield,.35)});if(i===0&&coachEnabled&&!coachPilotShown){coachPilotShown=true;coachTip('ON FOOT · APPROACH AN EMPTY VEHICLE · ENTER TO BOARD',4.4);}state.event='VEHICLE AVAILABLE';state.eventTimer=.8;if(i===0)audioCue('exit');if(mode==='host'&&i===1)emitFx('exit',t.x,t.y,combatColor(i),i,-1,'exit');}
 if(i===0&&mode==='solo')clearFireAim(); // cancel the previous control family's active gesture
 refreshHUD();return true;}
function ejectPilot(i){const t=state.tanks[i],v=state.vehicles?.[t.vehicleId];if(!v)return;
 v.x=t.x;v.y=t.y;v.a=t.a;v.occupant=-1;v.armor=0;v.respawn=9;
 const exit=pilotExitSite(i,v.id)||[t.x,t.y];
 t.onFoot=true;t.vehicleId=null;Object.assign(t,{x:exit[0],y:exit[1],vx:0,vy:0,shield:EJECTION_SHIELD,powerType:null,powerTimer:0});
 if(i===0&&mode==='solo')clearFireAim(); // no vehicle AIM leaking into pilot FIRE drag
 t.ejectAnim=.62;if(i===0&&coachEnabled&&!coachPilotShown){coachPilotShown=true;coachTip('ON FOOT · FOLLOW THE VEHICLE ARROW · ENTER TO BOARD',4.4);}audioCue('eject',v.x,v.y);state.event=(i===(mode==='guest'?1:0)?'YOU EJECTED · FIND COVER!':(lanBotSeat(i)?label(i):'PLAYER '+(i+1))+' EJECTED · PILOT EXPOSED!');state.eventTimer=1.15;emitFx('eject',v.x,v.y,combatColor(i),-1,i);
}
// Forward Bay staging and scored respawns share a single team assignment.
function teamForDeployment(i,config,humans){
 return Array.isArray(config.teamIds)&&config.teamIds.length>=i+1?config.teamIds[i]:
  config.teamMode==='coop'?(i<humans?0:1):i%2;
}
function deploySquadsAtBays(tanks,config,humans,bays){
 const {open,cols,cell}=mazeGrid;
 for(let team=0;team<2;team++){
  const members=tanks.map((_,i)=>i).filter(i=>teamForDeployment(i,config,humans)===team);
  const bay=bays[team],queue=[bay.cellIndex],seen=new Set(queue);
  for(let k=0;k<queue.length;k++)for(const next of open[queue[k]])
   if(!seen.has(next)){seen.add(next);queue.push(next);}
  const locate=n=>({x:((n%cols)+.5)*cell,y:(Math.floor(n/cols)+.5)*cell});
  const candidates=[...bay.spawnSlots,...queue.filter(n=>n!==bay.parking.cellIndex).map(locate)];
  const taken=[];
  for(const i of members){
   const p=candidates.find(q=>!blocked(q.x,q.y,21)&&taken.every(o=>Math.hypot(o.x-q.x,o.y-q.y)>=67));
   if(!p)throw Error('Forward Bay squad lacks distinct spawn slots');
   tanks[i].x=p.x;tanks[i].y=p.y;taken.push(p);
  }
 }
}
function initialState(arena=0,options=null,seed=null){const config={...readSettings(),pilotMode:true,recoveryPolicy:'corridor-v1',...(options||{})};let count=mode==='solo'?1:2;
 // Freeze the match policy at deployment. Legacy saves/packets default OFF;
 // FFA never has allies, regardless of stale Custom/LAN selections.
 config.friendlyFire=config.teamMode!=='ffa'&&config.friendlyFire===true;
 // Normal Team Survival/TDM, LAN teams and CTF share actual Forward Bay territory.
 // Preserve distributed FFA, independent solo survival, and pilot-only CQC.
 const usesTeamBays=(config.teamMode==='teams'||config.teamMode==='coop')&&config.matchModeId!=='cqc';
 // Team deployment is normal gameplay; never mark TDM/Team Survival as a
 // reward-exempt experimental Forward Bay exercise merely for having a base.
 config.teamBasesEnabled=usesTeamBays;
 if(!usesTeamBays)config.forwardBayExercise=false;
 // Zero bots is a legitimate free-roam practice setting; don't silently add an enemy.
 const mazeSeed=seed||Math.floor(Math.random()*0x7fffffff)||1,id=setArena(0,mazeSeed,config.mapSize);
 const numBots=config.botCount,humans=count,total=humans+numBots;
 config.teamIds=assignMatchTeams(config,humans,total,mazeSeed);
 config.teamIdsMode=config.teamMode;
 config.ffaColors=config.teamMode==='ffa'?shuffledMatchColors(mazeSeed,total):[];
 const tanks=Array.from({length:total},(_,i)=>freshTank(i));
 // In this opt-in team exercise each side starts at its own open, connected
 // Forward Bay; ordinary Survival / TDM / LAN use the original spawn points.
 const forwardBays=config.teamBasesEnabled&&window.SectorForwardBays?
  window.SectorForwardBays.plan(mazeGrid,mazeSeed):null;
 if(config.teamBasesEnabled&&!forwardBays)throw Error('Forward Bay layout unavailable');
 if(forwardBays){
  deploySquadsAtBays(tanks,config,humans,forwardBays.bays);
  // The opposite FOB must face toward the sector center even when the
  // local Solo player deploys on Coral rather than assuming seat 0 = Cyan.
  for(let i=0;i<tanks.length;i++)tanks[i].a=config.teamIds[i]===1?Math.PI:0;
 }
 const cqc=config.matchModeId==='cqc',scoredRules=SCORED_MATCH_RULES[config.matchModeId]||null;
 const vehicles=cqc?[]:config.pilotMode?spawnVehicles(tanks,humans,mazeSeed,config):[];
 if(forwardBays){
  const spares=vehicles.filter(v=>v.occupant===-1&&v.armor>0);
  if(spares.length<2)throw Error('Forward Bay requires two parked vehicles');
  for(let team=0;team<2;team++){
   const v=spares[team],bay=forwardBays.bays[team];
   const spot=vehicleSite(bay.parking.x,bay.parking.y,vehicles.filter(q=>q!==v),tanks);
   if(!spot||Math.hypot(spot[0]-bay.x,spot[1]-bay.y)>220)
    throw Error('No nearby vehicle berth in Forward Bay');
   v.x=spot[0];v.y=spot[1];v.type='tank';v.armor=VEHICLE_TYPES.tank.armor;
   bay.parking={x:v.x,y:v.y};bay.vehicleId=v.id;
  }
  // Both team garages stock tanks; preserve the original guaranteed
  // neutral spare mech rather than silently converting the only mech away.
  const neutral=vehicles.filter(v=>v.occupant===-1&&!forwardBays.bays.some(b=>b.vehicleId===v.id));
  if(neutral.length){
   // Keep one spare mech in fair contested territory (not on either flag).
   const v=neutral.at(-1);
   if(!neutral.some(q=>q.type==='mech')){v.type='mech';v.armor=VEHICLE_TYPES.mech.armor;}
   const site=teamNeutralVehicleSite(vehicles.filter(q=>q!==v),tanks,
    forwardBays.bays,mazeSeed,0,150,150);
   if(site&&site.gap<=2){v.x=site.x;v.y=site.y;}
  }
 }
 if(cqc)for(const t of tanks){t.onFoot=true;t.vehicleId=null;t.shield=1.5;t.respawnWait=0;}
 const matchId=++matchSerial;
 // Shared real scoring system for both on-foot CQC and tank/mech Free-for-All.
 const scored=scoredRules?window.SectorScored.createScoredMatch({mode:scoredRules.mode,playerCount:total,teamIds:scoredRules.mode==='teams'?config.teamIds:null,
 scoreTarget:config.ctfExercise?100:config.lanScoredTdm===true&&[15,30].includes(config.lanScoreTarget)?config.lanScoreTarget:scoredRules.scoreTarget,clockSeconds:config.ctfExercise?1800:scoredRules.clockSeconds,matchId}):null;
 const ctf=config.ctfExercise&&forwardBays&&window.SectorFlags?window.SectorFlags.create(forwardBays.bays):null;
 if(config.ctfExercise&&!ctf)throw Error('CTF flags or Forward Bays unavailable');
 camera.x=0;camera.y=0;botBrains.clear();return {tanks,vehicles,forwardBays,ctf,lanSeries:config.lanScoredTdm===true&&config.lanSeriesRounds===3?window.SectorLanSeries.createSeries(3):null,vehicleDropTimer:28,dropIndex:0,vehicleBeacon:null,bullets:[],pickups:[],pickupTimer:5.5,arenaId:id,mazeSeed,config,humanCount:humans,fxEvents:[],lives:Array(total).fill(scoredRules?1:config.startLives),kos:Array(total).fill(0),winner:-1,winnerTeam:-1,event:'',eventTimer:0,matchId,elapsedSeconds:0,deaths:Array(total).fill(0),respawns:Array(total).fill(0),scored,scoreSerial:0,finalResult:null};}
state=initialState();
function teamOf(i,st=state){
 const ids=st?.config?.teamIds;
 if(st.config?.teamIdsMode===st.config?.teamMode&&
    Array.isArray(ids)&&ids.length===st.tanks?.length&&
    Number.isInteger(ids[i]))return ids[i];
 const rules=st?.config?.teamMode||'ffa';
 if(rules==='ffa')return i;
 if(rules==='coop')return i<st.humanCount?0:1;
 return i%2; // Compatible with pre-C1 LAN snapshots.
}
function friendly(a,b){return teamOf(a)===teamOf(b)}
function friendlyFireEnabled(st=state){return st?.config?.teamMode!=='ffa'&&st?.config?.friendlyFire===true}
// OFF: friends can cross and can't deal friendly damage. ON: friends are solid,
// their projectiles cause damage, but teammate kills never award KO points.
function solidOpponent(a,b){return a!==b&&(friendlyFireEnabled()||!friendly(a,b))}
function projectileCanHit(owner,victim,bullet){
 if(owner===victim)return bullet.age>.38&&bullet.bounces>0;
 return friendlyFireEnabled()||!friendly(owner,victim);
}
function combatColor(i,st=state){
 return st.config?.teamMode==='ffa'?
  (PALETTE.includes(st.config?.ffaColors?.[i])?st.config.ffaColors[i]:colors[i]):
  (teamOf(i,st)===0?'#46d2f5':'#fc856e');
}
function opposingCount(i,st=state){
 return st.lives.reduce((sum,lives,j)=>sum+(lives>0&&!friendlyForState(i,j,st)?1:0),0);
}
function friendlyForState(a,b,st){return teamOf(a,st)===teamOf(b,st);}
// D3-A1: reserved LAN seat 1 is an actual bot when no guest was Ready.
function lanBotSeat(i,st=state){return i>=st.humanCount||(i===1&&st.config?.lanHostSolo===true);}
function botOrdinal(i,st=state){return i===1&&st.config?.lanHostSolo===true?1:
 i-st.humanCount+1+(st.config?.lanHostSolo===true?1:0);}
function label(i){return !lanBotSeat(i)?
 (state.config?.teamMode==='ffa'?matchColorName(combatColor(i)):(teamOf(i)===0?'CYAN':'CORAL')):
 `BOT ${botOrdinal(i)}`;}
// A completed result is a frozen per-match record. HUD refreshes must never re-score it.
function finalizeRound(){
 if(isCtfMatch()&&state.winner>=0){
  if(state.finalResult)return state.finalResult;
  const c=state.ctf,local=mode==='guest'?1:0,winner=c.winner;
  const summary={version:1,matchId:state.matchId,mazeSeed:state.mazeSeed,
   matchModeId:'ctf',teamMode:'teams',mapSize:state.config.mapSize,objective:'flag_captures',
   outcome:winner===null?'draw':winner===teamOf(local)?'victory':'defeat',
   winner,winnerTeam:winner??-1,operatorKOs:state.kos[local]||0,
   deaths:state.deaths[local]||0,respawns:state.respawns[local]||0,livesRemaining:0,
   scoreTarget:c.target,scoreboard:c.scores.slice(),reason:c.reason,durationSeconds:c.elapsed,
   event:c.reason==='capture_target'?(winner===0?'CYAN':'CORAL')+' CAPTURED '+c.target+' FLAGS':
    winner===null?'CTF DRAW · TIME LIMIT':(winner===0?'CYAN':'CORAL')+' LEADS · TIME LIMIT'};
  state.finalResult=Object.freeze(summary);return state.finalResult;
 }
 if(!state||state.winner<0||state.finalResult)return state?.finalResult||null;
 if(isScoredMatch()){
  const scored=state.scored,local=mode==='guest'?1:0;
  const outcome=window.SectorScored.scoredOutcomeFor(scored,local);
  const teams=scored.mode==='teams',winnerLabel=teams?(scored.result.winningSide===0?'BLUE':'RED'):label(scored.result.winningSide);
   const summary={version:1,matchId:state.matchId,mazeSeed:state.mazeSeed,matchModeId:state.config.matchModeId,teamMode:teams?'teams':'ffa',mapSize:state.config.mapSize,objective:teams?'team_operator_ko_target':'operator_ko_target',outcome,winner:scored.result.winningSide,winnerTeam:teams?(scored.result.winningSide??-1):-1,operatorKOs:scored.operatorKOs[local],deaths:scored.deaths[local],respawns:scored.respawns[local],livesRemaining:0,scoreTarget:scored.scoreTarget,scoreboard:scored.result.scores,reason:scored.result.reason,durationSeconds:scored.elapsedSeconds,event:scored.result.isDraw?'DRAW · TIME LIMIT':scored.result.reason==='time_limit'?'TIME LIMIT · '+winnerLabel+' LEADS':winnerLabel+(teams?' TEAM':'')+' REACHED '+scored.scoreTarget+' KOs'};
  state.finalResult=Object.freeze(summary);return state.finalResult;
 }
 const local=mode==='guest'?1:0,winningTeam=state.winnerTeam,playerAlive=(state.lives[local]||0)>0;
 // Team Survival is a SIDE victory. A living teammate can win the match
 // after the player has been eliminated; do not report that as DEFEAT.
 const won=teamOf(local,state)===winningTeam&&(state.config?.teamMode==='teams'||playerAlive);
 const summary={
  version:1,matchId:state.matchId,mazeSeed:state.mazeSeed,
  matchModeId:state.config.matchModeId||null,teamMode:state.config.teamMode,mapSize:state.config.mapSize,
  objective:'last_side_standing',outcome:won?'victory':'defeat',winner:state.winner,winnerTeam:winningTeam,
  operatorKOs:state.kos[local]||0,deaths:state.deaths?.[local]??null,
  respawns:state.respawns?.[local]??null,livesRemaining:state.lives[local]||0,
  durationSeconds:state.elapsedSeconds??null,event:String(state.event||'MATCH COMPLETE')
 };
 state.finalResult=Object.freeze(summary);
 return state.finalResult;
}
function durationLabel(seconds){
 if(!Number.isFinite(seconds))return '—';
 const n=Math.max(0,Math.floor(seconds));
 return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
}
function emitFx(kind,x,y,color,owner=-1,target=-1,cue=null){const id=++fxSeq;state.fxEvents.push({id,kind,x,y,color,owner,target,...(cue?{cue}:{}),ttl:kind==='shot'?1.8:kind==='hit'?.75:kind==='armor'?.55:kind==='eject'?.8:kind==='guard'?.5:.4});if(state.fxEvents.length>12)state.fxEvents.shift();spawnParticles(kind,x,y,color);lastRemoteFxId=id}
function spawnParticles(kind,x,y,color){const count=kind==='hit'?24:kind==='armor'?12:kind==='eject'?20:kind==='pickup'?17:kind==='bounce'?5:kind==='shot'?7:12;const speed=kind==='hit'?205:kind==='armor'?145:kind==='bounce'?95:kind==='shot'?115:135;
 for(let i=0;i<count;i++){const a=(i/count)*Math.PI*2+Math.random()*.4,velocity=speed*(.28+Math.random()*.72),life=(kind==='shot'?.17:kind==='bounce'?.14:.42)+Math.random()*.26;particles.push({x,y,vx:Math.cos(a)*velocity,vy:Math.sin(a)*velocity,life,maxLife:life,color,size:kind==='hit'?2.5+Math.random()*3:kind==='armor'?2+Math.random()*1.7:1.5+Math.random()*2.2})}if(particles.length>260)particles.splice(0,particles.length-260);}
function spawnPickup(){if(state.pickups.length||state.winner>=0)return;
 const spots=mazeGrid?Array.from({length:mazeGrid.cols*mazeGrid.rows},(_,i)=>[((i%mazeGrid.cols)+.5)*mazeGrid.cell,(Math.floor(i/mazeGrid.cols)+.5)*mazeGrid.cell]):pickupSpots;
 const candidates=spots.filter(([x,y])=>!blocked(x,y,32)&&state.tanks.every((t,i)=>state.lives[i]===0||Math.hypot(t.x-x,t.y-y)>83));if(!candidates.length)return;
 const [x,y]=candidates[Math.floor(Math.random()*candidates.length)],types=Object.keys(PICKUPS).filter(type=>type!=='repair'||state.tanks.some((t,i)=>state.lives[i]>0&&!t.onFoot&&currentVehicle(t)?.armor<vehicleDef(currentVehicle(t)).armor));const type=types[Math.floor(Math.random()*types.length)];state.pickups=[{x,y,type}];}
function collectPickup(t,i,p){const def=PICKUPS[p.type];if(!def)return false;
 if(p.type==='repair'){const v=currentVehicle(t);if(!v||v.armor>=vehicleDef(v).armor)return false;v.armor=Math.min(vehicleDef(v).armor,v.armor+1);}
 else{t.powerType=p.type;t.powerTimer=def.duration;}
 state.event=label(i)+' GOT '+def.name;state.eventTimer=1;
 emitFx('pickup',p.x,p.y,def.color);audioCue('pickup',p.x,p.y);if(i===0&&coachEnabled&&!coachSupplyShown){coachSupplyShown=true;coachTip('SUPPLY ACQUIRED · WATCH THE POWER TIMER',3.3);}state.pickups=state.pickups.filter(item=>item!==p);state.pickupTimer=9+Math.random()*4;refreshHUD();return true;}

function notice(t,duration=2400){toast.textContent=t;toast.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('visible'),duration)}
// One-time, contextual guidance; it never blocks touch input or interrupts play.
function coachTip(message,seconds=3.8){
 if(!coachEnabled||mode!=='solo')return false;
 const display=document.getElementById('field-coach');
 if(!display)return false;
 display.textContent=message;
 display.classList.remove('hidden');
 coachRemaining=seconds;
 return true;
}
// Once-per-control-scheme briefing, shown only when an actual Solo match begins.
// Do not replay a modal tutorial or show misleading Survival controls in scored modes.
function firstMatchHint(){
 const cqc=isCqcMatch(),scoredVehicle=isScoredVehicleMatch();
 const scheme=comfort.autoFire?'auto':comfort.releaseFire?'release':'hold';
 const key='rr-coach-fire-v0965-'+(cqc?'cqc':scoredVehicle?'scored-vehicle':'survival')+'-'+scheme;
 const hint=scheme==='auto'?'AUTO FIRE ON · MOVE TO STEER':
   scheme==='hold'?'MOVE TO STEER · HOLD FIRE TO SHOOT':
   cqc?'CQC · DRAG FIRE TO AIM · RELEASE TO SHOOT':
   scoredVehicle?'DRAG FIRE TO AIM · RELEASE FOR ONE SHOT':
   'DRAG FIRE TO AIM · RELEASE TO SHOOT';
 try{
  // Legacy flag is also the first-Quick-Play milestone: preserve it so
  // returning players don't get forced into Solo Survival every launch.
  // New hints still have their own per-control-scheme flags.
  if(!cqc&&!scoredVehicle&&!window.localStorage?.getItem('rr-coach-v0917'))
   window.localStorage?.setItem('rr-coach-v0917','1');
  if(window.localStorage?.getItem(key))return false;
  window.localStorage?.setItem(key,'1');
 }catch(_){}
 coachEnabled=true;
 return coachTip(hint,cqc||scoredVehicle?4.6:4);
}
function setPanel(html){releaseControls();panel.innerHTML=html;menu.classList.remove('hidden')}
function exitMenu(){menu.classList.add('hidden');refreshHUD()}
function inputFrom(keys,isLocal){const down=k=>menu.classList.contains('hidden')&&(pressed.has(keys[k])||(isLocal&&touch.has(k)));let moveX=Number(down('right'))-Number(down('left')),moveY=Number(down('down'))-Number(down('up'));
 if(isLocal&&stick.pointerId!==null){moveX=stick.x;moveY=stick.y}
 const length=Math.hypot(moveX,moveY);if(length>1){moveX/=length;moveY/=length}
 // Keep Solo's accepted FIRE-drag for the local on-foot pilot in nearby LAN
 // as well; the guest sends its aim vector to the authoritative host.
 const localSeat=mode==='guest'?1:0;
 const localFoot=isLocal&&['solo','host','guest'].includes(mode)&&!!state?.tanks?.[localSeat]?.onFoot;
 const queuedAim=isLocal&&releaseMode()&&releaseShot?.matchId===state?.matchId?releaseShot:null;
 const fineAim=isLocal&&fireAim.active&&fireAim.source==='fire'&&touch.has('fire')&&
  ['solo','host','guest'].includes(mode);
 return {moveX,moveY,aimX:queuedAim?.x??(fineAim?fireAim.x:undefined),
  aimY:queuedAim?.y??(fineAim?fireAim.y:undefined),
  fire:(down('fire')&&!(isLocal&&releaseMode()&&touch.has('fire')&&!pressed.has(keys.fire)))||
   (isLocal&&comfort.autoFire&&mode!=='idle'&&menu.classList.contains('hidden')&&!paused)};
}
function makeControl(isPlayer1){return isPlayer1?inputFrom(keys1,true):inputFrom(keys2,false)}
function serializeState(){return {allyAim:alliedAimIntentIndices(1),tanks:state.tanks.map(t=>({...t})),vehicles:(state.vehicles||[]).map(v=>({...v})),bullets:state.bullets.map(b=>({...b})),pickups:state.pickups.map(p=>({...p})),pickupTimer:state.pickupTimer,vehicleDropTimer:state.vehicleDropTimer,dropIndex:state.dropIndex,vehicleBeacon:state.vehicleBeacon?{...state.vehicleBeacon}:null,arenaId:state.arenaId,mazeSeed:state.mazeSeed,config:{...state.config},humanCount:state.humanCount,scored:state.scored,lanSeries:state.lanSeries,fxEvents:state.fxEvents.slice(),lives:state.lives.slice(),kos:state.kos.slice(),winner:state.winner,winnerTeam:state.winnerTeam,event:state.event,eventTimer:state.eventTimer,matchId:state.matchId,elapsedSeconds:state.elapsedSeconds,deaths:state.deaths.slice(),hostPaused:mode==='host'&&paused};}

/* M5.1-B: the left rail is YOUR identity outside team-score modes.
   FFA opponents have independent random colors, so their aggregate counter
   must be neutral instead of implying every enemy is coral. A TDM/CTF score
   rail, however, represents fixed CYAN vs CORAL teams, not a player. */
function hudScoreAccentColors(st=state,session=mode,spectating=lanSpectating){
 const config=st?.config||{};
 if(st?.ctf||st?.scored?.mode==='teams'||config.teamMode==='tdm')
  return {left:'#46d2f5',right:'#fc856e'};
 if(session==='guest'&&spectating)return {left:'#bdd0d6',right:'#e3bb81'};
 const me=session==='guest'?1:0;
 const mine=combatColor(me,st);
 if(config.teamMode==='ffa')return {left:mine,right:'#e3bb81'};
 return {left:mine,right:teamOf(me,st)===0?'#fc856e':'#46d2f5'};
}
function refreshHudScoreAccents(){
 const accents=hudScoreAccentColors();
 const mine=document.querySelector('.game-hud .scorestrip .blue-tag');
 const theirs=document.querySelector('.game-hud .scorestrip .pink-tag');
 if(mine?.style)mine.style.color=accents.left;
 if(theirs?.style)theirs.style.color=accents.right;
}
// M13-B: truthful Solo stage, elapsed/remaining clock, actual KO goal.
// Read-only presentation; never adjust winners, AI, simulation or save records.
function matchArcFor(st=state,session=mode){
 if(!st||session!=='solo'||st.config?.ctfExercise||st.config?.dailySector||
   st.config?.forwardBayExercise||(!st.scored&&!(st.config?.botCount>0)))return null;
 if(st.winner>=0)return null;
 const elapsed=Math.max(0,Number(st.scored?.elapsedSeconds??st.elapsedSeconds)||0);
 if(st.scored){
  const s=st.scored;
  const scores=s.mode==='teams'?[0,1].map(team=>s.operatorKOs.reduce(
   (sum,k,i)=>sum+(s.teamIds[i]===team?k:0),0)):[...s.operatorKOs];
  const leader=Math.max(0,...scores),target=s.scoreTarget;
  const left=Math.max(0,s.clockSeconds-elapsed);
  const stage=left<=45||leader>=Math.ceil(.8*target)?'final':
    elapsed<18&&leader===0?'deployment':'engagement';
  const label=stage==='final'?'FINAL PUSH':stage==='deployment'?'DEPLOY':'ENGAGE';
  const time=durationLabel(Math.ceil(left));
  return {stage,label,text:label+' · '+time+' · '+leader+'/'+target,
   aria:label+'. '+time+' left. Leader '+leader+' of '+target+' KOs.',
   leader,target,left,elapsed};
 }
 const active=(st.tanks||[]).map((_,i)=>i).filter(i=>(st.lives?.[i]||0)>0);
 const sides=new Set(active.map(i=>teamOf(i,st)));
 const deaths=(st.deaths||[]).reduce((total,k)=>total+(Number(k)||0),0);
 const lives=st.lives?.[0]||0;
 const opponents=active.filter(i=>!friendlyForState(0,i,st)).length;
 // Team modes always have two team IDs, so team count alone is NOT a finale.
 const decisive=st.config?.teamMode==='teams'?opponents<=1:sides.size<=2;
 const eliminated=lives===0;
 const stage=eliminated&&!decisive?'spectating':
  deaths>0&&(decisive||(lives>0&&lives<=1))?'final':
  elapsed<18&&deaths===0?'deployment':'engagement';
 const label=stage==='spectating'?'WATCH FIGHT':
  stage==='final'?(eliminated?'FINAL CONTACT':'FINAL STAND'):
  stage==='deployment'?'DEPLOY':'ENGAGE';
 const time=durationLabel(Math.floor(elapsed));
 return {stage,label,text:label+' · '+time+' · '+opponents+' LEFT',
  aria:label+'. '+time+' elapsed. '+opponents+' enemy sides remain. '+lives+' lives.',
  opponents,lives,elapsed};
}
let lastMatchArcStage=null,lastMatchArcId=0;
function refreshMatchArc(clock){
 const phase=matchArcFor(),active=!!phase;
 clock.classList.toggle('match-arc',active);
 if(!active){delete clock.dataset.matchStage;return false;}
 clock.textContent=phase.text;
 clock.dataset.matchStage=phase.stage;
 if(typeof clock.setAttribute==='function')clock.setAttribute('aria-label',phase.aria);
 if(lastMatchArcId!==state.matchId){lastMatchArcId=state.matchId;lastMatchArcStage=null;}
 if(!paused&&menu.classList.contains('hidden')&&lastMatchArcStage!==phase.stage){
  if(lastMatchArcStage!==null){
   if(phase.stage==='engagement')notice('ENGAGEMENT · CONTACTS ACTIVE',1900);
   else if(phase.stage==='final')notice(phase.label+' · MATCH AT STAKE',2200);
  }
  lastMatchArcStage=phase.stage;
 }
 return true;
}


/* M13-B4: the truly eliminated Solo Survival operator may watch surviving bots.
   Camera and controls only; never alter AI, damage, rewards, scoring or LAN. */
let soloWatchSeat=null,soloWatchMatchId=null,soloWatchFocusPending=false;
function soloWatchActive(st=state,session=mode){
 return session==='solo'&&st?.winner<0&&st.lives?.[0]===0&&
  !st.config?.dailySector&&!st.config?.ctfExercise&&!st.config?.forwardBayExercise&&
  ['survival_ffa','survival_teams'].includes(st.config?.matchModeId)&&
  st.tanks?.some((_,i)=>i>0&&st.lives[i]>0);
}
function soloWatchCandidates(st=state){
 if(!soloWatchActive(st))return [];
 const alive=st.tanks.map((_,i)=>i).filter(i=>i>0&&st.lives[i]>0);
 const nearestOpponent=i=>{
  const other=alive.filter(j=>j!==i&&teamOf(j,st)!==teamOf(i,st));
  return other.length?Math.min(...other.map(j=>Math.hypot(
   st.tanks[i].x-st.tanks[j].x,st.tanks[i].y-st.tanks[j].y))):Infinity;
 };
 return alive.sort((a,b)=>nearestOpponent(a)-nearestOpponent(b)||a-b);
}
function soloWatchTarget(){
 const seats=soloWatchCandidates();
 if(!seats.length)return null;
 if(soloWatchMatchId!==state.matchId){soloWatchMatchId=state.matchId;soloWatchSeat=null;}
 if(!seats.includes(soloWatchSeat)){soloWatchSeat=seats[0];soloWatchFocusPending=true;}
 return state.tanks[soloWatchSeat]||null;
}
function updateSoloWatchUI(){
 const wrapper=document.getElementById('solo-watch-bar'),gameScreen=document.getElementById('game-screen');
 const target=soloWatchTarget(),active=!!target;
 if(gameScreen)gameScreen.classList.toggle('solo-watching',active);
 if(wrapper){
  wrapper.classList.toggle('hidden',!active);
  if(active){
   const name=document.getElementById('solo-watch-label');
   if(name)name.textContent='WATCHING · '+label(soloWatchSeat);
   const next=document.getElementById('solo-watch-next');
   if(next){next.disabled=soloWatchCandidates().length<2;
    if(typeof next.setAttribute==='function')next.setAttribute('aria-label','Follow next surviving combatant');}
  }
 }
 return active;
}
function cycleSoloWatchTarget(){
 const seats=soloWatchCandidates();
 if(seats.length<2)return false;
 const index=seats.indexOf(soloWatchSeat);
 soloWatchSeat=seats[(index+1+seats.length)%seats.length];
 soloWatchFocusPending=true;
 updateSoloWatchUI();return true;
}

function refreshHUD(){refreshHudModeChip();refreshHudScoreAccents();const me=mode==='guest'&&!lanSpectating?1:0,other=me===0?1:0;
 document.getElementById('score0').textContent=state.lives[me]??0;document.getElementById('score1').textContent=state.lives[other]??0;
 const botLives=mode==='solo'||(mode==='host'&&state.config?.lanHostSolo===true)?
  opposingCount(me):state.lives.slice(state.humanCount||2).filter(v=>v>0).length,
 active=state.bullets.filter(b=>b.owner===me&&b.life>0).length; // Same live-projectile rule as shoot().
 const phase=document.getElementById('round'),localPilot=state.tanks[me],localVehicle=currentVehicle(localPilot),foot=!!localPilot?.onFoot,hostPaused=mode==='guest'&&state.hostPaused;
 const armor=localVehicle?.armor??0,maxArmor=vehicleDef(localVehicle).armor;
 phase.textContent=lanSpectating?(hostPaused?'HOST PAUSED · SPECTATING':state.winner>=0?'MATCH OVER · SPECTATING':'SPECTATING · HOST'):hostPaused?'HOST PAUSED':state.winner>=0?'MATCH OVER':isScoredMatch()&&state.lives[me]===0?(state.tanks[me].respawnWait>0?'RESPAWNING · '+Math.max(0,state.tanks[me].respawnWait).toFixed(1)+'s':'WAITING FOR SAFE SPAWN'):foot?(isCqcMatch()?'PILOT · CQC':'PILOT · ON FOOT'):`${vehicleDef(localVehicle).name} · ${armor}/${maxArmor}`;
 phase.classList.toggle('on-foot',foot&&state.lives[me]>0&&state.winner<0&&!hostPaused);
 phase.classList.toggle('damaged',!foot&&armor<=1&&state.winner<0&&!hostPaused);
 phase.classList.toggle('match-ended',state.winner>=0);
 phase.classList.toggle('host-paused',hostPaused);
 if(typeof phase.setAttribute==='function')phase.setAttribute('aria-label',hostPaused?'Host paused the match':state.winner>=0?'Match over':isScoredMatch()&&state.lives[me]===0?phase.textContent:foot?'Pilot on foot':`${vehicleDef(localVehicle).name} armor ${armor} of ${maxArmor}`);
 const interact=document.getElementById('interact-btn');if(interact){const canUse=!lanSpectating&&isPilotMatch()&&!isCqcMatch()&&state.lives[me]>0&&state.winner<0;
  const near=canUse&&foot?nearestEmptyVehicle(me):null;
  // A temporary occupied bay is still visible and provides useful feedback,
  // rather than making the mobile ENTER button mysteriously disappear.
  const bayBusy=canUse&&foot&&!near&&(state.vehicles||[]).some(v=>v.occupant===-1&&v.armor>0&&!vehicleEntryClear(me,v)&&Math.hypot(v.x-localPilot.x,v.y-localPilot.y)<58&&hasLineOfSight(localPilot.x,localPilot.y,v.x,v.y));
  interact.classList.toggle('hidden',!canUse||(foot&&!near&&!bayBusy));
  interact.classList.toggle('busy',!!bayBusy);
  interact.textContent=foot?(near?'ENTER '+vehicleDef(near).name:'BAY BUSY'):'EXIT '+vehicleDef(localVehicle).name;
  if(typeof interact.setAttribute==='function')interact.setAttribute('aria-label',bayBusy?'Vehicle bay occupied. Move clear to enter a vehicle':foot?'Enter nearby '+vehicleDef(near).name:'Exit '+vehicleDef(localVehicle).name);
 }
 document.getElementById('game-screen')?.classList.toggle('pilot-match',isPilotMatch());
 const releasePilot=!lanSpectating&&['solo','host','guest'].includes(mode)&&comfort.releaseFire;
 const fireCaption=document.getElementById('fire-mode');
 if(fireCaption)fireCaption.textContent=comfort.autoFire?'AUTO ON':releasePilot?'AIM · RELEASE':'HOLD TO FIRE';
 const fireButton=document.querySelector('.fire-btn');
 if(fireButton&&typeof fireButton.setAttribute==='function')fireButton.setAttribute('aria-label',releasePilot?
  'Drag to preview trajectory; release to fire once aligned':'Hold to fire');
 const shellMeter=document.getElementById('shell-meter');if(shellMeter){const cap=activeBulletCap(state.tanks[me]),available=Math.max(0,cap-active);
 const cycling=(fireCooldown[me]??0)>.02;
 const shotState=active>=cap?'IN FLIGHT':cycling?'CYCLING':'READY';
 shellMeter.textContent=`${available}/${cap} ${shotState}`;
 shellMeter.classList.toggle('empty',active>=cap);
 shellMeter.classList.toggle('cycling',active<cap&&cycling);
 shellMeter.title=active>=cap?'All projectiles are in flight; capacity returns when a shot expires':
  cycling?'Weapon cycling; next shot waits for firing cooldown':'Projectile slot available; weapon ready to fire';
 if(typeof shellMeter.setAttribute==='function')shellMeter.setAttribute('aria-label',`${available} of ${cap} projectile slots available; ${shotState.toLowerCase()}`);
 const slots=document.getElementById('shell-slots');
 if(slots&&cap<=12){const markup=Array.from({length:cap},(_,i)=>'<i class="shell-slot'+(i<available?' ready':'')+'"></i>').join('');if(slots.innerHTML!==markup)slots.innerHTML=markup;}
}
 const power=document.getElementById('power-status');if(power){const def=PICKUPS[localPilot?.powerType];const activePower=(state.lives[me]??0)>0&&!!def&&localPilot.powerTimer>0;power.classList.toggle('hidden',!activePower);power.textContent=activePower?def.name+' · '+Math.ceil(localPilot.powerTimer)+'s':'';if(activePower)power.style.borderColor=def.color;}
 const ended=state.winner>=0&&mode!=='idle';updateSoloWatchUI();if(ended||state.eventTimer>0)toast.classList.remove('visible');
 document.getElementById('game-screen')?.classList.toggle('match-finished',ended);
 const report=document.getElementById('after-action');
 // Solo results are captured once from combat state. LAN guest uses the existing
 // replicated winner/KO fields until a host-authoritative result packet exists.
 const soloResult=ended&&mode==='solo'?finalizeRound():null;
 // Count only actual offline Solo-vs-bots final results, once per match.
 if(soloResult&&state.config?.dailySector&&window.SectorDaily){
   const key=DOSSIER_SESSION+':daily:'+soloResult.matchId+':'+soloResult.mazeSeed;
   if(dailyAttemptedKey!==key){
     dailyAttemptedKey=key;
     try{dailyLastRecord=window.SectorDaily.record(window.localStorage,state.config.dailyDate,soloResult,key);}
     catch(_){dailyLastRecord={ok:false,reason:'STORAGE_UNAVAILABLE'};}
   }
 }
 // Daily attempts are *not* normal Dossier matches and cannot farm unlocks.
 if(soloResult&&!state.config?.dailySector&&!state.config?.forwardBayExercise&&state.config?.botCount>0&&state.humanCount===1&&dossierStore){
  const key=DOSSIER_SESSION+':'+soloResult.matchId+':'+soloResult.mazeSeed;
  if(dossierAttemptedKey!==key){
    dossierAttemptedKey=key;
    const before=dossierStore.snapshot(),saved=dossierStore.record(soloResult,key);
    roundUnlocks=saved.ok?unlocksFromResult(before,dossierStore.snapshot()):[];
   }
 }
 const scoredDraw=ended&&(soloResult?.outcome==='draw'||(!soloResult&&state.scored?.result?.isDraw===true));
 const localWon=ended&&(soloResult?soloResult.outcome==='victory':teamOf(me)===state.winnerTeam);
 if(!ended)resultCuePlayed=false;
 else if(!resultCuePlayed){resultCuePlayed=true;audioCue(scoredDraw?'ui-select':localWon?'victory':'defeat');}
 if(report){
   report.classList.toggle('hidden',!ended);
   report.classList.toggle('lost',ended&&!localWon&&!scoredDraw);
   const rewardEl=document.getElementById('aa-rewards'),newRewards=ended&&mode==='solo'&&roundUnlocks.length>0;
   if(rewardEl){rewardEl.classList.toggle('hidden',!newRewards);rewardEl.textContent=newRewards?'NEW IN HANGAR · '+roundUnlocks.join(' · ')+' · VIEW HANGAR':'';}
   if(ended){
     const modeTitle=document.getElementById('aa-mode-label');if(modeTitle){if(mode==='solo')modeTitle.textContent=(state.config?.ctfExercise?'CAPTURE THE FLAG':state.config?.forwardBayExercise?'FORWARD BAY EXERCISE':state.config?.dailySector?'DAILY SECTOR · '+state.config.dailyDate+' UTC':(state.config?.customMatch?'CUSTOM · ':'')+soloModeLabel(state.config));else if(mode==='host'||mode==='guest')modeTitle.textContent='LOCAL MATCH · '+(state.config?.teamMode==='coop'?'CO-OP':state.config?.teamMode==='teams'?'TEAMS':'FREE FOR ALL');}
     const series=state.lanSeries;
     const seriesWinner=series?.concluded?series.winner:null;
     document.getElementById('aa-title').textContent=series?
      (series.concluded?(seriesWinner===null?'SERIES DRAW':seriesWinner===teamOf(me)?'SERIES WON':'SERIES LOST'):
       scoredDraw?'ROUND DRAW':localWon?'ROUND CLEARED':'ROUND LOST'):
      scoredDraw?'MATCH DRAW':localWon?'SECTOR CLEARED':'SECTOR LOST';
     document.getElementById('aa-event').textContent=soloResult?.event??String(state.event||'EXERCISE COMPLETE');
     document.getElementById('aa-kos').textContent=String(soloResult?.operatorKOs??state.kos[me]??0);
     document.getElementById('aa-deaths').textContent=soloResult?String(soloResult.deaths):Number.isInteger(state.deaths?.[me])?String(state.deaths[me]):'—';
     document.getElementById('aa-duration').textContent=soloResult?durationLabel(soloResult.durationSeconds):Number.isFinite(state.elapsedSeconds)?durationLabel(Math.floor(state.elapsedSeconds)):'—';
     document.getElementById('aa-lives').textContent=String(isCtfMatch()?state.ctf.target:isScoredMatch()?state.scored.scoreTarget:soloResult?.livesRemaining??state.lives[me]??0);
     const metric=document.getElementById('aa-lives-label');if(metric)metric.textContent=isCtfMatch()?'FLAG TARGET':isScoredMatch()?(state.scored.mode==='teams'?'TEAM KO TARGET':'KO TARGET'):'LIVES LEFT';
     document.getElementById('aa-outcome').textContent=scoredDraw?'DRAW':localWon?'VICTORY':'DEFEAT';
     const seriesText=series?'ROUND '+series.round+'/'+series.rounds+
      ' · CYAN '+series.wins[0]+' : '+series.wins[1]+' CORAL · '+
      (series.concluded?(series.winner===null?'SERIES DRAW':(series.winner===0?'CYAN':'CORAL')+' WINS SERIES'):'NEXT ROUND AVAILABLE'):null;
     document.getElementById('aa-note').textContent=seriesText??(state.config?.ctfExercise?'CTF · NO DOSSIER PROGRESS':state.config?.forwardBayExercise?'TEAM DEPOT TEST · NO DOSSIER PROGRESS':state.config?.dailySector?(dailyLastRecord?.ok&&dailyLastRecord?.entry?('DAILY · BEST '+dailyLastRecord.entry.best.outcome.toUpperCase()+' '+dailyLastRecord.entry.best.kos+' KOs · '+dailyLastRecord.entry.attempts+' ATTEMPT'+(dailyLastRecord.entry.attempts===1?'':'S')+' · UTC'):'DAILY RESULT NOT SAVED · CHECK STORAGE'):mode==='guest'?'WAITING FOR HOST · REMATCH OR NEW RULES':mode==='host'?'HOST CHOOSES REMATCH OR NEW RULES':state.config?.customMatch?'SAME RULES · FRESH MAZE':mode==='solo'&&state.config?.botCount===0?'PRACTICE · NO DOSSIER RECORD':state.config?.quickPlayMatch?(selectedPlaylistIds.length>1?'NEXT MATCH · ROTATING MODES':'NEXT MATCH · SAME MODE, NEW MAZE'):'NEW MAZE · SAME MODE');
   }
 }
 const replay=document.getElementById('quick-rematch');if(replay){replay.textContent=state.lanSeries?(state.lanSeries.concluded?'↻ NEW SERIES':'↻ NEXT ROUND '+(state.lanSeries.round+1)+'/3'):state.config?.dailySector?'↻ RETRY SAME SECTOR':state.config?.customMatch?'↻ SAME RULES · NEW SECTOR':mode==='solo'?'↻ NEXT MATCH':'↻ NEW SECTOR';replay.classList.toggle('hidden',!(ended&&mode!=='guest'&&menu.classList.contains('hidden')));}
 const tdm=isScoredMatch()&&state.scored.mode==='teams',ctf=isCtfMatch();
 const editRules=document.getElementById('custom-edit');if(editRules)editRules.classList.toggle('hidden',!(ended&&mode==='solo'&&!!state.config?.customMatch));
 const lanEdit=document.getElementById('lan-edit-rules');if(lanEdit)lanEdit.classList.toggle('hidden',!(ended&&mode==='host'&&(connected||state.config?.lanHostSolo===true)));
 const mySide=teamOf(me),isTeams=state.config?.teamMode==='teams';
 const label0=document.getElementById('player0-label');if(label0)label0.textContent=
  ctf?(mySide===0?'CYAN FLAGS · YOU':'CYAN FLAGS'):
  tdm?(mySide===0?'CYAN KOs · YOU':'CYAN KOs'):
  isScoredMatch()?'YOU KOs':'YOU · LIVES';
 const label1=document.getElementById('player1-label');if(label1)label1.textContent=
  ctf?(mySide===1?'CORAL FLAGS · YOU':'CORAL FLAGS'):
  tdm?(mySide===1?'CORAL KOs · YOU':'CORAL KOs'):
  isScoredMatch()?'LEADER':
  mode==='host'&&state.config?.lanHostSolo===true?
   state.config.teamMode==='coop'?'ENEMY BOTS':
   isTeams?(mySide===1?'CYAN · ENEMIES':'CORAL · ENEMIES'):(botLives===1?'ENEMY LEFT':'ENEMIES LEFT'):
  mode==='solo'&&isTeams?(mySide===1?'CYAN · ENEMIES':'CORAL · ENEMIES'):
  mode==='solo'?'ENEMIES':state.config?.teamMode==='coop'?'BOTS':mode==='guest'?'HOST':'RIVAL';
 if(mode==='solo'||(mode==='host'&&state.config?.lanHostSolo===true&&!tdm)||
  ((mode==='host'||mode==='guest')&&state.config?.teamMode==='coop'))document.getElementById('score1').textContent=botLives;
 const objective=document.getElementById('ctf-status');
 if(objective){objective.classList.toggle('hidden',!ctf);
  if(ctf){
   const homeSide=teamOf(me),enemySide=homeSide===0?1:0;
   const homeName=homeSide===0?'CYAN':'CORAL',enemyName=enemySide===0?'CYAN':'CORAL';
   const mine=state.ctf.flags[homeSide],enemy=state.ctf.flags[enemySide],
    carrying=enemy.carrier===me,ourHome=window.SectorFlags.flagHome(mine);
   const clockLabel=durationLabel(Math.ceil(Math.max(0,state.ctf.clock-state.ctf.elapsed)))+' · ';
   objective.textContent=clockLabel+(carrying?('CARRY '+enemyName+' FLAG · '+(ourHome?'RETURN TO '+homeName+' FOB':homeName+' FLAG MUST RETURN')):
    !foot?'EXIT VEHICLE TO GRAB FLAG':
    'ON FOOT · GRAB '+enemyName+' FLAG · '+homeName+' '+(ourHome?'HOME':'MISSING')+
    ' · '+enemyName+' '+(window.SectorFlags.flagHome(enemy)?'HOME':enemy.carrier!==null?'CARRIED':'DROPPED'));
  }
 }
 const eventBanner=document.getElementById('combat-event');
 if(eventBanner){
  const active=state.eventTimer>0&&state.winner<0&&mode!=='idle';
  const msg=active?String(state.event||'').toUpperCase():'';
  eventBanner.classList.toggle('hidden',!msg);
  eventBanner.classList.toggle('secondary',/^BOT \d+ LOSES A LIFE/.test(msg));
  if(eventBanner.textContent!==msg)eventBanner.textContent=msg;
 }
 const fireHint=document.getElementById('fire-mode');if(fireHint)fireHint.textContent=comfort.autoFire?'AUTO ON':comfort.releaseFire&&['solo','host','guest'].includes(mode)?'AIM · RELEASE':'HOLD TO FIRE';
 const clock=document.getElementById('score-clock'),life=document.querySelector('.scorestrip .hud-life');
 if(clock){
  const arc=mode==='solo'?refreshMatchArc(clock):false;
  clock.classList.toggle('hidden',!(isScoredMatch()||arc)||ctf);
  if(!arc){
   // Restored to canonical LAN/CTF presentation when exiting Solo watch mode.
   clock.classList.remove('match-arc');delete clock.dataset.matchStage;
   if(isScoredMatch()&&!ctf){
    clock.textContent=durationLabel(Math.ceil(Math.max(0,state.scored.clockSeconds-state.scored.elapsedSeconds)))+(state.lanSeries?' · R'+state.lanSeries.round+'/3':'');
    if(typeof clock.setAttribute==='function')clock.setAttribute('aria-label','Time remaining');
   }
  }
 }
 if(life)life.classList.toggle('hidden',isScoredMatch());
 if(ctf){
  document.getElementById('score0').textContent=state.ctf.scores[0];
  document.getElementById('score1').textContent=state.ctf.scores[1];
 }else if(isScoredMatch()){
   const scores=state.scored.operatorKOs;document.getElementById('score0').textContent=tdm?scores.reduce((sum,k,i)=>sum+(state.scored.teamIds[i]===0?k:0),0):scores[me];
   document.getElementById('score1').textContent=tdm?scores.reduce((sum,k,i)=>sum+(state.scored.teamIds[i]===1?k:0),0):Math.max(0,...scores);
 }
 // D3-B1: no local player identity or control while spectating.
 const badge=document.getElementById('spectator-status');if(badge){
  const watching=mode==='guest'&&lanSpectating,observed=mode==='host'&&connected&&state.config?.lanHostSolo===true;
  badge.classList.toggle('hidden',!watching&&!observed);
  if(watching)badge.textContent=lanGuestJoinNext==='queued'?
    'QUEUED · NEXT '+(lanGuestQueueBoundary==='round'?'ROUND':'MATCH')+' · READ ONLY':
    'SPECTATING · HOST · READ ONLY';
   else if(observed)badge.textContent=lanHostJoinNext?.queued?
    'GUEST QUEUED · NEXT '+(lanHostJoinNext.boundary==='round'?'ROUND':'MATCH'):'GUEST WATCHING';
 }
 if(mode==='guest'&&lanSpectating){
  const teamScores=isScoredMatch()&&state.scored?.mode==='teams';
  const hostLabel=document.getElementById('player0-label');if(hostLabel)hostLabel.textContent=teamScores?'CYAN KOs':'HOST · LIVES';
  const enemyLabel=document.getElementById('player1-label');if(enemyLabel)enemyLabel.textContent=teamScores?'CORAL KOs':'AI OPPONENTS';
  if(!isScoredMatch())document.getElementById('score1').textContent=opposingCount(0);
  if(state.winner>=0){
   const outcome=document.getElementById('aa-outcome');if(outcome)outcome.textContent='MATCH COMPLETE';
   const note=document.getElementById('aa-note');if(note)note.textContent='SPECTATING · HOST CONTROLS THE NEXT MATCH';
  }
 }
 const joinNext=document.getElementById('spectator-queue');
 if(joinNext){const watching=mode==='guest'&&lanSpectating;
  joinNext.classList.toggle('hidden',!watching);
  if(watching)joinNext.textContent=lanGuestJoinNext==='queued'?'CANCEL JOIN NEXT':'JOIN NEXT';
 }
 const resultExit=document.getElementById('results-menu');if(resultExit)resultExit.textContent=lanSpectating?'LEAVE ROOM':'MAIN MENU';
}
function newMatch(which,dailyOptions=null){
 clearModeLaunch(pendingModeLaunch);
 const practiceLaunch=which==='practice';
 // Practice is a disposable field, not a settings change. Do not rewrite a
 // player's saved rotation or settings just for entering training.
 if(!practiceLaunch)savePrefs();
 const scoredLaunch=!!SCORED_MATCH_RULES[which],customLaunch=which==='custom',cqcLaunch=which==='cqc',dailyLaunch=which==='daily',bayLaunch=which==='forwardbay',ctfLaunch=which==='ctf';
 if(dailyLaunch&&(!dailyOptions||!window.SectorDaily||dailyOptions.dailySeed!==window.SectorDaily.seedFor(dailyOptions.dailyDate)))return false;
 if(which==='solo'&&!selectedPlaylistIds.length){notice('SELECT A QUICK PLAY MODE IN MATCH SETTINGS',2300);return false;}
 const playlistId=which==='solo'?firstQuickPlayMode():null;
 if(bridgeReady())window.AndroidBridge.stopNetwork();mode=scoredLaunch||customLaunch||dailyLaunch||bayLaunch||ctfLaunch||practiceLaunch?'solo':which;paused=(which==='host'||which==='guest');connected=false;fixedAccumulator=0;neutralizeGuestInput();lanSpectating=false;lanSpectatePending=null;lanRoomFull=false;
 lanHostJoinNext=null;lanHostJoinSeq=0;lanHostPromotedMatchId=0;
 lanGuestJoinNext='none';lanGuestQueueBoundary='match';lanGuestJoinSeq=0;lanGuestJoinPending=false;lanGuestPromotePending=null;document.getElementById('game-screen')?.classList.remove('spectating');
 const arena=selectArena(),options=practiceLaunch?{...selectedRules,mapSize:'small',botCount:0,teamMode:'ffa',
 matchModeId:'survival_ffa',quickPlayMatch:false,customMatch:false,pilotMode:true}:ctfLaunch?{...selectedRules,matchModeId:'scored_tdm',
 mapSize:'standard',teamMode:'teams',botCount:3,botSkill:'normal',pilotMode:true,
 forwardBayExercise:true,ctfExercise:true,quickPlayMatch:false}:bayLaunch?{...selectedRules,matchModeId:'scored_tdm',mapSize:'standard',teamMode:'teams',botCount:3,botSkill:'normal',pilotMode:true,forwardBayExercise:true,quickPlayMatch:false}:dailyLaunch?dailyOptions:customLaunch?customOptionsFor():scoredLaunch?{...selectedRules,mapSize:cqcLaunch?'small':'standard',botCount:3,teamMode:which==='scored_tdm'?'teams':'ffa',matchModeId:which,pilotMode:true}:playlistId?quickPlayOptionsFor(playlistId):{...selectedRules,pilotMode:true};
 state=initialState(arena,options,dailyLaunch?options.dailySeed:freshSectorSeed(state?.mazeSeed));dailyAttemptedKey='';dailyLastRecord=null;roundUnlocks=[];camera.zoom=null;resultCuePlayed=false;quietContactSeconds=0;radarReminderShown=false;coachEnabled=false;coachRemaining=0;coachPilotShown=false;coachSupplyShown=false;document.getElementById('field-coach')?.classList.add('hidden');particles=[];damagePulse=0;fxSeq=lastRemoteFxId=0;fireCooldown.fill(0);clearStick();clearFireAim();releaseShot=null;remoteReleaseShot=null;refreshHUD();document.getElementById('mode-label').textContent=(which==='solo'||scoredLaunch||customLaunch||dailyLaunch||bayLaunch||ctfLaunch||practiceLaunch)?(state.config.botCount===0?'PRACTICE FIELD':(ctfLaunch?'CAPTURE THE FLAG':bayLaunch?'FORWARD BAY · TEAM EXERCISE':dailyLaunch?'DAILY SECTOR':(customLaunch?'CUSTOM · ':'')+soloModeLabel(state.config))):which==='host'?'HOST MATCH':which==='guest'?'JOIN MATCH':'LOCAL MATCH';if(which==='solo'||which==='duel'||scoredLaunch||customLaunch||dailyLaunch||bayLaunch||ctfLaunch||practiceLaunch){exitMenu();audioCue('deploy');if(mode==='solo')firstMatchHint();}}
function resetAll(advancePlaylist=false){
 const previousSeed=state.mazeSeed;
 const carriedSeries=mode==='host'&&state.winner>=0&&state.lanSeries?
  window.SectorLanSeries.nextRound(state.lanSeries):null;
 const promote=mode==='host'&&connected&&state.winner>=0&&
  state.config?.lanHostSolo===true&&lanLobby&&!lanLobby.active&&lanHostJoinNext?.queued===true;
 const previousMatchId=state.matchId;
 let options={...state.config};
 if(promote)options.lanHostSolo=false;
 if(advancePlaylist&&mode==='solo'&&state.config?.quickPlayMatch&&!state.config?.customMatch){
  const id=nextPlaylistMode();if(!id){notice('SELECT A QUICK PLAY MODE IN MATCH SETTINGS',2300);return false;}
  // Derive the next preset from the SAVED user settings, not the prior
  // mode's effective bot count (Team Survival may need an extra ally).
  // Prevent a 1-bot FFA silently becoming 2 bots after Team Survival.
  options=quickPlayOptionsFor(id,selectedRules);
 }
 state=initialState(0,options,options.dailySector?options.dailySeed:freshSectorSeed(previousSeed));
 if(carriedSeries)state.lanSeries=carriedSeries;
 dailyAttemptedKey='';dailyLastRecord=null;
 if(mode==='host')neutralizeGuestInput();
 if(mode==='solo')document.getElementById('mode-label').textContent=options.botCount===0?'PRACTICE FIELD':options.dailySector?'DAILY SECTOR':options.ctfExercise?'CAPTURE THE FLAG':options.forwardBayExercise?'FORWARD BAY · TEAM EXERCISE':(options.customMatch?'CUSTOM · ':'')+soloModeLabel(options);
 camera.zoom=null;resultCuePlayed=false;roundUnlocks=[];quietContactSeconds=0;radarReminderShown=false;coachRemaining=0;document.getElementById('field-coach')?.classList.add('hidden');fixedAccumulator=0;particles=[];screenKick=damagePulse=0;lastRemoteFxId=fxSeq;fireCooldown.fill(0);clearStick();clearFireAim();releaseShot=null;remoteReleaseShot=null;paused=mode==='guest'||(mode==='host'&&!connected&&!options.lanHostSolo);refreshHUD();
 if(mode==='host'&&connected&&lanLobby&&!lanLobby.active){
  lanHostPromotedMatchId=state.config?.lanHostSolo===false?state.matchId:0;
  if(promote){
   // B2: a new actor and fresh personal KO ledger; NEVER swap mid-fight.
   lanHostJoinNext=null;lastGuestFireSeq=0;neutralizeGuestInput();
   nativePacket({type:'join-next-promote',version:2,revision:lanLobby.revision,
    previousMatchId,matchId:state.matchId,boundary:carriedSeries?'round':'match',role:'player'});
  }else if(state.config?.lanHostSolo===true)
   nativePacket({type:'spectate',version:2,revision:lanLobby.revision,matchId:state.matchId,role:'spectator'});
  nativePacket({type:'state',state:serializeState()});
 }
 if(mode!=='guest')notice(options.dailySector?'SAME DAILY SECTOR · RETRY':'NEW FIELD GENERATED — GO!');}
function clamp(n,min,max){return Math.max(min,Math.min(max,n))}
function circlesRect(x,y,r,w){const nx=clamp(x,w.x,w.x+w.w),ny=clamp(y,w.y,w.y+w.h);return (x-nx)**2+(y-ny)**2<r*r}
function blocked(x,y,r=21){return x<r+13||x>worldW-r-13||y<r+13||y>worldH-r-13||nearWall(x,y,r)}
function tankMove(t,inp,dt,i){const beforeX=t.x,beforeY=t.y,beforeA=t.a;let mx=clamp(Number(inp.moveX)||0,-1,1),my=clamp(Number(inp.moveY)||0,-1,1);let mag=Math.hypot(mx,my);
 if(mag>1){mx/=mag;my/=mag;mag=1}if(mag<.09){mx=0;my=0;mag=0}
 const tacticalVehicle=isScoredVehicleMatch()&&!t.onFoot;
 const baseVehicleSpeed=tacticalVehicle?(inp.bot?SCORED_FFA_VEHICLE_PACE.bot:SCORED_FFA_VEHICLE_PACE.human):(inp.bot?178:222);
 const speed=(t.onFoot?(inp.bot?194:268):baseVehicleSpeed*vehicleDef(currentVehicle(t)).speed)*(t.powerType==='turbo'&&t.powerTimer>0?1.48:1);
 // Pilot heading is a physical capability, not a player-only movement
 // assist: both human and AI pilots obey the SAME 7.02 rad/s turn ceiling.
 // Keep vehicle movement speeds and local Solo tank center-pivot
 // steering intact; don't change pilot damage, accuracy or movement speed.
 const humanSeat=!inp.bot&&((mode==='solo'&&i===0)||(mode==='host'&&(i===0||i===1)));
 const botAiming=inp.bot===true&&inp.fireAim===true;
 const precisionFoot=t.onFoot&&humanSeat,independentAim=humanSeat||botAiming;
 const aimed=independentAim&&Number.isFinite(inp.aimX)&&Number.isFinite(inp.aimY)&&Math.hypot(inp.aimX,inp.aimY)>.6;
 if(mag||aimed){const target=aimed?Math.atan2(inp.aimY,inp.aimX):Math.atan2(my,mx),
  diff=Math.atan2(Math.sin(target-t.a),Math.cos(target-t.a)),
  // Input source (human/bot) must never bypass a pilot's turn limit.
  // Vehicle angular limits are 10% above the prior baseline; movement unchanged.
  turnRate=t.onFoot?SOLO_PILOT_TURN_RATE:
   aimed?(tacticalVehicle?SCORED_FFA_VEHICLE_PACE.turnRate:4.62):
   tacticalVehicle?SCORED_FFA_VEHICLE_PACE.turnRate:13.2,
  maxTurn=dt*turnRate;
  t.a+=clamp(diff,-maxTurn,maxTurn)}
 // Local Solo pilot only: tiny optional heading nudge when already shooting
 // almost directly at an on-screen enemy pilot. No auto-fire or homing shell.
 if(inp.fire&&precisionFoot&&mode==='solo'&&(fireCooldown[i]||0)<=dt)t.a+=softPilotAimOffset(t,i);
 // Solo human tanks used to slide toward the thumb before the hull faced that
 // direction. During a deliberate, slow turn that appears like an off-center
 // orbit. Throttle forward drive until the tracks align with the requested path.
 // Do not change angular rates, pilot FIRE-drag, mech, bots, or LAN.
 const soloTankDrive=mode==='solo'&&i===0&&!inp.bot&&!t.onFoot&&currentVehicle(t)?.type==='tank'&&!aimed;
 let driveX=mx,driveY=my,turningToFace=false;
 if(soloTankDrive&&mag){
  const intended=Math.atan2(my,mx);
  const diff=Math.atan2(Math.sin(intended-t.a),Math.cos(intended-t.a));
  const alignment=clamp((Math.cos(diff)-.3)/.7,0,1);
  driveX=Math.cos(t.a)*mag*alignment;
  driveY=Math.sin(t.a)*mag*alignment;
  turningToFace=alignment<.5;
 }
 const blend=Math.min(1,dt*(turningToFace?17:mag?9:13));
 t.vx+=(driveX*speed-t.vx)*blend;t.vy+=(driveY*speed-t.vy)*blend;
 const nx=t.x+t.vx*dt,ny=t.y+t.vy*dt;
 const radius=t.onFoot?10:21;
 const collides=(x,y)=>blocked(x,y,radius)||state.tanks.some((other,j)=>{
  // Friendly units are non-solid: both player and bots use the same
  // rule, so no invisible collision or special CTF escort workaround.
  if(!solidOpponent(i,j)||state.lives[j]<=0)return false;
  const limit=(radius+(other.onFoot?12:21))**2;
  const nextDist=(other.x-x)**2+(other.y-y)**2;
  if(nextDist>=limit)return false;
  const priorDist=(other.x-t.x)**2+(other.y-t.y)**2;
  // Existing overlap may occur after spawns/ejections or network corrections.
  // Let an actor move strictly AWAY from an overlap, never farther into it.
  // Without this exception both actors can stay collision-locked indefinitely.
  return !(priorDist<limit&&nextDist>priorDist+0.0001);
 });
 if(!collides(nx,t.y))t.x=nx;else t.vx=0;
 if(!collides(t.x,ny))t.y=ny;else t.vy=0;
 // Differential track travel: turning rotates the two tread belts at different
 // rates, including a near-stationary pivot. No extra forces or speed changes.
 if(!t.onFoot){const forward=(t.x-beforeX)*Math.cos(t.a)+(t.y-beforeY)*Math.sin(t.a);
  const heading=Math.atan2(Math.sin(t.a-beforeA),Math.cos(t.a-beforeA));
  t.trackLeft=(t.trackLeft||0)+forward*.44-heading*17;
  t.trackRight=(t.trackRight||0)+forward*.44+heading*17;
 }
}
function hasLineOfSight(x,y,tx,ty){const length=Math.hypot(tx-x,ty-y),steps=Math.ceil(length/15);for(let n=1;n<steps;n++){const p=n/steps;if(nearWall(x+(tx-x)*p,y+(ty-y)*p,4))return false}return true;}
// Camera boundaries reflect the actual rendered Solo viewport, not an AI
// distance limit. Only local Solo uses this; LAN state stays host-authoritative.
function pilotInLocalView(x,y,inset=24){
 const zoom=Number.isFinite(camera.zoom)&&camera.zoom>0?camera.zoom:cameraZoom(state?.tanks?.[0]);
 if(!Number.isFinite(zoom)||zoom<=0||!Number.isFinite(camera.x)||!Number.isFinite(camera.y))return false;
 const sx=(x-camera.x)*zoom,sy=(y-camera.y)*zoom;
 return sx>=inset&&sx<=W-inset&&sy>=inset&&sy<=H-inset;
}
function pilotBotFireFair(bot,target){
 // Offscreen bots cannot fire at the local Solo player, whether in a
 // vehicle or on foot. Their pathfinding and bot-versus-bot rules stay intact.
 return mode!=='solo'||target!==state?.tanks?.[0]||
  (pilotInLocalView(bot.x,bot.y)&&pilotInLocalView(target.x,target.y));
}
// Acquiring an on-foot human requires continuous real screen visibility and LOS.
// Bots still navigate normally; this changes only the FIRST eligible shot.
function pilotBotReactionReady(brain,target,skill,dt,visible){
 const humanPilot=mode==='solo'&&state?.tanks?.[0]?.onFoot&&target===state.tanks[0];
 if(!humanPilot){brain.pilotAcquire=0;return true;}
 if(!visible){brain.pilotAcquire=0;return false;}
 const delay=skill==='casual'?.32:skill==='spicy'?.16:.24;
 brain.pilotAcquire=Math.min(delay,Math.max(0,Number(brain.pilotAcquire)||0)+clamp(dt,0,.05));
 return brain.pilotAcquire+1e-8>=delay;
}
// A3: a bot may examine only a SMALL fixed set of real shot paths when
// acquiring a target. The same side-effect-free physics drives the user dots.
// Target coordinates must come from actual line-of-sight or stored LAST sight,
// not an omniscient view of an actor currently behind a maze wall.
function botTraceAim(bot,owner,seen,skill,shotNumber,canSee){
 const base=Math.atan2(seen.y-bot.y,seen.x-bot.x);
 const wobble=skill==='casual'?.085:skill==='spicy'?.025:.05;
 const offset=Math.sin((owner+1)*13.79+shotNumber*7.17)*wobble;
 const candidates=[{angle:base+offset,bank:false}];
 // Up to six geometry-derived ONE-bounce attempts. Never brute-force 360
 // degrees or use future target positions. Only walls close enough to reach
 // in a normal shell lifetime are eligible; on-foot sidearms cannot bank.
 if(!bot.onFoot){
  const walls=[];
  for(const w of wallSet){
   const rx=clamp(bot.x,w.x,w.x+w.w),ry=clamp(bot.y,w.y,w.y+w.h);
   const ds=Math.hypot(bot.x-rx,bot.y-ry);
   if(ds>385)continue;
   const px=clamp(seen.x,w.x,w.x+w.w),py=clamp(seen.y,w.y,w.y+w.h);
   const score=ds+Math.hypot(seen.x-px,seen.y-py);
   if(score>720)continue;
   walls.push({w,score});
  }
  walls.sort((a,b)=>a.score-b.score);
  for(const {w} of walls.slice(0,12)){
   const vertical=w.h>w.w;
   const surface=vertical?(bot.x<=w.x?w.x:w.x+w.w):
    (bot.y<=w.y?w.y:w.y+w.h);
   const mirrored=vertical?{x:2*surface-seen.x,y:seen.y}:
    {x:seen.x,y:2*surface-seen.y};
   const angle=Math.atan2(mirrored.y-bot.y,mirrored.x-bot.x)+offset*.45;
   if(candidates.some(c=>Math.abs(Math.atan2(Math.sin(c.angle-angle),Math.cos(c.angle-angle)))<.025))continue;
   candidates.push({angle,bank:true});
   if(candidates.length>=7)break;
  }
 }
 let best=null;
 const targetRadius=seen.onFoot?(isScoredMatch()?CQC_PILOT_HIT_RADIUS:14):26;
 for(const c of candidates){
  // No actual-target checks when using stale sight: only the *remembered*
  // point and its last-observed hitbox determine the decision.
  const result=traceProjectile(bot,c.angle,{
   maxDistance:bot.onFoot?370:730,maxBounces:bot.onFoot?0:1,
   checkActors:canSee||friendlyFireEnabled()});
  let closest=Infinity,firstInterceptSegment=-1;
  for(let n=0;n<result.segments.length;n++)for(const p of result.segments[n]){
   const distance=(p.x-seen.x)**2+(p.y-seen.y)**2;
   if(distance<closest)closest=distance;
   if(firstInterceptSegment<0&&distance<targetRadius*targetRadius)
    firstInterceptSegment=n;
  }
  // A bullet that passes a target and ricochets later was a DIRECT shot at
  // that target. Only count a bank when its first target crossing is after a
  // reflection. In particular, targets with a temporary shield still count
  // as lined up even if the actual trace continues harmlessly past them.
  const intersects=firstInterceptSegment>=0;
  if((canSee||friendlyFireEnabled())&&result.hit!==null&&result.hit!==seen.index&&
     !(canSee&&state.tanks[seen.index]?.shield>0&&intersects))continue;
  const hit=canSee?(result.hit===seen.index||
   (state.tanks[seen.index]?.shield>0&&intersects)):intersects;
  if(!hit)continue;
  const banked=firstInterceptSegment>0;
  // Direct shots are economical; choose a bank only when it actually works
  // and the direct path doesn't. More skill means better planning, not speed.
  const score=banked?100+Math.sqrt(closest)*.05:Math.sqrt(closest)*.05;
  if(!best||score<best.score)best={angle:c.angle,banked,score};
  if(!banked)break;
 }
 return {aim:best,examined:candidates.length};
}
// M2-AI1: a bot must actually settle its moving hull/pilot and turn its
// muzzle toward a committed shot before its shot-acquisition timer advances.
// These limits are lower than a normal chasing speed but allow slow walking
// aim and small corrections. No change to human movement, projectile damage,
// wall geometry, authoritative scoring or fixed team identities.
function botAimPosture(bot,brain,skill){
 const facing=Number.isFinite(brain.fireAngle)?
  Math.atan2(Math.sin(brain.fireAngle-bot.a),Math.cos(brain.fireAngle-bot.a)):Math.PI;
 const speed=Math.hypot(Number(bot.vx)||0,Number(bot.vy)||0);
 const moveCap=bot.onFoot?(skill==='spicy'?110:skill==='casual'?75:94):
  skill==='spicy'?90:skill==='casual'?54:72;
 return {angleError:facing,speed,moveCap,
  steady:Math.abs(facing)<.16&&speed<=moveCap};
}
// M2-AI2: occasional earned opening. One short acquisition in every
// 4/5/7 ACTUAL shots (Challenge/Standard/Relaxed), with per-bot/maze phase.
// Never the first two shots. No luck re-roll each frame, rubber-banding or
// bot-to-human skill detection. This changes aim time, not turn/speed rules.
function botQuickOpening(brain,bot,seen,skill,index){
 const shots=Number.isInteger(brain.fireShots)?brain.fireShots:0;
 if(shots<2||!seen?.live||seen.onFoot||brain.fireBank||
  !Number.isFinite(brain.fireAngle))return false;
 const period=skill==='spicy'?4:skill==='casual'?7:5;
 const phase=(((state.mazeSeed>>>0)+Math.imul(index+1,17))>>>0)%period;
 const error=Math.atan2(Math.sin(brain.fireAngle-bot.a),
  Math.cos(brain.fireAngle-bot.a));
 // Only an already-aware, roughly facing bot gets a chance. Full physical
 // alignment, real velocity cap and final muzzle cone are STILL compulsory.
 return shots%period===phase&&Math.abs(error)<.60;
}
function botAimDelay(skill,humanPilot,quick=false){
 const standard=humanPilot?(skill==='casual'?.32:skill==='spicy'?.16:.24):
  (skill==='casual'?.44:skill==='spicy'?.24:.32);
 // Even a well-positioned opponent needs several visible steady-aim frames.
 return quick&&!humanPilot?standard*(skill==='casual'?.80:skill==='spicy'?.76:.75):
  standard;
}
// All bots use acquire -> physically turn/brake -> settle -> fire -> recover.
// No frame-perfect tracking or course corrections AFTER the lock.
function botFireCommit(brain,bot,target,skill,dt,visible,oldPilotGate,i,seen=null){
 brain.fireRecover=Math.max(0,(brain.fireRecover||0)-Math.max(0,dt));
 brain.firePlanRetry=Math.max(0,(brain.firePlanRetry||0)-Math.max(0,dt));
 const index=state.tanks.indexOf(target);
 if(!visible||index<0||!seen){
  brain.fireTarget=-1;brain.fireTrack=0;brain.fireAngle=NaN;
  brain.fireQuick=false;
  return {fire:false,aimX:undefined,aimY:undefined};
 }
 const targetKind=seen.onFoot?'pilot':'vehicle';
 const targetChanged=brain.fireTarget!==index||brain.fireTargetKind!==targetKind;
 if((targetChanged||!Number.isFinite(brain.fireAngle))&&
    (targetChanged||brain.firePlanRetry<=0)){
  brain.fireTarget=index;brain.fireTargetKind=targetKind;brain.fireTrack=0;
  // No valid trajectory? Try again at a bounded interval, never a costly
  // full wall search every game frame.
  brain.firePlanRetry=skill==='casual'?.75:skill==='spicy'?.38:.52;
  const candidate=botTraceAim(bot,i,{...seen,index},skill,brain.fireShots||0,
   seen.live===true);
  brain.fireCandidateCount=candidate.examined;
  brain.fireBank=candidate.aim?.banked===true;
  brain.fireAngle=candidate.aim?candidate.aim.angle:NaN;
  brain.fireQuick=!!candidate.aim&&botQuickOpening(brain,bot,seen,skill,i);
 }
 if(!Number.isFinite(brain.fireAngle))return {fire:false,aimX:undefined,aimY:undefined};
 const a=brain.fireAngle,aimX=Math.cos(a),aimY=Math.sin(a);
 if(brain.fireRecover>0)return {fire:false,aimX,aimY};
 const humanPilot=mode==='solo'&&state.tanks[0]===target&&target.onFoot;
 const delay=botAimDelay(skill,humanPilot,brain.fireQuick===true&&!seen.onFoot);
 const posture=botAimPosture(bot,brain,skill);
 // Begin deliberate aim timing only after facing and movement have settled.
 // An unaligned/fast-moving bot loses partial progress instead of carrying
 // a fully charged instant shot from a sideways sprint into a new bearing.
 brain.fireTrack=posture.steady?
  Math.min(delay,(brain.fireTrack||0)+clamp(dt,0,.05)):
  Math.max(0,(brain.fireTrack||0)-clamp(dt,0,.05)*1.5);
 return {fire:posture.steady&&brain.fireTrack+1e-8>=delay&&
   oldPilotGate&&Math.abs(posture.angleError)<.095,aimX,aimY};
}
function softPilotAimOffset(t,owner){
 if(owner!==0||mode!=='solo'||!t.onFoot||!comfort.pilotAssist||!pilotInLocalView(t.x,t.y))return 0;
 let candidate=null;
 for(let i=0;i<state.tanks.length;i++){
  const target=state.tanks[i];
  if(i===owner||state.lives[i]<=0||friendly(owner,i)||!target.onFoot||target.shield>0)continue;
  const dist=Math.hypot(target.x-t.x,target.y-t.y);
  if(dist<35||dist>PILOT_ASSIST_RANGE||!pilotInLocalView(target.x,target.y)||
   !hasLineOfSight(t.x,t.y,target.x,target.y))continue;
  const actual=Math.atan2(target.y-t.y,target.x-t.x);
  const delta=Math.atan2(Math.sin(actual-t.a),Math.cos(actual-t.a));
  if(Math.abs(delta)>PILOT_ASSIST_CONE)continue;
  if(candidate===null||Math.abs(delta)<Math.abs(candidate))candidate=delta;
 }
 return candidate===null?0:clamp(candidate*.55,-PILOT_ASSIST_MAX,PILOT_ASSIST_MAX);
}
// Experimental Custom Match bot identities: predictable per bot and only
// when explicitly selected. Original Quick Play/Daily/LAN AI stays classic.
function botRoleFor(i,st=state){
 if(!st?.config?.customMatch||st.config.botSkill!=='varied'||i<st.humanCount)return 'classic';
 return ['hunter','sentinel','scavenger'][(i-st.humanCount)%3];
}
// AI priorities are readable: recover a vehicle, choose an available supply,
// evade a close enemy when nearly destroyed, then return to a fair duel.
// All decisions use existing visible game state: no enhanced accuracy or damage.
function chooseBotObjective(i,target,skill='normal',role='classic'){
 const bot=state.tanks[i];
 if(isPilotMatch()&&bot.onFoot){
  const recovery=(state.vehicles||[]).filter(v=>v.occupant===-1&&v.armor>0&&vehicleEntryClear(i,v))
   .sort((a,b)=>Math.hypot(a.x-bot.x,a.y-bot.y)-Math.hypot(b.x-bot.x,b.y-bot.y))[0];
  if(recovery)return {kind:'recovery',point:recovery};
 }
 const pickup=state.pickups?.[0];
 if(pickup){
  const v=currentVehicle(bot),armor=v?.armor??0,maxArmor=vehicleDef(v).armor;
  const repairUseful=pickup.type==='repair'&&!bot.onFoot&&armor<maxArmor;
  const buffUseful=pickup.type!=='repair'&&!(bot.powerTimer>1.3&&bot.powerType);
  const maxRange=role==='scavenger'?470:skill==='casual'?205:skill==='spicy'?425:325;
  const distance=Math.hypot(bot.x-pickup.x,bot.y-pickup.y);
  const enemyDist=Math.hypot(bot.x-target.x,bot.y-target.y);
  // A nearby useful repair can outweigh a duel; never chase across the whole
  // level while under direct close-range fire.
  if((repairUseful||buffUseful)&&distance<=maxRange&&(enemyDist>135||repairUseful&&armor<=1&&enemyDist>82)){
   return {kind:'supply',point:pickup};
  }
 }
 const armor=currentVehicle(bot)?.armor??0;
 const threatened=Math.hypot(bot.x-target.x,bot.y-target.y);
 if((bot.onFoot||armor===1)&&threatened<115&&hasLineOfSight(bot.x,bot.y,target.x,target.y)){
  const nx=bot.x+(bot.x-target.x)/(threatened||1)*125;
  const ny=bot.y+(bot.y-target.y)/(threatened||1)*125;
  const px=clamp(nx,42,worldW-42),py=clamp(ny,42,worldH-42);
  if(!blocked(px,py,bot.onFoot?12:22))return {kind:'evade',point:{x:px,y:py}};
 }
 if(role==='sentinel'&&!bot.onFoot&&hasLineOfSight(bot.x,bot.y,target.x,target.y)){
  if(threatened>=145&&threatened<=310)return {kind:'hold',point:{x:bot.x,y:bot.y}};
  if(threatened<145){
   const dx=(bot.x-target.x)/(threatened||1),dy=(bot.y-target.y)/(threatened||1);
   const px=clamp(bot.x+dx*115,42,worldW-42),py=clamp(bot.y+dy*115,42,worldH-42);
   if(!blocked(px,py,22))return {kind:'reposition',point:{x:px,y:py}};
  }
 }
 return {kind:'engage',point:target};
}
// Solo bot perception: chase the last genuinely observed human position,
// never continuously update pursuit to hidden coordinates behind solid cover.
// CTF objective navigation and LAN host targeting retain their prior behavior.
function soloBotPursuitPoint(i,target,brain,dt){
 if(mode!=='solo'||isCtfMatch()||target!==state?.tanks?.[0])return target;
 const bot=state.tanks[i];
 const visible=Math.hypot(bot.x-target.x,bot.y-target.y)<385&&
  hasLineOfSight(bot.x,bot.y,target.x,target.y)&&pilotBotFireFair(bot,target);
 if(visible){
  brain.lastSeenTarget=0;brain.lastSeenX=target.x;brain.lastSeenY=target.y;
  brain.lastSeenTimer=1.8;brain.searchPoint=null;brain.searchHold=0;
  return target;
 }
 brain.lastSeenTimer=Math.max(0,(brain.lastSeenTimer||0)-Math.max(0,dt));
 if(brain.lastSeenTarget===0&&brain.lastSeenTimer>0&&
    Number.isFinite(brain.lastSeenX)&&Number.isFinite(brain.lastSeenY))
  return {x:brain.lastSeenX,y:brain.lastSeenY};
 brain.searchHold=(brain.searchHold||0)-Math.max(0,dt);
 if(!brain.searchPoint||brain.searchHold<=0||
    Math.hypot(bot.x-brain.searchPoint.x,bot.y-brain.searchPoint.y)<24){
  brain.searchLeg=(brain.searchLeg||0)+1;
  if(mazeGrid){
   const total=mazeGrid.cols*mazeGrid.rows;
   const index=((state.mazeSeed>>>0)+Math.imul(i+3,37)+
     Math.imul(brain.searchLeg,29))%total;
   brain.searchPoint={x:((index%mazeGrid.cols)+.5)*mazeGrid.cell,
    y:(Math.floor(index/mazeGrid.cols)+.5)*mazeGrid.cell};
  }else{
   const angle=((i*.619+brain.searchLeg*.381)%1)*Math.PI*2;
   brain.searchPoint={
    x:clamp(worldW/2+Math.cos(angle)*worldW*.31,42,worldW-42),
    y:clamp(worldH/2+Math.sin(angle)*worldH*.31,42,worldH-42)};
  }
  brain.searchHold=4.5;
 }
 return brain.searchPoint;
}
function botInput(i,dt){
 const bot=state.tanks[i],enemies=state.tanks.map((t,j)=>({t,j})).filter(({j})=>j!==i&&state.lives[j]>0&&!friendly(i,j));
 if(!enemies.length&&!isCtfMatch()){
  const brain=botBrains.get(i);if(brain){brain.fireTarget=-1;brain.fireTrack=0;}
  return {moveX:0,moveY:0,fire:false,bot:true};
 }
 enemies.sort((a,b)=>Math.hypot(bot.x-a.t.x,bot.y-a.t.y)-Math.hypot(bot.x-b.t.x,bot.y-b.t.y));
 const ctfDecision=isCtfMatch()&&window.SectorCtfAI?
  window.SectorCtfAI.choose({index:i,humanCount:state.humanCount,
   actors:ctfActors(),flags:state.ctf.flags,bays:state.forwardBays.bays}):null;
 // Combat aim stays honest; a visible enemy flag carrier is a priority target.
 const carrier=isCtfMatch()?state.ctf.flags[teamOf(i)]?.carrier:null;
 const priorityTarget=enemies.find(({j})=>j===carrier);
 const target=priorityTarget?.t||enemies[0]?.t||state.forwardBays?.bays[1-teamOf(i)]||bot,
  rawSkill=state.config?.botSkill||'normal',skill=rawSkill==='varied'?'normal':rawSkill,role=botRoleFor(i);
 let brain=botBrains.get(i)||{timer:0,path:[],goal:-1,intent:'engage'};
 const pursuitTarget=soloBotPursuitPoint(i,target,brain,dt);
 // CTF flag objectives replace the classic vehicle-recovery-first priority;
 // drivers may cross a maze in armor, but must exit to collect/return flags.
 const choice=ctfDecision||chooseBotObjective(i,pursuitTarget,skill,role);
 if(ctfDecision?.requiresPilot&&!bot.onFoot&&
  Math.hypot(bot.x-choice.point.x,bot.y-choice.point.y)<105&&
  hasLineOfSight(bot.x,bot.y,choice.point.x,choice.point.y))tryInteract(i);
 let objective=choice.point;
 // CTF-only congestion recovery: an actual long-stalled friendly runner has
 // priority through the flag-return lane. The nearby defender physically
 // steps into a clear side pocket using ordinary maze movement and collisions.
 // This only operates after >2 seconds of runner stall, inside its own bay.
 if(ctfDecision?.kind==='defend'){
  const teammates=ctfActors();
  const jamIndex=state.tanks.findIndex((other,j)=>j>=state.humanCount&&j!==i&&
   state.lives[j]>0&&friendly(i,j)&&
   window.SectorCtfAI.roleFor(j,state.humanCount,teammates)==='runner'&&
   (botBrains.get(j)?.stuckFor||0)>2&&Math.hypot(other.x-bot.x,other.y-bot.y)<90);
  if(jamIndex>=0){
   const other=state.tanks[jamIndex],angle=Math.atan2(bot.y-other.y,bot.x-other.x);
   const home=state.forwardBays.bays[teamOf(i)],radius=bot.onFoot?10:21;
   let cleared=false;
   for(const turn of [0,Math.PI/3,-Math.PI/3,Math.PI/2,-Math.PI/2,Math.PI]){
    if(cleared)break;
    for(const distance of [85,65,45]){
     const candidate={x:bot.x+Math.cos(angle+turn)*distance,
      y:bot.y+Math.sin(angle+turn)*distance};
     if(Math.hypot(candidate.x-home.x,candidate.y-home.y)>165||
      blocked(candidate.x,candidate.y,radius)||
      !hasLineOfSight(bot.x,bot.y,candidate.x,candidate.y)||
      Math.hypot(candidate.x-other.x,candidate.y-other.y)<68)continue;
     objective=candidate;cleared=true;break;
    }
   }
  }
 }
 if(choice.kind==='recovery'&&Math.hypot(objective.x-bot.x,objective.y-bot.y)<58&&hasLineOfSight(bot.x,bot.y,objective.x,objective.y)){
  tryInteract(i);
  if(!bot.onFoot){objective=pursuitTarget;}
 }
 let direction=Math.atan2(objective.y-bot.y,objective.x-bot.x);
 // Short local recovery when another actor or a narrow corner pins the bot.
 // This is steering, not teleportation, boosted speed, or perfect aim.
 const travelled=Number.isFinite(brain.lastX)?Math.hypot(bot.x-brain.lastX,bot.y-brain.lastY):999;
 const objectiveDistance=Math.hypot(objective.x-bot.x,objective.y-bot.y);
 brain.stuckFor=(objectiveDistance>58&&travelled<.08)?(brain.stuckFor||0)+dt:0;
 brain.lastX=bot.x;brain.lastY=bot.y;
 brain.timer-=dt;
 if(brain.intent!==choice.kind){brain.timer=0;brain.path=[];brain.goal=-1;}
 brain.intent=choice.kind;
 if(mazeGrid){
  const {cols,cell,open}=mazeGrid;
  const cellIndex=t=>clamp(Math.floor(t.y/cell),0,mazeGrid.rows-1)*cols+clamp(Math.floor(t.x/cell),0,cols-1);
  const start=cellIndex(bot),goal=cellIndex(objective);
  if(brain.timer<=0||brain.goal!==goal){
   const prev=Array(open.length).fill(-1),q=[start];prev[start]=start;
   for(let h=0;h<q.length&&prev[goal]===-1;h++)for(const j of open[q[h]])if(prev[j]===-1){prev[j]=q[h];q.push(j);}
   const path=[];if(prev[goal]!==-1){let n=goal;while(n!==start&&path.length<open.length){path.push(n);n=prev[n]}}
   brain.path=path.reverse();brain.goal=goal;brain.timer=.45+(i%4)*.09;
  }
  const waypoint=brain.path[0];
  if(waypoint!==undefined){
   const wx=((waypoint%cols)+.5)*cell,wy=(Math.floor(waypoint/cols)+.5)*cell;
   if(Math.hypot(wx-bot.x,wy-bot.y)<18)brain.path.shift();
   else direction=Math.atan2(wy-bot.y,wx-bot.x);
  }
 }else{
  const aheadX=bot.x+Math.cos(direction)*72,aheadY=bot.y+Math.sin(direction)*72;
  if(blocked(aheadX,aheadY,27))direction+=Math.sin(visualClock*.9+i)>0?1.4:-1.4;
 }
 if(brain.stuckFor>.95){
  // Try the left and right shoulders on alternate stuck intervals. Unlike
  // applying an arbitrary force, this still respects the usual collisions.
  const side=((i+Math.floor(brain.stuckFor/.75))%2===0)?1:-1;
  direction+=side*1.18;
  if(brain.stuckFor<1.04){brain.timer=0;brain.path=[];brain.goal=-1;}
 }
 // CTF teammates can deadlock in a corridor when runner and defender
 // travel head-on. Give each the right-hand lane using ordinary steering,
 // actor collisions and wall tests: no phasing or movement-speed bonuses.
 let ctfYield=false;
 if(ctfDecision){
  const forwardX=Math.cos(direction),forwardY=Math.sin(direction);
  const teammate=state.tanks.find((other,j)=>{
   if(j===i||j<state.humanCount||state.lives[j]<=0||!friendly(i,j))return false;
   const dx=other.x-bot.x,dy=other.y-bot.y,distance=Math.hypot(dx,dy);
   return distance<110&&dx*forwardX+dy*forwardY>0&&
    Math.abs(dx*forwardY-dy*forwardX)<46;
  });
  if(teammate){
   const rightX=forwardY,rightY=-forwardX,radius=bot.onFoot?10:21;
   // Pick a passing side once, and keep it until the corridor clears.
   // Switching sides near a wall makes two tanks oscillate forever.
   if(brain.ctfLaneSide!==1&&brain.ctfLaneSide!==-1){
    brain.ctfLaneSide=!blocked(bot.x+rightX*27,bot.y+rightY*27,radius)?1:
     !blocked(bot.x-rightX*27,bot.y-rightY*27,radius)?-1:1;
   }
   const side=brain.ctfLaneSide,sideX=rightX*side,sideY=rightY*side;
   if(!blocked(bot.x+sideX*3,bot.y+sideY*3,radius))
    direction=Math.atan2(forwardY*.2+sideY,forwardX*.2+sideX);
   // At the lateral wall limit, continue FORWARD to pass rather than
   // reversing lanes and walking back into the teammate.
   ctfYield=true;
  }else brain.ctfLaneSide=0;
 }
 botBrains.set(i,brain);
 const delta=Math.atan2(Math.sin(Math.atan2(target.y-bot.y,target.x-bot.x)-bot.a),Math.cos(Math.atan2(target.y-bot.y,target.x-bot.x)-bot.a));
 const basePace=skill==='casual'?.61:skill==='spicy'?.98:.81;
 const pace=role==='hunter'?.94:role==='sentinel'?.70:role==='scavenger'?.74:basePace;
 const aim=skill==='casual'?.27:skill==='spicy'?.39:.33;
 const enemyDist=Math.hypot(bot.x-target.x,bot.y-target.y);
 const hasLine=enemyDist<(mazeGrid?385:750)&&hasLineOfSight(bot.x,bot.y,target.x,target.y)&&
   pilotBotFireFair(bot,target);
 const acquired=pilotBotReactionReady(brain,target,skill,dt,hasLine);
 // Only real, current line-of-sight refreshes combat memory. A hidden bot
 // target cannot disclose its new coordinates to the shot evaluator.
 if(hasLine){
  brain.shotLastSeen={x:target.x,y:target.y,onFoot:!!target.onFoot,
   index:state.tanks.indexOf(target),live:true};
  brain.shotSightRemaining=.85;
  if(acquired)brain.shotSightAcquired=true;
 }else brain.shotSightRemaining=Math.max(0,(brain.shotSightRemaining||0)-dt);
 const stored=brain.shotLastSeen;
 const remembered=!hasLine&&brain.shotSightAcquired&&
  brain.shotSightRemaining>0&&stored?.index===state.tanks.indexOf(target)&&
  // The existing Solo fairness rule forbids shooting a human off-camera,
  // even if that target was seen briefly before leaving the viewport.
  pilotBotFireFair(bot,target);
 const seen=hasLine?brain.shotLastSeen:remembered?{...stored,live:false}:null;
 // Lock chosen angle once; do not chase a dodging target's updated position
 // throughout the aim animation or magically cancel a shot mid-flight.
 const committed=botFireCommit(brain,bot,target,skill,dt,
  hasLine||remembered,hasLine?acquired:remembered,i,seen);
 // Base defense and teammate escort hold a sensible standoff distance.
 const ctfHold=!!ctfDecision&&!ctfYield&&
  ((choice.kind==='defend'&&objectiveDistance<34)||
   (choice.kind==='escort'&&objectiveDistance<90));
 let chasePace=ctfHold||choice.kind==='hold'?0:
  choice.kind==='engage'&&hasLine&&enemyDist<115?pace*(role==='hunter'?.72:.34):pace;
 const preparingShot=hasLine&&Number.isFinite(brain.fireAngle)&&
  brain.fireRecover<=0&&brain.fireTarget===state.tanks.indexOf(target);
 if(preparingShot){
  // Brake and visibly rotate to fire; don't drive sideways at cruising
  // speed while simultaneously executing a perfect bank-shot plan.
  const posture=botAimPosture(bot,brain,skill);
  chasePace*=Math.abs(posture.angleError)<.6?.08:.28;
 }
 return {moveX:Math.cos(direction)*chasePace,moveY:Math.sin(direction)*chasePace,
  aimX:committed.aimX,aimY:committed.aimY,fireAim:hasLine||remembered,fire:committed.fire,bot:true};
}
// One shared local-space pistol muzzle anchor, used by BOTH art and physics.
// +X is actor facing; +Y is the tiny visual hand offset in top-down view.
const PILOT_MUZZLE_X=28,PILOT_MUZZLE_Y=2;
function pilotMuzzlePoint(t){
 const forward=Math.cos(t.a),side=Math.sin(t.a);
 return {x:t.x+forward*PILOT_MUZZLE_X-side*PILOT_MUZZLE_Y,
         y:t.y+side*PILOT_MUZZLE_X+forward*PILOT_MUZZLE_Y};
}
function projectileHitRadius(target,bullet){
 // Only CQC sidearms get the slightly larger impact tolerance. Wall/collision
 // geometry, cover checks, shields and the other modes are unchanged.
 return (target.onFoot?(isScoredMatch()&&bullet.kind==='sidearm'?CQC_PILOT_HIT_RADIUS:14):26)+(bullet.kind==='mech'?5:0);
}
// A2: the authoritative shot and the preview use ONE muzzle definition.
// No projectile is created or sent until shoot() has passed normal ammo gates.
function projectileOrigin(t,angle,foot){
 const dx=Math.cos(angle),dy=Math.sin(angle),radius=foot?3:5;
 let x=t.x+dx*(foot?7:12),y=t.y+dy*(foot?7:12);
 if(foot){
  const muzzleX=t.x+dx*PILOT_MUZZLE_X-dy*PILOT_MUZZLE_Y,
   muzzleY=t.y+dy*PILOT_MUZZLE_X+dx*PILOT_MUZZLE_Y;
  for(let k=1;k<=12;k++){
   const bx=t.x+(muzzleX-t.x)*k/12,by=t.y+(muzzleY-t.y)*k/12;
   if(blocked(bx,by,radius))break;
   x=bx;y=by;
  }
 }else{
  for(let d=14;d<=34;d+=2){const bx=t.x+dx*d,by=t.y+dy*d;
   if(blocked(bx,by,radius))break;x=bx;y=by;}
 }
 return {x,y};
}
function makeProjectile(t,owner,angle){
 const foot=!!t.onFoot&&isPilotMatch(),v=currentVehicle(t),def=vehicleDef(v);
 const start=projectileOrigin(t,angle,foot),dx=Math.cos(angle),dy=Math.sin(angle);
 const speed=foot?475:def.projectileSpeed,baseLife=foot?.82:v?.type==='mech'?2.05:2.55;
 const rapid=t.powerTimer>0&&t.powerType==='rapid';
 return {x:start.x,y:start.y,vx:dx*speed,vy:dy*speed,owner,
  life:rapid&&!foot?baseLife*.68:baseLife,bounces:0,age:0,
  kind:foot?'sidearm':v?.type==='mech'?'mech':'shell'};
}
// The SAME microstep runs live projectiles and simulated dotted trajectories.
// Optional effects are emitted ONLY by the live host stepping actual bullets.
function advanceProjectileMicrostep(b,dt,onBounce=null){
 const radius=b.kind==='sidearm'?3:5,nx=b.x+b.vx*dt,ny=b.y+b.vy*dt;
 if(blocked(nx,b.y,radius)){
  if(b.kind==='sidearm'){b.life=0;return;}
  b.vx=-b.vx;b.bounces++;
  if(onBounce)onBounce('wall',b.x,b.y,b);
 }else b.x=nx;
 if(blocked(b.x,ny,radius)){
  if(b.kind==='sidearm'){b.life=0;return;}
  b.vy=-b.vy;b.bounces++;
  if(onBounce)onBounce('wall',b.x,b.y,b);
 }else b.y=ny;
 for(const bump of bumpers){const dx=b.x-bump.x,dy=b.y-bump.y,dist=Math.hypot(dx,dy);
  if(dist>0&&dist<bump.r+6&&(b.bumpDelay||0)<=0){
   const ux=dx/dist,uy=dy/dist,dot=b.vx*ux+b.vy*uy;
   if(dot<0){b.vx-=2*dot*ux;b.vy-=2*dot*uy;
    b.x=bump.x+ux*(bump.r+7);b.y=bump.y+uy*(bump.r+7);
    b.bounces++;b.bumpDelay=.09;
    if(onBounce)onBounce('bumper',b.x,b.y,b);
   }
  }
 }
 b.bumpDelay=Math.max(0,(b.bumpDelay||0)-dt);
 if(b.bounces>(b.kind==='mech'?2:5))b.life=0;
}
function liveProjectileBounce(kind,x,y,b){
 emitFx('bounce',x,y,kind==='bumper'?'#ffdf7b':combatColor(b.owner),b.owner,-1,kind==='bumper'?'bumper':'ricochet');
 audioCue(kind==='bumper'?'bumper':'ricochet',x,y);
}
function shoot(owner){if(state.lives[owner]<=0)return false;
 const t=state.tanks[owner],foot=t.onFoot&&isPilotMatch();
 const v=currentVehicle(t),cap=activeBulletCap(t);
 if(state.bullets.filter(b=>b.owner===owner&&b.life>0).length>=cap)return false;
 const b=makeProjectile(t,owner,t.a);
 t.shield=0; // Shooting cancels spawn/ejection immunity.
 state.bullets.push(b);t.flash=.11;t.recoil=foot?.28:v?.type==='mech'?.56:.72;
 const cue=foot?'pilot-shot':v?.type==='mech'?'mech-shot':'tank-shot';
 emitFx('shot',b.x,b.y,combatColor(owner),owner,-1,cue);
 audioCue(cue,b.x,b.y);
 refreshHUD();return true;
}
// Bounded, match-local recent elimination history. No persistence or LAN authority changes.
function rememberSpawnDeath(t){
 const now=state.elapsedSeconds||0;
 state.recentDeaths=(state.recentDeaths||[]).filter(d=>now-d.at<12);
 state.recentDeaths.push({x:t.x,y:t.y,at:now});
 if(state.recentDeaths.length>24)state.recentDeaths.shift();
}
function spawnDeathHistory(){
 const now=state.elapsedSeconds||0;
 return (state.recentDeaths||[]).filter(d=>now-d.at<12);
}
function respawn(victim){const enemies=state.tanks.filter((_,i)=>i!==victim&&state.lives[i]>0&&!friendly(victim,i));const spots=[];
 if(mazeGrid){for(let r=0;r<mazeGrid.rows;r++)for(let c=0;c<mazeGrid.cols;c++)spots.push([(c+.5)*mazeGrid.cell,(r+.5)*mazeGrid.cell]);}
 else spots.push(...[[130,300],[830,300],[130,100],[830,500],[480,96],[480,500],[130,480],[830,120],[340,70],[620,525]]);
 const valid=([x,y])=>!blocked(x,y,isPilotMatch()?12:25)&&(isPilotMatch()||!parkedVehicleAt(x,y,25))&&state.tanks.every((other,j)=>j===victim||state.lives[j]===0||Math.hypot(x-other.x,y-other.y)>65);
 const pool=spots.filter(valid);
 const alive=state.tanks.filter((_,i)=>i!==victim&&state.lives[i]>0);
 const options={blocked:(x,y)=>blocked(x,y,isPilotMatch()?12:25),enemies,actors:alive,bullets:state.bullets,lineOfSight:hasLineOfSight,recentDeaths:spawnDeathHistory()};
 const choose=points=>window.SectorScored?.chooseSafeScoreSpawn(points.map(([x,y])=>({x,y})),options);
 let selected=null;
 if(state.forwardBays&&mazeGrid){
  const home=state.forwardBays.bays[teamOf(victim)];
  const distance=window.SectorForwardBays.routeDistances(mazeGrid.open,home.cellIndex);
  const at=p=>Math.floor(p[1]/mazeGrid.cell)*mazeGrid.cols+Math.floor(p[0]/mazeGrid.cell);
  for(const depth of [2,4,7]){
   const inTerritory=pool.filter(p=>distance[at(p)]>=0&&distance[at(p)]<=depth);
   const site=choose(inTerritory);if(site){selected=[site.x,site.y];break;}
  }
 }
 if(!selected){const site=choose(pool);if(site)selected=[site.x,site.y];}
 // If cell centers are contested, search a bounded set of off-center
 // positions before relaxing tactical safety. Preserve immediate finite-life recovery.
 const alternatives=[];
 if(!selected&&mazeGrid){
  const offset=mazeGrid.cell*.36;
  for(const [x,y] of spots)for(const dx of [-offset,0,offset])for(const dy of [-offset,0,offset])
   if((dx||dy)&&valid([x+dx,y+dy]))alternatives.push([x+dx,y+dy]);
  const site=choose(alternatives);if(site)selected=[site.x,site.y];
 }
 if(!selected){
  // Physical clearance remains mandatory when a candidate exists.
  // Prefer projectile clearance, then fewer visible enemies, then distance.
  const candidates=[...pool,...alternatives].map(p=>{
   const [x,y]=p,bullet=Math.min(65,...state.bullets.map(b=>Math.hypot(b.x-x,b.y-y)));
   const visible=enemies.filter(t=>Math.hypot(t.x-x,t.y-y)<540&&hasLineOfSight(x,y,t.x,t.y)).length;
   const enemy=Math.min(900,...enemies.map(t=>Math.hypot(t.x-x,t.y-y)));
   const deaths=options.recentDeaths.filter(d=>Math.hypot(d.x-x,d.y-y)<200).length;
   return {p,bullet,rank:enemy-visible*950-deaths*210};
  });
  candidates.sort((a,b)=>b.bullet-a.bullet||b.rank-a.rank);
  selected=candidates[0]?.p||null;
 }
 // Extreme no-fit fallback remains until a separate pending-life state is implemented.
 const [x,y]=selected||startingPosition(victim),t=state.tanks[victim];Object.assign(t,{x,y,a:0,vx:0,vy:0,shield:1.8,powerType:null,powerTimer:0,flash:0,recoil:0,trackLeft:0,trackRight:0,ejectAnim:0,onFoot:isPilotMatch()?true:false,vehicleId:null});
 state.bullets=state.bullets.filter(b=>Math.hypot(b.x-x,b.y-y)>50);}
function registerHit(attacker,victim){if(state.winner>=0||state.lives[victim]<=0||state.tanks[victim].shield>0||(attacker!==victim&&friendly(attacker,victim)&&!friendlyFireEnabled()))return false;
 quietContactSeconds=0;const target=state.tanks[victim];if(target.powerType==='guard'&&target.powerTimer>0){target.powerType=null;target.powerTimer=0;emitFx('guard',target.x,target.y,'#b59aff');audioCue('barrier',target.x,target.y);state.event='BARRIER BLOCKED THE HIT!';state.eventTimer=.8;return false;}
 if(isScoredMatch()&&target.onFoot)return creditScoredPilotKO(attacker,victim);
 if(isPilotMatch()&&!target.onFoot){const vehicle=state.vehicles?.[target.vehicleId];if(vehicle&&vehicle.armor>0){
   vehicle.armor--;emitFx('armor',target.x,target.y,combatColor(victim),attacker,victim);
   if(victim===0){screenKick=comfort.shake?2.3:0;damagePulse=.28;}
   if(vehicle.armor===0)ejectPilot(victim);else{state.event=label(victim)+' '+vehicleDef(vehicle).name+' ARMOR '+vehicle.armor+'/'+vehicleDef(vehicle).armor;state.eventTimer=.75;}
   audioCue('armor-hit',target.x,target.y);refreshHUD();return true;
 }}
 // A scored vehicle life can ONLY end when its pilot is genuinely on foot.
 if(isScoredMatch())return false;
 emitFx('hit',target.x,target.y,combatColor(victim),attacker,victim);if(victim===(mode==='guest'?1:0)){screenKick=comfort.shake?3.2:0;damagePulse=.58;}rememberSpawnDeath(target);state.lives[victim]--;if(state.deaths)state.deaths[victim]++;if(attacker!==victim&&!friendly(attacker,victim))state.kos[attacker]++;state.event=attacker!==victim&&friendly(attacker,victim)?'FRIENDLY HIT · NO KO':label(victim)+' LOSES A LIFE!';state.eventTimer=.85;audioCue('pilot-hit',target.x,target.y);
 if(state.lives[victim]>0){respawn(victim);if(state.respawns)state.respawns[victim]++;}else{target.vx=target.vy=0;target.powerType=null;target.powerTimer=0;state.bullets=state.bullets.filter(b=>b.owner!==victim);
 const active=state.tanks.map((_,i)=>i).filter(i=>state.lives[i]>0),teams=[...new Set(active.map(i=>teamOf(i)))];
 if(teams.length<=1){state.winnerTeam=teams[0]??teamOf(attacker);state.winner=active[0]??attacker;state.event=state.config.teamMode==='coop'?(state.winnerTeam===0?'HUMANS WIN!':'BOTS WIN!'):state.config.teamMode==='teams'?(`TEAM ${state.winnerTeam===0?'BLUE':'RED'} WINS!`):(label(state.winner)+' WINS!');state.eventTimer=0;}}
 if(state.winner>=0)finalizeRound();
 refreshHUD();return true;}

// Scored CQC is deliberately a separate branch from finite-life Survival.
function finishScoredMatch(){
 if(!isScoredMatch()||!state.scored.finished||state.winner>=0)return;
 state.winner=state.scored.result.winningSide??state.tanks.length; // draw sentinel
 state.winnerTeam=state.scored.mode==='teams'?(state.scored.result.winningSide??-1):-1;
 state.event=state.scored.result.isDraw?soloModeLabel(state.config)+' · DRAW':state.scored.result.reason==='time_limit'?'TIME LIMIT':'KO TARGET REACHED';
 state.eventTimer=0;
 if(state.lanSeries)state.lanSeries=window.SectorLanSeries.awardRound(state.lanSeries,
  {matchId:state.matchId,winningSide:state.scored.result.winningSide});
 finalizeRound();
 refreshHUD();
}
function creditScoredPilotKO(attacker,victim){
 const t=state.tanks[victim];if(!t.onFoot)return false;const api=window.SectorScored;
 if(isCtfMatch())applyCtf(window.SectorFlags.drop(state.ctf,victim,t.x,t.y));
 const teamKill=attacker!==victim&&friendly(attacker,victim)&&friendlyFireEnabled();
 // The scored kernel already supports attacker:null: it records a genuine
 // death but awards no score. Keep that invariant for accidental team kills.
 let next=api.recordPilotKO(state.scored,{matchId:state.matchId,incidentId:state.config.matchModeId+':'+state.matchId+':'+(++state.scoreSerial),attacker:teamKill?null:attacker,victim,kind:'pilot_ko'});
 if(next===state.scored)return false;
 // The scored kernel still tracks true pilot deaths but cannot decide CTF.
 if(isCtfMatch()&&next.finished)next=Object.freeze({...next,finished:false,result:null});
 rememberSpawnDeath(t);
 state.scored=next;state.kos=[...next.operatorKOs];state.deaths=[...next.deaths];
 state.lives[victim]=0;t.respawnWait=1.6;t.shield=0;t.vx=0;t.vy=0;t.powerType=null;t.powerTimer=0;
 state.bullets=state.bullets.filter(b=>b.owner!==victim);
 emitFx('hit',t.x,t.y,combatColor(victim),attacker,victim);
 if(victim===0){screenKick=comfort.shake?3.2:0;damagePulse=.58;}
 audioCue('pilot-hit',t.x,t.y);const teamScore=next.mode==='teams'?next.operatorKOs.reduce((sum,k,i)=>sum+(next.teamIds[i]===next.teamIds[attacker]?k:0),0):null;
  state.event=teamKill?'FRIENDLY FIRE · NO KO':attacker===victim?'SELF RICOCHET · NO KO':next.mode==='teams'?(next.teamIds[attacker]===0?'BLUE':'RED')+' TEAM KO · '+teamScore+'/'+next.scoreTarget:label(attacker)+' KO · '+state.kos[attacker]+'/'+next.scoreTarget;state.eventTimer=.9;
 finishScoredMatch();refreshHUD();return true;
}
// Shared scored delayed spawn: pilots recover on foot; surviving empty vehicles
// stay in the procedural sector for later boarding. Keep legacy test alias.
function tryCqcRespawn(victim){
 if(!isScoredMatch()||state.winner>=0)return false;
 const alive=state.tanks.map((t,i)=>({t,i})).filter(o=>o.i!==victim&&state.lives[o.i]>0);
 const candidates=[];
 if(mazeGrid)for(let r=0;r<mazeGrid.rows;r++)for(let c=0;c<mazeGrid.cols;c++)
  candidates.push({x:(c+.5)*mazeGrid.cell,y:(r+.5)*mazeGrid.cell});
 const options={blocked:(x,y)=>blocked(x,y,12),
  enemies:alive.filter(o=>!friendly(victim,o.i)).map(o=>o.t),
  actors:alive.map(o=>o.t),bullets:state.bullets,
  lineOfSight:hasLineOfSight,recentDeaths:spawnDeathHistory()};
 let site=null;
 if(state.forwardBays&&mazeGrid){
  const home=state.forwardBays.bays[teamOf(victim)];
  const distance=window.SectorForwardBays.routeDistances(mazeGrid.open,home.cellIndex);
  const at=p=>Math.floor(p.y/mazeGrid.cell)*mazeGrid.cols+Math.floor(p.x/mazeGrid.cell);
  // Expand only outward through safe cells near YOUR team's base.
  // An occupied or contested bay defers respawn rather than bypassing collision.
  for(const depth of [2,4,7]){
   site=window.SectorScored.chooseSafeScoreSpawn(candidates.filter(p=>distance[at(p)]>=0&&distance[at(p)]<=depth),options);
   if(site)break;
  }
 }else site=window.SectorScored.chooseSafeScoreSpawn(candidates,options);
 if(!site)return false; // retry next simulation tick, NEVER unsafe spawn
 const t=state.tanks[victim];
 Object.assign(t,{x:site.x,y:site.y,a:0,vx:0,vy:0,shield:1.65,respawnWait:0,powerType:null,powerTimer:0,flash:0,recoil:0,trackLeft:0,trackRight:0,onFoot:true,vehicleId:null});
 state.lives[victim]=1;
 state.scored=window.SectorScored.recordScoredRespawn(state.scored,{playerIndex:victim});
 state.respawns=[...state.scored.respawns];return true;
}
// Reassurance only: the minimap already shows contacts, and the reminder
// cannot reveal enemies, change AI, or fire in multiplayer.
function updateQuietMatchPrompt(dt){
 if(mode==='solo'&&!radarReminderShown&&state.config.botCount>0&&state.lives[0]>0&&menu.classList.contains('hidden')){
  quietContactSeconds+=Math.max(0,dt);
  if(quietContactSeconds>=28){radarReminderShown=true;notice('CONTACT SEARCH · CHECK THE RADAR',2500);}
 }
}
function step(dt){if(paused||state.winner>=0)return;
 if(releaseShot){releaseShot.ttl-=dt;
  if(!releaseMode()||releaseShot.matchId!==state.matchId||releaseShot.ttl<=0)releaseShot=null;
 }
 if(mode==='host'){
  if(!connected)neutralizeGuestInput();
  else{
   guestInputAge+=dt;
   if(guestInputAge>LAN_GUEST_INPUT_TIMEOUT)neutralizeGuestInput();
  }
 }
 if(Number.isFinite(dt)&&dt>0)state.elapsedSeconds=(state.elapsedSeconds||0)+dt;
 if(isScoredMatch()){
  if(!isCtfMatch())state.scored=window.SectorScored.advanceScoreClock(state.scored,dt);
  if(state.scored.finished){finishScoredMatch();return;}
  for(let i=0;i<state.tanks.length;i++)if(state.lives[i]===0){
   state.tanks[i].respawnWait=Math.max(0,(state.tanks[i].respawnWait||0)-dt);
   if(state.tanks[i].respawnWait<=0)tryCqcRespawn(i);
  }
 }
 updateQuietMatchPrompt(dt);
 if(isPilotMatch()&&!isCqcMatch())for(const vehicle of state.vehicles){
   if(vehicle.occupant>=0){const t=state.tanks[vehicle.occupant];vehicle.x=t.x;vehicle.y=t.y;vehicle.a=t.a;}
   else if(vehicle.armor<=0){vehicle.respawn-=dt;if(vehicle.respawn<=0){const others=state.vehicles.filter(v=>v.id!==vehicle.id&&v.armor>0);
     const actors=state.tanks.filter((t,i)=>state.lives[i]>0);
     const spot=replacementVehicleSite(vehicle,others,actors);
     if(spot){vehicle.x=spot[0];vehicle.y=spot[1];vehicle.armor=vehicleDef(vehicle).armor;vehicle.respawn=0;}
     else vehicle.respawn=2;}}
 }
 for(const fx of state.fxEvents)fx.ttl=Math.max(0,(fx.ttl||0)-dt);state.fxEvents=state.fxEvents.filter(fx=>fx.ttl>0);
 state.eventTimer=Math.max(0,state.eventTimer-dt);state.pickupTimer-=dt;
 if(state.vehicleBeacon){state.vehicleBeacon.ttl-=dt;if(state.vehicleBeacon.ttl<=0)state.vehicleBeacon=null;}
 state.vehicleDropTimer=(state.vehicleDropTimer??28)-dt;
 if(!isCqcMatch()&&state.vehicleDropTimer<=0){deployVehicle();state.vehicleDropTimer=30+mazeRandom(deploymentSeed(state.mazeSeed,state.dropIndex+9))()*12;}
 if(!isCqcMatch()&&state.pickupTimer<=0){if(state.pickups.length)state.pickups=[];spawnPickup();state.pickupTimer=state.pickups.length?13:3;}
 const inputs=state.tanks.map((t,i)=>i===0?makeControl(true):i===1&&mode==='duel'?makeControl(false):
 i===1&&mode==='host'&&state.config?.lanHostSolo!==true?{...guestInput}:botInput(i,dt));
 if(mode==='host'&&state.config?.lanHostSolo!==true&&remoteReleaseShot&&state.matchId===remoteReleaseShot.matchId){
  inputs[1].aimX=remoteReleaseShot.x;inputs[1].aimY=remoteReleaseShot.y;
 }
 if(remoteReleaseShot&&(!connected||mode!=='host'||state.config?.lanHostSolo===true||remoteReleaseShot.matchId!==state.matchId||
  state.lives[1]<=0||paused||(remoteReleaseShot.ttl-=dt)<=0))remoteReleaseShot=null;
 for(let i=0;i<state.tanks.length;i++){const t=state.tanks[i];if(state.lives[i]<=0)continue;
 t.powerTimer=Math.max(0,(t.powerTimer||0)-dt);if(t.powerTimer<=0)t.powerType=null;t.flash=Math.max(0,(t.flash||0)-dt);t.recoil=Math.max(0,(t.recoil||0)-dt*6);t.ejectAnim=Math.max(0,(t.ejectAnim||0)-dt);
 t.shield=Math.max(0,t.shield-dt);tankMove(t,inputs[i],dt,i);
 for(const p of state.pickups){if(Math.hypot(t.x-p.x,t.y-p.y)<(t.onFoot?23:35)&&collectPickup(t,i,p))break}
 fireCooldown[i]=Math.max(0,(fireCooldown[i]||0)-dt);
 // Host-authoritative fire from one physical release, after facing alignment.
 const queued=i===0&&mode!=='guest'?releaseShot:i===1&&mode==='host'&&state.config?.lanHostSolo!==true?remoteReleaseShot:null;
 let releaseReady=false;
 if(queued&&queued.matchId===state.matchId&&state.lives[i]>0){
  const angle=Math.atan2(queued.y,queued.x),
    diff=Math.atan2(Math.sin(angle-t.a),Math.cos(angle-t.a));
  releaseReady=Math.abs(diff)<.095&&fireCooldown[i]<=0;
 }
 // Host-only AI safety checks the entire *current* physical trajectory.
 // It cannot predict where a human teammate will run after shell launch.
 const botShotClear=!inputs[i]?.bot||!friendlyFireEnabled()||
  !(inputs[i]?.fire&&fireCooldown[i]<=0)||botFriendlyLaneClear(i);
 if((inputs[i]?.fire||releaseReady)&&fireCooldown[i]<=0&&botShotClear&&shoot(i)){
  fireCooldown[i]=fireInterval(t);
  if(inputs[i]?.bot){
   const brain=botBrains.get(i);
   if(brain){
    const skill=state.config?.botSkill==='casual'?'casual':state.config?.botSkill==='spicy'?'spicy':'normal';
    brain.fireRecover=skill==='casual'?.58:skill==='spicy'?.35:.43;
    brain.lastShotTarget=brain.fireTarget;
    brain.fireTrack=0;brain.fireTarget=-1;brain.fireShots=(brain.fireShots||0)+1;
   }
  }
  if(releaseReady){if(i===0)releaseShot=null;else remoteReleaseShot=null;}
 }
}
 for(const b of state.bullets){b.age+=dt;b.life-=dt;
 const steps=Math.max(1,Math.ceil(Math.max(Math.abs(b.vx),Math.abs(b.vy))*dt/5)),subDt=dt/steps;
 for(let j=0;j<steps&&b.life>0&&state.winner<0;j++){
  advanceProjectileMicrostep(b,subDt,liveProjectileBounce);
  // Empty parked vehicles remain non-cover. Actual projectile hit rules are
  // authoritative; the trace may only inspect a static snapshot of them.
  if(b.life<=0)break;
  for(let i=0;i<state.tanks.length;i++){const t=state.tanks[i];
   if(state.lives[i]>0&&projectileCanHit(b.owner,i,b)&&
    t.shield<=0&&(t.x-b.x)**2+(t.y-b.y)**2<projectileHitRadius(t,b)**2){
    b.life=0;registerHit(b.owner,i);break;
   }
  }
 }
}
 state.bullets=state.bullets.filter(b=>b.life>0);
 if(isCtfMatch()&&state.winner<0){
  applyCtf(window.SectorFlags.tick(state.ctf,ctfActors(),dt));
  finishCtf();
 }
}
// Offline synthesized FIELDGRID audio. No downloaded samples or backing music.
// One shared AudioContext, short tails and a ricochet throttle protect phone CPU.
const AUDIO_CUES={
 'tank-shot':{wave:'sawtooth',start:137,end:67,duration:.13,gain:.035},
 'mech-shot':{wave:'sawtooth',start:94,end:43,duration:.19,gain:.038},
 'pilot-shot':{wave:'square',start:510,end:190,duration:.075,gain:.019},
 'ricochet':{wave:'triangle',start:820,end:490,duration:.052,gain:.012,minGap:75},
 'bumper':{wave:'triangle',start:1050,end:650,duration:.086,gain:.018,minGap:95},
 'armor-hit':{wave:'sawtooth',start:215,end:76,duration:.19,gain:.039},
 'pilot-hit':{wave:'triangle',start:180,end:49,duration:.25,gain:.035},
 'eject':{wave:'sawtooth',start:380,end:95,duration:.32,gain:.037},
 'barrier':{wave:'triangle',start:640,end:1070,duration:.14,gain:.020},
 'pickup':{wave:'sine',start:420,end:920,duration:.15,gain:.020},
 'victory':{wave:'triangle',start:390,end:550,duration:.18,gain:.021},
 'defeat':{wave:'triangle',start:240,end:85,duration:.25,gain:.022},
 // Deliberately quiet, short UI tones; existing SOUND FX preference governs them.
 'ui-select':{wave:'sine',start:540,end:660,duration:.055,gain:.008,minGap:55},
 'ui-back':{wave:'sine',start:480,end:360,duration:.065,gain:.007,minGap:55},
 'deploy':{wave:'triangle',start:330,end:495,duration:.14,gain:.015,minGap:150},
 'board':{wave:'triangle',start:210,end:470,duration:.12,gain:.026,minGap:160},
 'exit':{wave:'triangle',start:420,end:180,duration:.11,gain:.024,minGap:160}
};
// v0.9.21 original offline procedural music: same Web Audio context as SFX.
// This is a tiny, consciously composed four-bar tonal pattern, not a copy
// or a streaming track. Audio starts only after a real player gesture.
let musicGesture=false,musicNext=0,musicStep=0,musicScene='';
function armMusic(){
 musicGesture=true;
 // Unlock procedural effects independently of the recorded soundtrack.
 if(comfort.sound||(comfort.music&&!window.SRMusic)){
  try{
   const AC=window.AudioContext||window.webkitAudioContext;
   if(AC){
    if(!window.rrAudio)window.rrAudio=new AC();
    if(window.rrAudio.state==='suspended'||window.rrAudio.state==='interrupted')window.rrAudio.resume()?.catch?.(()=>{});
   }
  }catch(_){}
 }
 if(window.SRMusic){syncRecordedMusic();if(recordedMusicReady())window.SRMusic.unlock();}
}
document.addEventListener('pointerdown',armMusic,{passive:true});
// Recorded music remains dormant with an empty manifest; the legacy music
// and procedural SFX are unchanged. Native readiness is fail-closed.
let recordedMusicNext=0;
function recordedMusicReady(){
 if(document.hidden)return false;
 if(!window.AndroidBridge)return true;
 try{return window.AndroidBridge.musicReady()===true;}catch(_){return false;}
}
function syncRecordedMusic(){
 const bridge=window.SRMusic;if(!bridge)return;
 const showing=!menu.classList.contains('hidden');
 const kind=showing&&panel.querySelector('.hangar-screen')?'hangar':
  showing&&panel.querySelector('.mission-setup-screen,.custom-screen,.mode-screen')?'setup':
  showing&&panel.querySelector('.lan-entry,.lan-lobby,.lan-utility')?'lobby':'home';
 bridge.sync({mode,panel:kind,lobby:!!lanLobby?.active,
  recovery:showing&&!!panel.querySelector('.lan-recovery'),connected,
  spectating:lanSpectating,finished:mode!=='idle'&&state?.winner>=0,
  paused:mode!=='idle'&&!lanLobby?.active&&(paused||showing),
  enabled:comfort.music,volume:musicVolume/100,foreground:recordedMusicReady()});
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)window.SRMusic?.suspend();});
window.addEventListener?.('pagehide',()=>window.SRMusic?.suspend());
function updateMusic(){
 if(window.SRMusic){
  const now=performance.now();
  if(now>=recordedMusicNext){recordedMusicNext=now+100;syncRecordedMusic();if(window.AndroidBridge&&recordedMusicReady())window.SRMusic.unlock();}
  return;
 }
 if(!musicGesture||!comfort.music||musicVolume===0||document.hidden)return;
 const scene=(mode==='idle' || !menu.classList.contains('hidden'))?'menu':(!paused&&state?.winner<0?'combat':null);
 if(!scene)return;
 const ac=window.rrAudio;
 if(!ac||ac.state!=='running')return;
 if(musicScene!==scene){musicScene=scene;musicStep=0;musicNext=ac.currentTime+.035;}
 const beat=60/(scene==='menu'?96:116)/2; // steady quiet eighth notes
 const notes=[130.81,155.56,196.0,233.08,174.61,196.0,155.56,116.54];
 // Schedule only a short horizon; browser lifecycle/pause must stop cleanly.
 if(musicNext<ac.currentTime-.2)musicNext=ac.currentTime+.03;
 let scheduled=0;
 while(musicNext<ac.currentTime+.10&&scheduled++<2){
  const k=musicStep%16,at=musicNext;
  const pitch=notes[(Math.floor(k/2)+Math.floor(musicStep/16))%notes.length];
  if(k%2===0){
   const o=ac.createOscillator(),g=ac.createGain();
   o.type='triangle';o.frequency.setValueAtTime(pitch/2,at);
   g.gain.setValueAtTime(.0001,at);
   g.gain.linearRampToValueAtTime(Math.max(.0001,(scene==='menu'?.005:.004)*musicVolume/100),at+.025);
   g.gain.exponentialRampToValueAtTime(.0001,at+beat*.88);
   o.connect(g).connect(ac.destination);o.start(at);o.stop(at+beat*.90);
  }
  if((scene==='combat'&&k%4===2)||(scene==='menu'&&k===6)){
   const o=ac.createOscillator(),g=ac.createGain();
   o.type='sine';o.frequency.setValueAtTime(pitch*2,at);
   g.gain.setValueAtTime(.0001,at);
   g.gain.linearRampToValueAtTime(Math.max(.0001,.0025*musicVolume/100),at+.012);
   g.gain.exponentialRampToValueAtTime(.0001,at+beat*.3);
   o.connect(g).connect(ac.destination);o.start(at);o.stop(at+beat*.32);
  }
  musicNext+=beat;musicStep++;
 }
}

const lastAudioCue=new Map();
let lastSfxPreview=-Infinity;
function previewSfx(){
 if(document.hidden||!comfort.sound||sfxVolume===0)return false;
 const now=performance.now();if(now-lastSfxPreview<350)return false;
 if(!audioCue('tank-shot'))return false;
 lastSfxPreview=now;return true;
}
// Distances are world units, independent of camera zoom or display size.
const SFX_RANGE_TILES=Object.freeze({'tank-shot':9,'mech-shot':8,'pilot-shot':5,'armor-hit':5,'pilot-hit':4,'eject':5,'ricochet':3.5,'bumper':3,'barrier':4,'pickup':2.5});
function sfxDistanceGain(kind,distance){
 const range=SFX_RANGE_TILES[kind];
 if(!range)return 1;
 if(!Number.isFinite(distance)||distance<0)return 0;
 // Full volume within half a tile, then quadratic fade to true silence.
 return Math.pow(Math.max(0,Math.min(1,(range*132-distance)/((range-.5)*132))),2);
}
function audioCue(kind,x=null,y=null){
 if(!comfort.sound)return false;
 if(sfxVolume===0)return false;
 const cue=AUDIO_CUES[kind];if(!cue)return false;
 const me=state?.tanks?.[mode==='guest'?1:0];
 const distance=Number.isFinite(x)&&Number.isFinite(y)&&me?Math.hypot(x-me.x,y-me.y):0;
 const falloff=sfxDistanceGain(kind,distance);
 if(falloff<=0)return false;
 const now=performance.now();
 if(now-(lastAudioCue.get(kind)??-1e9)<(cue.minGap||0))return false;
 if(typeof window.AndroidBridge?.playEffect==='function'){
  if(!recordedMusicReady())return false;
  try{window.AndroidBridge.playEffect(kind,falloff*sfxVolume/100);lastAudioCue.set(kind,now);return true;}catch(_){return false;}
 }
 try{
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
  if(!window.rrAudio)window.rrAudio=new AC();
  const ac=window.rrAudio;if(ac.state==='suspended'||ac.state==='interrupted')ac.resume()?.catch?.(()=>{});
  const t=ac.currentTime;
  function tone(start,end,delay=0,vol=1,duration=cue.duration){
   const oscillator=ac.createOscillator(),gain=ac.createGain();
   oscillator.type=cue.wave;
   oscillator.frequency.setValueAtTime(Math.max(30,start),t+delay);
   oscillator.frequency.exponentialRampToValueAtTime(Math.max(30,end),t+delay+duration);
   const level=Math.max(.0002,cue.gain*3.125*falloff*vol*sfxVolume/100);
   gain.gain.setValueAtTime(.0001,t+delay);
   gain.gain.linearRampToValueAtTime(level,t+delay+.009);
   gain.gain.exponentialRampToValueAtTime(.0001,t+delay+duration);
   oscillator.connect(gain).connect(ac.destination);
   oscillator.start(t+delay);oscillator.stop(t+delay+duration+.008);
  }
  tone(cue.start,cue.end);
  if(kind==='victory'){tone(490,680,.14,.67,.17);tone(620,940,.27,.55,.20)}
  if(kind==='defeat')tone(170,60,.13,.65,.21);
  lastAudioCue.set(kind,now);
  return true;
 }catch(_){return false;}
}
// In-match audio controls share existing persisted preferences.
function pauseAudioControls(){
 return '<div class="pause-audio" role="group" aria-label="In-match audio controls"><span class="pause-audio-label">AUDIO</span>'+
  '<button type="button" data-action="toggle-sound" aria-pressed="'+comfort.sound+'">SFX · '+(comfort.sound?'ON':'OFF')+'</button>'+
  '<button type="button" data-action="toggle-music" aria-pressed="'+comfort.music+'">MUSIC · '+(comfort.music?'ON':'OFF')+'</button></div>';
}
function togglePauseAudio(setting,button){
 if(setting!=='sound'&&setting!=='music')return false;
 comfort[setting]=!comfort[setting];
 savePrefs();
 if(button){button.textContent=(setting==='sound'?'SFX':'MUSIC')+' · '+(comfort[setting]?'ON':'OFF');button.setAttribute?.('aria-pressed',String(comfort[setting]));}
 if(setting==='music'){musicScene='';if(comfort.music)armMusic();}
 else if(comfort.sound)audioCue('ui-select');
 return comfort[setting];
}
function updateVisuals(dt){visualClock+=dt;if(coachRemaining>0){coachRemaining=Math.max(0,coachRemaining-dt);if(coachRemaining===0)document.getElementById('field-coach')?.classList.add('hidden');}screenKick=Math.max(0,screenKick-dt*22);damagePulse=Math.max(0,damagePulse-dt*1.65);for(const p of particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.max(0,1-dt*3);p.vy*=Math.max(0,1-dt*3)}particles=particles.filter(p=>p.life>0)}


 // LAB E. Gameplay-only materials, separate from pilot dossier portraits or shop.
 // A skin ID changes three flat paint planes, never gameplay or team ownership.
 // Null armor/trim means: preserve existing per-player painted vehicle color.
// Four free OFFLINE starter materials. No commerce or network entitlement.
const HANGAR_KEY='rr-hangar-paint-v1';
const OPERATOR_EMBLEMS=Object.freeze({
 'mark.field':{label:'FIELD',glyph:'◇'},
 'mark.vector':{label:'VECTOR',glyph:'△',metric:'matches',target:3},
 'mark.ace':{label:'ACE',glyph:'✦',metric:'kos',target:10},
 'mark.command':{label:'COMMAND',glyph:'◆',metric:'wins',target:12}
});
let equippedEmblem='mark.field';
function emblemProgress(id,info=currentDossier()){
 const def=Object.prototype.hasOwnProperty.call(OPERATOR_EMBLEMS,id)?OPERATOR_EMBLEMS[id]:null;
 if(!def)return {eligible:false,current:0,target:0,metric:'unknown'};
 if(!def.metric)return {eligible:true,current:0,target:0,metric:'free'};
 const current=Number.isSafeInteger(info?.[def.metric])&&info[def.metric]>=0?info[def.metric]:0;
 return {eligible:current>=def.target,current,target:def.target,metric:def.metric};
}
const HANGAR_PAINTS=Object.freeze({
 'fieldgrid.standard':{label:'STANDARD'},
 'fieldgrid.moss':{label:'MOSS'},
 'fieldgrid.dune':{label:'DUNE'},
 'fieldgrid.oxide':{label:'OXIDE'},
 'fieldgrid.vanguard':{label:'VANGUARD',metric:'matches',target:5},
 'fieldgrid.veteran':{label:'VETERAN',metric:'wins',target:12}
});
let equippedPaint='fieldgrid.standard';
function paintProgress(id,info=currentDossier()){
 const def=Object.prototype.hasOwnProperty.call(HANGAR_PAINTS,id)?HANGAR_PAINTS[id]:null;
 if(!def)return {eligible:false,current:0,target:0,metric:'unknown'};
 if(!def.metric)return {eligible:true,current:0,target:0,metric:'free'};
 const current=Number.isSafeInteger(info?.[def.metric])&&info[def.metric]>=0?info[def.metric]:0;
 return {eligible:current>=def.target,current,target:def.target,metric:def.metric};
}
// Reward notices only reflect thresholds crossed by one successfully saved Solo match.
function unlocksFromResult(before,after){
 if(!before||!after)return [];
 const unlocked=[];
 for(const [id,def] of Object.entries(HANGAR_PAINTS))
  if(def.metric&&!paintProgress(id,before).eligible&&paintProgress(id,after).eligible)unlocked.push(def.label+' PAINT');
 for(const [id,def] of Object.entries(OPERATOR_EMBLEMS))
  if(def.metric&&!emblemProgress(id,before).eligible&&emblemProgress(id,after).eligible)unlocked.push(def.glyph+' '+def.label+' INSIGNIA');
 return unlocked;
}
function normalizePaint(id){return paintProgress(id).eligible?id:'fieldgrid.standard';}
function normalizeEmblem(id){return emblemProgress(id).eligible?id:'mark.field';}
// Keep v1 backward compatible: legacy paint-only files remain valid and
// retain their exact old JSON shape until an operator chooses an emblem.
function hangarRecord(paint,emblem){
 const data={version:1,equipped:paint};
 if(emblem!=='mark.field')data.emblem=emblem;
 return JSON.stringify(data);
}
function saveHangar(paint,emblem){
 const data=hangarRecord(paint,emblem);
 try{window.localStorage?.setItem(HANGAR_KEY,data);
  if(window.localStorage?.getItem(HANGAR_KEY)!==data)return false;
 }catch(_){return false;}
 equippedPaint=paint;equippedEmblem=emblem;return true;
}
function loadPaint(){
 equippedPaint='fieldgrid.standard';equippedEmblem='mark.field';
 try{const raw=JSON.parse(window.localStorage?.getItem(HANGAR_KEY)||'null');
  if(raw?.version===1){equippedPaint=normalizePaint(raw.equipped);equippedEmblem=normalizeEmblem(raw.emblem||'mark.field');}
 }catch(_){}
 return equippedPaint;
}
function equipPaint(id){
 if(!paintProgress(id).eligible)return false;
 return saveHangar(id,equippedEmblem);
}
function equipEmblem(id){
 if(!emblemProgress(id).eligible)return false;
 return saveHangar(equippedPaint,id);
}
const FIELDGRID_UNIT_SKINS=Object.freeze({
 'fieldgrid.standard':{
  pilot:{armor:'#607a85',shadow:'#294650',light:'#9fb7bc',trim:'#78949b'},
  tank:{armor:null,shadow:'#193845',light:'#bfe3e6',trim:null},
  mech:{armor:null,shadow:'#243d55',light:'#e5e5ff',trim:null}},
 'fieldgrid.moss':{
  pilot:{armor:'#71866f',shadow:'#354b3f',light:'#b5c6a0',trim:'#98ad7c'},
  tank:{armor:'#759376',shadow:'#354e42',light:'#c6d9ad',trim:'#93b58f'},
  mech:{armor:'#779480',shadow:'#3a5145',light:'#c2d3ae',trim:'#93ae96'}},
 'fieldgrid.dune':{
  pilot:{armor:'#b49c74',shadow:'#5e5142',light:'#ead8aa',trim:'#d2b788'},
  tank:{armor:'#c0a675',shadow:'#5c4f40',light:'#f0dfb0',trim:'#d5be89'},
  mech:{armor:'#b6a27f',shadow:'#615548',light:'#f0e0bd',trim:'#d3c398'}},
 'fieldgrid.oxide':{
  pilot:{armor:'#9e6858',shadow:'#512f31',light:'#d9a18c',trim:'#bf795f'},
  tank:{armor:'#a66d5b',shadow:'#573637',light:'#e5b5a2',trim:'#c4836f'},
  mech:{armor:'#a46c64',shadow:'#573940',light:'#dfaaa1',trim:'#be8479'}},
 'fieldgrid.vanguard':{
  pilot:{armor:'#648f9d',shadow:'#253f4d',light:'#a5cbd1',trim:'#80b5bd'},
  tank:{armor:'#5d8899',shadow:'#254454',light:'#afd5db',trim:'#78aebe'},
  mech:{armor:'#688c9d',shadow:'#2b4359',light:'#b9d4e1',trim:'#80acbb'}},
 'fieldgrid.veteran':{
  pilot:{armor:'#9e9070',shadow:'#514a3b',light:'#dbcaa0',trim:'#d1b873'},
  tank:{armor:'#9a8b67',shadow:'#4b4639',light:'#e0d5ac',trim:'#c0a468'},
  mech:{armor:'#a09470',shadow:'#534a3d',light:'#dfd1a6',trim:'#c4af77'}}
});
function resolveUnitMaterials(unit,teamPaint,skinId='fieldgrid.standard'){
 const preset=FIELDGRID_UNIT_SKINS[skinId]||FIELDGRID_UNIT_SKINS['fieldgrid.standard'];
 const role=preset[unit]||preset.pilot;
 return {armor:role.armor||teamPaint,shadow:role.shadow,light:role.light,
         trim:role.trim||teamPaint,team:teamPaint};
}

function drawTopTank(c,paint,parked=false,trackLeft=0,trackRight=0,recoil=0,suspension=0,skinId='fieldgrid.standard'){
 const skin=resolveUnitMaterials('tank',paint,skinId);
 // Art contract v0.9.6: vehicle local +X is FORWARD (toward the barrel).
 // Tracks run parallel to +X at BOTH sides of the hull. Mirror them from
 // one geometry definition, never draw the right tread with separate offsets.
 c.save();c.translate(-2.2*recoil,Math.sin((trackLeft+trackRight)*.35)*suspension*.35);c.lineJoin='miter';c.lineWidth=2;c.strokeStyle='#071820';
 for(const side of [-1,1]){
   c.save();c.scale(1,side);
   // Road track and six identically-spaced treads: all seams are perpendicular to travel.
   c.fillStyle='#091b25';c.fillRect(-27,15,54,12);
   c.strokeStyle='#06131c';c.strokeRect(-27,15,54,12);
   c.fillStyle='#36505d';c.fillRect(-24,17,48,8);
   c.fillStyle='#7b929b';
   const phase=side<0?trackLeft:trackRight;
   const offset=((phase%8)+8)%8;
   for(let n=0;n<6;n++){const x=-24+((3+n*8+offset)%48);c.fillRect(x,16,2,10);}
   // Dark end caps mask the cycling belt seams at either end.
   c.fillStyle='#091b25';c.fillRect(-27,15,3,12);c.fillRect(24,15,3,12);
   c.fillStyle='#142b38';c.fillRect(-20,25,40,2);
   c.restore();
 }
 // Center chassis is bilaterally symmetric; armor plate has a visible forward nose.
 c.fillStyle='#0a1d27';c.fillRect(-23,-16,46,32);
 c.fillStyle=skin.armor;c.fillRect(-22,-15,43,30);c.strokeStyle='#071a22';c.strokeRect(-22,-15,43,30);
 c.fillStyle=skin.shadow;c.fillRect(-17,-11,34,22);
 c.fillStyle='#3d6673';c.fillRect(-17,-11,7,22);
 c.fillStyle=skin.armor;c.fillRect(-12,-10,24,20);c.strokeRect(-12,-10,24,20);
 c.fillStyle=skin.light;c.fillRect(-7,-5,8,10);
 // FIELDGRID armor finish: recessed engine grille, mirrored armor seams,
 // and a compact command hatch. All details stay inside the existing hull.
 c.fillStyle='#0b202b';c.fillRect(-20,-8,5,16);
 c.fillStyle='#64808a';for(let n=0;n<4;n++)c.fillRect(-19,-7+n*4,3,1);
 for(const side of [-1,1]){
  c.save();c.scale(1,side);
  c.fillStyle=skin.light;c.fillRect(-12,12,24,1);
  c.fillStyle=skin.shadow;c.fillRect(13,8,6,5);
  c.fillStyle=skin.team;c.fillRect(15,10,3,2);
  c.restore();
 }
 c.fillStyle='#102631';c.fillRect(-5,-4,5,8);
 c.fillStyle=skin.light;c.fillRect(-4,-3,3,1);
 // A single centerline weapon (not an extra sideways track or misaligned gun).
 c.fillStyle='#081924';c.fillRect(10,-6,25,12);c.strokeRect(10,-6,25,12);
 c.fillStyle='#477e8b';c.fillRect(13,-3,22,6);
 c.fillStyle=skin.armor;c.fillRect(33,-5,6,10);
 c.fillStyle='#233c48';c.fillRect(23,-3,3,6);
 c.fillStyle='#77949e';c.fillRect(14,-3,8,1);
 c.fillStyle='#eaf9f5';c.fillRect(38,-3,3,6);
 if(parked){c.strokeStyle='#83bba9';c.lineWidth=1.7;c.strokeRect(-29,-30,58,60)}
 c.restore();
}
function drawTopMech(c,paint,parked=false,stride=0,recoil=0,bob=0,skinId='fieldgrid.standard'){
 const skin=resolveUnitMaterials('mech',paint,skinId);
 // True top-down walker: two separate articulated legs, shoulders and central cockpit.
 // Readable at phone scale; the dark gaps distinguish the mech from tracked tanks.
 // Weight is subtle and only affects this unit's own art, not physics.
 c.save();c.translate(-1.3*recoil,bob);c.lineWidth=2;c.strokeStyle='#071723';
 for(const side of [-1,1]){
   c.save();c.scale(1,side);
   // Alternating walking gait; mirrored limbs retain their geometry at rest.
   c.translate(side*stride,0);
   c.fillStyle='#111f2c';c.fillRect(-25,12,17,12);c.fillRect(-22,19,15,17);
   c.fillStyle=skin.armor;c.fillRect(-23,15,12,9);c.strokeRect(-23,15,12,9);
   c.fillStyle='#6c84a0';c.fillRect(-20,28,16,7);c.strokeRect(-20,28,16,7);
   // Joint cover and boot traction follow the existing articulated gait.
   c.fillStyle='#26394a';c.fillRect(-19,25,10,4);
   c.fillStyle='#a0b3bc';c.fillRect(-18,29,11,1);
   c.fillStyle='#34495b';c.fillRect(-16,32,2,3);c.fillRect(-10,32,2,3);
   // Forward shoulder/arm, separated visibly from the torso.
   c.fillStyle=skin.armor;c.fillRect(2,17,17,12);c.strokeRect(2,17,17,12);
   c.fillStyle='#192a3e';c.fillRect(13,19,12,7);c.strokeRect(13,19,12,7);
   c.fillStyle=skin.light;c.fillRect(4,18,11,2);
   c.fillStyle=skin.team;c.fillRect(5,25,5,2);
   c.fillStyle='#718899';c.fillRect(17,20,5,1);
   c.restore();
 }
 c.fillStyle='#17283a';c.fillRect(-14,-17,32,34);
 c.fillStyle=skin.armor;c.fillRect(-13,-15,27,30);c.strokeRect(-13,-15,27,30);
 c.fillStyle=skin.shadow;c.fillRect(-8,-10,16,20);
 c.fillStyle=skin.light;c.fillRect(-3,-8,9,16);
 // Cockpit glass and rear cooling vents are distinct from tank armor.
 c.fillStyle='#102b39';c.fillRect(-1,-6,6,12);
 c.fillStyle='#86b3bd';c.fillRect(3,-5,1,10);
 c.fillStyle='#263a4b';c.fillRect(-12,-8,4,16);
 c.fillStyle='#6b8495';for(let n=0;n<4;n++)c.fillRect(-11,-7+n*4,2,1);
 c.fillStyle='#162639';c.fillRect(12,-6,20,12);c.strokeRect(12,-6,20,12);
 c.fillStyle=skin.armor;c.fillRect(27,-5,8,10);c.fillStyle='#e6f8ff';c.fillRect(33,-3,5,6);
 if(parked){c.strokeStyle='#cfb4fd';c.lineWidth=2;c.strokeRect(-29,-38,67,76)}
 c.restore();
}
// Main lobby uses the actual in-game tank renderer. No stock-art background.
// Live showroom uses actual game renderers — no disconnected asset images.
let lobbyDrawClock=0,lobbyPreviewClock=0,lobbyLastUnit=-1;
function drawLobbyPreview(dt){
 const preview=document.getElementById('menu-preview');
 if(!preview?.getContext||menu.classList.contains('hidden'))return;
 const reduced=!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 if(!reduced)lobbyPreviewClock+=Math.max(0,dt);
 lobbyDrawClock+=Math.max(0,dt);
 if(lobbyDrawClock<1/24)return;
 lobbyDrawClock=0;
 const showMech=!reduced&&Math.floor(lobbyPreviewClock/8)%2===1;
 lobbyLastUnit=showMech?1:0;
 // Test and accessibility-neutral state for the actual vehicle showcase.
 // No duplicate corner caption is displayed to players.
 preview.dataset.unit=showMech?'mech':'tank';
 // The main-menu canvas draws the game-authentic vehicle at native CSS dimensions
 // and capped device pixel density. This changes no in-game combat artwork.
 const rect=preview.getBoundingClientRect?.();
 const w=Math.max(1,Math.round(rect?.width||preview.width));
 const h=Math.max(1,Math.round(rect?.height||preview.height));
 const compactPreview=preview.classList?.contains('mode-vehicle-preview')||preview.classList?.contains('mission-live-preview');
 const dpr=Math.min(2,Math.max(1,Number(window.devicePixelRatio)||1));
 if(preview.width!==Math.round(w*dpr))preview.width=Math.round(w*dpr);
 if(preview.height!==Math.round(h*dpr))preview.height=Math.round(h*dpr);
 const c=preview.getContext('2d');
 c.setTransform(dpr,0,0,dpr,0,0);
 c.clearRect(0,0,w,h);
 // Hangar floor: material and depth instead of a bright dashboard grid.
 c.fillStyle='#0c202c';c.fillRect(0,0,w,h);
 const light=c.createRadialGradient(w*.71,h*.48,8,w*.71,h*.48,Math.max(w*.49,h*.78));
 light.addColorStop(0,'rgba(72,137,151,.24)');
 light.addColorStop(.52,'rgba(42,90,104,.11)');
 light.addColorStop(1,'rgba(5,17,26,0)');
 c.fillStyle=light;c.fillRect(0,0,w,h);
 c.lineWidth=1;
 c.strokeStyle='rgba(110,158,170,.11)';
 const cell=Math.max(55,Math.round(Math.min(w*.105,h*.30)));
 for(let x=w*.42;x<w;x+=cell){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();}
 for(let y=cell*.4;y<h;y+=cell){c.beginPath();c.moveTo(w*.42,y);c.lineTo(w,y);c.stroke();}
 // A single raised deck under the unit grounds the top-down art.
 const deckY=h*.76;
 c.fillStyle='#102a38';c.fillRect(w*.47,deckY,w*.50,Math.max(8,h*.035));
 c.fillStyle='#638d97';c.globalAlpha=.27;c.fillRect(w*.47,deckY,w*.50,2);
 c.globalAlpha=1;
 c.fillStyle='rgba(2,10,17,.19)';
 c.beginPath();c.ellipse(w*.715,h*.565,w*.164,h*.12,-.12,0,Math.PI*2);c.fill();
 c.strokeStyle='rgba(117,179,185,.13)';c.lineWidth=Math.max(1,h*.002);
 c.beginPath();c.ellipse(w*.715,h*.51,Math.min(145,w*.22),Math.min(112,h*.38),0,0,Math.PI*2);c.stroke();
 c.strokeStyle='rgba(214,175,113,.14)';
 c.beginPath();c.arc(w*.715,h*.51,Math.min(145,w*.22),.22,1.15);c.stroke();
 // Preserve the actual production tank/mech art, including player paint.
 const phase=reduced?0:lobbyPreviewClock*.6;
 c.save();c.translate(compactPreview?w*.5:w*.71,compactPreview?h*.5:h*.455);
 c.rotate(-.25+(reduced?0:Math.sin(phase)*.11));
 // Header previews are smaller than the full garage: shrink the real sprite
 // instead of cropping the tank/mech behind the Back button.
 const unitScale=compactPreview?Math.max(.58,Math.min(1.25,Math.min(w/135,h/115)*1.45)):
  Math.min(3.25,Math.max(2.05,2.35*Math.min(w/620,h/320)));
 preview.dataset.previewScale=unitScale.toFixed(2);
 c.scale(unitScale,unitScale);
 const amount=reduced?0:lobbyPreviewClock;
 if(showMech)drawTopMech(c,'#d5bb77',false,Math.sin(amount*2.3)*1.7,0,Math.sin(amount*3)*.5,equippedPaint);
 else drawTopTank(c,'#6bcde0',false,amount*10,amount*10,0,.38,equippedPaint);
 c.restore();
}
function drawTopPilot(c,paint,shooting=false,stride=0,recoil=0,bob=0,skinId='fieldgrid.standard',squadPaint=false){
 // v0.9.45 FIELDGRID P-03: compact overhead operator; no exposed legs.
 // +X is forward for the pilot, tank, mech AND the real projectile muzzle.
 // Only shoulders and short arms mirror across Y; two hands hold ONE pistol.
 // No foreshortened face/profile, segmented circles, fake depth or glow rings.
 const skin=resolveUnitMaterials('pilot',paint,skinId);
 const armorPaint=squadPaint&&skinId==='fieldgrid.standard'?paint:skin.armor;
 // Movement rhythm is driven by real velocity in render(), not fake foot steps.
 // Only the unified vest and shoulder plates move. Helmet, hands, pistol,
 // muzzle and projectile origin stay on the exact same forward axis.
 const gait=clamp(stride,-3.5,3.5);
 c.save();c.translate(-recoil*.15,bob*.25);
 c.lineJoin='miter';c.lineWidth=1.6;c.strokeStyle='#071923';
 // Tiny grounded upper-body sway while moving, zero movement at rest.
 // The rear vest sways as ONE solid block; no boots/knees are drawn.
 c.save();c.translate(-Math.abs(gait)*.18,gait*.32);
 c.fillStyle='#071923';c.fillRect(-20,-10,28,20);
 c.fillStyle=armorPaint;c.fillRect(-18,-8,24,16);
 c.fillStyle=skin.shadow;c.fillRect(-16,-7,8,14);
 c.fillStyle=skin.light;c.fillRect(-14,-8,3,15);
 c.fillStyle='#132c38';c.fillRect(-19,-5,4,10);
 c.fillStyle=skin.trim;c.fillRect(-17,-8,2,3);
 // Compact rear equipment pack and vest webbing, no silhouette expansion.
 c.fillStyle='#203943';c.fillRect(-17,-4,5,8);
 c.fillStyle=skin.light;c.fillRect(-16,-3,3,1);
 c.fillStyle='#152c36';c.fillRect(-10,-6,2,12);
 c.restore();
 // Mirrored shoulder plates gently counter-shift along the pilot's forward
 // axis; the actual two-hand gun hold remains fixed and fully aligned.
 // There is deliberately no counterstepping lower-body animation.
 for(const side of [-1,1]){
  c.save();c.scale(1,side);
  // Both shoulders subtly travel in opposing phases. No leg geometry.
  c.save();c.translate(side*gait*.5,0);
  c.fillStyle='#071923';c.fillRect(-9,11,17,11);
  c.fillStyle=armorPaint;c.fillRect(-7,13,14,7);
  c.fillStyle=skin.light;c.fillRect(-6,13,10,2);
  c.fillStyle=skin.team;c.fillRect(-7,19,6,2);
  c.restore();
  // Weapon-gripping forearms do not move with the animated shoulder plates,
  // so drawn muzzle position stays in sync with actual sidearm projectiles.
  // Each arm is one angular armored bent limb — not a second barrel.
  c.fillStyle='#071923';c.beginPath();
  c.moveTo(6,16);c.lineTo(11,15);c.lineTo(20,6);
  c.lineTo(20,3);c.lineTo(16,3);c.lineTo(8,12);c.closePath();c.fill();
  c.fillStyle=armorPaint;c.beginPath();
  c.moveTo(9,14);c.lineTo(12,14);c.lineTo(19,6);
  c.lineTo(19,5);c.lineTo(17,5);c.lineTo(9,12);c.closePath();c.fill();
  c.fillStyle=skin.light;c.fillRect(16,6,3,2);
  // One glove per hand on a shared centerline sidearm.
  c.fillStyle='#071923';c.fillRect(16,2,8,6);
  c.fillStyle='#bdcac8';c.fillRect(18,3,5,3);
  c.restore();
 }
 // Compact chamfered helmet, viewed entirely from above — no face in profile.
 c.fillStyle='#071923';c.beginPath();
 c.moveTo(-11,-7);c.lineTo(-7,-12);c.lineTo(6,-12);
 c.lineTo(12,-7);c.lineTo(12,7);c.lineTo(6,12);
 c.lineTo(-7,12);c.lineTo(-11,7);c.closePath();c.fill();
 c.fillStyle=armorPaint;c.fillRect(-8,-9,17,18);
 c.fillStyle=skin.shadow;c.fillRect(-7,4,15,4);
 c.fillStyle=skin.light;c.fillRect(-6,-9,11,3);
 c.fillStyle=skin.shadow;c.fillRect(-5,-3,2,6);
 c.fillStyle=skin.trim;c.fillRect(-2,-1,5,2);
 // Narrow forward visor band makes facing direction visible at zoomed-out scale.
 c.fillStyle='#112a36';c.fillRect(6,-6,5,12);
 c.fillStyle=skin.trim;c.fillRect(9,-5,2,10);
 c.fillStyle='#d5eeea';c.fillRect(10,-3,1,6);
 // Shared real weapon muzzle remains exactly local-space (28,2).
 c.fillStyle='#071923';c.fillRect(17,0,11,4);
 c.fillStyle='#849fa8';c.fillRect(19,0,7,1);
 c.fillStyle='#3f5963';c.fillRect(18,4,5,2);
 c.fillStyle='#e1f3d8';c.fillRect(PILOT_MUZZLE_X-1,PILOT_MUZZLE_Y-1,2,2);
 if(shooting){c.fillStyle='#ffda91';c.beginPath();
  c.moveTo(PILOT_MUZZLE_X+1,2);c.lineTo(PILOT_MUZZLE_X+5,-2);
  c.lineTo(PILOT_MUZZLE_X+4,2);c.lineTo(PILOT_MUZZLE_X+5,6);
  c.closePath();c.fill();}
 c.restore();
}
// Four fixed WORLD-SPACE corner brackets, not a rotating ring/turret silhouette.
// Team color replaces player color for team matches; never stack both locators.
function drawPilotLocator(c,x,y,color){
 c.save();c.strokeStyle=color;c.globalAlpha=.54;c.lineWidth=1.4;
 c.beginPath();
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const bx=x+sx*26,by=y+sy*25;
  c.moveTo(bx-sx*6,by);c.lineTo(bx,by);c.lineTo(bx,by-sy*6);
 }
 c.stroke();c.restore();
}
// v0.9.22-dev5: final small vehicle-only pullback after owner phone feedback.
// Keep pilot at approved scale for future pilot-only Close Quarters.
const CAMERA_APRON=420;
// M2 camera-awareness pass: pull each unit back approximately 9-10% in
// visible world span while preserving pilot > tank > mech magnification.
// This changes the viewport only: no changes to player size, input, physics,
// AI acquisition rates, projectile lifetime or simulation camera authority.
function unitTargetZoom(t){
 if(!t)return 1.00; // Preserve empty-state and preview camera baseline.
 if(t.onFoot)return .87; // B1-GAME-04: wider tactical camera candidate.
 const v=currentVehicle(t);
 return v?.type==='mech'?.64:v?.type==='tank'?.68:.87;
}
function cameraZoom(t=state?.tanks?.[mode==='guest'?1:0]){
 return mazeGrid?Math.max(unitTargetZoom(t),W/(worldW+CAMERA_APRON*2),H/(worldH+CAMERA_APRON*2)):1;
}
// B1: one bounded static trajectory at the actual fire decision. The engine
// never cancels an in-flight projectile when a teammate enters its path.
// Evaluate full shell life, not merely the shorter visible dotted preview.
function botFriendlyLaneClear(i){
 if(!friendlyFireEnabled())return true;
 const t=state.tanks[i];
 if(!t||state.lives[i]<=0)return false;
 const path=traceProjectile(t,t.a,{maxDistance:1300,
  maxBounces:t.onFoot?0:5,checkActors:true});
 return path.hit===null||path.hit===i||!friendly(i,path.hit);
}
// A2: deterministic static-world shot prediction through the identical
// muzzle/microstep used by live bullets. No effects, damage or state mutation.
// Bounded by projectile lifetime and optional UI range; target checks are
// opt-in and use current (not future) actor positions. AI integration is A3.
function traceProjectile(t,angle,options={}){
 const owner=state.tanks.indexOf(t),b=makeProjectile(t,owner,angle),foot=b.kind==='sidearm';
 const maxDistance=Number.isFinite(options.maxDistance)?clamp(options.maxDistance,0,1300):1300;
 const afterBounce=Number.isFinite(options.afterBounce)?clamp(options.afterBounce,0,1300):1300;
 const maxBounces=Number.isInteger(options.maxBounces)?clamp(options.maxBounces,0,6):6;
 const checkActors=options.checkActors===true;
 const segments=[[{x:b.x,y:b.y}]];let distance=0,postBounce=0,bounce=null,hit=null;
 let firstBounceCount=-1,termination='lifetime';
 const maxFrames=Math.ceil(b.life/STEP)+1;
 for(let frame=0;frame<maxFrames&&b.life>0;frame++){
  b.age+=STEP;b.life-=STEP;
  const substeps=Math.max(1,Math.ceil(Math.max(Math.abs(b.vx),Math.abs(b.vy))*STEP/5)),subDt=STEP/substeps;
  for(let j=0;j<substeps&&b.life>0;j++){
   const px=b.x,py=b.y,before=b.bounces;
   advanceProjectileMicrostep(b,subDt);
   if(b.life<=0){termination=foot?'wall':'bounce_limit';break;}
   const stepDistance=Math.hypot(b.x-px,b.y-py);
   distance+=stepDistance;
   if(b.bounces>before){
    if(!bounce)bounce={x:b.x,y:b.y};
    if(firstBounceCount<0)firstBounceCount=b.bounces;
    if(b.bounces>maxBounces){termination='bounce_window';b.life=0;break;}
    segments[segments.length-1].push({x:b.x,y:b.y});
    segments.push([{x:b.x,y:b.y}]);
   }else segments[segments.length-1].push({x:b.x,y:b.y});
   if(firstBounceCount>=0)postBounce+=stepDistance;
   if(checkActors)for(let i=0;i<state.tanks.length;i++){
    const target=state.tanks[i];
    if(state.lives[i]<=0||(i!==owner&&target.shield>0))continue;
    if(owner>=0&&!projectileCanHit(owner,i,b))continue;
    if((target.x-b.x)**2+(target.y-b.y)**2<projectileHitRadius(target,b)**2){
     hit=i;termination='actor';b.life=0;break;
    }
   }
   if(b.life<=0)break;
   if(distance>=maxDistance||postBounce>=afterBounce&&firstBounceCount>=0){
    termination='hint_range';b.life=0;break;
   }
  }
 }
 return {segments,bounce,foot,hit,bounces:b.bounces,termination,
  distance,projectileKind:b.kind};
}
// Preserve the intentionally modest local dotted-line visual: first ricochet
// and a short continuation, even though the shared evaluator can trace more.
function previewTrajectory(t,angle){
 return traceProjectile(t,angle,{maxDistance:t.onFoot?245:520,
  maxBounces:1,afterBounce:235,checkActors:false});
}
// B2: ally intent is display-only. It never changes shot physics/AI. A
// network guest receives ONLY filtered bot indexes, not target ids, headings,
// angles or any hidden aim solution. Bot headings already exist in snapshots.
function alliedAimActive(i,me,source=state){
 if(source?.config?.teamMode==='ffa'||source?.winner>=0||source?.lives?.[me]<=0||
    i<source.humanCount||i===me||source.lives?.[i]<=0||
    !friendlyForState(i,me,source))return false;
 const bot=source.tanks[i],observer=source.tanks[me];
 if(!bot||!observer||bot.flash>0||Math.hypot(bot.x-observer.x,bot.y-observer.y)>330||
    !hasLineOfSight(bot.x,bot.y,observer.x,observer.y))return false;
 if(mode==='guest'){
  return Array.isArray(source.allyAim)&&source.allyAim.includes(i);
 }
 const brain=botBrains.get(i);
 return !!brain&&brain.fireTrack>0&&brain.fireRecover<=0&&
  Number.isFinite(brain.fireAngle)&&Number.isInteger(brain.fireTarget)&&
  brain.fireTarget>=0&&source.lives[brain.fireTarget]>0&&
  !friendlyForState(i,brain.fireTarget,source);
}
// Host sends only those ally bots eligible for guest seat 1; never targets.
function alliedAimIntentIndices(me){
 if(mode!=='host'||!state||paused||state.winner>=0)return [];
 return state.tanks.map((t,i)=>i).filter(i=>alliedAimActive(i,me))
  .sort((a,b)=>Math.hypot(state.tanks[a].x-state.tanks[me].x,state.tanks[a].y-state.tanks[me].y)-
   Math.hypot(state.tanks[b].x-state.tanks[me].x,state.tanks[b].y-state.tanks[me].y))
  .slice(0,2);
}
function visibleAlliedAimIndices(me){
 if(!comfort.alliedTraces||paused||state?.hostPaused||state?.winner>=0||
   (mode!=='solo'&&mode!=='host'&&mode!=='guest'))return [];
 const zoom=camera.zoom;
 if(!Number.isFinite(zoom)||zoom<=0)return [];
 const eligible=state.tanks.map((t,i)=>i).filter(i=>{
  if(!alliedAimActive(i,me))return false;
  const t=state.tanks[i],sx=(t.x-camera.x)*zoom,sy=(t.y-camera.y)*zoom;
  return sx>=28&&sx<=W-28&&sy>=28&&sy<=H-28;
 });
 return eligible.sort((a,b)=>Math.hypot(state.tanks[a].x-state.tanks[me].x,state.tanks[a].y-state.tanks[me].y)-
  Math.hypot(state.tanks[b].x-state.tanks[me].x,state.tanks[b].y-state.tanks[me].y)).slice(0,2);
}
function drawAlliedAimTrace(c,i,t=state.tanks[i]){
 // The true CURRENT muzzle heading, not the bot's still-unreached plan.
 const path=traceProjectile(t,t.a,{maxDistance:t.onFoot?150:225,
  maxBounces:1,afterBounce:85,checkActors:false});
 const color=combatColor(i);
 c.save();c.fillStyle=color;
 for(let n=0;n<path.segments.length;n++){
  c.globalAlpha=n===0?.38:.20;
  let lengthSoFar=0,nextDot=14;
  const segment=path.segments[n];
  for(let k=1;k<segment.length;k++){
   const a=segment[k-1],b=segment[k],d=Math.hypot(b.x-a.x,b.y-a.y);
   if(d<.001)continue;
   while(lengthSoFar+d>=nextDot){
    const factor=(nextDot-lengthSoFar)/d;
    c.beginPath();c.arc(a.x+(b.x-a.x)*factor,a.y+(b.y-a.y)*factor,1.45,0,Math.PI*2);c.fill();
    nextDot+=18;
   }
   lengthSoFar+=d;
  }
 }
 c.restore();
}
function drawTrajectoryPreview(c,t,angle){
 const path=previewTrajectory(t,angle),color=path.foot?'#b4ffe0':'#b5e6ff';
 c.save();
 for(let n=0;n<path.segments.length;n++){
  const line=path.segments[n];c.globalAlpha=n===0?.76:.34;c.fillStyle=color;
  let lengthSoFar=0,nextDot=11;
  for(let i=1;i<line.length;i++){
   const p=line[i-1],q=line[i],length=Math.hypot(q.x-p.x,q.y-p.y);
   if(length<.001)continue;
   while(lengthSoFar+length>=nextDot){
    const f=(nextDot-lengthSoFar)/length;
    c.beginPath();c.arc(p.x+(q.x-p.x)*f,p.y+(q.y-p.y)*f,1.8,0,Math.PI*2);c.fill();
    nextDot+=13;
   }
   lengthSoFar+=length;
  }
 }
 if(path.bounce){
  c.globalAlpha=.92;c.strokeStyle='#ffe0a4';c.lineWidth=1.4;c.beginPath();
  c.arc(path.bounce.x,path.bounce.y,5,0,Math.PI*2);c.stroke();
 }
 const finalPoint=path.segments.at(-1)?.at(-1);
 if(finalPoint){c.globalAlpha=.5;c.strokeStyle=color;c.lineWidth=1.2;c.beginPath();
  c.arc(finalPoint.x,finalPoint.y,3,0,Math.PI*2);c.stroke();}
 c.restore();
}
// Compact combat cues use the actual bot acquisition state. Never reveal a
// concealed shooter, and never infer unsynced AI state on a LAN guest.
function enemyBotCue(i,me=mode==='guest'?1:0){
 if(mode!=='solo'&&mode!=='host')return null;
 if(!state||paused||state.winner>=0||i===me||!lanBotSeat(i)||
    state.lives[i]<=0||state.lives[me]<=0||friendly(i,me))return null;
 const enemy=state.tanks[i],local=state.tanks[me],brain=botBrains.get(i);
 if(!enemy||!local||!brain)return null;
 const zoom=camera.zoom;
 if(!Number.isFinite(zoom)||zoom<=0)return null;
 const x=(enemy.x-camera.x)*zoom,y=(enemy.y-camera.y)*zoom;
 const tx=(local.x-camera.x)*zoom,ty=(local.y-camera.y)*zoom;
 if(x<40||x>W-40||y<40||y>H-40||tx<0||tx>W||ty<0||ty>H)return null;
 const distance=Math.hypot(enemy.x-local.x,enemy.y-local.y);
 if(distance>385||!hasLineOfSight(enemy.x,enemy.y,local.x,local.y))return null;
 const angle=Number.isFinite(enemy.a)?enemy.a:0;
 // The existing true muzzle flash takes priority over reacquisition.
 if(enemy.flash>0)return brain.lastShotTarget===me?{phase:'shot',angle,progress:1}:null;
 if(brain.fireTarget!==me||brain.fireRecover>0||
    !(brain.fireTrack>0)||!Number.isFinite(brain.fireAngle))return null;
 const skill=state.config?.botSkill==='casual'?'casual':
   state.config?.botSkill==='spicy'?'spicy':'normal';
 const delay=botAimDelay(skill,mode==='solo'&&local.onFoot,
  brain.fireQuick===true&&!local.onFoot);
 const progress=clamp(brain.fireTrack/delay,0,1);
 if(progress<.23)return null;
 return {phase:'acquire',angle,progress};
}
function drawEnemyBotCue(c,t,cue){
 const radius=t.onFoot?27:44;
 c.save();c.translate(t.x,t.y);c.rotate(cue.angle);
 if(cue.phase==='shot'){
  c.globalAlpha=.75;c.fillStyle='#ffe5a6';
  c.beginPath();c.moveTo(radius+4,0);c.lineTo(radius+14,-5);
  c.lineTo(radius+20,0);c.lineTo(radius+14,5);c.closePath();c.fill();
 }else{
  // Three restrained readiness ticks by the muzzle; no full predictive laser.
  c.lineWidth=2.25;c.lineCap='round';
  for(let n=0;n<3;n++){
   const fraction=clamp(cue.progress*3-n,0,1);if(fraction<=0)continue;
   c.globalAlpha=(.26+.52*fraction)*Math.min(1,(cue.progress-.20)*4);
   c.strokeStyle=cue.progress>.87?'#ffe1a2':'#ffcc86';
   const start=-.42+n*.29;
   c.beginPath();c.arc(0,0,radius,start,start+.22*fraction);c.stroke();
  }
 }
 c.restore();
}
// SR-SMOOTH: presentation-only history, never serialized or used by simulation.
let renderHistory=null;
let renderCameraFocus=null;
function cameraNeedsSnap(previous,matchId,actorIndex,zoom,watchPending){
 return !Number.isFinite(zoom)||!previous||previous.matchId!==matchId||previous.actorIndex!==actorIndex||watchPending;
}
function captureRenderHistory(){
 renderHistory={state,actors:state.tanks.map((t,i)=>({actor:t,x:t.x,y:t.y,a:t.a,onFoot:t.onFoot,vehicleId:t.vehicleId,lives:state.lives[i],shield:t.shield,vx:t.vx,vy:t.vy,trackLeft:t.trackLeft||0,trackRight:t.trackRight||0}))};
}
function visualActor(t,i,alpha){
 const p=renderHistory?.state===state?renderHistory.actors[i]:null;
 if(!p||p.actor!==t||p.onFoot!==t.onFoot||p.vehicleId!==t.vehicleId||
    p.lives!==state.lives[i]||state.lives[i]<=0||t.shield>p.shield+.1||
    Math.hypot(t.x-p.x,t.y-p.y)>16)return t;
 const a=clamp(alpha,0,1),turn=Math.atan2(Math.sin(t.a-p.a),Math.cos(t.a-p.a));
 const blend=(before,after)=>Number.isFinite(before)&&Number.isFinite(after)?before+(after-before)*a:after;
 return {...t,x:p.x+(t.x-p.x)*a,y:p.y+(t.y-p.y)*a,a:p.a+turn*a,
  vx:blend(p.vx,t.vx),vy:blend(p.vy,t.vy),trackLeft:blend(p.trackLeft,t.trackLeft||0),trackRight:blend(p.trackRight,t.trackRight||0)};
}
// SR-PERF: finite palette cache, not a world-sized backing canvas.
const floorTileCache=new Map();
function paintFloorTile(c,x,y,tile,hash,exterior){
   if(exterior){c.fillStyle='#10242e';c.fillRect(x+1,y+1,tile-2,tile-2);c.strokeStyle='#25414b';c.lineWidth=1;c.strokeRect(x+2,y+2,tile-4,tile-4);return;}
   c.fillStyle=hash%3===0?'#132632':hash%3===1?'#142733':'#162a36';c.fillRect(x+1,y+1,tile-2,tile-2);
   c.strokeStyle='#29424e';c.lineWidth=1;c.strokeRect(x+2,y+2,tile-4,tile-4);
   // Four corner rivets, without creating two new arrays per tile/frame.
   c.fillStyle='#29424e';const edge=tile-16;
   c.fillRect(x+12,y+12,3,3);c.fillRect(x+12,y+edge,3,3);
   c.fillRect(x+edge,y+12,3,3);c.fillRect(x+edge,y+edge,3,3);
   if(hash===0||hash===6){c.fillStyle='#264654';c.fillRect(x+15,y+16,36,4);c.fillRect(x+15,y+22,20,2)}
   if(hash===4){c.fillStyle='#33454b';c.fillRect(x+tile-32,y+tile-24,20,8);c.fillStyle='#91773d';c.fillRect(x+tile-32,y+tile-26,8,2)}
   if(hash===8){c.fillStyle='#314c54';c.font='800 13px system-ui';c.textAlign='left';c.fillText('FG',x+17,y+tile-18)}
   if(hash===2){c.fillStyle='#564f3b';for(let stripe=0;stripe<4;stripe++)c.fillRect(x+65+stripe*12,y+tile-22,7,3)}
   if(hash===10){
    // Flush maintenance hatch: muted value, no collision-like outline.
    c.fillStyle='#1b3440';c.fillRect(x+tile-40,y+tile-40,24,24);
    c.strokeStyle='#345261';c.lineWidth=2;c.strokeRect(x+tile-40,y+tile-40,24,24);
    c.fillStyle='#294650';for(let n=0;n<4;n++)c.fillRect(x+tile-35,y+tile-35+n*4,14,2);
   }
   if(hash===5){
    // Recessed cable trench, kept within the floor panel.
    c.fillStyle='#10232d';c.fillRect(x+12,y+54,28,14);
    c.fillStyle='#2d4650';for(let n=0;n<5;n++)c.fillRect(x+15+n*5,y+56,2,10);
   }
   if(hash===7){
    c.fillStyle='#263b44';c.fillRect(x+tile-42,y+14,28,3);
    c.fillStyle='#3b4748';c.fillRect(x+tile-42,y+19,16,2);
   }
}
function drawFloorTile(c,x,y,tile,hash,exterior){
 // Keep direct drawing as a fallback on unsupported canvas implementations.
 const key=exterior?'exterior':String(hash);
 let texture=floorTileCache.get(key);
 if(!texture&&floorTileCache.size<12){
  try{
   const image=document.createElement('canvas');image.width=tile*2;image.height=tile*2;
   const surface=image.getContext('2d');
   if(surface){surface.scale(2,2);paintFloorTile(surface,0,0,tile,hash,exterior);floorTileCache.set(key,image);texture=image;}
  }catch(_){}
 }
 if(texture&&typeof c.drawImage==='function')c.drawImage(texture,x,y,tile,tile);
 else paintFloorTile(c,x,y,tile,hash,exterior);
}
function render(dt=STEP,alpha=1){const c=ctx;c.clearRect(0,0,W,H);c.save();if(screenKick>0)c.translate(Math.sin(visualClock*130)*screenKick,Math.cos(visualClock*98)*screenKick*.5);// Widened tactical camera. The perimeter includes enough rendered exterior
 // floor tiles so wide Android screens do not reveal blank side gutters.
 const me=mode==='guest'&&!lanSpectating?1:0,watchTarget=mode==='solo'?soloWatchTarget():null,
 localTank=watchTarget||(state.lives[me]>0?state.tanks[me]:(state.tanks.find((t,i)=>state.lives[i]>0)||state.tanks[me]||state.tanks[0]));
 const visualTank=localTank?visualActor(localTank,state.tanks.indexOf(localTank),alpha):localTank;
 const zoomTarget=cameraZoom(localTank);
 const actorIndex=state.tanks.indexOf(localTank);
 const snapCamera=cameraNeedsSnap(renderCameraFocus,state.matchId,actorIndex,camera.zoom,!!(watchTarget&&soloWatchFocusPending));
 renderCameraFocus={matchId:state.matchId,actorIndex};
 if(!Number.isFinite(camera.zoom))camera.zoom=zoomTarget;
 const zoomFloor=mazeGrid?Math.max(W/(worldW+CAMERA_APRON*2),H/(worldH+CAMERA_APRON*2)):1;
 camera.zoom=Math.max(zoomFloor,camera.zoom+(zoomTarget-camera.zoom)*(1-Math.exp(-Math.min(.1,Math.max(0,dt))*5.2)));
 const zoom=camera.zoom,viewW=W/zoom,viewH=H/zoom;
 const apron=mazeGrid?CAMERA_APRON:0;const desiredX=clamp((visualTank?.x??W/2)-viewW/2,-apron,Math.max(-apron,worldW+apron-viewW)),desiredY=clamp((visualTank?.y??H/2)-viewH/2,-apron,Math.max(-apron,worldH+apron-viewH));
 if(snapCamera){
  // Never show empty terrain while crossing the maze between living cameras.
  camera.x=desiredX;camera.y=desiredY;soloWatchFocusPending=false;
 }else{
  const follow=1-Math.exp(-Math.min(.1,dt)*13);
  camera.x+=(desiredX-camera.x)*follow;camera.y+=(desiredY-camera.y)*follow;
 }
 if(!mazeGrid){camera.x=0;camera.y=0}
 c.scale(zoom,zoom);c.translate(-camera.x,-camera.y);
 // Paint past the playable perimeter so a small camera pullback remains
 // immersive rather than showing untextured side gutters.
 c.fillStyle='#112631';c.fillRect(camera.x-8,camera.y-8,viewW+16,viewH+16);
 c.fillStyle='#101f2b';c.fillRect(0,0,worldW,worldH);
 // Modular FIELDGRID surface, deterministic from cell coordinates with no per-frame randomness.
 // Culling ensures large mazes don't draw decorative details outside the camera.
 const left=camera.x-56,right=camera.x+viewW+56,top=camera.y-56,bottom=camera.y+viewH+56;
 const tile=132,apronCells=Math.ceil(CAMERA_APRON/tile)+1;
 const xmin=Math.max(-apronCells,Math.floor(left/tile)),xmax=Math.min(Math.ceil(worldW/tile)+apronCells,Math.ceil(right/tile)),ymin=Math.max(-apronCells,Math.floor(top/tile)),ymax=Math.min(Math.ceil(worldH/tile)+apronCells,Math.ceil(bottom/tile));
 for(let gy=ymin;gy<ymax;gy++)for(let gx=xmin;gx<xmax;gx++){
   const x=gx*tile,y=gy*tile,hash=(gx*19+gy*37+currentSeed%23)%11;
   // Direct drawing wins the Chromium comparison; cache is QA-only pending device evidence.
   paintFloorTile(c,x,y,tile,hash,x<0||y<0||x>=worldW||y>=worldH);
 }
 // Forward Bay markings sit UNDER solid walls, leaving collision and
 // ricochet gameplay untouched. These are not capture flags or safe zones.
 for(const bay of state.forwardBays?.bays||[]){
  const clr=bay.team===0?'#64d5e9':'#ff9b85';
  c.fillStyle=bay.team===0?'#183b48':'#45302d';
  c.fillRect(bay.x-47,bay.y-47,94,94);
  c.strokeStyle=clr;c.lineWidth=3;c.strokeRect(bay.x-47,bay.y-47,94,94);
  c.setLineDash([7,5]);c.lineWidth=1.5;c.strokeRect(bay.x-35,bay.y-35,70,70);c.setLineDash([]);
  c.fillStyle=clr;c.font='bold 12px monospace';c.textAlign='center';
  c.fillText(bay.team===0?'CYAN FOB':'CORAL FOB',bay.x,bay.y-10);
  c.fillStyle='#d9e8e4';c.font='10px monospace';c.fillText('DEPLOY',bay.x,bay.y+12);
  for(const gate of bay.entrances){
   const dx=gate.x-bay.x,dy=gate.y-bay.y,len=Math.hypot(dx,dy)||1;
   c.beginPath();c.moveTo(bay.x+dx/len*48,bay.y+dy/len*48);
   c.lineTo(bay.x+dx/len*62,bay.y+dy/len*62);c.stroke();
  }
  c.strokeStyle=clr;c.strokeRect(bay.parking.x-23,bay.parking.y-23,46,46);
  c.fillStyle=clr;c.fillText('P',bay.parking.x,bay.parking.y+5);
 }
 // Facility perimeter is solid in play and visually signals a different layer than floor tiles.
 c.fillStyle='#253f4e';c.fillRect(0,0,worldW,15);c.fillRect(0,worldH-15,worldW,15);c.fillRect(0,0,15,worldH);c.fillRect(worldW-15,0,15,worldH);
 c.fillStyle='#66a7b3';c.fillRect(0,0,worldW,3);c.fillRect(0,worldH-3,worldW,3);c.fillRect(0,0,3,worldH);c.fillRect(worldW-3,0,3,worldH);
 for(const w of wallSet){
   if(w.x>right+26||w.x+w.w<left-26||w.y>bottom+26||w.y+w.h<top-26)continue;
   c.fillStyle='#071620';c.fillRect(w.x+5,w.y+7,w.w,w.h);
   c.fillStyle='#293f4d';c.fillRect(w.x,w.y,w.w,w.h);
   c.fillStyle='#456574';c.fillRect(w.x+2,w.y+2,w.w-4,Math.max(3,w.h-5));
   c.fillStyle='#304c5b';c.fillRect(w.x+4,w.y+5,w.w-8,Math.max(2,w.h-10));
   c.fillStyle='#83a7b1';if(w.w>w.h)c.fillRect(w.x+7,w.y+3,Math.max(0,w.w-14),2);else c.fillRect(w.x+3,w.y+7,2,Math.max(0,w.h-14));
   c.fillStyle='#9b8250';if(w.w>w.h){if(w.w>70)c.fillRect(w.x+w.w/2-7,w.y+4,14,3)}else if(w.h>70)c.fillRect(w.x+4,w.y+w.h/2-7,3,14);
   c.fillStyle='#162a36';if(w.w>w.h){for(let x=w.x+25;x<w.x+w.w-10;x+=65)c.fillRect(x,w.y+7,3,4)}else for(let y=w.y+25;y<w.y+w.h-10;y+=65)c.fillRect(w.x+7,y,4,3);
   // Reinforced cover: inset end plates and muted seam highlights.
   // All added marks remain inside the authoritative wall rectangle.
   if(w.w>=28&&w.h>=14&&w.w>w.h){
    c.fillStyle='#203744';c.fillRect(w.x+5,w.y+5,5,w.h-10);c.fillRect(w.x+w.w-10,w.y+5,5,w.h-10);
    c.fillStyle='#547380';c.fillRect(w.x+11,w.y+w.h-4,w.w-22,1);
   }else if(w.h>=28&&w.w>=14){
    c.fillStyle='#203744';c.fillRect(w.x+5,w.y+5,w.w-10,5);c.fillRect(w.x+5,w.y+w.h-10,w.w-10,5);
    c.fillStyle='#547380';c.fillRect(w.x+w.w-4,w.y+11,1,w.h-22);
   }
 }
 
// CTF flag markers: visible game objects, not solid cover or pickups.
 for(const flag of state.ctf?.flags||[]){
  const clr=flag.team===0?'#64d5e9':'#ff9b85',x=flag.x,y=flag.y;
  c.save();c.strokeStyle=clr;c.lineWidth=3;
  c.beginPath();c.moveTo(x,y-21);c.lineTo(x+18,y);c.lineTo(x,y+21);c.lineTo(x-18,y);c.closePath();
  c.fillStyle=flag.carrier!==null?'#fff2da':flag.droppedFor>0?'#73543e':'#142931';
  c.fill();c.stroke();
  c.fillStyle=clr;c.font='900 11px monospace';c.textAlign='center';
  c.fillText(flag.team===0?'C':'R',x,y+4);
  if(flag.carrier!==null){c.font='900 10px monospace';c.fillText('CARRIED',x,y-28);}
  if(flag.droppedFor>0){c.font='900 10px monospace';c.fillText('RETURN '+Math.max(0,Math.ceil(window.SectorFlags.AUTO_RETURN_SECONDS-flag.droppedFor)),x,y-29);}
  c.restore();
 }
for(const bump of bumpers){const glow=2.8*Math.sin(visualClock*4);c.beginPath();c.arc(bump.x,bump.y,bump.r+glow,0,Math.PI*2);c.fillStyle='#34464b';c.fill();c.strokeStyle='#ffd67d';c.lineWidth=4;c.stroke();c.beginPath();c.arc(bump.x,bump.y,11,0,Math.PI*2);c.fillStyle='#ffc76a';c.fill()}
 for(const p of state.pickups||[]){const def=PICKUPS[p.type];if(!def)continue;
   const pulse=Math.sin(visualClock*4.8+p.x*.013),radius=24+pulse*2.5;
   c.save();c.translate(p.x,p.y);
   c.globalAlpha=.16;c.fillStyle=def.color;c.beginPath();c.arc(0,0,radius+9,0,Math.PI*2);c.fill();
   c.globalAlpha=1;c.fillStyle='#071e29';c.fillRect(-21,-21,42,42);c.strokeStyle=def.color;c.lineWidth=2;c.strokeRect(-21,-21,42,42);
   c.strokeStyle='#b8e4e2';c.globalAlpha=.8;c.lineWidth=2;
   for(const sx of [-1,1])for(const sy of [-1,1]){c.beginPath();c.moveTo(sx*24,sy*13);c.lineTo(sx*24,sy*24);c.lineTo(sx*13,sy*24);c.stroke();}
   c.globalAlpha=1;c.fillStyle=def.color;c.font='900 23px monospace';c.textAlign='center';c.fillText(def.label,0,8);
   c.font='700 9px monospace';c.fillStyle='#d0e9ec';c.fillText(p.type.toUpperCase(),0,35);
   c.restore();
 }
 if(isPilotMatch())for(const v of state.vehicles){if(v.occupant!==-1)continue;
   if(v.armor>0){c.beginPath();c.arc(v.x,v.y,v.type==='mech'?42:35,0,Math.PI*2);c.strokeStyle=v.type==='mech'?'#6a5486':'#3e7568';c.lineWidth=2;c.stroke();}
   c.save();c.translate(v.x,v.y);c.rotate(v.a);
   if(v.armor<=0){c.fillStyle='#192b31';c.fillRect(-19,-18,38,36);c.strokeStyle='#fd7858';c.lineWidth=3;c.strokeRect(-19,-18,38,36);}
   else {c.globalAlpha=.64;
    if(v.type==='mech')drawTopMech(c,'#b69aff',true);else drawTopTank(c,'#72c3a8',true);}
   c.restore();if(v.armor>0){const me=state.tanks[mode==='guest'?1:0];const near=me?.onFoot&&Math.hypot(me.x-v.x,me.y-v.y)<68;
     if(near){ // The real ENTER action is in the touch HUD; a floating label
       // used to cover the small pilot standing beside this vehicle.
       c.strokeStyle='#aaf3da';c.lineWidth=1.5;c.beginPath();c.arc(v.x,v.y,36+Math.sin(visualClock*5)*2,0,Math.PI*2);c.stroke();
      }}
 }
 for(let i=0;i<state.tanks.length;i++){const t=visualActor(state.tanks[i],i,alpha);if(state.lives[i]<=0)continue;
 if(state.config?.teamMode!=='ffa'&&!t.onFoot){c.beginPath();c.arc(t.x,t.y,29,0,Math.PI*2);c.strokeStyle=teamOf(i)===0?'#60dfff':'#ffb06e';c.lineWidth=4;c.stroke()}
 if(t.onFoot)drawPilotLocator(c,t.x,t.y,state.config?.teamMode!=='ffa'?(teamOf(i)===0?'#60dfff':'#ffb06e'):combatColor(i));
 const paint=combatColor(i);
 c.save();c.translate(t.x,t.y);c.rotate(t.a);
 if(t.onFoot){
   const stride=Math.sin(visualClock*15+i*1.7)*Math.min(3.5,Math.hypot(t.vx,t.vy)/65);
   // No permanent ring. Fixed world-space FIELDGRID brackets render behind the operator.
   drawTopPilot(c,paint,t.flash>0,stride,t.recoil||0,Math.sin(visualClock*15+i*1.7)*Math.min(.45,Math.hypot(t.vx,t.vy)/400),mode==='solo'&&i===0?equippedPaint:'fieldgrid.standard',state.config?.teamMode!=='ffa');
   c.restore();
   if(t.ejectAnim>0){c.save();c.globalAlpha=Math.min(.7,t.ejectAnim/.62);c.strokeStyle='#e5faff';c.lineWidth=2;c.beginPath();c.arc(t.x,t.y,18+(1-t.ejectAnim/.62)*22,0,Math.PI*2);c.stroke();c.restore();}
 }else{
 if(t.shield>0){c.globalAlpha=.65+.25*Math.sin(t.shield*15)}
 (currentVehicle(t)?.type==='mech'?drawTopMech(c,paint,false,Math.sin(visualClock*10+i*1.9)*Math.min(3.2,Math.hypot(t.vx,t.vy)/55),t.recoil||0,Math.sin(visualClock*20+i*3.8)*Math.min(.65,Math.hypot(t.vx,t.vy)/320),mode==='solo'&&i===0?equippedPaint:'fieldgrid.standard'):drawTopTank(c,paint,false,t.trackLeft||0,t.trackRight||0,t.recoil||0,Math.min(1,Math.hypot(t.vx,t.vy)/240),mode==='solo'&&i===0?equippedPaint:'fieldgrid.standard'));if(t.flash>0){
  const muzzle=currentVehicle(t)?.type==='mech'?38:41;
  const flare=clamp(t.flash*70,0,8);
  c.fillStyle='#edb66e';c.beginPath();c.moveTo(muzzle-2,-3);c.lineTo(muzzle+flare+5,0);c.lineTo(muzzle-2,3);c.closePath();c.fill();
  c.fillStyle='#fff3ca';c.fillRect(muzzle, -2,Math.max(2,flare),4);
 }c.restore();
 if(isPilotMatch()){const v=state.vehicles?.[t.vehicleId];if(v){c.fillStyle='#16313b';c.fillRect(t.x-19,t.y+29,38,5);c.fillStyle='#79eab2';c.fillRect(t.x-19,t.y+29,38*v.armor/vehicleDef(v).armor,5);}}}
 if(t.powerType&&t.powerTimer>0&&PICKUPS[t.powerType]){c.fillStyle=PICKUPS[t.powerType].color;c.font='800 10px monospace';c.textAlign='center';c.fillText(PICKUPS[t.powerType].name+' '+Math.ceil(t.powerTimer)+'s',t.x,t.y+49)}
 if(t.shield>0){c.beginPath();c.arc(t.x,t.y,32+Math.sin(t.shield*10)*2,0,Math.PI*2);c.strokeStyle=paint;c.globalAlpha=clamp(t.shield/1.8*(t.onFoot?.42:.8),0,t.onFoot?.42:.8);c.lineWidth=t.onFoot?1.8:3;c.stroke();c.globalAlpha=1}
 c.fillStyle=paint;c.font='bold 13px system-ui';c.textAlign='center';
 // Ground personnel stand close to parked vehicles. Move their label
 // to the side, rather than painting it across the abandoned tank.
 c.fillText(!lanBotSeat(i)?'P'+(i+1):state.config?.teamMode==='teams'&&friendly(i,mode==='guest'&&!lanSpectating?1:0)?'ALLY '+botOrdinal(i):'AI'+botOrdinal(i),t.x+(t.onFoot?42:0),t.y+(t.onFoot?-18:-38));
 if(i===(mode==='guest'&&!lanSpectating?1:0)){
  c.beginPath();
  if(t.onFoot){c.moveTo(t.x-30,t.y);c.lineTo(t.x-40,t.y-6);c.lineTo(t.x-40,t.y+6);}
  else{c.moveTo(t.x,t.y-59);c.lineTo(t.x-8,t.y-71);c.lineTo(t.x+8,t.y-71);}
  c.closePath();c.fillStyle='#ffffff';c.fill();
 }}
 // Friendly dotted paths are quiet secondary information; show at most two.
 if(!lanSpectating)for(const i of visibleAlliedAimIndices(me))drawAlliedAimTrace(c,i,visualActor(state.tanks[i],i,alpha));
 if(releaseMode()&&(fireAim.pointerId!==null||releaseShot)){
  const t=state.tanks[mode==='guest'?1:0],aim=releaseShot??(fireAim.active?fireAim:null);
  drawTrajectoryPreview(c,t,aim?Math.atan2(aim.y,aim.x):t.a);
 }
 // Small warning only when an enemy actually sees the local player.
 for(let i=0;i<state.tanks.length;i++){
  if(!lanBotSeat(i))continue;
  const cue=enemyBotCue(i,mode==='guest'?1:0);
  if(cue){const visual=visualActor(state.tanks[i],i,alpha);drawEnemyBotCue(c,visual,{...cue,angle:visual.a});}
 }
 for(const b of state.bullets){
   const foot=b.kind==='sidearm',heavy=b.kind==='mech';
   const length=Math.min(foot?10:heavy?24:19,Math.hypot(b.vx,b.vy)*.037);
   c.beginPath();c.moveTo(b.x-b.vx/405*length,b.y-b.vy/405*length);c.lineTo(b.x,b.y);
   c.strokeStyle=foot?'#d9f3e8':combatColor(b.owner);c.lineWidth=foot?2.5:heavy?6:4;c.stroke();
   c.beginPath();c.arc(b.x,b.y,foot?3.2:heavy?8:6,0,Math.PI*2);
   c.fillStyle=foot?'#dbffd8':'#f8ffff';c.shadowColor=combatColor(b.owner);c.shadowBlur=foot?3:heavy?17:12;c.fill();c.shadowBlur=0;
   if(heavy){c.beginPath();c.arc(b.x,b.y,11,0,Math.PI*2);c.strokeStyle='#c5a6ff';c.lineWidth=2;c.stroke();}
 }
 // Short, readable impact rings; effects are serialized for nearby-play guests.
 for(const fx of state.fxEvents||[]){
   if(fx.kind!=='hit'&&fx.kind!=='armor'&&fx.kind!=='eject'&&fx.kind!=='bounce'&&fx.kind!=='guard')continue;
   const span=fx.kind==='eject'?.8:fx.kind==='hit'?.75:fx.kind==='armor'?.55:fx.kind==='guard'?.5:.4;const progress=1-clamp((fx.ttl||0)/span,0,1);
   const radius=fx.kind==='eject'?20+progress*48:fx.kind==='hit'?8+progress*33:fx.kind==='armor'?15+progress*19:fx.kind==='guard'?18+progress*29:4+progress*12;
   c.save();c.globalAlpha=(fx.kind==='bounce'?.5:.75)*(1-progress);c.strokeStyle=fx.kind==='eject'?'#f6e4bd':fx.kind==='hit'?'#fff0bf':fx.kind==='armor'?'#a8ecfa':fx.kind==='guard'?'#bfa6ff':'#9fd9f3';
   c.lineWidth=fx.kind==='eject'?4:2.5;c.beginPath();
   // Angular armor plate strike versus the rounded operator-hit pulse.
   if(fx.kind==='armor'){c.moveTo(fx.x,fx.y-radius);c.lineTo(fx.x+radius,fx.y);c.lineTo(fx.x,fx.y+radius);c.lineTo(fx.x-radius,fx.y);c.closePath();}
   else c.arc(fx.x,fx.y,radius,0,Math.PI*2);
   c.stroke();
   // Short, deterministic secondary marks use existing event lifetime only.
   // No added particles, timers, simulation state or LAN payload.
   if(fx.kind==='bounce'&&progress<.65){
    c.strokeStyle=fx.cue==='bumper'?'#ffd67d':'#d4edf5';
    c.lineWidth=1.5;c.beginPath();
    for(let n=0;n<5;n++){
     const a=n*Math.PI*2/5+.3,inner=3+progress*13,outer=inner+7*(1-progress);
     c.moveTo(fx.x+Math.cos(a)*inner,fx.y+Math.sin(a)*inner);
     c.lineTo(fx.x+Math.cos(a)*outer,fx.y+Math.sin(a)*outer);
    }
    c.stroke();
   }
   if(fx.kind==='guard'){
    c.strokeStyle='#bfa6ff';c.lineWidth=1.5;c.beginPath();
    for(let n=0;n<6;n++){
     const a=n*Math.PI/3,rr=radius*.78;
     const x=fx.x+Math.cos(a)*rr,y=fx.y+Math.sin(a)*rr;
     if(n===0)c.moveTo(x,y);else c.lineTo(x,y);
    }
    c.closePath();c.stroke();
   }
   if(fx.kind==='armor'&&progress<.45){
    c.fillStyle='#e3f6fa';c.fillRect(fx.x-2,fx.y-2,4,4);
   }
   if((fx.kind==='armor'||fx.kind==='hit'||fx.kind==='eject')&&progress<.76){
    const rays=fx.kind==='eject'?9:fx.kind==='armor'?4:7;
    c.lineWidth=fx.kind==='eject'?3:2;
    for(let n=0;n<rays;n++){
     const a=n*Math.PI*2/rays,inner=radius+5,outer=inner+(1-progress)*12;
     c.beginPath();c.moveTo(fx.x+Math.cos(a)*inner,fx.y+Math.sin(a)*inner);
     c.lineTo(fx.x+Math.cos(a)*outer,fx.y+Math.sin(a)*outer);c.stroke();
    }
   }
   c.restore();
 }
 for(const p of particles){c.globalAlpha=clamp(p.life/p.maxLife,0,1);c.fillStyle=p.color;c.fillRect(p.x,p.y,p.size,p.size)}c.globalAlpha=1;
 c.restore();
 // Help a recently ejected pilot recover without a map-reading tutorial.
 // Never expose an enemy's position or draw this when already near a vehicle.
 if(state.lives[me]>0&&localTank?.onFoot){
   const target=closestAvailableVehicle(me);
   if(target){const tx=(target.x-camera.x)*zoom,ty=(target.y-camera.y)*zoom;
    if(tx<30||tx>W-30||ty<30||ty>H-30){
      const cx=W/2,cy=H/2,angle=Math.atan2(ty-cy,tx-cx);
      const radius=Math.min(W*.37,H*.36);
      const px=clamp(cx+Math.cos(angle)*radius,52,W-52),py=clamp(cy+Math.sin(angle)*radius,95,H-63);
      c.save();c.translate(px,py);c.rotate(angle);c.fillStyle='#bbffda';c.strokeStyle='#06352f';c.lineWidth=3;
      c.beginPath();c.moveTo(15,0);c.lineTo(-4,-10);c.lineTo(-4,10);c.closePath();c.fill();c.stroke();c.restore();
      c.fillStyle='#ccffe7';c.font='900 13px system-ui';c.textAlign='center';
      c.fillText(vehicleDef(target).name,px,py+24);
    }
   }
 }
 if(mazeGrid){const mw=clamp(Math.round(W*.16),100,150),mh=Math.round(mw*worldH/worldW),mx=W-mw-12,my=15;
 c.fillStyle='#071722ed';c.fillRect(mx-5,my-5,mw+10,mh+10);c.strokeStyle='#5b8997';c.lineWidth=1;c.strokeRect(mx-5,my-5,mw+10,mh+10);
 // FIELDGRID radar is an instrument, not a floating decorative card.
 c.strokeStyle='#8cd3db';c.lineWidth=2;for(const sx of [mx-5,mx+mw+5])for(const sy of [my-5,my+mh+5]){const dx=sx<mx?1:-1,dy=sy<my?1:-1;c.beginPath();c.moveTo(sx+dx*12,sy);c.lineTo(sx,sy);c.lineTo(sx,sy+dy*12);c.stroke();}
 c.save();c.translate(mx,my);
 // Constrain *all* minimap markers and deployment rings to the actual radar panel.
 // Without this, near-edge deployment rings spill across its frame and HUD.
 c.beginPath();c.moveTo(0,0);c.lineTo(mw,0);c.lineTo(mw,mh);c.lineTo(0,mh);c.closePath();c.clip();
 c.scale(mw/worldW,mh/worldH);c.fillStyle='#19313e';c.fillRect(0,0,worldW,worldH);
 c.fillStyle='#789ba7';for(const w of wallSet)c.fillRect(w.x,w.y,w.w,w.h);if(isPilotMatch()){for(const v of state.vehicles)if(v.occupant===-1&&v.armor>0){c.fillStyle=v.type==='mech'?'#d7a8ff':'#74e0a6';c.fillRect(v.x-28,v.y-28,56,56);}}
 if(state.vehicleBeacon?.ttl>0){c.strokeStyle='#fff6bf';c.lineWidth=19;c.beginPath();c.arc(state.vehicleBeacon.x,state.vehicleBeacon.y,55+Math.sin(visualClock*6)*15,0,Math.PI*2);c.stroke();}
 // Hostile nearby shots remain rough audio pings, not permanent enemy tracking.
 // Collapse near-duplicate pulses, cap to two and paint them BEHIND actor markers.
 const me=mode==='guest'&&!lanSpectating?1:0,local=state.tanks[me],radarPings=[];
 if(local){
  const events=state.fxEvents||[];
  for(let n=events.length-1;n>=0&&radarPings.length<2;n--){
   const fx=events[n];
   if(fx.kind!=='shot'||!(fx.ttl>0)||!Number.isInteger(fx.owner)||fx.owner<0||fx.owner>=state.tanks.length||friendly(fx.owner,me))continue;
   if(Math.hypot(fx.x-local.x,fx.y-local.y)>1000||radarPings.some(p=>Math.hypot(fx.x-p.x,fx.y-p.y)<220))continue;
   radarPings.push(fx);
  }
 }
 for(const fx of radarPings){
  c.globalAlpha=.36*Math.min(1,fx.ttl/.55);c.strokeStyle='#ffd17c';c.lineWidth=12;
  c.beginPath();c.arc(fx.x,fx.y,60+(1.8-fx.ttl)*65,0,Math.PI*2);c.stroke();
 }
 c.globalAlpha=1;
 for(let i=0;i<state.tanks.length;i++){
  if(state.lives[i]<=0)continue;
  const t=state.tanks[i];
  if(i!==me&&local&&Math.hypot(t.x-local.x,t.y-local.y)>400)continue;
  c.beginPath();c.arc(t.x,t.y,37,0,Math.PI*2);c.fillStyle=combatColor(i);c.fill();
 }
 c.strokeStyle='#ffffff';c.lineWidth=9;c.strokeRect(camera.x,camera.y,viewW,viewH);c.restore();}
 // End-of-round report is a responsive DOM overlay with real touch targets.
 if(paused&&mode==='host'&&!connected){c.fillStyle='#071b26b5';c.fillRect(0,0,W,H);c.fillStyle='#d4f0f2';c.font='bold 28px system-ui';c.textAlign='center';c.fillText('WAITING FOR PLAYER TWO',W/2,H/2)}
 if(damagePulse>0){c.strokeStyle='#ff766d';c.globalAlpha=Math.min(.65,damagePulse);c.lineWidth=12+damagePulse*24;c.strokeRect(7,7,W-14,H-14);c.globalAlpha=1}
 }
function nativePacket(packet){if(!window.AndroidBridge)return;try{window.AndroidBridge.sendPacket(JSON.stringify(packet))}catch(e){notice('Network send failed')}}
function loop(now){const dt=clamp((now-lastTime)/1000,0,.085);lastTime=now;
 if(mode==='guest'&&releaseShot){releaseShot.ttl-=dt;
  if(!releaseMode()||releaseShot.ttl<=0||releaseShot.matchId!==state.matchId)releaseShot=null;
 }
 if(mode==='solo'||mode==='duel'||mode==='host'){if(!paused&&state.winner<0){fixedAccumulator=Math.min(.12,fixedAccumulator+dt);let ticks=0;while(fixedAccumulator>=STEP&&ticks++<5){captureRenderHistory();step(STEP);fixedAccumulator-=STEP}}else{fixedAccumulator=0;renderHistory=null;}}else renderHistory=null;
 updateVisuals(dt);hudTimer+=dt;if(hudTimer>.15){hudTimer=0;refreshHUD();}
 if(mode==='host'&&connected&&!(lanLobby&&lanLobby.active)){snapshotTimer+=dt;if(snapshotTimer>.09){snapshotTimer=0;nativePacket({type:'state',state:serializeState()})}}
 if(mode==='guest'&&connected&&!lanSpectating&&!(lanLobby&&lanLobby.active)){sendTimer+=dt;if(sendTimer>.05){sendTimer=0;nativePacket({type:'input',matchId:state.matchId,revision:lanLobby?.revision,
   input:menu.classList.contains('hidden')&&!document.hidden?makeControl(true):{moveX:0,moveY:0,fire:false}})}}
 render(dt,renderHistory?fixedAccumulator/STEP:1);drawLobbyPreview(dt);updateMusic();requestAnimationFrame(loop)}
function bridgeReady(){return !!window.AndroidBridge}

/* Nearby LAN lobby v1 — host owns all match rules; guest explicitly readies.
   No saved Solo/Quick Play options, match scoring or Wi-Fi host authority changes. */
let lanLobby=null;
// D3-B1 read-only spectator + D3-B2 host-owned next-round/match queue.
let lanSpectating=false,lanSpectatePending=null;
let lanRoomFull=false,lanRetryEndpoint=null;
let lanHostJoinNext=null,lanHostJoinSeq=0,lanHostPromotedMatchId=0;
let lanGuestJoinNext='none',lanGuestQueueBoundary='match',lanGuestJoinSeq=0,
 lanGuestJoinPending=false,lanGuestPromotePending=null;
function joinNextBoundary(){
 return state?.lanSeries&&!state.lanSeries.concluded&&state.lanSeries.round<3?'round':'match';
}
function guestJoinNextAction(action){
 if(mode!=='guest'||!connected||!lanSpectating||!lanLobby||lanGuestJoinPending||
  !['join','cancel'].includes(action)||!Number.isSafeInteger(state?.matchId)||
  (action==='join'&&lanGuestJoinNext==='queued')||
  (action==='cancel'&&lanGuestJoinNext!=='queued'))return false;
 lanGuestJoinSeq++;lanGuestJoinPending=true;
 nativePacket({type:'join-next',version:2,revision:lanLobby.revision,
  matchId:state.matchId,seq:lanGuestJoinSeq,action});
 return true;
}
const LAN_SIDES={ffa:'FREE FOR ALL',coop:'CO-OP VS BOTS',teams:'OPPOSING TEAMS',tdm:'TEAM DEATHMATCH'};
const LAN_SIZE={small:'SMALL',standard:'STANDARD',large:'LARGE'};
const LAN_SKILL={casual:'RELAXED',normal:'STANDARD',spicy:'CHALLENGE'};
// Ignore malformed network snapshots before they can replace the live game state.
 // Android transport bounds packet size, but a peer can still send a short,
 // structurally incomplete JSON object. Never promote it into render/HUD state.
function validRemoteSnapshot(s){
 const n=Array.isArray(s?.tanks)?s.tanks.length:0;
 if(n<2||n>6||!s.config||typeof s.config!=='object'||Array.isArray(s.config))return false;
 if(!Number.isInteger(s.mazeSeed)||s.mazeSeed<1||!Number.isFinite(s.elapsedSeconds)||s.elapsedSeconds<0)return false;
 if(!Array.isArray(s.lives)||s.lives.length!==n||!s.lives.every(v=>Number.isInteger(v)&&v>=0))return false;
 if(s.config.teamIdsMode!==undefined&&s.config.teamIdsMode!==s.config.teamMode)return false;
 if(s.config.teamIds!==undefined&&(!Array.isArray(s.config.teamIds)||s.config.teamIds.length!==n||
  !s.config.teamIds.every((id,i)=>Number.isInteger(id)&&
   (s.config.teamMode==='ffa'?id===i:(id===0||id===1)))))return false;
 if(s.config.ffaColors!==undefined&&(!Array.isArray(s.config.ffaColors)||
  (s.config.teamMode==='ffa'&&(s.config.ffaColors.length!==n||
   new Set(s.config.ffaColors).size!==n||
   !s.config.ffaColors.every(c=>PALETTE.includes(c))))))return false;
 // Host-authored scored state must be complete before guest HUD can use it.
 if(s.config.matchModeId==='scored_tdm'&&!s.scored)return false;
 if(s.scored!==undefined&&s.scored!==null){
  const m=s.scored;
  if(!m||m.version!==1||m.matchId!==s.matchId||m.playerCount!==n||
   !Number.isInteger(m.scoreTarget)||m.scoreTarget<1||m.scoreTarget>100||
   !Number.isFinite(m.clockSeconds)||m.clockSeconds<30||m.clockSeconds>1800||
   !Number.isFinite(m.elapsedSeconds)||m.elapsedSeconds<0||m.elapsedSeconds>m.clockSeconds||
   !Array.isArray(m.teamIds)||m.teamIds.length!==n||
   !Array.isArray(m.operatorKOs)||m.operatorKOs.length!==n||
   !Array.isArray(m.deaths)||m.deaths.length!==n||
   !Array.isArray(m.respawns)||m.respawns.length!==n||
   ![...m.operatorKOs,...m.deaths,...m.respawns].every(v=>Number.isSafeInteger(v)&&v>=0)||
   !Array.isArray(m.creditedIncidents)||m.creditedIncidents.length>200||
   !m.creditedIncidents.every(v=>typeof v==='string'&&/^[-a-zA-Z0-9_:]{1,80}$/.test(v))||
   typeof m.finished!=='boolean'||(m.finished&&(!m.result||!Array.isArray(m.result.scores))))return false;
  if(m.mode==='teams'){
   if(s.config.teamMode!=='teams'||!s.config.teamIds||
     !m.teamIds.every((v,i)=>v===s.config.teamIds[i])||
     m.teamIds.filter(v=>v===0).length!==m.teamIds.filter(v=>v===1).length)return false;
   if(s.config.lanScoredTdm===true&&m.scoreTarget!==s.config.lanScoreTarget)return false;
  }else if(m.mode!=='ffa'||!m.teamIds.every((v,i)=>v===i))return false;
  if(m.finished&&((!Number.isInteger(m.result.winningSide)&&m.result.winningSide!==null)||
   m.result.scoreTarget!==m.scoreTarget||m.result.scores.length!==(m.mode==='teams'?2:n)))return false;
 }
 if(s.config.lanScoredTdm===true&&s.config.lanSeriesRounds===3){
  if(!window.SectorLanSeries?.valid(s.lanSeries,{matchId:s.matchId,finished:s.scored?.finished===true}))return false;
  if(s.winner>=0&&s.scored?.result?.winningSide!==undefined&&
    s.lanSeries.wins[s.scored.result.winningSide]===undefined&&s.scored.result.winningSide!==null)return false;
 }else if(s.lanSeries!==undefined&&s.lanSeries!==null)return false;
 if(!Array.isArray(s.kos)||s.kos.length!==n||!s.kos.every(v=>Number.isInteger(v)&&v>=0))return false;
 if(!Array.isArray(s.bullets)||s.bullets.length>128||!Array.isArray(s.vehicles)||s.vehicles.length>MAX_LAN_VEHICLES
    ||!Array.isArray(s.pickups)||s.pickups.length>8||!Array.isArray(s.fxEvents)||s.fxEvents.length>12)return false;
 const point=t=>t&&typeof t==='object'&&Number.isFinite(t.x)&&Number.isFinite(t.y);
 if(!s.tanks.every(t=>point(t)&&Number.isFinite(t.a)))return false;
 if(!s.bullets.every(b=>point(b)&&Number.isFinite(b.vx)&&Number.isFinite(b.vy)))return false;
 if(!s.vehicles.every(v=>point(v)&&Number.isFinite(v.armor)))return false;
 if(!s.pickups.every(point))return false;
 if(!s.fxEvents.every(e=>point(e)&&Number.isFinite(e.id)))return false;
 // Optional host-approved local visibility metadata: never accept enemy or
 // player indices, malformed arrays, duplicates or more than two entries.
 if(s.allyAim!==undefined&&(!Array.isArray(s.allyAim)||s.allyAim.length>2||
  new Set(s.allyAim).size!==s.allyAim.length||
  !s.allyAim.every(i=>Number.isInteger(i)&&i>=s.humanCount&&i<n&&
    teamOf(i,s)===teamOf(1,s))))return false;
 return true;
}
function sanitizeLanOptions(raw){
 const v=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{},base=selectedRules;
 const teamMode=LAN_SIDES[v.lanMode]?v.lanMode:LAN_SIDES[v.teamMode]?v.teamMode:'ffa';
 let botCount=Number.isInteger(v.botCount)&&v.botCount>=0&&v.botCount<=4?v.botCount:0;
 // D3-A2: both TDM and Team Survival require equal faction rosters.
 if((teamMode==='tdm'||teamMode==='teams')&&botCount%2)botCount=Math.min(4,botCount+1);
 return {mapSize:LAN_SIZE[v.mapSize]?v.mapSize:base.mapSize,
  botCount,teamMode,
  hostSide:v.hostSide==='coral'||v.lanHostSide==='coral'?'coral':'cyan',
  scoreTarget:[15,30].includes(v.scoreTarget)?v.scoreTarget:[15,30].includes(v.lanScoreTarget)?v.lanScoreTarget:15,
  rounds:teamMode==='tdm'&&(v.rounds===3||v.lanSeriesRounds===3)?3:1,
  startLives:[2,3,5].includes(v.startLives)?v.startLives:base.startLives,
  botSkill:LAN_SKILL[v.botSkill]?v.botSkill:base.botSkill,
  friendlyFire:teamMode!=='ffa'&&v.friendlyFire===true};
}
function lanDescription(r){
 const score=r.teamMode==='tdm'?' · FIRST TO '+r.scoreTarget+' KOs · '+(r.rounds===3?'BEST OF 3':'SINGLE MATCH'):' · '+r.startLives+' LIVES';
 const sides=(r.teamMode==='tdm'||r.teamMode==='teams')?
  ' · HOST '+(r.hostSide==='coral'?'CORAL':'CYAN')+' / GUEST '+(r.hostSide==='coral'?'CYAN':'CORAL'):'';
 const hostOnly=mode==='host'&&!connected;
 const bots=r.botCount+(hostOnly?1:0);
 const role=hostOnly?(r.teamMode==='coop'?' · 1 AI ALLY / '+r.botCount+' ENEMY BOTS':
  ' · 1 HUMAN / '+bots+' AI'):'';
 return (bots===0?'NO BOTS':bots+' BOT'+(bots===1?'':'S'))+role+
  ' · '+LAN_SIZE[r.mapSize]+score+sides+' · FF '+(r.friendlyFire?'ON':'OFF');
}
function lanCanStart(){
 if(!lanLobby||mode!=='host')return false;
 const r=lanLobby.rules;
 if(!connected){
  // Reserved seat 1 becomes real AI, but Co-op still requires enemy actors.
  return r.teamMode==='ffa'||(r.teamMode==='coop'&&r.botCount>=1)||
   ((r.teamMode==='teams'||r.teamMode==='tdm')&&r.botCount%2===0);
 }
 return !!lanLobby.guestReady&&!(r.teamMode==='coop'&&r.botCount===0)&&
  !((r.teamMode==='teams'||r.teamMode==='tdm')&&r.botCount%2!==0);
}
function lanLobbyHTML(hostRole){
 const name=hostRole?'HOST MATCH':'JOINED MATCH';
 const controls=hostRole?'<div class="lan-settings-guide"><strong>MATCH SETTINGS</strong><span>SCROLL FOR MORE RULES</span></div><div class="lan-grid">'+
 '<label>MATCH TYPE<select data-lan-setting="teamMode"><option value="ffa">FREE FOR ALL</option><option value="coop">CO-OP VS BOTS</option><option value="teams">OPPOSING TEAMS</option><option value="tdm">TEAM DEATHMATCH · SCORE</option></select></label>'+
 '<label>HOST FACTION<select data-lan-setting="hostSide"><option value="cyan">CYAN · GUEST CORAL</option><option value="coral">CORAL · GUEST CYAN</option></select></label>'+
 '<label>KO TARGET<select data-lan-setting="scoreTarget"><option value="15">15 TEAM KOs</option><option value="30">30 TEAM KOs</option></select></label>'+
 '<label>MATCH SERIES<select data-lan-setting="rounds"><option value="1">SINGLE MATCH</option><option value="3">BEST OF 3</option></select></label>'+
 '<label>ADDITIONAL AI SLOTS<select data-lan-setting="botCount"><option value="0">0 · 1v1 NO BOTS</option><option value="1">1 BOT</option><option value="2">2 BOTS</option><option value="3">3 BOTS</option><option value="4">4 BOTS</option></select><small id="lan-ai-note" class="lan-ai-note">HOST ONLY: PLAYER 2 BECOMES AI</small></label>'+
 '<label>MAZE<select data-lan-setting="mapSize"><option value="small">SMALL</option><option value="standard">STANDARD</option><option value="large">LARGE</option></select></label>'+
 '<label>PILOT LIVES<select data-lan-setting="startLives"><option value="2">2</option><option value="3">3</option><option value="5">5</option></select></label>'+
 '<label>BOT SKILL<select data-lan-setting="botSkill"><option value="casual">RELAXED</option><option value="normal">STANDARD</option><option value="spicy">CHALLENGE</option></select></label>'+ 
 '<label>FRIENDLY FIRE<select data-lan-setting="friendlyFire"><option value="off">OFF · ALLIES PASS THROUGH</option><option value="on">ON · ALLIES SOLID</option></select></label>'+
 '</div>':'<div class="lan-summary"><strong id="lan-guest-rules">AWAITING HOST RULES</strong><span>Only the host can change the match setup.</span></div>';
 return '<section class="lan-lobby" aria-label="Local multiplayer waiting room">'+
 '<header class="lan-lobby-head"><div class="eyebrow">LOCAL WI-FI / PRIVATE MATCH</div><h2>'+name.replace(' ',' <span>')+'</span></h2><p>'+(hostRole?'Start against bots now, or wait for another phone. Players joining mid-match wait for the next match.':'Join the host room and press READY when available.')+'</p></header>'+
 '<div class="lan-lobby-body"><div class="lan-presence"><div class="lan-presence-slot"><span>PLAYER 1 · HOST</span><strong id="lan-host-presence">CONNECTED</strong></div><div class="lan-presence-slot"><span>PLAYER 2 · GUEST</span><strong id="lan-guest-presence">WAITING</strong></div></div>'+
 (hostRole?'<p class="lan-address">HOST ADDRESS · <span id="host-address">STARTING WI-FI ROOM...</span></p>':'')+
 '<div class="lan-lobby-controls">'+controls+'</div></div>'+
 '<footer class="lan-lobby-footer"><p id="lan-lobby-message" class="lan-lobby-message" role="status">WAITING FOR PLAYER TWO</p>'+
 '<div class="lan-lobby-actions">'+(hostRole?'<button class="primary" type="button" data-action="lan-start" disabled>START MATCH</button>':'<button class="primary" type="button" data-action="lan-ready" disabled>READY</button>')+
 '<button type="button" data-action="close">LEAVE MATCH</button></div></footer></section>';
}
function refreshLanLobby(){
 if(!lanLobby||!document.getElementById('lan-lobby-message'))return;
 const r=lanLobby.rules,hostRole=mode==='host';
 if(hostRole)for(const el of document.querySelectorAll('[data-lan-setting]'))el.value=el.dataset.lanSetting==='friendlyFire'?(r.friendlyFire?'on':'off'):String(r[el.dataset.lanSetting]);
 const ffLabel=document.querySelector('[data-lan-setting="friendlyFire"]')?.closest?.('label');if(ffLabel)ffLabel.hidden=r.teamMode==='ffa';
 const sideLabel=document.querySelector('[data-lan-setting="hostSide"]')?.closest?.('label');
 if(sideLabel)sideLabel.hidden=!(r.teamMode==='teams'||r.teamMode==='tdm');
 const targetLabel=document.querySelector('[data-lan-setting="scoreTarget"]')?.closest?.('label');
 if(targetLabel)targetLabel.hidden=r.teamMode!=='tdm';
 const seriesLabel=document.querySelector('[data-lan-setting="rounds"]')?.closest?.('label');
 if(seriesLabel)seriesLabel.hidden=r.teamMode!=='tdm';
 const livesLabel=document.querySelector('[data-lan-setting="startLives"]')?.closest?.('label');
 if(livesLabel)livesLabel.hidden=r.teamMode==='tdm';
 const botSelect=document.querySelector('[data-lan-setting="botCount"]');
 const aiNote=document.getElementById('lan-ai-note');
 if(aiNote)aiNote.textContent=connected?'GUEST CONNECTED · SELECT EXTRA AI ONLY':'HOST ONLY · PLAYER 2 ADDS ONE AI';
 if(botSelect?.options)for(const option of botSelect.options){
  const n=Number(option.value);const hostOnly=hostRole&&!connected;
  option.disabled=((r.teamMode==='tdm'||r.teamMode==='teams')&&n%2===1)||
   (r.teamMode==='coop'&&n===0);
  if((r.teamMode==='tdm'||r.teamMode==='teams')&&n%2===0){
   const bots=n+(hostOnly?1:0);
   option.textContent=bots+' BOT'+(bots===1?'':'S')+' · '+(n/2+1)+'v'+(n/2+1);
  }else if(hostOnly&&r.teamMode==='coop'){
   option.textContent=(n+1)+' AI · 1 ALLY + '+n+' ENEM'+(n===1?'Y':'IES');
  }else if(hostOnly&&r.teamMode==='ffa'){
   option.textContent=(n+1)+' AI OPPONENT'+(n===0?'':'S');
  }else option.textContent=n+' ADDITIONAL AI';
 }
 if((mode==='host'||mode==='guest')&&lanLobby.hasRules){
  const teamMatch=r.teamMode==='teams'||r.teamMode==='tdm';
  const team=mode==='host'?(r.hostSide==='coral'?1:0):(r.hostSide==='coral'?0:1);
  document.getElementById('mode-label').textContent=teamMatch?'YOU: '+(team===0?'CYAN':'CORAL'):mode==='host'?'HOST MATCH':'JOIN MATCH';
 }
 const skillLabel=document.querySelector('[data-lan-setting="botSkill"]')?.closest?.('label');
 if(skillLabel)skillLabel.hidden=r.botCount===0&&!(hostRole&&!connected&&lanCanStart());
 const guestPresence=document.getElementById('lan-guest-presence');
 if(guestPresence)guestPresence.textContent=!connected?'WAITING':hostRole?(lanLobby.guestReady?'READY':'NOT READY'):lanLobby.hostBusy?'HOST IN MATCH':(lanLobby.myReady?'READY':'NOT READY');
 const hostPresence=document.getElementById('lan-host-presence');
 if(hostPresence)hostPresence.textContent=connected?'CONNECTED':'HOSTING';
 const summary=document.getElementById('lan-guest-rules');
 if(summary)summary.textContent=LAN_SIDES[r.teamMode]+' · '+lanDescription(r);
 const problem=r.teamMode==='coop'&&r.botCount===0;
 const message=document.getElementById('lan-lobby-message');
 if(message)message.textContent=problem?'CO-OP REQUIRES AT LEAST ONE BOT':
  !connected?(hostRole&&lanCanStart()?'ROOM OPEN · START VS BOTS NOW':'WAITING FOR LEGAL MATCH RULES'):
  hostRole?(lanLobby.guestReady?'BOTH PLAYERS READY · DEPLOY WHEN READY':'GUEST NOT READY · WAIT FOR READY'):
  lanLobby.hostBusy?'HOST IS PLAYING BOTS · WAIT FOR NEXT MATCH':
  lanLobby.myReady?'READY · WAIT FOR HOST TO START':'CHECK RULES, THEN PRESS READY';
 const start=document.querySelector('[data-action="lan-start"]');
 if(start){start.disabled=!lanCanStart();start.textContent=!connected&&lanCanStart()?'START VS BOTS':'START MATCH';}
 const ready=document.querySelector('[data-action="lan-ready"]');
 if(ready){ready.disabled=!connected||!lanLobby.hasRules||lanLobby.hostBusy===true;ready.textContent=lanLobby.myReady?'CANCEL READY':'READY';}
}
function publishLanLobby(){
 if(mode!=='host'||!connected||!lanLobby)return;
 nativePacket({type:'lobby',version:1,revision:lanLobby.revision,rules:lanLobby.rules,postMatch:!!lanLobby.postMatch});
}
function startLanLobby(fromResults=false){
 const rules=fromResults?sanitizeLanOptions(state.config):sanitizeLanOptions({...selectedRules,botCount:0,teamMode:'ffa'});
 lanLobby={rules,revision:fromResults?(lanLobby?.revision||1)+1:1,guestReady:false,myReady:false,hasRules:true,active:true,postMatch:fromResults};
 setPanel(lanLobbyHTML(true));refreshLanLobby();
}
function changeLanRule(el){
 if(!lanLobby||mode!=='host'||!lanLobby.active)return;
 const key=el.dataset.lanSetting;
 if(!['teamMode','botCount','mapSize','startLives','botSkill','friendlyFire','hostSide','scoreTarget','rounds'].includes(key))return;
 const next=sanitizeLanOptions({...lanLobby.rules,[key]:key==='friendlyFire'?el.value==='on':['botCount','startLives','scoreTarget','rounds'].includes(key)?Number(el.value):el.value});
 if(JSON.stringify(next)===JSON.stringify(lanLobby.rules))return;
 lanLobby.rules=next;lanLobby.revision++;lanLobby.guestReady=false;
 refreshLanLobby();publishLanLobby();
}
function guestLanReady(){
 if(!lanLobby||mode!=='guest'||!connected||!lanLobby.hasRules||lanLobby.hostBusy)return;
 lanLobby.myReady=!lanLobby.myReady;
 nativePacket({type:'ready',revision:lanLobby.revision,ready:lanLobby.myReady});
 refreshLanLobby();
}
function returnToLanRules(){
 if(mode!=='host'||(!connected&&state.config?.lanHostSolo!==true)||state.winner<0||lanLobby?.active)return;
 paused=true;neutralizeGuestInput();releaseControls();
 lanHostJoinNext=null;lanHostJoinSeq=0;
 startLanLobby(true);publishLanLobby();
}
function launchLanMatch(){
 if(!lanCanStart())return;
 const r=lanLobby.rules,tdm=r.teamMode==='tdm';
 // Lobby 'tdm' maps to the already tested teams/KO scorer at deployment.
 const config={...selectedRules,...r,teamMode:tdm?'teams':r.teamMode,
  lanMode:r.teamMode,lanSquads:tdm||r.teamMode==='teams',lanHostSide:r.hostSide,
  lanScoredTdm:tdm,lanScoreTarget:r.scoreTarget,lanSeriesRounds:r.rounds,
  lanHostSolo:!connected,pilotMode:true,
  matchModeId:tdm?'scored_tdm':null,quickPlayMatch:false,customMatch:false};
 if(config.teamMode==='coop'&&config.botCount===0)return;
 state=initialState(0,config,freshSectorSeed(state?.mazeSeed));
 neutralizeGuestInput();camera.zoom=null;roundUnlocks=[];lastRemoteFxId=0;
 lanLobby.active=false;paused=false;fixedAccumulator=0;
 document.getElementById('mode-label').textContent=config.teamMode==='teams'?'YOU: '+(state.config.teamIds[0]===0?'CYAN':'CORAL'):'HOST MATCH';
 refreshHUD();
 // Separate start event precedes the first authoritative snapshot on TCP.
 if(connected){
  nativePacket({type:'start',revision:lanLobby.revision});
  nativePacket({type:'state',state:serializeState()});
 }
 exitMenu();audioCue('deploy');notice('NEW FIELD · FIGHT!',1400);
}

// D3-C2A: one explicit, in-memory retry target; never resume stale game authority.
function joinLanEndpoint(host,port){
 if(!bridgeReady()||mode!=='guest'||typeof host!=='string'||host.length>64||
    !Number.isInteger(port)||port<1||port>65535)return false;
 lanRetryEndpoint={host,port};lanRoomFull=false;
 document.getElementById('mode-label').textContent='CONNECTING';
 window.AndroidBridge.joinGame(host,port);
 return true;
}
function retryLanEndpoint(){
 if(mode!=='guest'||connected||!lanRetryEndpoint)return false;
 const target=lanRetryEndpoint;
 // Native join starts a NEW socket generation. No old match/queue/input role survives.
 newMatch('guest');
 setPanel('<section class="lan-utility lan-recovery" aria-label="Reconnecting to local game">'+
  '<header class="lan-utility-head"><div class="eyebrow">FIELDGRID / LOCAL RECOVERY</div><h2>RECONNECTING</h2><p>Retrying the last room address.</p></header>'+
  '<div class="lan-utility-body"><span class="lan-brief-serial">CONNECTION IN PROGRESS</span><p role="status" class="lan-recovery-message">The host may have a new address or port. Both phones must be on the same Wi-Fi.</p></div>'+
  '<footer class="lan-utility-actions"><button type="button" data-action="close">CANCEL · MAIN MENU</button></footer></section>');
 return joinLanEndpoint(target.host,target.port);
}
function showLanGuestRecovery(kind){
 if(mode!=='guest')return;
 const full=kind==='full',failed=kind==='failed';
 const title=full?'ROOM FULL':failed?'CONNECTION FAILED':'CONNECTION LOST';
 const detail=full?'This host already has a guest or spectator. Try again after they leave.':
  failed?'Could not reach the host. Check that both devices are on the same Wi-Fi.':
  'The host or network connection ended. You can reconnect to the last address.';
 setPanel('<section class="lan-utility lan-recovery" aria-label="Local connection recovery">'+
  '<header class="lan-utility-head"><div class="eyebrow">FIELDGRID / CONNECTION STATUS</div><h2>'+title+'</h2><p>LOCAL WI-FI / RECOVERY</p></header>'+
  '<div class="lan-utility-body"><span class="lan-brief-serial">CONNECTION REPORT</span><p class="lan-recovery-message" role="status">'+detail+'</p>'+
  '<p class="lan-utility-note">Retry this room, discover another, or enter a different host address.</p></div>'+
  '<footer class="lan-utility-actions lan-recovery-actions">'+
  (lanRetryEndpoint?'<button class="primary" data-action="lan-retry">RETRY LAST ROOM</button>':'')+
  '<button '+(lanRetryEndpoint?'':'class="primary" ')+'data-action="find">FIND NEARBY ROOMS</button>'+
  '<button data-action="manual">JOIN BY IP</button><button data-action="close">MAIN MENU</button></footer></section>');
}
// UIV2-D presentation only. Keep the original action dispatch and native bridge.
function lanEntryHTML(){
 return '<section class="lan-entry" aria-label="Local Wi-Fi play">'+
 '<header class="lan-entry-head"><div><div class="eyebrow">SECTOR REBOUND / SAME WI-FI</div><h2>LOCAL <span>PLAY</span></h2><p>Host or join on the same Wi-Fi network.</p></div><button type="button" class="lan-header-back" data-action="help-back">← BACK</button></header>'+
 '<div class="lan-entry-main">'+
 '<div class="lan-entry-brief"><canvas id="menu-preview" class="lan-room-preview" width="300" height="190" aria-hidden="true"></canvas><div class="lan-entry-copy"><span class="lan-brief-serial">SAME WI-FI NETWORK</span><strong>PLAY ON YOUR WI-FI.</strong><p>Host a match here or join a room from another Android phone.</p><span class="lan-entry-local">NO INTERNET MATCHMAKING</span></div></div>'+
 '<div class="lan-entry-choices" role="group" aria-label="Choose local multiplayer connection method">'+
 '<button type="button" class="primary lan-entry-host" data-action="host"><span class="lan-entry-symbol" aria-hidden="true">+</span><span class="lan-entry-action-copy"><strong>HOST GAME</strong><small>CREATE ROOM · CHOOSE MATCH RULES</small></span></button>'+
 '<div class="lan-entry-join-options">'+
 '<button type="button" data-action="find"><span class="lan-entry-symbol" aria-hidden="true">◎</span><span class="lan-entry-action-copy"><strong>FIND GAME</strong><small>DISCOVER THIS WI-FI</small></span></button>'+
 '<button type="button" data-action="manual"><span class="lan-entry-symbol" aria-hidden="true">↗</span><span class="lan-entry-action-copy"><strong>JOIN BY IP</strong><small>ENTER HOST ADDRESS</small></span></button></div></div></div>'+
 '<p class="lan-entry-footnote">LOCAL NETWORK · NO ONLINE MATCHMAKING</p></section>';
}
function host(){if(!bridgeReady()){notice('Nearby mode requires the Android APK');return}lanRetryEndpoint=null;newMatch('host');startLanLobby();window.AndroidBridge.hostGame()}
function find(){if(!bridgeReady()){notice('Nearby mode requires the Android APK');return}lanRetryEndpoint=null;newMatch('guest');setPanel('<section class="lan-utility lan-discover" aria-label="Find local Wi-Fi game">'+
 '<header class="lan-utility-head"><div class="eyebrow">FIELDGRID / LOCAL OPERATIONS</div><h2>FIND <span>GAME</span></h2><p>Discover a room hosted on your current Wi-Fi.</p></header>'+
 '<div class="lan-utility-body"><span class="lan-brief-serial">02 / ROOM DISCOVERY</span><p id="find-status" role="status" aria-live="polite">Looking for games on the same Wi-Fi...</p><div id="rooms" aria-label="Discovered local rooms"></div><p class="lan-utility-note">No rooms listed? Keep both devices on the same Wi-Fi, or join using the host address.</p></div>'+
 '<footer class="lan-utility-actions"><button type="button" class="primary" data-action="manual">JOIN BY LOCAL IP</button><button type="button" data-action="close">BACK TO MENU</button></footer></section>');window.AndroidBridge.findGames()}
function manual(){if(!bridgeReady()){notice('Manual LAN join requires the Android APK');return}lanRetryEndpoint=null;newMatch('guest');setPanel('<section class="lan-utility lan-manual" aria-label="Join local game by address">'+
 '<header class="lan-utility-head"><div class="eyebrow">FIELDGRID / LOCAL OPERATIONS</div><h2>JOIN <span>BY IP</span></h2><p>Use the address and port displayed on the host phone.</p></header>'+
 '<div class="lan-utility-body"><span class="lan-brief-serial">03 / MANUAL CONNECTION</span><label class="lan-ip-label" for="lan-address">HOST ADDRESS / PORT<input type="text" id="lan-address" placeholder="192.168.1.25:47321" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false"></label><p class="lan-utility-note">Both Android phones must be connected to the same Wi-Fi. Example: 192.168.1.25:47321</p></div>'+
 '<footer class="lan-utility-actions"><button type="button" class="primary" data-action="ip-join">CONNECT</button><button type="button" data-action="find">FIND NEARBY</button><button type="button" data-action="close">MAIN MENU</button></footer></section>')}
function stop(){if(bridgeReady())window.AndroidBridge.stopNetwork();connected=false;paused=true;lanLobby=null;lanSpectating=false;lanSpectatePending=null;lanRoomFull=false;lanRetryEndpoint=null;
 lanHostJoinNext=null;lanHostJoinSeq=0;lanHostPromotedMatchId=0;
 lanGuestJoinNext='none';lanGuestQueueBoundary='match';lanGuestJoinSeq=0;lanGuestJoinPending=false;lanGuestPromotePending=null;
 document.getElementById('game-screen')?.classList.remove('spectating');neutralizeGuestInput();mode='idle';playlistBag=[];lastSoloModeId=null;releaseControls();document.getElementById('mode-label').textContent='NO GAME ACTIVE';panel.innerHTML=originalPanel;applyPrefsToUI();menu.classList.remove('hidden')}
const originalPanel=panel.innerHTML;
panel.addEventListener('input',e=>{if(e.target?.id==='sfx-volume'){const v=Number(e.target.value);if(Number.isInteger(v)&&v>=0&&v<=100){sfxVolume=v;const preview=document.getElementById('sfx-preview');if(preview)preview.disabled=!comfort.sound||v===0;const label=document.getElementById('sfx-volume-value');if(label)label.textContent=v+'%';}return;}if(e.target?.id==='music-volume'){const v=Number(e.target.value);if(Number.isInteger(v)&&v>=0&&v<=100){musicVolume=v;const label=document.getElementById('music-volume-value');if(label)label.textContent=v+'%';syncRecordedMusic();}}});
panel.addEventListener('change',e=>{const el=e.target;if(el.id==='sfx-volume'){const v=Number(el.value);if(Number.isInteger(v)&&v>=0&&v<=100)sfxVolume=v;applyPrefsToUI();savePrefs();return;}if(el.id==='music-volume'){const v=Number(el.value);if(Number.isInteger(v)&&v>=0&&v<=100)musicVolume=v;savePrefs();return;}if(el?.dataset?.lanSetting){changeLanRule(el);return;}if(el.id==='custom-preset-select'){pendingPresetDelete='';refreshCustomPresetUI();customPresetStatus('SELECT LOAD TO APPLY SAVED RULES');return;}if(el.id?.startsWith('custom-')){readCustomScreen();refreshCustomUI();return;}if(el.id?.startsWith('pref-')){const key=el.id.slice(5);if(key in comfort)comfort[key]=el.checked;applyPrefsToUI()}savePrefs()});
loadPrefs();
dossierStore=window.SectorDossier?.createStore((()=>{try{return window.localStorage}catch(_){return null}})())||null;
loadPaint(); // Dossier milestones must be available before restoring earned selections.

// Physical touch/mouse should not leave a persistent keyboard-focus halo.
 // Real keyboard input restores :focus-visible behavior without changing selection.
menu.addEventListener('pointerdown',e=>{
 if(e.target?.closest?.('button,summary'))menu.dataset.inputModality='pointer';
});
menu.addEventListener('keydown',e=>{
 if(['Tab','ArrowLeft','ArrowRight','Home','End','Enter',' ','Spacebar'].includes(e.key))menu.dataset.inputModality='keyboard';
});
menu.addEventListener('keydown',e=>{
 const tab=e.target.closest?.('.hangar-tabs [role="tab"]');
 if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
 e.preventDefault();
 const next=e.key==='Home'?'paint':e.key==='End'?'insignia':tab.dataset.hangarTab==='paint'?'insignia':'paint';
 showHangarTab(next);
 document.querySelector('.hangar-tabs [data-hangar-tab="'+next+'"]')?.focus();
});
// UIV3-J7 — game-feel UI feedback. A real click, change or disclosure is the
// only trigger: never use timeouts, hover cues, or a new AudioContext. The
// central audioCue() function respects the existing SOUND FX preference.
menu.addEventListener('click',e=>{
 const disclosure=e.target?.closest?.('summary');
 if(disclosure&&disclosure.closest?.(
  '.custom-advanced,.custom-preset-fold,.bay-exercise-fold,.mission-comfort-details,.mission-rules,.help-more,.privacy-more,.help-more-controls,.extra-rules'
 ))audioCue('ui-select');
});
menu.addEventListener('change',e=>{
 if(e.target?.matches?.('select,input[type="checkbox"],input[type="range"]')&&!e.target.disabled)
  audioCue('ui-select');
});
menu.addEventListener('click',e=>{const b=e.target.closest('button[data-action]');if(!b)return;const a=b.dataset.action;
 if(a==='sfx-preview'){previewSfx();return;}
 if(a==='toggle-sound'||a==='toggle-music'){togglePauseAudio(a==='toggle-sound'?'sound':'music',b);return;}
 if(!['solo','settings-play','practice','cqc','scored_ffa','scored_tdm','custom-play','duel','host','find','custom-preset-save','custom-preset-delete','custom-preset-load','ip-join'].includes(a))
  audioCue(['settings-back','help-back','dossier-back','backup-back','modes-back','custom-back','close','resume'].includes(a)?'ui-back':'ui-select');
 if(a==='lan-retry'){retryLanEndpoint();return;}else if(a==='lan-ready'){guestLanReady();return;}else if(a==='lan-start'){launchLanMatch();return;}else if(a==='modes'){openModes()}else if(a==='modes-back'){panel.innerHTML=originalPanel;applyPrefsToUI()}else if(a==='dossier'){openDossier()}else if(a==='hangar'){openHangar(!!b.closest?.('.dossier-screen'))}else if(a==='hangar-tab'){showHangarTab(b.dataset.hangarTab)}else if(a==='hangar-preview-unit'){hangarPreviewUnit=hangarPreviewUnit==='tank'?'mech':'tank';drawHangarUnitPreview()}else if(a==='hangar-back'){if(hangarReturnToDossier){openDossier()}else{panel.innerHTML=originalPanel;applyPrefsToUI()}}else if(a==='equip-paint'){
   const ok=equipPaint(b.dataset.paintId);
   refreshHangar();const status=document.getElementById('hangar-status');
   if(!ok&&status)status.textContent=paintProgress(b.dataset.paintId).eligible?'COULD NOT SAVE PAINT · CURRENT PAINT KEPT':'LOCKED · COMPLETE DOSSIER MILESTONE FIRST';
  }else if(a==='equip-emblem'){
   const ok=equipEmblem(b.dataset.emblemId);refreshHangar();
   const status=document.getElementById('emblem-status');
   if(!ok&&status){status.hidden=false;status.textContent=emblemProgress(b.dataset.emblemId).eligible?'COULD NOT SAVE INSIGNIA':'INSIGNIA LOCKED · COMPLETE DOSSIER MILESTONE';}
  }else if(a==='dossier-back'){panel.innerHTML=originalPanel;applyPrefsToUI()}else if(a==='backup'){openBackupScreen()}else if(a==='backup-back'){openDossier()}else if(['backup-export','backup-copy','backup-share','backup-preview','backup-restore'].includes(a)){doBackupAction(a)}else if(a==='help'){setPanel(document.getElementById('help-template').innerHTML)}else if(a==='help-back'){panel.innerHTML=originalPanel;applyPrefsToUI()}else if(a==='settings'){savePrefs();setPanel(document.getElementById('settings-template').innerHTML);applyPrefsToUI()}else if(a==='settings-back'){savePrefs();panel.innerHTML=originalPanel;applyPrefsToUI()}else if(a==='settings-play'){savePrefs();newMatch('solo')}else if(a==='solo')newMatch('solo');else if(a==='practice')newMatch('practice');else if(a==='daily')launchDailySector();else if(a==='forwardbay')launchForwardBayExercise();else if(a==='ctf')launchCtfExercise();else if(a==='cqc')newMatch('cqc');else if(a==='scored_ffa')newMatch('scored_ffa');else if(a==='scored_tdm')newMatch('scored_tdm');else if(a==='custom')openCustomScreen();else if(a==='custom-back'){openModes();}else if(a==='custom-play'){readCustomScreen();newMatch('custom');}
 else if(a==='custom-reset'){resetCustomDraft();refreshCustomUI();customPresetStatus('DEFAULT RULES RESTORED · SAVED PRESETS KEPT');}
 else if(a==='custom-preset-save'){
  readCustomScreen();const input=document.getElementById('custom-preset-name'),name=cleanPresetName(input?.value);
  const outcome=saveNamedCustomPreset(name);customPresetStatus(outcome.message);
  if(outcome.ok){if(input)input.value='';refreshCustomPresetUI(name);}
 }
 else if(a==='custom-preset-load'){
  const outcome=loadNamedCustomPreset(document.getElementById('custom-preset-select')?.value);
  customPresetStatus(outcome.message);if(outcome.ok)refreshCustomUI();
 }
 else if(a==='custom-preset-delete'){
  const name=document.getElementById('custom-preset-select')?.value;
  const outcome=deleteNamedCustomPreset(name);customPresetStatus(outcome.message);
  if(outcome.ok)refreshCustomPresetUI();
 }
 else if(a==='nearby'){savePrefs();setPanel(lanEntryHTML())}else if(a==='duel')newMatch('duel');else if(a==='host')host();else if(a==='find')find();else if(a==='manual')manual();else if(a==='close')stop();else if(a==='ip-join'){
 const s=document.getElementById('lan-address').value.trim(),m=s.match(/^([\da-fA-F:.]+):(\d{1,5})$/);
 if(!m||+m[2]>65535||+m[2]<1){notice('Please enter a valid address and port');return}document.getElementById('mode-label').textContent='CONNECTING';joinLanEndpoint(m[1],Number(m[2]));}});
function showRestartConfirmation(){
 if(mode==='guest'||mode==='idle'||!paused)return;
 setPanel(state.config?.dailySector?'<div class="eyebrow">DAILY SECTOR / CONFIRM</div><h2>RESTART <span>ATTEMPT?</span></h2><p class="pause-hint">Your current attempt ends. The daily maze stays the same.</p><div class="pause-actions"><button class="primary" data-action="confirm-restart">RETRY SECTOR</button><button data-action="cancel-restart">KEEP CURRENT MATCH</button></div>':'<div class="eyebrow">FIELDGRID / CONFIRM</div><h2>START <span>NEW MATCH?</span></h2><p class="pause-hint">The current match will end. A fresh maze will replace it.</p><div class="pause-actions"><button class="primary" data-action="confirm-restart">START NEW MATCH</button><button data-action="cancel-restart">KEEP CURRENT MATCH</button></div>');
}
// UIV3-J6: one compact, game-native pause surface for all existing modes.
 // This is presentation only: host/guest pause authority and button handlers
 // remain in their original flow.
function pausePanelHTML(label,title,hint,buttons){
 return '<section class="pause-screen" aria-label="In-match pause menu">'+
  '<div class="pause-head"><span class="pause-symbol" aria-hidden="true">Ⅱ</span>'+
  '<div class="pause-heading"><span class="eyebrow">'+label+'</span><h2>'+title+'</h2>'+
  '<p class="pause-hint">'+hint+'</p></div></div>'+
  '<div class="pause-actions">'+buttons+'</div>'+pauseAudioControls()+'</section>';
}
function showPauseMenu(){
 releaseControls();
 if(mode==='idle')return;
 if(mode==='solo'||mode==='duel'){
  paused=true;
  const daily=!!state.config?.dailySector;
  setPanel(pausePanelHTML(hudModeDetails().code+' · PAUSED',
    'SECTOR <span>PAUSED</span>',
    daily?'The daily maze stays fixed for this attempt.':'The match is frozen. Pick up where you left off.',
    '<button class="primary" data-action="resume">RESUME MATCH</button>'+
    '<button data-action="restart">'+(daily?'RETRY SECTOR':'NEW MATCH')+'</button>'+
    '<button data-action="close">MAIN MENU</button>'));
 }else if(mode==='host'){
  paused=true;neutralizeGuestInput();
  setPanel(pausePanelHTML(hudModeDetails().code+' · HOST PAUSED',
    'SECTOR <span>PAUSED</span>','Both players are paused.',
    '<button class="primary" data-action="resume">RESUME MATCH</button>'+
    '<button data-action="restart">NEW MATCH</button>'+
    '<button data-action="close">DISCONNECT</button>'));
 }else if(mode==='guest'){
  if(connected&&!lanSpectating)nativePacket({type:'input',input:{moveX:0,moveY:0,fire:false}});
  setPanel(pausePanelHTML(hudModeDetails().code+' · PLAYER MENU',
    'MATCH <span>MENU</span>',
    lanSpectating?'SPECTATING · READ ONLY. The host controls the match.':'The host controls rematches.',
    '<button class="primary" data-action="resume">BACK TO ARENA</button>'+
    '<button data-action="close">DISCONNECT</button>'));
 }
}
document.getElementById('solo-watch-next')?.addEventListener('click',()=>{if(cycleSoloWatchTarget())audioCue('ui-select');});
 document.getElementById('spectator-queue')?.addEventListener('click',()=>{
 guestJoinNextAction(lanGuestJoinNext==='queued'?'cancel':'join');
});
document.getElementById('menu-button').addEventListener('click',()=>{if(mode!=='idle')audioCue('ui-select');showPauseMenu()});
document.getElementById('quick-rematch')?.addEventListener('click',()=>{if(state.winner>=0&&mode!=='guest'&&mode!=='idle'){if(resetAll(mode==='solo'&&!!state.config?.quickPlayMatch)!==false){audioCue('deploy');notice(state.config?.dailySector?'SAME DAILY SECTOR · NEW ATTEMPT':'NEW FIELD · NEW FIGHT',1400)}}});
 document.getElementById('results-menu')?.addEventListener('click',()=>{if(state.winner>=0&&mode!=='idle'){audioCue('ui-back');stop()}});
// Saved Solo rewards are actionable, never imaginary unlocks or LAN entitlements.
document.getElementById('aa-rewards')?.addEventListener('click',()=>{
 if(mode!=='solo'||state.winner<0||!roundUnlocks.length)return;
 // stop() returns to the menu. Snapshot the actual earned rewards before
 // changing screens, and never generate a new reward or Dossier write here.
 const justEarned=roundUnlocks.slice();
 audioCue('ui-select');stop();openHangar(false,justEarned);
});
 document.getElementById('custom-edit')?.addEventListener('click',()=>{if(state.winner>=0&&mode==='solo'&&state.config?.customMatch){stop();openCustomScreen();}});
document.getElementById('lan-edit-rules')?.addEventListener('click',returnToLanRules);
document.getElementById('interact-btn')?.addEventListener('pointerdown',e=>{e.preventDefault();if(mode==='guest'){if(connected&&!paused&&!lanSpectating&&menu.classList.contains('hidden')&&!state.hostPaused)nativePacket({type:'interact',matchId:state.matchId,revision:lanLobby?.revision});}else tryInteract(0)});
menu.addEventListener('click',e=>{const a=e.target?.dataset?.action;
 if(a==='resume'){if(mode==='solo'||mode==='duel'||mode==='host')paused=false;exitMenu()}
 else if(a==='restart'&&mode!=='guest'){showRestartConfirmation()}
 else if(a==='cancel-restart'){showPauseMenu()}
 else if(a==='confirm-restart'&&mode!=='guest'&&paused){resetAll();exitMenu()}});
window.addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if([...Object.values(keys1),...Object.values(keys2)].includes(e.code))e.preventDefault();pressed.add(e.code);if(e.code==='KeyR'&&state.winner>=0&&mode!=='guest')resetAll(mode==='solo'&&!!state.config?.quickPlayMatch);if(e.code==='KeyE'&&!e.repeat&&menu.classList.contains('hidden')){if(mode==='guest'&&connected&&!lanSpectating&&!state.hostPaused)nativePacket({type:'interact',matchId:state.matchId,revision:lanLobby?.revision});else if(mode==='solo'||mode==='host'||mode==='duel')tryInteract(0)}});
window.addEventListener('keyup',e=>pressed.delete(e.code));window.addEventListener('blur',releaseControls);
for(const b of document.querySelectorAll('[data-key]')){const k=b.dataset.key;const release=e=>{
 if(k==='fire'&&fireAim.pointerId===e.pointerId&&e.type==='pointerup'){
  updateFireAim(e);queuePilotRelease();
 }
 touch.delete(k);b.classList.remove('active');
 if(k==='fire'&&fireAim.pointerId===e.pointerId)clearFireAim();
 try{b.releasePointerCapture(e.pointerId)}catch(_){}
};
 b.addEventListener('pointerdown',e=>{e.preventDefault();touch.add(k);b.classList.add('active');if(k==='fire'){releaseShot=null;beginFireAim(e)}b.setPointerCapture(e.pointerId)});
 if(k==='fire')b.addEventListener('pointermove',e=>{if(fireAim.pointerId===e.pointerId){e.preventDefault();updateFireAim(e)}});
 b.addEventListener('pointerup',release);b.addEventListener('pointercancel',release);b.addEventListener('lostpointercapture',e=>{touch.delete(k);b.classList.remove('active');if(k==='fire'&&fireAim.pointerId===e.pointerId)clearFireAim()})}
const joystick=document.getElementById('joystick'),knob=document.getElementById('stick-knob');
function clearStick(){stick.x=stick.y=0;stick.pointerId=null;knob.style.transform='translate(-50%, -50%)';joystick.classList.remove('active')}
function clearFireAim(){fireAim.pointerId=null;fireAim.source=null;fireAim.x=0;fireAim.y=0;fireAim.active=false;}
function beginFireAim(e,source='fire'){
 if(fireAim.pointerId!==null||source!=='fire')return;
 // On-foot FIRE-drag works for both LAN seats, with guest state sourced
 // from the latest authoritative host snapshot (seat 1).
 if(source==='fire'&&!releaseMode())return;
 fireAim.pointerId=e.pointerId;fireAim.source=source;fireAim.startX=Number(e.clientX)||0;fireAim.startY=Number(e.clientY)||0;
 fireAim.x=0;fireAim.y=0;fireAim.active=false;
}
function updateFireAim(e){
 if(fireAim.pointerId!==e.pointerId)return;
 if(!releaseMode()){clearFireAim();return;}
 const dx=(Number(e.clientX)||0)-fireAim.startX,dy=(Number(e.clientY)||0)-fireAim.startY,d=Math.hypot(dx,dy);
 // Preserve accepted pilot FIRE drag sensitivity without new tuning.
 if(d<14)return;
 fireAim.x=dx/d;fireAim.y=dy/d;fireAim.active=true;
}
function updateStick(e){const r=joystick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,rad=Math.max(1,r.width*.32);
 const dx=e.clientX-cx,dy=e.clientY-cy,d=Math.hypot(dx,dy),factor=Math.min(1,rad/Math.max(1,d));stick.x=dx*factor/rad;stick.y=dy*factor/rad;
 if(Math.hypot(stick.x,stick.y)<.12){stick.x=stick.y=0}
 knob.style.transform=`translate(calc(-50% + ${stick.x*rad}px), calc(-50% + ${stick.y*rad}px))`;}
joystick.addEventListener('pointerdown',e=>{if(stick.pointerId!==null)return;e.preventDefault();stick.pointerId=e.pointerId;joystick.setPointerCapture(e.pointerId);joystick.classList.add('active');updateStick(e)});
joystick.addEventListener('pointermove',e=>{if(stick.pointerId===e.pointerId){e.preventDefault();updateStick(e)}});
for(const key of ['pointerup','pointercancel','lostpointercapture'])joystick.addEventListener(key,e=>{if(stick.pointerId===e.pointerId){clearStick();try{joystick.releasePointerCapture(e.pointerId)}catch(_){}}});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&window.RR?.appPause)window.RR.appPause()});
window.RR={openMenu(){if(lanLobby?.active&&['host','guest'].includes(mode)){stop();return;}if(menu.classList.contains('hidden'))showPauseMenu();else if(mode==='idle')stop();else if(mode==='solo'||mode==='duel'||mode==='host'){paused=false;exitMenu()}else exitMenu()},appPause(){releaseControls();if((mode==='solo'||mode==='duel'||mode==='host')&&menu.classList.contains('hidden')){showPauseMenu();if(mode==='host'&&connected)nativePacket({type:'state',state:serializeState()});}
  if(mode==='guest'&&connected&&!lanSpectating)nativePacket({type:'input',input:{moveX:0,moveY:0,fire:false}})},nativeMessage(json){let msg;try{msg=JSON.parse(json)}catch(_){return}if(!msg||typeof msg.type!=='string')return;
 switch(msg.type){case 'hosting':{const p=document.getElementById('host-status');if(p)p.textContent='Waiting for another phone to join...';const a=document.getElementById('host-address');if(a)a.textContent=(msg.address||'LOCAL NETWORK')+':'+msg.port;refreshLanLobby();break}
 case 'found':{const r=document.getElementById('rooms');if(r&&!r.querySelector('[data-host="'+msg.host+'"]')){const b=document.createElement('button');b.textContent='JOIN '+(msg.name||'NEARBY GAME');b.dataset.host=msg.host;b.onclick=()=>{if(joinLanEndpoint(msg.host,msg.port))document.getElementById('find-status').textContent='Connecting...'};r.appendChild(b)}break}
 case 'connected':{
 if(mode!=='host'&&mode!=='guest')break;
 if(mode==='guest')lanRoomFull=false;
 if(mode==='host'&&state.config?.lanHostSolo===true&&lanLobby&&!lanLobby.active){
  connected=true;neutralizeGuestInput();remoteReleaseShot=null;
  lanHostJoinNext=null;lanHostJoinSeq=0;lanHostPromotedMatchId=0;
  nativePacket({type:'lobby',version:1,revision:lanLobby.revision,rules:lanLobby.rules,
   postMatch:false,hostBusy:true});
  nativePacket({type:'spectate',version:2,revision:lanLobby.revision,matchId:state.matchId,role:'spectator'});
  nativePacket({type:'state',state:serializeState()});
  refreshHUD();notice('GUEST JOINED · SPECTATING LIVE MATCH',2300);break;
 }
 if(mode==='host'){neutralizeGuestInput();lastGuestFireSeq=0;remoteReleaseShot=null;
  lanHostJoinNext=null;lanHostJoinSeq=0;lanHostPromotedMatchId=0;}
 connected=true;paused=true;
 document.getElementById('mode-label').textContent=mode==='guest'?'YOU: CORAL':'YOU: CYAN';
 if(mode==='host'){if(!lanLobby)startLanLobby();lanLobby.guestReady=false;refreshLanLobby();publishLanLobby();}
 else {lanLobby={rules:sanitizeLanOptions({}),revision:0,guestReady:false,myReady:false,hasRules:false,active:true};setPanel(lanLobbyHTML(false));refreshLanLobby();}
 break;}
 case 'lobby':{
 if(mode!=='guest'||!connected||!lanLobby||msg.version!==1||!Number.isInteger(msg.revision)||msg.revision<1||msg.revision<lanLobby.revision)break;
 if(!lanLobby.active){
  if((state.winner<0&&msg.postMatch!==true)||msg.revision<=lanLobby.revision)break;
  paused=true;neutralizeGuestInput();lanSpectating=false;lanSpectatePending=null;
  lanGuestJoinNext='none';lanGuestJoinPending=false;lanGuestPromotePending=null;
  document.getElementById('game-screen')?.classList.remove('spectating');
  lanLobby.active=true;lanLobby.myReady=false;setPanel(lanLobbyHTML(false));
 }
 if(msg.revision!==lanLobby.revision)lanLobby.myReady=false;
 lanLobby.revision=msg.revision;lanLobby.rules=sanitizeLanOptions(msg.rules);lanLobby.hasRules=true;
 lanLobby.hostBusy=msg.hostBusy===true;
 refreshLanLobby();break;}
 case 'spectate':{
  // Role changes require existing hostBusy lobby (or spectator rematch),
  // version, room revision and a positive match identity.
  if(mode!=='guest'||!connected||!lanLobby||msg.version!==2||msg.role!=='spectator'||
    !Number.isSafeInteger(msg.matchId)||msg.matchId<1||msg.revision!==lanLobby.revision||
    !(lanSpectating||(lanLobby.active&&lanLobby.hostBusy===true)))break;
  lanSpectatePending={matchId:msg.matchId,revision:msg.revision};break;
 }
 case 'join-next':{
  // Host owns the queue. Existing active combat is strictly read-only.
  if(mode!=='host'||!connected||!lanLobby||lanLobby.active||
   state.config?.lanHostSolo!==true||msg.version!==2||
   msg.revision!==lanLobby.revision||msg.matchId!==state.matchId||
   !Number.isSafeInteger(msg.seq)||msg.seq<=lanHostJoinSeq||msg.seq>2147483600||
   !['join','cancel'].includes(msg.action)||
   (msg.action==='join'&&lanHostJoinNext?.queued)||
   (msg.action==='cancel'&&!lanHostJoinNext?.queued))break;
  lanHostJoinSeq=msg.seq;
  lanHostJoinNext=msg.action==='join'?{queued:true,boundary:joinNextBoundary(),seq:msg.seq}:null;
  nativePacket({type:'join-next-status',version:2,revision:lanLobby.revision,
   matchId:state.matchId,seq:msg.seq,role:lanHostJoinNext?.queued?'queued':'spectator',
   boundary:lanHostJoinNext?.boundary||'match'});
  refreshHUD();break;
 }
 case 'join-next-status':{
  if(mode!=='guest'||!connected||!lanSpectating||!lanLobby||
   msg.version!==2||msg.revision!==lanLobby.revision||
   msg.matchId!==state.matchId||msg.seq!==lanGuestJoinSeq||
   !lanGuestJoinPending||!['queued','spectator'].includes(msg.role)||
   !['round','match'].includes(msg.boundary))break;
  lanGuestJoinPending=false;lanGuestJoinNext=msg.role;
  lanGuestQueueBoundary=msg.boundary;
  refreshHUD();notice(msg.role==='queued'?
   'JOIN RESERVED · NEXT '+msg.boundary.toUpperCase():'JOIN NEXT CANCELLED',1600);break;
 }
 case 'join-next-promote':{
  if(mode!=='guest'||!connected||!lanSpectating||!lanLobby||
   lanGuestJoinNext!=='queued'||msg.version!==2||
   msg.revision!==lanLobby.revision||msg.role!=='player'||
   !['round','match'].includes(msg.boundary)||
   msg.previousMatchId!==state.matchId||
   !Number.isSafeInteger(msg.matchId)||msg.matchId<=state.matchId)break;
  lanGuestPromotePending={matchId:msg.matchId,revision:msg.revision};break;
 }
 case 'ready':{
 if(mode!=='host'||!connected||!paused||!lanLobby||!lanLobby.active||msg.revision!==lanLobby.revision||typeof msg.ready!=='boolean')break;
 lanLobby.guestReady=msg.ready;refreshLanLobby();break;}
 case 'start':{
 if(mode!=='guest'||!connected||!lanLobby||!lanLobby.active||!lanLobby.myReady||msg.revision!==lanLobby.revision)break;
 lanLobby.active=false;paused=false;lastRemoteFxId=0;exitMenu();notice('NEW FIELD · FIGHT!',1400);break;}
 case 'state':if(mode==='guest'&&(!lanLobby||!lanLobby.active||lanSpectatePending)&&validRemoteSnapshot(msg.state)){
 const upcoming=msg.state;
 if(lanSpectatePending&&(upcoming.matchId!==lanSpectatePending.matchId||upcoming.config?.lanHostSolo!==true))break;
 if(lanGuestPromotePending&&(upcoming.matchId!==lanGuestPromotePending.matchId||
  upcoming.config?.lanHostSolo!==false))break;
 if(lanSpectating&&upcoming.config?.lanHostSolo!==true&&!lanGuestPromotePending)break;
 if(lanLobby?.active&&!lanSpectatePending&&!lanGuestPromotePending)break;
 if(lanGuestPromotePending){
  lanSpectating=false;lanGuestJoinNext='none';lanGuestJoinPending=false;
  lanGuestPromotePending=null;releaseControls();lastRemoteFxId=0;guestFireSeq=0;
  document.getElementById('game-screen')?.classList.remove('spectating');
  exitMenu();notice('JOINED · YOUR SEAT IS ACTIVE',1900);
 }
 if(lanSpectatePending&&!lanSpectating&&upcoming.config?.lanHostSolo===true){
  lanSpectating=true;lanLobby.active=false;paused=false;releaseControls();damagePulse=0;screenKick=0;
  document.getElementById('game-screen')?.classList.add('spectating');
  exitMenu();notice('LIVE SPECTATOR · HOST IN CONTROL',1700);
 }
 lanSpectatePending=null;if(state?.matchId!==upcoming.matchId){resultCuePlayed=false;camera.zoom=null;lastRemoteFxId=0;particles=[];damagePulse=0;screenKick=0;}
 const currentEvents=Array.isArray(upcoming.fxEvents)?upcoming.fxEvents:[];for(const event of currentEvents){if(event.id>lastRemoteFxId&&event.id<lastRemoteFxId+1000&&Number.isFinite(event.x)&&Number.isFinite(event.y)){spawnParticles(event.kind,event.x,event.y,event.color);if(!lanSpectating&&event.kind==='hit'&&event.target===1){damagePulse=.58;screenKick=comfort.shake?3.2:0}
 if(!lanSpectating&&event.kind==='armor'&&event.target===1){damagePulse=.28;screenKick=comfort.shake?2.3:0}if(event.kind==='shot'){
 const shooter=upcoming.tanks?.[event.owner],vehicle=upcoming.vehicles?.[shooter?.vehicleId];
 audioCue(['pilot-shot','tank-shot','mech-shot'].includes(event.cue)?event.cue:shooter?.onFoot?'pilot-shot':vehicle?.type==='mech'?'mech-shot':'tank-shot',event.x,event.y);
 }
 if(event.kind==='armor')audioCue('armor-hit',event.x,event.y);
 if(event.kind==='bounce')audioCue(event.cue==='bumper'?'bumper':'ricochet',event.x,event.y);
  if(event.kind==='hit')audioCue('pilot-hit',event.x,event.y);
 if(event.kind==='eject')audioCue('eject',event.x,event.y);
 if(event.kind==='guard')audioCue('barrier',event.x,event.y);
 if(event.kind==='pickup'){if(event.cue==='board'){if(event.owner===1&&!lanSpectating)audioCue('board');}else audioCue('pickup',event.x,event.y);}
 if(event.kind==='exit'&&event.cue==='exit'&&event.owner===1&&!lanSpectating)audioCue('exit');lastRemoteFxId=event.id}}state=upcoming;setArena(0,state.mazeSeed,state.config?.mapSize);
 document.getElementById('mode-label').textContent=lanSpectating?'SPECTATING · HOST':state.config?.teamMode==='teams'?'YOU: '+(teamOf(1,state)===0?'CYAN':'CORAL'):'JOIN MATCH';refreshHUD()}break;
 case 'input':if(mode==='host'&&connected&&!paused&&state.winner<0&&state.config?.lanHostSolo!==true&&msg.input&&
   (!lanHostPromotedMatchId||(msg.matchId===state.matchId&&msg.revision===lanLobby?.revision))){
   guestInput=normalizeLanInput(msg.input);guestInputAge=0;
  }break;
 case 'fire-request':{
  if(mode!=='host'||!connected||paused||state.config?.lanHostSolo===true||state.winner>=0||state.lives[1]<=0||
    msg.matchId!==state.matchId||
    (lanHostPromotedMatchId&&msg.revision!==lanLobby?.revision)||!Number.isInteger(msg.seq)||
    msg.seq<=lastGuestFireSeq||msg.seq>2147483600)break;
  const x=Number(msg.aimX),y=Number(msg.aimY),len=Math.hypot(x,y);
  if(!Number.isFinite(len)||len<.6||len>1.1)break;
  lastGuestFireSeq=msg.seq;
  remoteReleaseShot={x:x/len,y:y/len,ttl:1.6,matchId:state.matchId};
  break;
 }
 case 'interact':if(mode==='host'&&connected&&!paused&&state.config?.lanHostSolo!==true&&
   (!lanHostPromotedMatchId||(msg.matchId===state.matchId&&msg.revision===lanLobby?.revision)))tryInteract(1);break;
 case 'busy':
  if(mode==='guest'&&connected&&msg.reason==='room-full'){
   lanRoomFull=true;notice('ROOM FULL · ONE REMOTE GUEST AT A TIME',2600);
  }break;
 case 'host-offline':
  if(mode==='host'){
   connected=false;paused=true;neutralizeGuestInput();releaseControls();
   lanHostJoinNext=null;lanHostJoinSeq=0;
   setPanel('<section class="lan-utility lan-recovery" aria-label="Offline host room">'+
    '<header class="lan-utility-head"><div class="eyebrow">FIELDGRID / LOCAL RECOVERY</div><h2>ROOM <span>OFFLINE</span></h2><p>HOST ROOM CLOSED</p></header>'+
    '<div class="lan-utility-body"><span class="lan-brief-serial">HOST STATUS</span><p class="lan-recovery-message" role="status">Android stopped LAN hosting in the background. The old room is closed; opening a new one resets the match.</p></div>'+
    '<footer class="lan-utility-actions"><button class="primary" data-action="host">OPEN NEW ROOM</button><button data-action="close">MAIN MENU</button></footer></section>');
   notice('HOST OFFLINE · REOPEN THE ROOM',2500);
  }break;
 case 'disconnected':
  // Host keeps its advertised room available, even after a human guest leaves.
  if(mode==='host'&&lanLobby){
   connected=false;neutralizeGuestInput();remoteReleaseShot=null;
   lanHostJoinNext=null;lanHostJoinSeq=0;
   if(!lanLobby.active&&state?.config?.lanHostSolo!==true){
    state.config.lanHostSolo=true;lanHostPromotedMatchId=0;
   }
   if(lanLobby.active){lanLobby.guestReady=false;refreshLanLobby();}
   refreshHUD();notice('GUEST LEFT · ROOM STILL OPEN',2200);break;
  }
  if(mode!=='guest')break; // Ignore stale callbacks after leaving nearby play.
  const roomWasFull=lanRoomFull;
  connected=false;paused=true;lanLobby=null;lanSpectating=false;lanSpectatePending=null;
  lanRoomFull=false;lanGuestJoinNext='none';lanGuestJoinPending=false;lanGuestPromotePending=null;
  document.getElementById('game-screen')?.classList.remove('spectating');
  neutralizeGuestInput();clearStick();
  notice(roomWasFull?'ROOM FULL · TRY AGAIN LATER':'Other player disconnected');
  showLanGuestRecovery(roomWasFull?'full':'lost');break;
 case 'error':notice(msg.message||'Network error');if(mode==='guest'&&!connected)showLanGuestRecovery('failed');break;}}};
resizeArenaCanvas();refreshHUD();requestAnimationFrame(loop);
// M11-A is opt-in while staged. No new requests, GPU contexts or dependencies
// in the ordinary owner preview. A local, offline Pixi bundle is built and
// checked by hybrid-ui/ before this flag may be enabled by default.
if(/(?:\?|&)hybridMenu=1(?:&|$)/.test(String(window.location?.search||''))){
 // Test-only read-only resolver, not exposed in ordinary Canvas/Android play.
 window.__SRModeHudTest=hudModeDetails;
 const optionalScript=document.createElement('script');
 optionalScript.src='hybrid-menu-pixi.bundle.js';
 optionalScript.async=true;
 optionalScript.onerror=()=>{
  window.__SRHybridMenu={build:'loader',active:false,backend:'canvas',reason:'optional local Pixi bundle unavailable'};
 };
 document.head.appendChild(optionalScript);
}
})();