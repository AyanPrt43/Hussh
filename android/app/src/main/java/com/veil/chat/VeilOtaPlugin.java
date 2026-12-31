package com.veil.chat;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.util.Base64;
import androidx.core.content.pm.PackageInfoCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.MessageDigest;
import java.security.PublicKey;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Iterator;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

@CapacitorPlugin(name = "VeilOta")
public class VeilOtaPlugin extends Plugin {

    private static final String DEFAULT_ORIGIN = "https://veil-chat.ayanpratap5.workers.dev";
    private static final String PUBLIC_KEY_SPKI_B64 =
        "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAErGmGIeoa8k84FbVYOPYx86W+pWLCPU0008YYX7NJSVzLIAHHfOO3gfefWWJqG9LcrQyYuG12hL6OSj8CYBTScA==";
    private static final String PREFS_NAME = "veil_ota_prefs";
    private static final String KEY_VERSION = "version";
    private static final String KEY_APP_VERSION_CODE = "app_version_code";

    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    private File getOtaRoot() {
        return new File(getContext().getFilesDir(), "veil_ota");
    }

    private File getActiveDir() {
        return new File(getOtaRoot(), "active");
    }

    private long getAppVersionCode() {
        try {
            PackageInfo info = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
            return PackageInfoCompat.getLongVersionCode(info);
        } catch (Exception e) {
            return 1L;
        }
    }

    private long getCurrentOtaVersion() {
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        long savedApp = prefs.getLong(KEY_APP_VERSION_CODE, -1L);
        File activeIndex = new File(getActiveDir(), "index.html");
        if (savedApp != getAppVersionCode() || !activeIndex.exists()) {
            return 0L;
        }
        return prefs.getLong(KEY_VERSION, 0L);
    }

