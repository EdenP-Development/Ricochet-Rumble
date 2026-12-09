# Sector Rebound beta signing — owner secret-entry verification trigger

Triggered: 2026-11-24
Purpose: run the trusted-main, non-publishing GitHub Actions private-key preflight after owner confirmed creating all four organization Actions secrets.
Repository: EdenP-Development/Ricochet-Rumble (ID 1434527636)
Expected public certificate SHA-256: 43840f1525c03a5279fa4d76723b593779fad5837c655296f182cb642e4656c7

This contains NO private credentials or user data.
The workflow must verify the exact pinned certificate and sign/verify its throwaway probe with the real private key.
If any secret is missing or mismatched, stop rather than generating replacement key material.
Do not publish an APK or promote M13-F based on this preflight alone.

## RELEASE-13 — current signer readiness
ESIP hub 8a5d2b006b4860b21a3a198fe6cf1287f58d1805 unchanged. Reuse existing trusted-main non-distributing preflight to confirm current configured original signer operation. No new credentials, manual dispatch, APK retention, custody attestation or publication. Independent owner custody and exclusive scope remain unverified. Frozen staged game source unchanged; future signing source comparison must account for this documentation-only trigger explicitly.
