#!/usr/bin/env bash
# Main-only, explicit owner approval; signs an independently identified staged APK.
set -euo pipefail
umask 077
[[ "${GITHUB_REPOSITORY:-}" == EdenP-Development/Ricochet-Rumble && "${GITHUB_REF:-}" == refs/heads/main && ( "${GITHUB_EVENT_NAME:-}" == workflow_dispatch || ( "${GITHUB_EVENT_NAME:-}" == push && "${SR_APPROVAL_RECEIPT_VERIFIED:-}" == true ) ) ]] || { echo 'Trusted main authorized trigger required'; exit 1; }
if [[ "${SR_INTERNAL_REHEARSAL:-}" == true ]]; then
  [[ "${GITHUB_EVENT_NAME:-}" == push && "${SR_APPROVAL_RECEIPT_VERIFIED:-}" == true && "${SR_RECOVERY_CONFIRMED:-}" == false ]] || { echo "Invalid internal rehearsal"; exit 1; }
elif [[ "${SR_INTERNAL_RETENTION:-}" == true ]]; then
  [[ "${GITHUB_EVENT_NAME:-}" == push && "${SR_APPROVAL_RECEIPT_VERIFIED:-}" == true && "${SR_OWNER_APPROVED:-}" == true && "${SR_RECOVERY_CONFIRMED:-}" == false && -n "${SR_TRANSPORT_CERT_BASE64:-}" ]] || { echo "Invalid encrypted internal retention authorization"; exit 1; }
else
  [[ "${SR_OWNER_APPROVED:-}" == true && "${SR_RECOVERY_CONFIRMED:-}" == true ]] || { echo 'Owner acceptance and recovery attestation required'; exit 1; }
fi
# Explicit canonical version contract; no implicit default or downgrade acceptance.
[[ "${SR_VERSION_CODE:-}" =~ ^[1-9][0-9]{0,9}$ && "${SR_PREVIOUS_VERSION_CODE:-}" =~ ^(0|[1-9][0-9]{0,9})$ ]] || { echo 'Invalid version contract'; exit 1; }
(( SR_VERSION_CODE <= 2100000000 && SR_VERSION_CODE == SR_PREVIOUS_VERSION_CODE + 1 )) || { echo 'Version must increment approved baseline'; exit 1; }
[[ "${SR_VERSION_NAME:-}" == "0.9.80-beta.$SR_VERSION_CODE" ]] || { echo 'Version name mismatch'; exit 1; }
expected_cert=43840f1525c03a5279fa4d76723b593779fad5837c655296f182cb642e4656c7
apk="$1"; output="$2"
[[ "${SR_EXPECTED_UNSIGNED_SHA:-}" =~ ^[0-9a-f]{64}$ ]]
[[ "$(sha256sum "$apk" | cut -d ' ' -f1)" == "$SR_EXPECTED_UNSIGNED_SHA" ]]
sdk="$ANDROID_HOME/build-tools/35.0.0"
for name in SECTOR_REBOUND_BETA_KEYSTORE_BASE64 SECTOR_REBOUND_BETA_KEYSTORE_PASSWORD SECTOR_REBOUND_BETA_KEY_ALIAS SECTOR_REBOUND_BETA_KEY_PASSWORD; do
  [[ -n "${!name:-}" ]] || { echo "Missing required secret name: $name"; exit 1; }
done
private="$(mktemp -d)"
trap 'rm -rf "$private"' EXIT
if [[ "${SR_INTERNAL_RETENTION:-}" == true ]]; then
  [[ "${SR_INTERNAL_REHEARSAL:-}" != true ]] || { echo "Conflicting retention modes"; exit 1; }
  printf '%s' "$SR_TRANSPORT_CERT_BASE64" | base64 --decode > "$private/transport.der"
  openssl x509 -inform DER -in "$private/transport.der" -out "$private/transport.pem"
  openssl x509 -in "$private/transport.pem" -noout -checkend 0 >/dev/null
  [[ "$(openssl x509 -inform DER -in "$private/transport.der" -outform DER | sha256sum | cut -d ' ' -f1)" == "${SR_TRANSPORT_CERT_SHA256:-}" ]] || { echo "Transport certificate mismatch"; exit 1; }
