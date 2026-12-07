"""Stage exact verified audio bytes from the private recovery ZIP; no network access."""
import argparse
import hashlib
import json
from pathlib import Path
import zipfile

EXPECTED = "7e3509f07af3e51650915edf359c1b7f969dc03e9793abf981f11f1648c6b8ae"
SLUGS = ["fieldgrid", "sector-online", "rearm-reload", "ricochet-protocol",
         "zero-clearance", "tactical-surge", "aftermath"]

def digest(data):
    return hashlib.sha256(data).hexdigest()

def load_verified(archive):
    raw = archive.read_bytes()
    if digest(raw) != EXPECTED:
        raise ValueError("Archive SHA256 mismatch")
    with zipfile.ZipFile(archive) as z:
        if z.testzip() is not None:
            raise ValueError("ZIP CRC failure")
        records = json.loads(z.read("TRACKS.json"))
        if [r["runtime"] for r in records] != [s+".ogg" for s in SLUGS]:
            raise ValueError("Unexpected soundtrack inventory")
        assets = {}
        for r in records:
            original = z.read("originals/"+r["original"])
            runtime = z.read("runtime/"+r["runtime"])
            if digest(original) != r["original_sha256"] or digest(runtime) != r["runtime_sha256"]:
                raise ValueError("Track checksum mismatch")
            assets[r["runtime"]] = runtime
        return assets

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("archive", type=Path)
    p.add_argument("--stage", type=Path, help="New empty staging directory outside the game tree")
    args = p.parse_args()
    assets = load_verified(args.archive)
    if args.stage:
        args.stage.mkdir(parents=True, exist_ok=False)
        for name, data in assets.items():
            (args.stage/name).write_bytes(data)
    print(f"Verified {len(assets)} runtime tracks and originals; {sum(map(len,assets.values()))} runtime bytes")
    print("No runtime manifest activation or release rights approval performed.")

if __name__ == "__main__":
    main()
