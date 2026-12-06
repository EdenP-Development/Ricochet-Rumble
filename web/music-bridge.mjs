// Pure classifier for existing game state. Local playback only; no authority changes.
export function resolveMusicContext(s) {
 if(s.recovery) return 'recovery';
 if(s.mode==='idle') {
  if(['hangar','setup','lobby'].includes(s.panel)) return s.panel;
  return 'home';
 }
 if(s.lobby) return 'lobby';
 if(s.finished) return 'result';
 if(s.mode==='guest'&&!s.connected) return 'recovery';
 return s.spectating?'spectator':'match';
}
export function createMusicBridge(entries, policyFactory, playerFactory) {
 if(!entries.length) return null;
 const player=playerFactory(policyFactory(entries));
 let prior='', disposed=false;
 return {
  sync(s) {
   if(disposed)return;
   const event={type:'sync',context:resolveMusicContext(s),paused:resolveMusicContext(s)!=='result'&&!!s.paused,foreground:!!s.foreground,volume:s.enabled?(Number.isFinite(s.volume)?Math.max(0,Math.min(1,s.volume)):1):0};
   const key=JSON.stringify(event);
   if(key===prior)return;
   prior=key;player.dispatch(event);
  },
  unlock(){if(!disposed)player.dispatch({type:'unlock'});},
  suspend(){if(!disposed){prior='';player.dispatch({type:'foreground',value:false});}},
  dispose(){if(!disposed){disposed=true;player.dispose();}}
 };
}
