package game.kurukshetra.mahabharat;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import java.io.ByteArrayInputStream;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** One full-screen page that holds the whole game. Everything is inside the app; nothing is fetched from the internet. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net", START = "https://" + HOST + "/index.html?app";
    /** the oldest browser part that can run the game */ private static final int OLDEST = 105;
    private WebView web;
    private boolean drawn;
    /** when the picture last closed by itself, and how often in a short time */ private static long goneAt; private static int gone;

    @Override protected void onCreate(Bundle state) {
        SplashScreen splash = SplashScreen.installSplashScreen(this);
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30 ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
        }
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        if (tooOld()) { drawn = true; say(R.string.old_title, R.string.old_text); return; }
        splash.setKeepOnScreenCondition(() -> !drawn);
        getWindow().getDecorView().postDelayed(() -> drawn = true, 6000);
        open();
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::back);
    }

    private void open() {
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.night));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setHapticFeedbackEnabled(false);
        web.setOnLongClickListener(v -> true);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
        WebViewAssetLoader files = new WebViewAssetLoader.Builder().setDomain(HOST).addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
                WebResourceResponse r = files.shouldInterceptRequest(q.getUrl());
                return r != null ? r : new WebResourceResponse("text/plain", "utf-8", 404, "Not here", null, new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) { return !HOST.equals(q.getUrl().getHost()); }
            @Override public void onPageCommitVisible(WebView v, String url) { drawn = true; }
            /** The phone ran out of memory and closed the picture: open the game again. It continues from its last save. */
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { 
                if (v != web) return true;
                long now = SystemClock.elapsedRealtime(); gone = now - goneAt < 90_000 ? gone + 1 : 1; goneAt = now;
                web = null; if (v.getParent() instanceof ViewGroup) ((ViewGroup) v.getParent()).removeView(v); v.destroy();
                if (gone < 3) recreate(); else { gone = 0; drawn = true; say(R.string.gone_title, R.string.gone_text); }
                return true;
            }
        });
        setContentView(web);
        web.loadUrl(START);
    }

    private boolean tooOld() {
        PackageInfo p = WebViewCompat.getCurrentWebViewPackage(this);
        if (p == null || p.versionName == null) return p == null;
        Matcher m = Pattern.compile("^(\\d{1,4})\\.").matcher(p.versionName);
        return m.find() && Integer.parseInt(m.group(1)) < OLDEST;
    }

    /** A short message with a way to update the phone's web part. */
    private void say(int title, int text) {
        if (isFinishing() || isDestroyed()) return;
        new AlertDialog.Builder(this).setTitle(title).setMessage(text).setCancelable(false)
            .setPositiveButton(R.string.old_go, (d, w) -> {
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=com.google.android.webview"))); }
                catch (ActivityNotFoundException e) { /* no store on this phone */ }
                finish();
            }).setNegativeButton(R.string.old_no, (d, w) -> finish()).show();
    }

    /** The game steps back one screen; from the main menu the app goes to the background. */
    private void back() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("window.__back ? window.__back() : false", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
    }

    @Override public boolean onKeyDown(int code, KeyEvent e) {
        if (code == KeyEvent.KEYCODE_BACK && Build.VERSION.SDK_INT < 33) { if (e.getRepeatCount() == 0) back(); return true; }
        return super.onKeyDown(code, e);
    }

    @Override public void onWindowFocusChanged(boolean on) {
        super.onWindowFocusChanged(on);
        if (!on) return;
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        c.hide(WindowInsetsCompat.Type.systemBars());
    }

    @Override protected void onPause() {
        if (web != null) { web.evaluateJavascript("window.__sleep && window.__sleep()", null); web.onPause(); }
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (web != null) { web.onResume(); web.evaluateJavascript("window.__wake && window.__wake()", null); }
    }

    @Override protected void onDestroy() {
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }
}
