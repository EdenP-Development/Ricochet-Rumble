"""Render actual Java PCM generator without Android dependencies; verify individual samples."""
import pathlib, subprocess, tempfile, wave, array, sys, math
ROOT = pathlib.Path(__file__).resolve().parents[1]
SOURCE = "android/app/src/main/java/com/playereden/ricochetrumble/NativeEffects.java"
BASE = "e377dcf09ec0d486420898c394c16fb226985409"
def render(source, folder):
    folder.mkdir()
    constants = source[source.index("    private static final int RATE"):source.index("    private final Map")]
    methods = source[source.index("    private static void le16"):source.index("    // UI thread only")]
    harness = """import java.io.*;
public class RenderEffects {
""" + constants + methods + """
public static void main(String[] args) throws Exception {
    for(int i=0;i<NAMES.length;i++) writeCue(new File(args[0],NAMES[i]+".wav"),i);
}
}
"""
    java = folder / "RenderEffects.java"
    java.write_text(harness)
    subprocess.run(["javac",str(java)],check=True)
    subprocess.run(["java","-cp",str(folder),"RenderEffects",str(folder)],check=True)
    return {p.name: levels(p) for p in folder.glob("*.wav")}
def levels(path):
    with wave.open(str(path)) as w:
        assert (w.getnchannels(),w.getsampwidth(),w.getframerate()) == (1,2,22050)
        assert 0 < w.getnframes() <= 22050
        pcm=array.array("h",w.readframes(w.getnframes()))
    if sys.byteorder!="little": pcm.byteswap()
    return max(map(abs,pcm))/32767, math.sqrt(sum(v*v for v in pcm)/len(pcm))/32767
with tempfile.TemporaryDirectory() as t:
    root=pathlib.Path(t)
    old=render(subprocess.check_output(["git","show",BASE+":"+SOURCE],cwd=ROOT,text=True),root/"old")
    new=render((ROOT/SOURCE).read_text(),root/"new")
    assert len(new)==17 and new.keys()==old.keys()
    for name,(peak,rms) in sorted(new.items()):
        assert 0 < peak <= .651, (name,peak)
        assert rms >= old[name][1]*1.75, (name,rms,old[name])
        print(f"{name}: peak={peak:.3f}, RMS ratio={rms/old[name][1]:.2f}")
    print("SR-AUDIO-10 native PCM peak and relative RMS PASS: 17 cues")