    private static String sha256Hex(byte[] bytes) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        byte[] digest = md.digest(bytes);
        StringBuilder sb = new StringBuilder(digest.length * 2);
        for (byte b : digest) {
            sb.append(String.format("%02x", b & 0xff));
        }
        return sb.toString();
    }

    private static boolean verifyManifest(JSONObject manifest) {
        try {
            if (!"android".equals(manifest.optString("platform"))) return false;
            long version = manifest.optLong("version", 0L);
            String bundleHash = manifest.optString("bundleHash", "");
            String sigB64 = manifest.optString("signature", "");
            JSONObject files = manifest.optJSONObject("files");
            if (version <= 0 || bundleHash.isEmpty() || sigB64.isEmpty() || files == null) return false;

            List<String> keys = new ArrayList<>();
            Iterator<String> it = files.keys();
            while (it.hasNext()) keys.add(it.next());
            Collections.sort(keys);

            StringBuilder lines = new StringBuilder();
            for (int i = 0; i < keys.size(); i++) {
                String k = keys.get(i);
                JSONObject meta = files.optJSONObject(k);
                if (meta == null) return false;
                if (i > 0) lines.append('\n');
                lines.append(k).append(':').append(meta.optString("sha256", ""));
            }

            if (!bundleHash.equals(sha256Hex(lines.toString().getBytes(StandardCharsets.UTF_8)))) {
                return false;
            }

            String canonicalMsg = "veil-ota-v1:android:" + version + ":" + bundleHash;
            byte[] spkiBytes = Base64.decode(PUBLIC_KEY_SPKI_B64, Base64.DEFAULT);
            PublicKey pubKey = KeyFactory.getInstance("EC").generatePublic(new X509EncodedKeySpec(spkiBytes));
            Signature sig = Signature.getInstance("SHA256withECDSA");
            sig.initVerify(pubKey);
            sig.update(canonicalMsg.getBytes(StandardCharsets.UTF_8));
            return sig.verify(Base64.decode(sigB64, Base64.DEFAULT));
        } catch (Exception e) {
            return false;
        }
    }

    private static byte[] httpGetBytes(String urlStr) throws Exception {
        HttpURLConnection conn = (HttpURLConnection) new URL(urlStr).openConnection();
        conn.setUseCaches(false);
        conn.setRequestProperty("Cache-Control", "no-cache");
        conn.setConnectTimeout(15000);
        conn.setReadTimeout(25000);
        int code = conn.getResponseCode();
        if (code != 200) {
            throw new IllegalStateException("HTTP " + code);
        }
        try (InputStream is = conn.getInputStream(); ByteArrayOutputStream bos = new ByteArrayOutputStream()) {
            byte[] buf = new byte[8192];
            int n;
            while ((n = is.read(buf)) != -1) {
                bos.write(buf, 0, n);
            }
            return bos.toByteArray();
        } finally {
            conn.disconnect();
        }
    }

    private static void deleteRecursive(File f) {
        if (f == null || !f.exists()) return;
        if (f.isDirectory()) {
            File[] children = f.listFiles();
            if (children != null) {
                for (File c : children) deleteRecursive(c);
            }
        }
        f.delete();
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        JSObject res = new JSObject();
        res.put("platform", "android");
        res.put("version", getCurrentOtaVersion());
        res.put("appVersion", String.valueOf(getAppVersionCode()));
        call.resolve(res);
    }

    @PluginMethod
    public void checkAndDownload(PluginCall call) {
        String rawOrigin = call.getString("baseUrl", DEFAULT_ORIGIN);
        String origin = (rawOrigin == null || rawOrigin.isEmpty() ? DEFAULT_ORIGIN : rawOrigin).replaceAll("/+$", "");

        executor.execute(() -> {
            try {
                byte[] manifestBytes = httpGetBytes(origin + "/ota/android/manifest.json");
                JSONObject manifest = new JSONObject(new String(manifestBytes, StandardCharsets.UTF_8));
                if (!verifyManifest(manifest)) {
                    call.reject("OTA manifest signature verification failed.");
                    return;
                }

                long nextVersion = manifest.getLong("version");
                long curVersion = getCurrentOtaVersion();
                if (nextVersion <= curVersion) {
                    JSObject res = new JSObject();
                    res.put("updated", false);
                    res.put("platform", "android");
                    res.put("version", curVersion);
                    call.resolve(res);
                    return;
                }

                File root = getOtaRoot();
                File staging = new File(root, "staging");
                deleteRecursive(staging);
                staging.mkdirs();
                String stagingCanonical = staging.getCanonicalPath() + File.separator;

                JSONObject files = manifest.getJSONObject("files");
                Iterator<String> it = files.keys();
                while (it.hasNext()) {
                    String relPath = it.next();
                    String expectedHash = files.getJSONObject(relPath).getString("sha256");
                    File target = new File(staging, relPath);
                    if (!target.getCanonicalPath().startsWith(stagingCanonical)) {
                        throw new SecurityException("Unsafe OTA path: " + relPath);
                    }
                    String[] segments = relPath.split("/");
                    StringBuilder encodedPath = new StringBuilder();
                    for (int i = 0; i < segments.length; i++) {
                        if (i > 0) encodedPath.append('/');
                        encodedPath.append(Uri.encode(segments[i]));
                    }
                    byte[] data = httpGetBytes(origin + "/ota/android/files/" + encodedPath);
                    if (!expectedHash.equals(sha256Hex(data))) {
                        throw new SecurityException("SHA-256 mismatch for " + relPath);
                    }
                    File parent = target.getParentFile();
                    if (parent != null) parent.mkdirs();
                    try (FileOutputStream fos = new FileOutputStream(target)) {
                        fos.write(data);
                    }
                }

                File active = getActiveDir();
                File backup = new File(root, "backup");
                deleteRecursive(backup);
                if (active.exists() && !active.renameTo(backup)) {
                    deleteRecursive(active);
                }
                if (!staging.renameTo(active)) {
                    throw new IllegalStateException("Failed promoting OTA staging directory.");
                }
                deleteRecursive(backup);

                getContext()
                    .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                    .edit()
                    .putLong(KEY_VERSION, nextVersion)
                    .putLong(KEY_APP_VERSION_CODE, getAppVersionCode())
                    .apply();

                getContext()
                    .getSharedPreferences(com.getcapacitor.plugin.WebView.WEBVIEW_PREFS_NAME, Activity.MODE_PRIVATE)
                    .edit()
                    .putString(com.getcapacitor.plugin.WebView.CAP_SERVER_PATH, active.getAbsolutePath())
                    .apply();

                JSObject res = new JSObject();
                res.put("updated", true);
                res.put("platform", "android");
                res.put("version", nextVersion);
                call.resolve(res);
            } catch (Exception ex) {
                call.reject("OTA update failed: " + ex.getMessage());
            }
        });
    }

    @PluginMethod
    public void applyUpdate(PluginCall call) {
        File active = getActiveDir();
        if (!new File(active, "index.html").exists()) {
            call.reject("No downloaded OTA bundle available.");
            return;
        }
        getActivity().runOnUiThread(() -> {
            if (bridge.getWebView() != null) {
                bridge.getWebView().clearCache(true);
            }
            bridge.setServerBasePath(active.getAbsolutePath());
            JSObject res = new JSObject();
            res.put("applied", true);
            call.resolve(res);
        });
    }
}
