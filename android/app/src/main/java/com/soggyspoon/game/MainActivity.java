package com.soggyspoon.game;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.pm.ActivityInfo;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.graphics.Rect;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.DisplayCutout;
import android.view.View;
import android.view.ViewTreeObserver;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;
import java.util.Collections;
import java.util.Locale;

/** One full-screen window with the game in it. Rotation and resizing never reload the page. */
public final class MainActivity extends Activity implements Shelf.Host {
    private static final int OLDEST_WEBVIEW = 88;
    private static final long SPLASH_LIMIT_MS = 6000;

    private FrameLayout frame;
    private WebView web;
    private boolean ready;
    private long started, lastCrash;
    private Rect safe = new Rect();

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        started = SystemClock.uptimeMillis();
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        pickOrientation(getResources().getConfiguration());
        frame = new FrameLayout(this);
        setContentView(frame);
        goFullScreen();
        if (tooOld()) {
            ready = true;
            new AlertDialog.Builder(this).setMessage(R.string.old_webview).setPositiveButton(R.string.close, (d, w) -> finish()).setOnCancelListener(d -> finish()).show();
            return;
        }
        frame.setOnApplyWindowInsetsListener((v, insets) -> { readInsets(insets); return insets; });
        openGame();
        // Android 12 and later keep the splash up for as long as the first draw is refused.
        frame.getViewTreeObserver().addOnPreDrawListener(new ViewTreeObserver.OnPreDrawListener() {
            @Override public boolean onPreDraw() {
                if (!ready && SystemClock.uptimeMillis() - started < SPLASH_LIMIT_MS) { frame.postInvalidateDelayed(50); return Build.VERSION.SDK_INT < 31; }
                frame.getViewTreeObserver().removeOnPreDrawListener(this);
                return true;
            }
        });
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
    }

    private static boolean tooOld() {
        PackageInfo p = WebView.getCurrentWebViewPackage();
        if (p == null || p.versionName == null) return true;
        try { return Integer.parseInt(p.versionName.split("\\.")[0]) < OLDEST_WEBVIEW; } catch (NumberFormatException e) { return false; }
    }

    @SuppressWarnings("SetJavaScriptEnabled")
    private void openGame() {
        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setLongClickable(true);
        web.setOnLongClickListener(v -> true);
        web.setHapticFeedbackEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        web.addJavascriptInterface(new Shelf(this, this), "Shelf");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return GameFiles.open(getAssets(), r.getUrl()); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !GameFiles.HOST.equals(r.getUrl().getHost()); }
            @Override public void onPageFinished(WebView v, String url) { sendInsets(); }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { reopen(); return true; }
        });
        frame.addView(web, new FrameLayout.LayoutParams(-1, -1));
        web.loadUrl(GameFiles.HOME);
    }

    /** Android may stop the page's process to free memory. The save is on disk, so open the game again. */
    private void reopen() {
        frame.removeView(web);
        web.destroy();
        web = null;
        long now = SystemClock.uptimeMillis();
        if (now - lastCrash < 10000) { finish(); return; }
        lastCrash = now;
        openGame();
    }

    // ---- what the game tells us ----

    @Override public void ready() { runOnUiThread(() -> { ready = true; frame.invalidate(); }); }

    @Override public void dragArea(Rect css) {
        if (Build.VERSION.SDK_INT < 29) return;
        runOnUiThread(() -> {
            float d = getResources().getDisplayMetrics().density;
            Rect r = new Rect(Math.round(css.left * d), Math.round(css.top * d), Math.round(css.right * d), Math.round(css.bottom * d));
            frame.setSystemGestureExclusionRects(css.isEmpty() ? Collections.emptyList() : Collections.singletonList(r));
        });
    }

    // ---- back, pause and resume ----

    /** The game closes a panel or leaves a screen; on the bare boat screen it answers false and we step out of the way. */
    private void back() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("window.goBack ? goBack() : false", answer -> { if ("false".equals(answer)) moveTaskToBack(true); });
    }

    @SuppressWarnings("deprecation") // Android 12 and earlier
    @Override public void onBackPressed() { back(); }

    @Override protected void onPause() { super.onPause(); if (web != null) web.onPause(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
    @Override protected void onDestroy() { if (web != null) { frame.removeView(web); web.destroy(); web = null; } super.onDestroy(); }

    // ---- screen shapes ----

    @Override public void onConfigurationChanged(Configuration c) { super.onConfigurationChanged(c); pickOrientation(c); }
    @Override public void onWindowFocusChanged(boolean has) { super.onWindowFocusChanged(has); if (has) goFullScreen(); }

    /** Phones stay upright; tablets and unfolded phones turn any way the owner allows. */
    private void pickOrientation(Configuration c) {
        setRequestedOrientation(c.smallestScreenWidthDp < 600 ? ActivityInfo.SCREEN_ORIENTATION_PORTRAIT : ActivityInfo.SCREEN_ORIENTATION_FULL_USER);
    }

    @SuppressWarnings("deprecation") // the flags are for Android 10 and earlier
    private void goFullScreen() {
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30 ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
        }
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) { c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); c.hide(WindowInsets.Type.systemBars()); }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }

    /** Camera holes and any bars that are showing, passed to the page's own safe-area variables. */
    private void readInsets(WindowInsets w) {
        Rect now = new Rect();
        if (Build.VERSION.SDK_INT >= 30) {
            Insets i = w.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            now.set(i.left, i.top, i.right, i.bottom);
        } else if (Build.VERSION.SDK_INT >= 28) {
            DisplayCutout c = w.getDisplayCutout();
            if (c != null) now.set(c.getSafeInsetLeft(), c.getSafeInsetTop(), c.getSafeInsetRight(), c.getSafeInsetBottom());
        }
        if (!now.equals(safe)) { safe = now; sendInsets(); }
    }

    private void sendInsets() {
        if (web == null) return;
        float d = getResources().getDisplayMetrics().density;
        web.evaluateJavascript(String.format(Locale.ROOT,
            "(function(s){s.setProperty('--sl','%.1fpx');s.setProperty('--st','%.1fpx');s.setProperty('--sr','%.1fpx');s.setProperty('--sb','%.1fpx');dispatchEvent(new Event('resize'))})(document.documentElement.style)",
            safe.left / d, safe.top / d, safe.right / d, safe.bottom / d), null);
    }
}
