package ru.poymay.spy;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Приложение — это игра из assets/index.html, открытая во встроенном браузере (WebView).
 * Здесь только то, чего не умеет сама страница: кнопка «Назад», камера для сканера QR-кода,
 * «Поделиться», буфер обмена, вибрация и «не гасить экран».
 */
public class MainActivity extends Activity {

    /** Особый адрес: по нему WebView получает файлы из assets так, будто они лежат на сайте (https). */
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + HOST + "/index.html";
    private static final int CAMERA_REQUEST = 7;
    private static final int NIGHT = 0xFF0E1630;
    /** Часть ссылки после «#»: g=<игра> и, если есть, &r=<раунд>. */
    private static final Pattern GAME_FRAGMENT = Pattern.compile("^g=[A-Za-z0-9_-]+(&r=\\d{1,5})?$");

    private WebView webView;
    private PermissionRequest pendingCameraRequest;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true);
        }

        FrameLayout root = new FrameLayout(this);
        root.setFitsSystemWindows(true);
        root.setBackgroundColor(NIGHT);

        webView = new WebView(this);
        webView.setBackgroundColor(NIGHT);
        root.addView(webView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);

        webView.addJavascriptInterface(new Bridge(), "SpyNative");
        webView.setWebViewClient(new GameClient());
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(() -> handlePermissionRequest(request));
            }
        });

        // Android 13 и новее присылают «Назад» сюда, а не в onBackPressed (см. enableOnBackInvokedCallback в манифесте).
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }

        String fragment = gameFragment(getIntent());
        webView.loadUrl(fragment == null ? START_URL : START_URL + "#" + fragment);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        String fragment = gameFragment(intent);
        if (fragment != null && webView != null) {
            openGame(webView, fragment);
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onPause() {
        if (webView != null) webView.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (pendingCameraRequest != null) {
            pendingCameraRequest.deny();
            pendingCameraRequest = null;
        }
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    /** Android 12 и более ранние версии присылают «Назад» сюда. */
    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        handleBack();
    }

    /** «Назад»: сначала закрываем карту, шторку или сканер в игре, иначе сворачиваем приложение. */
    private void handleBack() {
        if (webView == null) {
            moveTaskToBack(true);
            return;
        }
        webView.evaluateJavascript("(window.spyBack && window.spyBack()) ? 'handled' : 'exit'", value -> {
            if (!"\"handled\"".equals(value)) {
                moveTaskToBack(true);
            }
        });
    }

    private void handlePermissionRequest(PermissionRequest request) {
        boolean wantsCamera = false;
        for (String resource : request.getResources()) {
            if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resource)) {
                wantsCamera = true;
            }
        }
        Uri origin = request.getOrigin();
        if (!wantsCamera || origin == null || !HOST.equals(origin.getHost())) {
            request.deny();
            return;
        }
        if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
            request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
            return;
        }
        if (pendingCameraRequest != null) {
            pendingCameraRequest.deny();
        }
        pendingCameraRequest = request;
        requestPermissions(new String[]{Manifest.permission.CAMERA}, CAMERA_REQUEST);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != CAMERA_REQUEST || pendingCameraRequest == null) {
            return;
        }
        if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
            pendingCameraRequest.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
        } else {
            pendingCameraRequest.deny();
        }
        pendingCameraRequest = null;
    }

    /** Ссылка из QR-кода или сообщения: берём часть после «#». */
    private static String gameFragment(Intent intent) {
        if (intent == null) return null;
        Uri data = intent.getData();
        if (data == null) return null;
        String fragment = data.getEncodedFragment();
        if (fragment == null || !GAME_FRAGMENT.matcher(fragment).matches()) return null;
        return fragment;
    }

    private static void openGame(WebView view, String fragment) {
        view.evaluateJavascript("location.hash = " + JSONObject.quote("#" + fragment) + ";", null);
    }

    private void openExternal(Uri uri) {
        String scheme = uri.getScheme();
        if (scheme == null) return;
        Intent intent;
        if ("mailto".equals(scheme)) {
            intent = new Intent(Intent.ACTION_SENDTO, uri);
        } else if ("http".equals(scheme) || "https".equals(scheme) || "tel".equals(scheme)) {
            intent = new Intent(Intent.ACTION_VIEW, uri);
        } else {
            return;
        }
        try {
            startActivity(intent);
        } catch (ActivityNotFoundException ignored) {
            // Нет подходящего приложения — ничего не делаем.
        }
    }

    private static String mimeType(String path) {
        String p = path.toLowerCase(Locale.ROOT);
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "application/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".svg")) return "image/svg+xml";
        return "application/octet-stream";
    }

    /** Отдаёт файлы из assets по адресу https://appassets.androidplatform.net/…, остальные ссылки открывает снаружи. */
    private class GameClient extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if (!HOST.equals(url.getHost())) return null;
            String path = url.getPath();
            if (path == null || path.isEmpty() || "/".equals(path)) path = "/index.html";
            if (path.contains("..")) return notFound();
            try {
                InputStream in = getAssets().open(path.substring(1));
                return new WebResourceResponse(mimeType(path), "utf-8", in);
            } catch (IOException e) {
                return notFound();
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if (HOST.equals(url.getHost())) return false;
            if ("poymay".equals(url.getScheme())) {
                String fragment = url.getEncodedFragment();
                if (fragment != null && GAME_FRAGMENT.matcher(fragment).matches()) {
                    openGame(view, fragment);
                }
                return true;
            }
            openExternal(url);
            return true;
        }

        private WebResourceResponse notFound() {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                    new HashMap<>(), new ByteArrayInputStream(new byte[0]));
        }
    }

    /** То, что игра вызывает из JavaScript как window.SpyNative.… */
    private class Bridge {
        @JavascriptInterface
        public String siteUrl() {
            return getString(R.string.site_url).trim();
        }

        @JavascriptInterface
        public void share(final String text) {
            runOnUiThread(() -> {
                Intent send = new Intent(Intent.ACTION_SEND);
                send.setType("text/plain");
                send.putExtra(Intent.EXTRA_TEXT, text);
                try {
                    startActivity(Intent.createChooser(send, getString(R.string.share_title)));
                } catch (ActivityNotFoundException ignored) {
                    // Некуда отправить.
                }
            });
        }

        @JavascriptInterface
        public boolean copy(final String text) {
            runOnUiThread(() -> {
                ClipboardManager clipboard = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                if (clipboard != null) {
                    clipboard.setPrimaryClip(ClipData.newPlainText(getString(R.string.app_name), text));
                }
            });
            return true;
        }

        @SuppressWarnings("deprecation")
        @JavascriptInterface
        public void vibrate(String pattern) {
            if (pattern == null) return;
            Vibrator vibrator = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (vibrator == null || !vibrator.hasVibrator()) return;
            String[] parts = pattern.split(",");
            long[] timings = new long[parts.length + 1];
            long total = 0;
            for (int i = 0; i < parts.length; i++) {
                try {
                    timings[i + 1] = Math.max(0, Math.min(5000, Long.parseLong(parts[i].trim())));
                } catch (NumberFormatException e) {
                    timings[i + 1] = 0;
                }
                total += timings[i + 1];
            }
            if (total == 0) return;
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    vibrator.vibrate(VibrationEffect.createWaveform(timings, -1));
                } else {
                    vibrator.vibrate(timings, -1);
                }
            } catch (RuntimeException ignored) {
                // Вибрация недоступна — не страшно.
            }
        }

        @JavascriptInterface
        public void keepAwake(final boolean on) {
            runOnUiThread(() -> {
                if (on) {
                    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                } else {
                    getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                }
            });
        }

        @JavascriptInterface
        public void openUrl(final String url) {
            if (url == null) return;
            runOnUiThread(() -> openExternal(Uri.parse(url)));
        }
    }
}
