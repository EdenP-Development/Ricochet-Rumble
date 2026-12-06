# SR-BETA1-AUDIT-01 — Release readiness checkpoint, 2026-12-06

Decision: current hybrid Beta 1 is a durable product, native migration is a separate later experiment. No publication authorization inferred.

## Exact current candidate
Integration source 011fb8c0c48a54c785aa8763b9431283002f0196; Android run 47688724634 PASS, artifact 16004123300 (18,286,909 bytes, isolated debug .beta1finalaudioqa); browser 47688724679 PASS, 107 layouts/0 failures/0 warnings, artifact 16003384731. Java PCM harness 17 cues PASS. Owner accepted AUDIO-08 startup/SFX fix and AUDIO-10 louder mix, requested 50% default; final default and preference regression passed, exact final handset mix not independently accepted. Prior QA fallback retained.

## Release inventory and decision
Current runtime has three arena sizes, procedural mazes, pilot/tank/mech, Quick Play, survival FFA/teams, scored FFA/TDM, CQC, Custom five presets, practice, daily, CTF exercise, Dossier/Hangar, offline backup, experimental LAN. Existing game variety sufficient for Beta 1 in principle; do not add major modes or AI redesign merely to delay launch. Current VEHICLE_TDM_RULES scoreTarget 15/300 seconds, FFA 10/240. Earlier 30/300 vs 40/360 comparison remains unresolved; recommend preserving current tested pacing unless owner directs otherwise, not secretly adopting older experiment. CTF promotion/rewards and physical LAN not established by this audit; retain current scope/labels pending review.

## Blocking work
1. Main/integration comparison reports diverged, 380 ahead/161 behind at audit. Reconcile exact main runtime, docs, release tooling and candidate changes in isolated review branch; inspect overlap/conflicts, avoid bulk historical draft merges. Re-run canonical CI on combined source.
2. Production music-manifest.mjs empty; QA injects verified seven entries and stages archive during build. Promote deterministic verified staging into actual unsigned staging workflow, fail closed on missing tracks, check exact APK bytes and notice hashes. No silent soundtrack-free release.
3. Existing private-review signing workflow is main-only, private-repository-only and requires exact approved SHA, unsigned APK hash/run/artifact, explicit owner approval and independent recovery confirmation. Preserve gate; verify custody and repository visibility/scope before use. Existing preflight 45491161871 not actual APK signing. Build unsigned first; signed package .beta must not overwrite prior installs.
4. Review current release notes/privacy/license/store screenshots against exact final runtime (older SR-HUB documents are historical evidence, not current pass). Verify offline, no account, experimental LAN disclosure, support channel and soundtrack/art rights.
5. Physical signed beta acceptance: cold/warm, Back, focus/lock, all current modes, controls/performance/heat, progress/cosmetics, export/restore, increasing-version compatible upgrade. Two-phone LAN not verified; test or explicitly disclose experimental limitation per prior plan. No destructive uninstall.
6. Durable archive exact accepted signed APK, source/tag, assets, receipt hashes, save/LAN contracts and recovery location; then explicit owner publication decision and live itch verification.

## Next execution
SR-BETA1-AUDIT-02: isolated main/candidate reconciliation and deterministic soundtrack release staging review, then unsigned candidate. No merge, signing, publication, native migration, Codex or gameplay changes in this audit.
