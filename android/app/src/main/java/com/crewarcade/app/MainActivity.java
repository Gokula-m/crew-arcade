package com.crewarcade.app;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.webkit.WebViewAssetLoader;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Shows the bundled games full screen and gives them the phone's mic, camera, photos and voice. */
public class MainActivity extends Activity {
    private static final String HOST = WebViewAssetLoader.DEFAULT_DOMAIN;
    private static final int ASK_PERMISSION = 1, PICK_PHOTO = 2;

    private WebView web;
    private PermissionRequest pendingPermission;
    private ValueCallback<Uri[]> pendingPhoto;
    private TextToSpeech tts;
    private volatile String languages = "";

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        // Voice games get no touches, so stop the screen from sleeping.
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setVolumeControlStream(android.media.AudioManager.STREAM_MUSIC);

        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.ink));
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.ink));
        root.addView(web);
        // Keep the page clear of the status bar, navigation bar, notch and keyboard.
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets i = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            }
            v.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                    insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets.consumeSystemWindowInsets();
        });
        setContentView(root);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setTextZoom(100);

        // An https address is what makes the microphone available to the page.
        WebViewAssetLoader assets = new WebViewAssetLoader.Builder()
                .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return assets.shouldInterceptRequest(r.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !HOST.equals(r.getUrl().getHost()); // only the bundled pages may open
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest request) {
                askFor(request);
            }

            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> result, FileChooserParams params) {
                if (pendingPhoto != null) pendingPhoto.onReceiveValue(null);
                pendingPhoto = result;
                try {
                    startActivityForResult(params.createIntent(), PICK_PHOTO);
                } catch (ActivityNotFoundException e) {
                    pendingPhoto = null;
                    return false;
                }
                return true;
            }
        });

        tts = new TextToSpeech(this, status -> {
            if (status != TextToSpeech.SUCCESS || tts == null) return;
            List<String> found = new ArrayList<>();
            for (String tag : new String[]{"hi-IN", "en-IN"})
                if (tts.isLanguageAvailable(Locale.forLanguageTag(tag)) >= TextToSpeech.LANG_COUNTRY_AVAILABLE) found.add(tag);
            languages = String.join(",", found);
        });
        web.addJavascriptInterface(new Speech(), "AndroidSpeech");
        web.loadUrl("https://" + HOST + "/index.html");
    }

    private void askFor(PermissionRequest request) {
        if (!HOST.equals(request.getOrigin().getHost())) { request.deny(); return; }
        List<String> missing = new ArrayList<>();
        for (String r : request.getResources()) {
            String p = PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r) ? Manifest.permission.RECORD_AUDIO
                    : PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r) ? Manifest.permission.CAMERA : null;
            if (p == null) { request.deny(); return; }
            if (checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) missing.add(p);
        }
        if (missing.isEmpty()) { request.grant(request.getResources()); return; }
        if (pendingPermission != null) pendingPermission.deny();
        pendingPermission = request;
        requestPermissions(missing.toArray(new String[0]), ASK_PERMISSION);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        if (code != ASK_PERMISSION || pendingPermission == null) return;
        boolean ok = results.length > 0;
        for (int r : results) ok &= r == PackageManager.PERMISSION_GRANTED;
        if (ok) pendingPermission.grant(pendingPermission.getResources()); else pendingPermission.deny();
        pendingPermission = null;
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        if (code != PICK_PHOTO || pendingPhoto == null) return;
        pendingPhoto.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
        pendingPhoto = null;
    }

    /** Back goes game, then picker, then home, then out of the app. */
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.appBack ? appBack() : false", handled -> {
            if (!"true".equals(handled)) finish();
        });
    }

    @Override
    protected void onPause() {
        super.onPause();
        tts.stop();
        web.onPause(); // silences the games while the app is in the background
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        tts.shutdown();
        web.destroy();
        super.onDestroy();
    }

    private class Speech {
        @JavascriptInterface
        public String languages() { return languages; }

        @JavascriptInterface
        public void speak(String text, String lang, float pitch, float rate) {
            tts.setLanguage(Locale.forLanguageTag(lang));
            tts.setPitch(pitch);
            tts.setSpeechRate(rate);
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "line");
        }

        @JavascriptInterface
        public void stop() { tts.stop(); }
    }
}
