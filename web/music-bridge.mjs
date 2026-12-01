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
 let prior={};
 function send(type,value) {
  if(prior[type]===value)return;
  prior[type]=value;player.dispatch({type,value});
 }
 return {
  sync(s) {
   // Close the foreground gate while applying context/preferences on reentry.
   if(!s.foreground)send('foreground',false);
   send('volume',s.enabled?1:0);
   send('context',resolveMusicContext(s));
   send('pause',!!s.paused);
   if(s.foreground)send('foreground',true);
  },
  unlock(){player.dispatch({type:'unlock'});},
  suspend(){send('foreground',false);},
  dispose(){player.dispose();}
 };
}
