#!/usr/bin/env python3
"""Actual SDK signing fixture. Never reads project signing secrets."""
import os, pathlib, subprocess, tempfile, hashlib, base64, re, zipfile
def run(*args,env=None,ok=True):
    p=subprocess.run(args,env=env,text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
    if (p.returncode==0)!=ok: raise RuntimeError("Unexpected exit: "+str(args[0:2])+"\n"+p.stdout)
    return p.stdout
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
sdk=pathlib.Path(os.environ["ANDROID_HOME"])
bt=sdk/"build-tools/35.0.0"
src=pathlib.Path("tools/sign-sector-rebound-beta-review.sh").read_text()
with tempfile.TemporaryDirectory() as td:
    d=pathlib.Path(td); key=d/"fixture.p12"
    run("keytool","-genkeypair","-alias","fixture","-keyalg","RSA","-keysize","2048","-validity","30","-dname","CN=Disposable SDK Fixture","-storetype","PKCS12","-keystore",str(key),"-storepass","fixture-only","-keypass","fixture-only")
    cert=d/"cert.der"
    run("keytool","-exportcert","-alias","fixture","-keystore",str(key),"-storepass","fixture-only","-file",str(cert))
    fingerprint=sha(cert)
    # Test-only copy substitutes fixture cert and package; actual production script never accepts an override.
    realcert="43840f1525c03a5279fa4d76723b593779fad5837c655296f182cb642e4656c7"
    if src.count(realcert)!=1: raise ValueError("Unexpected certificate anchor")
    fixture=d/"fixture-sign.sh"
    fixture.write_text(src.replace(realcert,fingerprint).replace("com.playereden.ricochetrumble.beta","com.example.srfixture"))
    prod=pathlib.Path("tools/sign-sector-rebound-beta-review.sh").resolve()
    def make(version=1,debug=False,package="com.example.srfixture"):
        manifest=d/"AndroidManifest.xml"
        manifest.write_text(f'<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="{package}" android:versionCode="{version}" android:versionName="0.9.80-beta.{version}"><uses-sdk android:minSdkVersion="26" android:targetSdkVersion="36"/><application android:label="Synthetic Fixture" android:debuggable="{str(debug).lower()}"/></manifest>')
        unaligned=d/"raw.apk"; apk=d/f"fixture-{version}-{debug}-{package}.apk"
        run(str(bt/"aapt2"),"link","-I",str(sdk/"platforms/android-36/android.jar"),"--manifest",str(manifest),"-o",str(unaligned))
        run(str(bt/"zipalign"),"-f","-P","16","4",str(unaligned),str(apk))
        return apk
    apk=make()
    env={k:v for k,v in os.environ.items() if not k.startswith(("SECTOR_REBOUND_BETA_","SR_"))}
    env.update(GITHUB_REPOSITORY="EdenP-Development/Ricochet-Rumble",GITHUB_REF="refs/heads/main",GITHUB_EVENT_NAME="workflow_dispatch",GITHUB_SHA="0"*40,SR_OWNER_APPROVED="true",SR_RECOVERY_CONFIRMED="true",SR_EXPECTED_UNSIGNED_SHA=sha(apk),SR_PREVIOUS_VERSION_CODE="0",SR_VERSION_CODE="1",SR_VERSION_NAME="0.9.80-beta.1",SECTOR_REBOUND_BETA_KEYSTORE_BASE64=base64.b64encode(key.read_bytes()).decode(),SECTOR_REBOUND_BETA_KEYSTORE_PASSWORD="fixture-only",SECTOR_REBOUND_BETA_KEY_ALIAS="fixture",SECTOR_REBOUND_BETA_KEY_PASSWORD="fixture-only")
    def check(name,source=fixture,input_apk=apk,changes=None,ok=False,expected=None):
        e=dict(env);e["SR_EXPECTED_UNSIGNED_SHA"]=sha(input_apk);e.update(changes or {})
        out=d/name
        result=run("bash",str(source),str(input_apk),str(out),env=e,ok=ok)
        if expected and expected not in result: raise ValueError("Wrong rejection reason: "+name+" "+result)
        if ok and e.get("SR_INTERNAL_REHEARSAL")=="true":
            if out.exists() or "SR_INTERNAL_REHEARSAL_PASS" not in result: raise ValueError("Rehearsal retained output or missing receipt")
        elif ok and e.get("SR_INTERNAL_RETENTION")=="true":
            if sorted(x.name for x in out.iterdir())!=["Sector-Rebound-Beta-INTERNAL-REVIEW.cms"]: raise ValueError("Unexpected retained plaintext or missing encrypted candidate")
        elif ok:
            if not (out/"Sector-Rebound-Beta-INTERNAL-REVIEW.apk").is_file(): raise ValueError("Missing fixture output")
        elif out.exists(): raise ValueError("Rejected input produced output")
        print("PASS",name)
        return out
    good=check("valid-fixture",ok=True)
    check("branch-denied",changes={"GITHUB_REF":"refs/heads/test"},expected="Trusted main")
    check("approved-push",changes={"GITHUB_EVENT_NAME":"push","SR_APPROVAL_RECEIPT_VERIFIED":"true"},ok=True)
    check("push-denied",changes={"GITHUB_EVENT_NAME":"push"},expected="Trusted main")
    check("approval-denied",changes={"SR_OWNER_APPROVED":"false"},expected="attestation required")
    check("recovery-denied",changes={"SR_RECOVERY_CONFIRMED":"false"},expected="attestation required")
    check("hash-denied",changes={"SR_EXPECTED_UNSIGNED_SHA":"f"*64})
    check("wrong-package",input_apk=make(package="com.example.wrong"))
    check("wrong-version",input_apk=make(version=2))
    check("debug-denied",input_apk=make(debug=True),expected="Refusing debuggable")
    check("already-signed",input_apk=good/"Sector-Rebound-Beta-INTERNAL-REVIEW.apk",expected="Refusing already signed")
    # Real production copy still pins original cert: use actual expected package but disposable key.
    check("production-cert-denied",source=prod,input_apk=make(package="com.playereden.ricochetrumble.beta"),expected="Certificate mismatch")
    check("missing-secret",changes={"SECTOR_REBOUND_BETA_KEY_ALIAS":""},expected="Missing required secret name")
    second=check("valid-second-fixture",input_apk=make(version=2),changes={"SR_PREVIOUS_VERSION_CODE":"1","SR_VERSION_CODE":"2","SR_VERSION_NAME":"0.9.80-beta.2"},ok=True)
    check("version-reuse-denied",changes={"SR_PREVIOUS_VERSION_CODE":"1"},expected="Version must increment")
    check("version-gap-denied",changes={"SR_PREVIOUS_VERSION_CODE":"0","SR_VERSION_CODE":"2","SR_VERSION_NAME":"0.9.80-beta.2"},expected="Version must increment")
    check("version-name-denied",changes={"SR_VERSION_NAME":"0.9.80-beta.2"},expected="Version name mismatch")
    check("noncanonical-denied",changes={"SR_VERSION_CODE":"01"},expected="Invalid version contract")
    check("internal-rehearsal",changes={"GITHUB_EVENT_NAME":"push","SR_APPROVAL_RECEIPT_VERIFIED":"true","SR_INTERNAL_REHEARSAL":"true","SR_RECOVERY_CONFIRMED":"false"},ok=True)
    check("manual-rehearsal-denied",changes={"SR_INTERNAL_REHEARSAL":"true","SR_RECOVERY_CONFIRMED":"false"},expected="Invalid internal rehearsal")
    transport_key=d/"transport-key.pem"; transport_cert=d/"transport.pem"; transport_der=d/"transport.der"
    run("openssl","req","-x509","-newkey","rsa:2048","-nodes","-keyout",str(transport_key),"-out",str(transport_cert),"-subj","/CN=Disposable Transport Fixture","-days","1")
    run("openssl","x509","-in",str(transport_cert),"-outform","DER","-out",str(transport_der))
    transport_env=dict(GITHUB_EVENT_NAME="push",SR_APPROVAL_RECEIPT_VERIFIED="true",SR_INTERNAL_RETENTION="true",SR_RECOVERY_CONFIRMED="false",SR_TRANSPORT_CERT_BASE64=base64.b64encode(transport_der.read_bytes()).decode(),SR_TRANSPORT_CERT_SHA256=sha(transport_der))
    encrypted=check("encrypted-retention",changes=transport_env,ok=True)
    recovered=d/"recovered.zip"
    run("openssl","cms","-decrypt","-binary","-inform","DER","-in",str(encrypted/"Sector-Rebound-Beta-INTERNAL-REVIEW.cms"),"-recip",str(transport_cert),"-inkey",str(transport_key),"-out",str(recovered))
    with zipfile.ZipFile(recovered) as archive:
        assert archive.testzip() is None
        assert sorted(archive.namelist())==["Sector-Rebound-Beta-INTERNAL-REVIEW.apk","badging.txt","verification.txt"]
        receipt=archive.read("verification.txt").decode()
        assert "RECOVERY=UNCONFIRMED" in receipt and "PUBLICATION=NOT_AUTHORIZED" in receipt
        apkbytes=archive.read("Sector-Rebound-Beta-INTERNAL-REVIEW.apk")
        assert "APK_SHA256="+hashlib.sha256(apkbytes).hexdigest() in receipt
        recovered_apk=d/"recovered.apk"; recovered_apk.write_bytes(apkbytes)
    run(str(bt/"apksigner"),"verify",str(recovered_apk))
    check("encrypted-manual-denied",changes={**transport_env,"GITHUB_EVENT_NAME":"workflow_dispatch"},expected="Invalid encrypted internal retention")
    check("encrypted-no-approval-denied",changes={**transport_env,"SR_OWNER_APPROVED":"false"},expected="Invalid encrypted internal retention")
    check("encrypted-wrong-cert-denied",changes={**transport_env,"SR_TRANSPORT_CERT_SHA256":"0"*64},expected="Transport certificate mismatch")
    check("encrypted-missing-cert-denied",changes={**transport_env,"SR_TRANSPORT_CERT_BASE64":""},expected="Invalid encrypted internal retention")
    print("SR_HUB_16C_FIXTURE_PASS 25")
