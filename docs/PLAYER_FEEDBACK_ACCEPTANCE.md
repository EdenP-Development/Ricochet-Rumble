# SR-FEEL — Player feedback and game feel acceptance
Status: source audit / proposed improvements, not physical acceptance.
Baseline: c1c5094; CI 46591857062 and Android packaging 46591856927 PASS.

## Owner intent
Review overall feedback with sound effects. Owner previously reported SFX may have been quiet or disabled. Keep independent music/SFX controls, respect METT-TC, avoid clutter and unnecessary feedback.

## Observed source foundation
- Weapon fire: distinct procedural tank/mech/pilot cues, flash, recoil, shot particles and projectile-cap HUD.
- Damage: armor/pilot cues, local damage border pulse, optional screen shake, hit/armor particles and true scoring.
- Ejection: animation, cue, particles, event text and contextual coach.
- Boarding: pickup-style particles and ONLINE/armor event; no dedicated local audio cue.
- Voluntary exit: VEHICLE AVAILABLE text and contextual coach; no dedicated exit cue.
- Supply/guard: distinct cues, particles and power/status feedback.
- Projectile cycling: READY/CYCLING/IN FLIGHT labels; no conventional reload is implied.
- Ricochet: local bumper and wall sounds differ; guest receives generic bounce cue.
- LAN: guest replays event particles and synthesized cues; local damage feedback mapped by target seat. Audit event delivery/duplicate suppression and match boundaries before extending protocol.
- Results: victory/defeat motifs, draw currently uses UI cue; existing stats and rematch controls.
- Haptics: no explicit implementation found in inspected game.js; native capability/permission review needed before changes.

## Proposed acceptance sequence
1. Capture baseline on current phone with SFX/music separated, near/far positional cues and 0/50/100 settings. Measure digital peaks and concurrency; physical speaker audibility still owner/device acceptance.
2. Add a bounded SFX preview and targeted gain calibration; keep throttling and headroom. No global gain increase without evidence.
3. Improve boarding/exit and genuine weapon-ready feedback only if useful; do not imply ammunition reload when projectiles are merely cycling. Use truthful local/remote semantics.
4. Review clarity of damage, impact, ejection, pickups, score and results at compact landscape sizes. No additional HUD obstruction.
5. Evaluate optional local-only haptics (opt-in, capability checked, no constant vibration, no gameplay/network effects). Separate preference; honor system settings where supported.
6. Verify Solo, host, guest, spectator, pause, restart, CQC, scored FFA/TDM/CTF, muted audio, disabled shake, low-end performance, duplicate remote events. Preserve save and input/physics authority.

## Boundaries
Feedback is presentation, not scoring/physics changes. No mandatory vibration, indiscriminate shake, new network protocol or production signing without separate review. Keep audio asset provenance and actual Android media verification on soundtrack roadmap.
