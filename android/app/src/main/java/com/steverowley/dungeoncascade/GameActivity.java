package com.steverowley.dungeoncascade;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.core.content.FileProvider;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.webkit.WebViewAssetLoader;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Dungeon Cascade as an app. The built game is packed inside and served to
 * a WebView from the website's own address, so it plays offline, and its
 * saves, sign-in and leaderboards work just as they do on the web.
 *
 * The page finds new releases (src/online/app.ts); this class downloads
 * one and hands it to Android's installer.
 */
public class GameActivity extends Activity {
    private static final String HOST = "steverowley.github.io";
    private static final String PATH = "/kandy-krush/";
    private static final String HOME = "https://" + HOST + PATH;
    /** Updates come from this project's releases and nowhere else. */
    private static final String RELEASES =
            "https://github.com/steverowley/kandy-krush/releases/download/";

    private WebView web;
    private final AtomicBoolean updating = new AtomicBoolean();
    /** Downloaded, but waiting for permission to install. */
    private File waiting;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.night));
        FrameLayout root = new FrameLayout(this);
        root.addView(web);
        setContentView(root);

        // Keep the game clear of the status bar, camera hole and keyboard.
        ViewCompat.setOnApplyWindowInsetsListener(root, (v, insets) -> {
            Insets i = insets.getInsets(WindowInsetsCompat.Type.systemBars()
                    | WindowInsetsCompat.Type.displayCutout()
                    | WindowInsetsCompat.Type.ime());
            v.setPadding(i.left, i.top, i.right, i.bottom);
            return WindowInsetsCompat.CONSUMED;
        });

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setTextZoom(100);

        WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .setDomain(HOST)
                .addPathHandler(PATH, this::open)
                .build();
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return loader.shouldInterceptRequest(r.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri url = r.getUrl();
                if (HOST.equals(url.getHost())) return false;
                // Google refuses to sign anyone in inside an app: use the browser.
                browse(url);
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "DungeonApp");

        if (state != null) web.restoreState(state);
        if (web.getUrl() == null) web.loadUrl(addressFor(getIntent()));
    }

    /** A file of the packed game. */
    private WebResourceResponse open(String path) {
        String file = path.isEmpty() ? "index.html" : path;
        try {
            return new WebResourceResponse(typeOf(file), "utf-8", getAssets().open("game/" + file));
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null,
                    new ByteArrayInputStream(new byte[0]));
        }
    }

    private static String typeOf(String file) {
        switch (file.substring(file.lastIndexOf('.') + 1)) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "webp": return "image/webp";
            case "png": return "image/png";
            case "jpg": return "image/jpeg";
            case "svg": return "image/svg+xml";
            case "woff2": return "font/woff2";
            case "webmanifest": return "application/manifest+json";
            default: return "application/octet-stream";
        }
    }

    /** The title screen, or the end of a sign-in begun in the browser. */
    private static String addressFor(Intent intent) {
        Uri from = intent.getData();
        String code = from != null && "dungeoncascade".equals(from.getScheme())
                ? from.getQueryParameter("code") : null;
        return code == null ? HOME : HOME + "?code=" + Uri.encode(code);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (intent.getData() != null) web.loadUrl(addressFor(intent));
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        if (waiting != null && getPackageManager().canRequestPackageInstalls()) install(waiting);
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    @SuppressLint("GestureBackNavigation")
    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    private void browse(Uri url) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, url));
        } catch (ActivityNotFoundException e) {
            tell("failed", 0);
        }
    }

    /** What the page can ask of the app. */
    private class Bridge {
        @JavascriptInterface
        public String version() {
            return BuildConfig.VERSION_NAME;
        }

        @JavascriptInterface
        public void update(String url) {
            if (!url.startsWith(RELEASES) || !url.endsWith(".apk")) return;
            if (!updating.compareAndSet(false, true)) return;
            new Thread(() -> {
                try {
                    File apk = download(url);
                    runOnUiThread(() -> install(apk));
                } catch (IOException e) {
                    tell("failed", 0);
                } finally {
                    updating.set(false);
                }
            }).start();
        }
    }

    private File download(String from) throws IOException {
        File dir = new File(getCacheDir(), "updates");
        if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("no room for the update");
        File apk = new File(dir, "update.apk");
        HttpURLConnection http = (HttpURLConnection) new URL(from).openConnection();
        http.setConnectTimeout(15000);
        http.setReadTimeout(30000);
        try {
            if (http.getResponseCode() != 200) throw new IOException("HTTP " + http.getResponseCode());
            long size = http.getContentLengthLong();
            long got = 0;
            int shown = -1;
            try (InputStream in = http.getInputStream(); OutputStream out = new FileOutputStream(apk)) {
                byte[] buf = new byte[65536];
                for (int n; (n = in.read(buf)) > 0; ) {
                    out.write(buf, 0, n);
                    got += n;
                    int percent = size > 0 ? (int) (100 * got / size) : 0;
                    if (percent != shown) tell("downloading", shown = percent);
                }
            }
            if (size > 0 && got != size) throw new IOException("the download was cut short");
            return apk;
        } finally {
            http.disconnect();
        }
    }

    /** Hand it to Android, which checks the signature and asks the player. */
    private void install(File apk) {
        if (!getPackageManager().canRequestPackageInstalls()) {
            waiting = apk;
            tell("permission", 0);
            startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + getPackageName())));
            return;
        }
        waiting = null;
        tell("ready", 100);
        Uri uri = FileProvider.getUriForFile(this, getPackageName() + ".files", apk);
        startActivity(new Intent(Intent.ACTION_VIEW)
                .setDataAndType(uri, "application/vnd.android.package-archive")
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK));
    }

    /** Tell the page how the update is going. */
    private void tell(String stage, int percent) {
        runOnUiThread(() -> web.evaluateJavascript(
                "dispatchEvent(new CustomEvent('app-update',{detail:{stage:'" + stage
                        + "',percent:" + percent + "}}))", null));
    }
}
