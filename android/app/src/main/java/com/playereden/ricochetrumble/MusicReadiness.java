package com.playereden.ricochetrumble;

// UI thread writes; WebView JavascriptInterface reads on another thread.
// Readiness is fail-closed until startup, Activity and window gates agree.
final class MusicReadiness {
    private boolean resumed, focused, startup, disposed;
    synchronized void setResumed(boolean value) { resumed = value; }
    synchronized void setFocused(boolean value) { focused = value; }
    synchronized void startupComplete() { startup = true; }
    synchronized void dispose() { disposed = true; }
    synchronized boolean isReady() { return resumed && focused && startup && !disposed; }
}
