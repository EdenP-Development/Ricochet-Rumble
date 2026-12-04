# Beta 1 gameplay readiness and expansion review
Status: owner-requested audit and candidate roadmap, not promotion approval.
Baseline inspected: c64162f candidate (runtime c1c5094). Existing audio/feedback work continues independently.

## B1-GAME-01 — Team bases
Normal teams/coop including TDM and Team Survival already use teamBasesEnabled and Forward Bay planning; separate forwardbay exercise is reward-exempt QA. Some comments still describe obsolete opt-in behavior. Review UI discoverability, base markings, actual starting slots, parking, route fairness and team identity on both LAN seats. Consider hiding standalone exercise from player-facing modes after acceptance; preserve developer QA access. Do not remove base mechanics.

## B1-GAME-02 — Spawn safety
Scored spawn chooser excludes actors <90, enemies <160, projectiles <65; ranks enemy LOS within 540, recent deaths if provided, and distance. Team search depth 2/4/7 with deferred spawn on no candidate. Survival uses different 65 clearance, farthest enemy ranking, team depth preference, unsafe starting-position fallback. Shields 1.65/1.8 sec and shooting cancels them. Audit recent-death input (no producer observed in inspected game.js), projectile trajectories including ricochets, contested base escape, bounded fallback/delay, HUD and lives semantics before implementation. Never add permanently invulnerable flag zones. Keep host authority.

## B1-GAME-03 — Vehicle placement
Current global cap 10, initial up to 3 spares, initial 150 separation, ordinary drops 90/180 vehicle/actor clearance, team neutral drops 150/180 and route gap <=2, destroyed respawn 58/38 clearance and 9 sec timer. Team garage placement uses local offsets; neutral mech initial reposition can fail and retain prior placement. Distinguish intentional garage parking from neutral distribution. Candidate map caps 8/10/12 small/standard/large subject to actor counts and recovery fairness; no implementation yet. Audit initial, drops and destroyed replacements with common policy, safe wall clearance, path access, team balance, bounded retries, stable IDs and total cap including destroyed slots. Seeded tests across sizes/modes; avoid clustering and unfair recovery.

## B1-GAME-04 — Camera
Current pilot .94, tank .73, mech .69; candidate .87/.68/.64 respectively. Preserve viewport/world floor and smoothing; inspect compact landscape readability, HUD and pilot visibility. Separate isolated candidate and owner comparison, no approved numeric values yet.

## B1-GAME-05 — Capture the Flag promotion
Existing solo exercise uses two Forward Bays, pilot-only carrying, 3 captures, 360 sec, 20 sec dropped flag return, own flag home required; objective-aware AI is loaded at launch and all actors canCarry=true. Existing result is time-limit draw when tied; no overtime requirement established. Currently reward-exempt and labeled experimental. Verify live AI roles, actual captures, fairness, carry/drop/return/boarding, respawn, final score/HUD, rematch, save/Dossier semantics. LAN CTF support is not established by source inspection; decide whether solo-first Beta 1 is acceptable or LAN required. Promote only after acceptance; no arbitrary experimental label if ready.

## BETA 2 — Hunter / Blackout (working concept)
Owner suggested hide-and-seek / flashlight-cone mode. Evaluate three variants: one hunter vs hiding survivors; symmetrical limited-vision combat; infection conversion of eliminated survivors. Start isolated pilot-only prototype with one hunter vs survivors, timed round, cone+wall occlusion, short local ambient radius, no omniscient minimap or enemy indicators, fair spawn separation. Consider hunter advantage, survivor stealth, inactivity incentives, role rotation, bot perception, LAN information exposure and performance. Infection and symmetric mode remain alternative designs, not committed features. No Beta 1 scope expansion until core readiness is resolved.

## FEEL continuation
Responsiveness throughout controls, menus, weapon/impact/vehicle actions, environmental motion, meaningful audio/visual cues, optional haptics; use restrained presentation, no excessive animation/feedback or simulation changes without review. See PLAYER_FEEDBACK_ACCEPTANCE.md. Preserve audio volume and existing saves. Test on actual phones.

## Order
Finish audio/feedback verification and establish seeded baseline; then bases/spawn/vehicle audit and candidate fixes, camera comparison, CTF acceptance and promotion decision. Hunter prototype later unless owner reprioritizes. All work candidate branch; no merge/sign/release.

Owner confirmed Beta 2 as the expansion lane; keep Hunter/Blackout/Infection, broader environmental animation and optional feature expansions there unless explicitly reprioritized. Beta 1 remains focused on readiness, responsiveness and fair existing modes.
