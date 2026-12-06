# Reproducible runtime-only staging from verified transport. No network.
import hashlib, json, pathlib, zipfile, io
root = pathlib.Path(__file__).resolve().parents[1]
parts = root / 'qa/tactical-runtime-transfer'
expected = [{"id":"sr.menu.fieldgrid","group":"menu","src":"assets/music/fieldgrid.ogg","sha256":"061fce258de26ba96d1eb851958f34b135d1e7328af540bac44f2ced836cc19a","approved":True},{"id":"sr.menu.sector-online","group":"menu","src":"assets/music/sector-online.ogg","sha256":"396dfd28af5b033b7e81b55b8ba9164eeaec0a826616f59fad85edcc0e378103","approved":True},{"id":"sr.prep.rearm-reload","group":"prep","src":"assets/music/rearm-reload.ogg","sha256":"1f6d6fc544d4b9d00716dc16b2b4a52f5a1b2fedd0dc209cdc3fe187a4083d6e","approved":True},{"id":"sr.combat.ricochet-protocol","group":"combat","src":"assets/music/ricochet-protocol.ogg","sha256":"d606da3d99ace7f686619609895f1543dd44944ffb4f8a8827d3588999036231","approved":True},{"id":"sr.combat.zero-clearance","group":"combat","src":"assets/music/zero-clearance.ogg","sha256":"74697a07834dcac086ab5e1581e1416beaafada2743426d90fc47f605a97010a","approved":True},{"id":"sr.combat.tactical-surge","group":"combat","src":"assets/music/tactical-surge.ogg","sha256":"3df9361177cdc61e5c97645388f2c5ff2b9d243b0beb983024e8bbfce74076b9","approved":True},{"id":"sr.results.aftermath","group":"results","src":"assets/music/aftermath.ogg","sha256":"bf53291d906f263bb8cfe3037bc7c51062cdcc203227f6a5c226c4d50e845113","approved":True}]
paths = sorted(parts.glob('part-*.bin'))
assert [p.name for p in paths] == [f'part-{i:02}.bin' for i in range(29)]
raw = b''.join(p.read_bytes() for p in paths)
assert len(raw) == 17123503
assert hashlib.sha256(raw).hexdigest() == '4f4555448eb982d71da2da509214bc1992c0f46308b66387ed8a7db8f614fdab'
with zipfile.ZipFile(io.BytesIO(raw)) as z:
    assert z.testzip() is None
    infos = z.infolist()
    assert len(infos) == 9 and len({i.filename for i in infos}) == 9
    files = {}
    for i in infos:
        p = pathlib.PurePosixPath(i.filename)
        assert not p.is_absolute() and '..' not in p.parts and not i.is_dir()
        assert p.name not in files
        files[p.name] = i
    assert set(files) == {pathlib.PurePosixPath(t['src']).name for t in expected} | {'QA-TRACKS.json','README.txt'}
    verified = {}
    for t in expected:
        name = pathlib.PurePosixPath(t['src']).name
        data = z.read(files[name])
        assert data.startswith(b'OggS') and hashlib.sha256(data).hexdigest() == t['sha256']
        verified[t['src']] = data
for base in [root/'web', root/'android/app/src/main/assets']:
    for name,data in verified.items():
        target = base/name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
print('Seven exact runtime tracks staged to both platforms; no masters.')
