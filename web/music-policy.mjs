// Standalone soundtrack pilot: pure context policy, no DOM, storage or audio I/O.
// Adapter must serialize effects and reject stale asynchronous playback completions.
export function createMusicPolicy(manifest) {
  let context = 'startup', track = null, generation = 0, foreground = false,
      unlocked = false, paused = false, volume = 1, disposed = false;
  const last = new Map();
  const failed = new Set();
  const seen = new Set();
  const entries = (Array.isArray(manifest) ? manifest : []).filter(t => {
    if (!t || typeof t.id !== 'string' || !t.id.trim() || seen.has(t.id) ||
        !['menu','prep','combat','results'].includes(t.group) || t.approved !== true ||
        typeof t.src !== 'string' || !t.src.trim()) return false;
    seen.add(t.id); return true;
  }).map(t => ({id:t.id,group:t.group,src:t.src}));
  const groups = {home:'menu',help:'menu',dossier:'menu',hangar:'prep',setup:'prep',lobby:'prep',match:'combat',spectator:'combat',result:'results'};
  function reconcile() {
    const group = groups[context];
    const available = group ? entries.filter(t => t.group === group && !failed.has(t.id)) : [];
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
    const previousIndex = available.findIndex(t => t.id === previous);
    const next = available[(previousIndex + 1) % available.length];
    last.set(group,next.id);
    track = {id:next.id,paused:false};
    return [{type:'replace',id:next.id,src:next.src,volume,generation:++generation}];
  }
  return {
    dispatch(event) {
      if (disposed) return [];
      switch(event.type) {
        case 'sync': {
          const oldVolume=volume;
          if(groups[context]!==groups[event.context] || (!foreground&&event.foreground===true))failed.clear();
          context=event.context; paused=event.paused===true; foreground=event.foreground===true;
          if(Number.isFinite(event.volume))volume=Math.max(0,Math.min(1,event.volume));
          const effects=reconcile();
          if(track && oldVolume!==volume && !effects.some(e=>e.type==='replace'))
            effects.push({type:'volume',value:volume,generation});
          return effects;
        }
        case 'context':
          if (context !== event.value) { if (groups[context] !== groups[event.value]) { paused=false; failed.clear(); } context=event.value; }
          break;
        case 'foreground':
          if (!foreground && event.value===true) failed.clear();
          foreground=event.value===true; break;
        case 'unlock': unlocked=true; break;
        case 'pause': paused=event.value===true; break;
        case 'volume':
          if (!Number.isFinite(event.value)) return [];
          volume=Math.max(0,Math.min(1,event.value));
          { const effects=reconcile(); return effects.length ? effects : track ? [{type:'volume',value:volume,generation}] : []; }
        case 'ended':
        case 'error':
          if (!track || event.generation!==generation) return [];
          if(event.type==='error') {
            failed.add(track.id); track=null;
            const effects=reconcile();
            return effects.length ? effects : [{type:'stop',generation:++generation}];
          }
          track=null;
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