fi
"$sdk/aapt" dump badging "$apk" > "$private/badging"
grep -F "name='com.playereden.ricochetrumble.beta' versionCode='${SR_VERSION_CODE}' versionName='${SR_VERSION_NAME}'" "$private/badging"
if grep -q application-debuggable "$private/badging"; then echo "Refusing debuggable APK"; exit 1; fi
if "$sdk/apksigner" verify "$apk" > /dev/null 2>&1; then echo 'Refusing already signed input'; exit 1; fi
printf '%s' "$SECTOR_REBOUND_BETA_KEYSTORE_BASE64" | base64 --decode > "$private/key.p12"
keytool -exportcert -storetype PKCS12 -keystore "$private/key.p12" -storepass:env SECTOR_REBOUND_BETA_KEYSTORE_PASSWORD -alias "$SECTOR_REBOUND_BETA_KEY_ALIAS" > "$private/cert.der" 2>"$private/keytool.log"
[[ "$(sha256sum "$private/cert.der" | cut -d ' ' -f1)" == "$expected_cert" ]] || { echo 'Certificate mismatch; stop'; exit 1; }
"$sdk/zipalign" -c -P 16 4 "$apk" > /dev/null
"$sdk/apksigner" sign --ks "$private/key.p12" --ks-type PKCS12 --ks-key-alias "$SECTOR_REBOUND_BETA_KEY_ALIAS" --ks-pass env:SECTOR_REBOUND_BETA_KEYSTORE_PASSWORD --key-pass env:SECTOR_REBOUND_BETA_KEY_PASSWORD --out "$private/signed.apk" "$apk" > "$private/sign.log" 2>&1
"$sdk/apksigner" verify --min-sdk-version 26 --print-certs "$private/signed.apk" > "$private/verify"
[[ "$(grep -c '^Signer #[0-9]* certificate SHA-256 digest:' "$private/verify")" == 1 ]]
grep -Fx "Signer #1 certificate SHA-256 digest: $expected_cert" "$private/verify"
"$sdk/aapt" dump badging "$private/signed.apk" > "$private/signed-badging"
cmp "$private/badging" "$private/signed-badging"
"$sdk/zipalign" -c -P 16 4 "$private/signed.apk" > /dev/null
python3 - "$apk" "$private/signed.apk" <<'PY'
import sys,zipfile,hashlib
def members(path):
    with zipfile.ZipFile(path) as z:
        names=z.namelist()
        if len(names)!=len(set(names)): raise ValueError("duplicate ZIP names")
        return {n:hashlib.sha256(z.read(n)).hexdigest() for n in names if not n.startswith("META-INF/")}
if members(sys.argv[1])!=members(sys.argv[2]): raise ValueError("non-signature payload changed")
PY
if [[ "${SR_INTERNAL_REHEARSAL:-}" == true ]]; then
  echo "SR_INTERNAL_REHEARSAL_PASS signed APK verified; no binary retained; recovery unconfirmed"
  exit 0
fi
if [[ "${SR_INTERNAL_RETENTION:-}" == true ]]; then
  mkdir "$private/delivery"
  cp "$private/signed.apk" "$private/delivery/Sector-Rebound-Beta-INTERNAL-REVIEW.apk"
  cp "$private/signed-badging" "$private/delivery/badging.txt"
  printf 'SOURCE_SHA=%s\nUNSIGNED_SHA256=%s\nCERTIFICATE_SHA256=%s\nAPK_SHA256=%s\nVERSION_CODE=%s\nVERSION_NAME=%s\nPREVIOUS_VERSION_CODE=%s\nRECOVERY=UNCONFIRMED\nCHANNEL=encrypted-internal-review\nPUBLICATION=NOT_AUTHORIZED\n' "${SR_APPROVED_SOURCE:-$GITHUB_SHA}" "$SR_EXPECTED_UNSIGNED_SHA" "$expected_cert" "$(sha256sum "$private/signed.apk" | cut -d ' ' -f1)" "$SR_VERSION_CODE" "$SR_VERSION_NAME" "$SR_PREVIOUS_VERSION_CODE" > "$private/delivery/verification.txt"
  (cd "$private/delivery" && zip -q "$private/delivery.zip" ./*)
  openssl cms -encrypt -binary -aes-256-gcm -in "$private/delivery.zip" -outform DER -out "$private/delivery.cms" -recip "$private/transport.pem" -keyopt rsa_padding_mode:oaep -keyopt rsa_oaep_md:sha256
  mkdir -p "$output"
  cp "$private/delivery.cms" "$output/Sector-Rebound-Beta-INTERNAL-REVIEW.cms"
  echo "SR_ENCRYPTED_INTERNAL_RETENTION_PASS; recovery unconfirmed; publication not authorized"
  exit 0
fi
mkdir -p "$output"
cp "$private/signed.apk" "$output/Sector-Rebound-Beta-INTERNAL-REVIEW.apk"
cp "$private/signed-badging" "$output/badging.txt"
printf 'SOURCE_SHA=%s\nUNSIGNED_SHA256=%s\nCERTIFICATE_SHA256=%s\nAPK_SHA256=%s\nVERSION_CODE=%s\nVERSION_NAME=%s\nPREVIOUS_VERSION_CODE=%s\nCHANNEL=beta-review-not-private-by-default\nPUBLICATION=NOT_AUTHORIZED\n' "${SR_APPROVED_SOURCE:-$GITHUB_SHA}" "$SR_EXPECTED_UNSIGNED_SHA" "$expected_cert" "$(sha256sum "$output/Sector-Rebound-Beta-INTERNAL-REVIEW.apk" | cut -d ' ' -f1)" "$SR_VERSION_CODE" "$SR_VERSION_NAME" "$SR_PREVIOUS_VERSION_CODE" > "$output/verification.txt"
