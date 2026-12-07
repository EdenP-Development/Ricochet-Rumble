package com.playereden.ricochetrumble;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.SoundPool;
import android.util.Log;
import java.io.File;
import java.io.FileOutputStream;
import java.io.DataOutputStream;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

/** Original procedural cues rendered once to short PCM samples; no external assets. */
final class NativeEffects {
    private static final String TAG = "SRNativeEffects";
    private static final int RATE = 22050;
    private static final String[] NAMES = {"tank-shot","mech-shot","pilot-shot","ricochet","bumper","armor-hit","pilot-hit","eject","barrier","pickup","victory","defeat","ui-select","ui-back","deploy","board","exit"};
    // waveform (0 sine, 1 triangle, 2 square, 3 saw), start/end Hz, seconds, relative gain
    private static final double[][] CUES = {
        {3,137,67,.13,.035},{3,94,43,.19,.038},{2,510,190,.075,.019},
        {1,820,490,.052,.012},{1,1050,650,.086,.018},{3,215,76,.19,.039},
        {1,180,49,.25,.035},{3,380,95,.32,.037},{1,640,1070,.14,.020},
        {0,420,920,.15,.020},{1,390,550,.18,.021},{1,240,85,.25,.022},
        {0,540,660,.055,.008},{0,480,360,.065,.007},{1,330,495,.14,.015},
        {1,210,470,.12,.026},{1,420,180,.11,.024}
    };
    private final Map<String,Integer> ids = new HashMap<>();
    private final Set<Integer> loaded = new HashSet<>();
    private SoundPool pool;

    NativeEffects(Context context) {
        try {
            pool = new SoundPool.Builder().setMaxStreams(8).setAudioAttributes(
                new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()).build();
            pool.setOnLoadCompleteListener((p,id,status) -> {
                if (p != pool) return;
                if (status == 0) loaded.add(id); else Log.w(TAG,"Sample load failed: "+id);
            });
            File dir = new File(context.getCacheDir(),"sr-effects-v1");
            if (!dir.isDirectory() && !dir.mkdirs()) throw new java.io.IOException("cache directory");
            for (int i=0;i<NAMES.length;i++) {
                File file = new File(dir,NAMES[i]+".wav");
                writeCue(file,i);
                ids.put(NAMES[i],pool.load(file.getAbsolutePath(),1));
            }
        } catch (Exception ex) { Log.w(TAG,"Effects initialization failed",ex); release(); }
    }
    private static void le16(DataOutputStream out,int n) throws java.io.IOException {
        out.writeByte(n); out.writeByte(n>>>8);
    }
    private static void le32(DataOutputStream out,int n) throws java.io.IOException {
        le16(out,n); le16(out,n>>>16);
    }
    private static void writeCue(File file,int index) throws java.io.IOException {
        double[] cue=CUES[index];
        int count=(int)Math.ceil(RATE*(index==10?.47:index==11?.34:cue[3]));
        double[] pcm=new double[count];
        addTone(pcm,cue,0,1);
        if(index==10){addTone(pcm,new double[]{1,490,680,.17,cue[4]},.14,.67);addTone(pcm,new double[]{1,620,940,.20,cue[4]},.27,.55);}
        if(index==11)addTone(pcm,new double[]{1,170,60,.21,cue[4]},.13,.65);
        // Preserve waveform shape and reserve headroom for concurrent effects.
        double peak=0;
        for(double v:pcm)peak=Math.max(peak,Math.abs(v));
        double headroom=peak>.65?.65/peak:1;
        try(DataOutputStream out=new DataOutputStream(new FileOutputStream(file))){
            out.writeBytes("RIFF");le32(out,36+count*2);out.writeBytes("WAVEfmt ");le32(out,16);
            le16(out,1);le16(out,1);le32(out,RATE);le32(out,RATE*2);le16(out,2);le16(out,16);
            out.writeBytes("data");le32(out,count*2);
            for(double v:pcm)le16(out,(int)Math.round(Math.max(-1,Math.min(1,v*headroom))*32767));
        }
    }
    private static void addTone(double[] pcm,double[] cue,double delay,double scale){
        double phase=0;
        for(int i=0;i<(int)(cue[3]*RATE);i++){
            int at=(int)(delay*RATE)+i;if(at>=pcm.length)break;
            double t=i/(double)RATE,f=t/cue[3];
            phase+=cue[1]*Math.pow(cue[2]/cue[1],f)/RATE;
            double p=phase-Math.floor(phase),wave;
            switch((int)cue[0]){
                case 1:wave=1-4*Math.abs(p-.5);break;
                case 2:wave=p<.5?1:-1;break;
                case 3:wave=2*p-1;break;
                default:wave=Math.sin(2*Math.PI*p);
            }
            double envelope=Math.min(1,t/.009)*Math.pow(.004,Math.max(0,(t-.009)/(cue[3]-.009)));
            // A native mix calibration, not a claim of measured handset loudness.
            pcm[at]+=wave*envelope*cue[4]*15*scale;
        }
    }
    // UI thread only; allowlisted cues and finite gain, no arbitrary file access.
    void play(String cue,double volume){
        if(pool==null||!Double.isFinite(volume)||volume<=0)return;
        Integer id=ids.get(cue);
        if(id==null||!loaded.contains(id)){Log.d(TAG,"Cue unavailable: "+cue);return;}
        float gain=(float)Math.min(1,volume);
        if(pool.play(id,gain,gain,1,0,1)==0)Log.w(TAG,"Playback rejected: "+cue);
    }
    void pause(){if(pool!=null)pool.autoPause();}
    void release(){if(pool!=null){pool.release();pool=null;}loaded.clear();ids.clear();}
}
