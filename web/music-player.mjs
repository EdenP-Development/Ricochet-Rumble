// Browser media adapter. Not mounted in the live game yet.
// Owns exactly one media element at a time; injected factory enables offline tests.
export function createMusicPlayer(policy, makeAudio = () => new Audio()) {
  let active = null;
  function release() {
    const old=active; active=null;
    if (!old) return;
    old.media.onended=null; old.media.onerror=null;
    old.media.pause(); old.media.removeAttribute('src'); old.media.load();
  }
  function current(slot, token) {
    return active===slot && slot.token===token && policy.isCurrent(token);
  }
  function play(slot) {
    const token=slot.token;
    try {
      Promise.resolve(slot.media.play()).catch(() => {
        if(current(slot,token)) dispatch({type:'error',generation:token});
      });
    } catch {
      if(current(slot,token)) dispatch({type:'error',generation:token});
    }
  }
  function bind(slot) {
    const token=slot.token;
    slot.media.onended=()=>{if(current(slot,token))dispatch({type:'ended',generation:token});};
    slot.media.onerror=()=>{if(current(slot,token))dispatch({type:'error',generation:token});};
  }
  function apply(effect) {
    if(effect.type==='stop') { release(); return; }
    if(effect.type==='replace') {
      release();
      const slot={media:makeAudio(),token:effect.generation};
      active=slot; bind(slot);
      slot.media.preload='none'; slot.media.volume=effect.volume;
      slot.media.src=effect.src;
      if(current(slot,effect.generation)) play(slot);
      return;
    }
    if(!active) return;
    if(effect.type==='volume') { active.media.volume=effect.value; return; }
    active.token=effect.generation; bind(active);
    if(effect.type==='pause') active.media.pause();
    if(effect.type==='resume') play(active);
  }
  function dispatch(event) { for(const effect of policy.dispatch(event)) apply(effect); }
  return {dispatch,dispose:()=>dispatch({type:'dispose'})};
}
