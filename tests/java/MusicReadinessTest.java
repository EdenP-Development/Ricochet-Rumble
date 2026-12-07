package com.playereden.ricochetrumble;
public final class MusicReadinessTest {
    private static void expect(boolean actual, boolean expected) {
        if(actual != expected) throw new AssertionError("readiness: "+actual+" expected "+expected);
    }
    public static void main(String[] args) {
        for(int mask=0;mask<8;mask++) {
            MusicReadiness gate=new MusicReadiness();
            gate.setResumed((mask&1)!=0); gate.setFocused((mask&2)!=0);
            if((mask&4)!=0) gate.startupComplete();
            expect(gate.isReady(),mask==7);
            gate.dispose(); gate.setResumed(true); gate.setFocused(true); gate.startupComplete();
            expect(gate.isReady(),false);
        }
        MusicReadiness gate=new MusicReadiness();
        gate.startupComplete(); gate.setFocused(true); gate.setResumed(true);
        expect(gate.isReady(),true);
        gate.setFocused(false); expect(gate.isReady(),false);
        gate.setResumed(false); gate.setFocused(true); expect(gate.isReady(),false);
        gate.setResumed(true); expect(gate.isReady(),true);
        System.out.println("SR-A05 native readiness JVM truth table PASS");
    }
}
