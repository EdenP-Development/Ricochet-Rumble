// Standalone soundtrack pilot: pure context policy, no DOM, storage or audio I/O.
// Adapter must serialize effects and reject stale asynchronous playback completions.
export function createMusicPolicy(manifest) {
  let context = 'startup', track = null, generation = 0, foreground = false,
      unlocked = false, paused = false, volume = 1, disposed = false;
  const last = new Map();
  const groups = {home:'menu',help:'menu',dossier:'menu',hangar:'prep',setup:'prep',lobby:'prep',match:'combat',spectator:'combat'};
  function reconcile() {
    const group = groups[context];
    const available = group ? manifest.filter(t => t.group === group && t.approved === true && t.src) : [];
    const eligible = !disposed && foreground && unlocked && volume > 0 && available.length > 0;
    if (!eligible) {
      if (!track) return [];
      track = null; return [{type:'stop', generation:++generation}];
    }
    if (track && available.some(t => t.id === track.id)) {
      if (track.paused !== paused) {
        track.paused = paused;
        return [{type:paused?'pause':'resume',generation:++generation,id:track.id}];
      }
      return [];
    }
    if (paused) {
      if (!track) return [];
      track = null; return [{type:'stop',generation:++generation}];
    }
    const previous = last.get(group);
    const next = available.find(t => t.id !== previous) || available[0];
    last.set(group,next.id);
    track = {id:next.id,paused:false};
    return [{type:'replace',id:next.id,src:next.src,volume,generation:++generation}];
  }
  return {
    dispatch(event) {
      if (disposed) return [];
      switch(event.type) {
        case 'context':
          if (context !== event.value) { if (groups[context] !== groups[event.value]) paused=false; context=event.value; }
          break;
        case 'foreground': foreground=event.value===true; break;
        case 'unlock': unlocked=true; break;
        case 'pause': paused=event.value===true; break;
        case 'volume':
          if (!Number.isFinite(event.value)) return [];
          volume=Math.max(0,Math.min(1,event.value));
          { const effects=reconcile(); return effects.length ? effects : track ? [{type:'volume',value:volume,generation}] : []; }
        case 'ended':
        case 'error':
          if (!track || event.generation!==generation) return [];
          track=null;
          if(event.type==='error') return [{type:'stop',generation:++generation}];
          break;
        case 'dispose': disposed=true; break;
        default: return [];
      }
      return reconcile();
    },
    isCurrent(token) { return !disposed && token===generation; },
    snapshot() { return {context,track:track?.id??null,generation,foreground,unlocked,paused,volume,disposed}; }
  };
}
