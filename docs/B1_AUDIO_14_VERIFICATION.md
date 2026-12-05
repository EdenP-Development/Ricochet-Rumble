# B1-AUDIO-14 — Runtime-only verification receipt

2026-12-05: fresh local inspection of Sector-Rebound-runtime-only-QA.zip.
- Archive SHA256: 4f4555448eb982d71da2da509214bc1992c0f46308b66387ed8a7db8f614fdab
- ZIP CRC: PASS; exactly seven Ogg files plus QA-TRACKS.json and README.txt; no masters.
- Seven manifest SHA256 comparisons: PASS.
- Full FFmpeg decode to null output: PASS, all seven, zero reported errors.
- Runtime total: 17120632 bytes.
- All manifest entries approved:false; no release rights inferred.

The private Drive archive remains the recovery source. No public binary transfer until track-specific commercial-use provenance and distribution authorization are recorded. Private QA may use a local checkout only; no public CI artifact containing unapproved audio. Audible playback and physical acceptance remain pending.

Next: use the existing checksum-locked importer and SOUNDTRACK_CODEX_HANDOFF.md for local integration, or use the documented Drive-to-GitHub binary route once authorized. Preserve gameplay baseline, signing and saves.
