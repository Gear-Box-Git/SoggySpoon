package com.soggyspoon.game;

import android.content.Context;
import android.graphics.Rect;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.util.AtomicFile;
import android.util.Log;
import android.webkit.JavascriptInterface;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

/** What the game can ask of the phone, seen from JavaScript as window.Shelf. Calls arrive on a WebView thread. */
final class Shelf {
    interface Host { void ready(); void dragArea(Rect cssPixels); }

    private final AtomicFile file;
    private final Vibrator motor;
    private final Host host;

    Shelf(Context c, Host host) {
        file = new AtomicFile(new File(c.getFilesDir(), "save.json"));
        motor = c.getSystemService(Vibrator.class);
        this.host = host;
    }

    @JavascriptInterface public synchronized String load() {
        try { return new String(file.readFully(), StandardCharsets.UTF_8); } catch (IOException e) { return ""; }
    }

    /** AtomicFile keeps the old save until the new one is safely on disk, so a flat battery can't lose both. */
    @JavascriptInterface public synchronized void save(String json) {
        if (json == null || !json.startsWith("{")) return;
        FileOutputStream out = null;
        try {
            out = file.startWrite();
            out.write(json.getBytes(StandardCharsets.UTF_8));
            file.finishWrite(out);
        } catch (IOException e) {
            Log.e("SoggySpoon", "Could not save", e);
            if (out != null) file.failWrite(out);
        }
    }

    @JavascriptInterface public void buzz(int ms) {
        if (motor != null && motor.hasVibrator() && ms > 0) motor.vibrate(VibrationEffect.createOneShot(Math.min(ms, 500), VibrationEffect.DEFAULT_AMPLITUDE));
    }

    /** The first screen has been drawn, so the splash can go. */
    @JavascriptInterface public void ready() { host.ready(); }

    /** The part of the screen where a drag tilts the tub, so Android's edge swipe leaves it alone. All zero for none. */
    @JavascriptInterface public void dragArea(int left, int top, int right, int bottom) { host.dragArea(new Rect(left, top, right, bottom)); }
}
