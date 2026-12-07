// Production boundary: only known soundtrack IDs and packaged relative files.
// Synthetic tests may use the pure policy directly; live callers must use this gate.
const groups=Object.freeze({
 'sr.menu.fieldgrid':'menu','sr.menu.sector-online':'menu',
 'sr.prep.rearm-reload':'prep','sr.combat.ricochet-protocol':'combat',
 'sr.combat.zero-clearance':'combat','sr.combat.tactical-surge':'combat',
 'sr.results.aftermath':'results'
});
export function approvedMusicEntries(input) {
 const seen=new Set();
 return (Array.isArray(input)?input:[]).flatMap(t=>{
  if(!t || !Object.hasOwn(groups,t.id) || seen.has(t.id) ||
    t.group!==groups[t.id] || t.approved!==true ||
    typeof t.src!=='string' ||
    !/^assets\/music\/[a-z0-9][a-z0-9-]*\.(ogg|mp3|wav|m4a)$/.test(t.src) ||
    typeof t.sha256!=='string' || !/^[a-f0-9]{64}$/.test(t.sha256)) return [];
  seen.add(t.id);
  return [{id:t.id,group:t.group,src:t.src,approved:true,sha256:t.sha256}];
 });
}
// Intentionally empty until owner approval, rights and derivative hashes exist.
export const MUSIC_MANIFEST=Object.freeze([]);
