package com.veil.chat;

import android.app.ActivityManager;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.os.SystemClock;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import androidx.core.app.NotificationCompat;
import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.DataInputStream;
import java.io.EOFException;
import java.io.File;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import javax.net.ssl.SNIHostName;
import javax.net.ssl.SSLParameters;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLSocketFactory;
import org.json.JSONArray;
import org.json.JSONObject;

public class VeilRelayService extends Service {
    public static final String CH_SERVICE = "hussh_bg_service";
    public static final String CH_MESSAGES = "hussh_messages";
    public static final String CH_CALLS = "hussh_calls";
    private static final int SERVICE_NOTIF_ID = 41001;
    private static final String PREFS_NAME = "hussh_bg_store";
    private static final String PREF_CIPHER_KEY = "watchers_enc_v1";
    private static final String KEY_ALIAS = "hussh_bg_watchers_key_v1";
    private static final SecureRandom RNG = new SecureRandom();

    private final List<WatcherThread> activeThreads = Collections.synchronizedList(new ArrayList<>());
    private final Set<String> seenEventIds = Collections.synchronizedSet(new HashSet<>());
    private ScheduledExecutorService pingScheduler;

    @Override
    public void onCreate() {
        super.onCreate();
        ensureChannels(this);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        ensureChannels(this);
        String configStr = loadDecryptedConfig(this);
        if (configStr == null || configStr.isEmpty()) {
            stopAllWatchers();
            stopSelf();
            return START_NOT_STICKY;
        }
        try {
            JSONObject cfg = new JSONObject(configStr);
            boolean enabled = cfg.optBoolean("enabled", true);
            JSONArray watchers = cfg.optJSONArray("watchers");
            if (!enabled || watchers == null || watchers.length() == 0) {
                stopAllWatchers();
                stopSelf();
                return START_NOT_STICKY;
            }
            startForegroundServiceNotif();
            restartWatchers(cfg);
            return START_STICKY;
        } catch (Exception ex) {
            stopAllWatchers();
            stopSelf();
            return START_NOT_STICKY;
        }
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        super.onTaskRemoved(rootIntent);
        String configStr = loadDecryptedConfig(this);
        if (configStr != null && !configStr.isEmpty()) {
            try {
                Intent restart = new Intent(getApplicationContext(), VeilBootReceiver.class);
                restart.setAction("com.veil.chat.RESTART_RELAY");
                PendingIntent pi = PendingIntent.getBroadcast(
                    getApplicationContext(),
                    1001,
                    restart,
                    PendingIntent.FLAG_ONE_SHOT | PendingIntent.FLAG_IMMUTABLE
                );
                AlarmManager am = (AlarmManager) getSystemService(Context.ALARM_SERVICE);
                if (am != null) {
                    am.setAndAllowWhileIdle(
                        AlarmManager.ELAPSED_REALTIME_WAKEUP,
                        SystemClock.elapsedRealtime() + 500,
                        pi
                    );
                }
            } catch (Exception ignored) {
                // Best-effort task removal recovery
            }
        }
    }

    @Override
    public void onDestroy() {
        stopAllWatchers();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void startForegroundServiceNotif() {
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(
            this,
            SERVICE_NOTIF_ID,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Notification notif = new NotificationCompat.Builder(this, CH_SERVICE)
            .setSmallIcon(getApplicationInfo().icon)
            .setContentTitle("Hussh")
            .setContentText("Encrypted relay active for messages & calls")
            .setOngoing(true)
            .setSilent(true)
            .setPriority(NotificationCompat.PRIORITY_MIN)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .setContentIntent(pi)
            .build();

        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(SERVICE_NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_REMOTE_MESSAGING);
        } else {
            startForeground(SERVICE_NOTIF_ID, notif);
        }
    }

    private void stopAllWatchers() {
        synchronized (activeThreads) {
            for (WatcherThread t : activeThreads) {
                t.shutdown();
            }
            activeThreads.clear();
        }
        if (pingScheduler != null) {
            pingScheduler.shutdownNow();
            pingScheduler = null;
        }
    }

    private void restartWatchers(JSONObject cfg) {
        stopAllWatchers();
        String wsBase = cfg.optString("wsBase", "");
        String ownPrefix = cfg.optString("ownPrefix", "");
        String peerId = cfg.optString("peerId", "");
        String previews = cfg.optString("previews", "Name Only");
        JSONArray watchers = cfg.optJSONArray("watchers");
        if (wsBase.isEmpty() || watchers == null) return;

        pingScheduler = Executors.newSingleThreadScheduledExecutor();
        pingScheduler.scheduleAtFixedRate(() -> {
            synchronized (activeThreads) {
                for (WatcherThread t : activeThreads) {
                    t.sendPing();
                }
            }
        }, 25, 25, TimeUnit.SECONDS);

        for (int i = 0; i < watchers.length(); i++) {
            JSONObject w = watchers.optJSONObject(i);
            if (w == null) continue;
            String contactId = w.optString("contactId", "");
            String contactName = w.optString("contactName", "Hussh");
            String channelHash = w.optString("channelHash", "");
            String aesKeyB64 = w.optString("aesKeyB64", "");
            if (contactId.isEmpty() || channelHash.isEmpty() || aesKeyB64.isEmpty()) continue;

            WatcherThread wt = new WatcherThread(
                wsBase,
                ownPrefix,
                peerId,
                previews,
                contactId,
                contactName,
                channelHash,
                aesKeyB64
            );
            activeThreads.add(wt);
            wt.start();
        }
    }

    private boolean markSeenIfNew(String id) {
        synchronized (seenEventIds) {
            if (seenEventIds.contains(id)) return false;
            if (seenEventIds.size() > 400) seenEventIds.clear();
            seenEventIds.add(id);
            return true;
        }
    }

    private void handleDecryptedEvent(
        String contactId,
        String contactName,
        String previews,
        String from,
        String plainJson
    ) {
        try {
            JSONObject ev = new JSONObject(plainJson);
            String kind = ev.optString("kind", "");
            if ("chat-msg".equals(kind)) {
                JSONObject msg = ev.optJSONObject("msg");
                if (msg == null) return;
                String msgId = msg.optString("id", String.valueOf(System.currentTimeMillis()));
                if (!markSeenIfNew("msg_" + msgId)) return;
                if (isMainUiInForeground()) return;

                String title = "Hidden".equals(previews) ? "Hussh" : contactName;
                String body = "Name & Text".equals(previews) ? buildMsgPreview(msg) : "New encrypted message";
                wakeBriefly();
                showNotification(this, "msg_" + contactId, title, body, contactId, false);
            } else if ("call-offer".equals(kind)) {
                long bucket = System.currentTimeMillis() / 10000L;
                if (!markSeenIfNew("call_" + from + "_" + bucket)) return;
                if (isMainUiInForeground()) return;

                String callKind = ev.optString("callKind", "voice");
                String body = "video".equals(callKind) ? "Incoming video call..." : "Incoming voice call...";
                wakeBriefly();
                showNotification(this, "call_" + contactId, contactName, body, contactId, true);
            } else if ("call-end".equals(kind)) {
                NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm != null) {
                    nm.cancel(("call_" + contactId).hashCode());
                }
            }
        } catch (Exception ignored) {
            // Ignore malformed event JSON
        }
    }

    public static void setUiForegroundFlag(Context ctx, boolean active) {
        if (ctx == null) return;
        try {
            File f = new File(ctx.getFilesDir(), "ui_active.flag");
            if (active) {
                if (!f.exists()) f.createNewFile();
            } else if (f.exists()) {
                f.delete();
            }
        } catch (Exception ignored) {}
    }

    private boolean isMainUiInForeground() {
        try {
            File f = new File(getFilesDir(), "ui_active.flag");
            if (!f.exists()) return false;
            ActivityManager am = (ActivityManager) getSystemService(Context.ACTIVITY_SERVICE);
            if (am == null) return false;
            List<ActivityManager.RunningAppProcessInfo> procs = am.getRunningAppProcesses();
            if (procs == null) return false;
            String mainProc = getPackageName();
            for (ActivityManager.RunningAppProcessInfo p : procs) {
                if (mainProc.equals(p.processName)) {
                    return p.importance == ActivityManager.RunningAppProcessInfo.IMPORTANCE_FOREGROUND;
                }
            }
            return false;
        } catch (Exception ex) {
            return false;
        }
    }

    private void wakeBriefly() {
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null) {
                PowerManager.WakeLock wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "Hussh:RelayWake");
                wl.acquire(4000L);
            }
        } catch (Exception ignored) {
            // Optional wake lock
        }
    }

    private static String buildMsgPreview(JSONObject msg) {
        String txt = msg.optString("text", "").trim();
        if (!txt.isEmpty()) return txt;
        if (msg.has("viewOnce")) return "View-once media";
        if (msg.has("voice")) return "Voice message";
        if (msg.has("video")) return "Video";
        if (msg.has("photo")) return "Photo";
        if (msg.has("doc")) return "Document";
        if (msg.has("location")) return "Location";
        if (msg.has("contactCard")) return "Contact";
        return "New encrypted message";
    }

    private class WatcherThread extends Thread {
        private final String wsBase;
        private final String ownPrefix;
        private final String peerId;
        private final String previews;
        private final String contactId;
        private final String contactName;
        private final String channelHash;
        private final byte[] aesKeyBytes;
        private final AtomicBoolean running = new AtomicBoolean(true);
        private volatile Socket socket;
        private volatile OutputStream out;

        WatcherThread(
            String wsBase,
            String ownPrefix,
            String peerId,
            String previews,
            String contactId,
            String contactName,
            String channelHash,
            String aesKeyB64
        ) {
            this.wsBase = wsBase;
            this.ownPrefix = ownPrefix;
            this.peerId = peerId;
            this.previews = previews;
            this.contactId = contactId;
            this.contactName = contactName;
            this.channelHash = channelHash;
            this.aesKeyBytes = Base64.decode(aesKeyB64, Base64.DEFAULT);
            setName("HusshWatcher-" + contactId);
            setDaemon(true);
        }

        void shutdown() {
            running.set(false);
            closeSocket();
            interrupt();
        }

        private void closeSocket() {
            Socket s = socket;
            socket = null;
            out = null;
            if (s != null) {
                try {
                    s.close();
                } catch (Exception ignored) {}
            }
        }

        void sendPing() {
            OutputStream os = out;
            if (os == null || !running.get()) return;
            try {
                synchronized (this) {
                    if (out == null) return;
                    byte[] mask = new byte[4];
                    RNG.nextBytes(mask);
                    out.write(new byte[] { (byte) 0x89, (byte) 0x80, mask[0], mask[1], mask[2], mask[3] });
                    out.flush();
                }
            } catch (Exception ignored) {
                closeSocket();
            }
        }

        private void sendPong(byte[] payload) {
            OutputStream os = out;
            if (os == null || !running.get()) return;
            try {
                synchronized (this) {
                    if (out == null) return;
                    int len = Math.min(payload != null ? payload.length : 0, 125);
                    byte[] mask = new byte[4];
                    RNG.nextBytes(mask);
                    out.write(0x8A);
                    out.write(0x80 | len);
                    out.write(mask);
                    for (int i = 0; i < len; i++) {
                        out.write(payload[i] ^ mask[i % 4]);
                    }
                    out.flush();
                }
            } catch (Exception ignored) {
                closeSocket();
            }
        }

        @Override
        public void run() {
            long backoffMs = 2000L;
            while (running.get()) {
                try {
                    connectAndReadLoop();
                    backoffMs = 2000L;
                } catch (Exception ignored) {
                    // Reconnect below
                } finally {
                    closeSocket();
                }
                if (!running.get()) break;
                try {
                    Thread.sleep(backoffMs);
                } catch (InterruptedException ie) {
                    break;
                }
                backoffMs = Math.min(backoffMs * 2L, 20000L);
            }
        }

        private void connectAndReadLoop() throws Exception {
            String encodedPeer = URLEncoder.encode(peerId, "UTF-8");
            String fullUrl = wsBase + "/ws/" + channelHash + "?peer=" + encodedPeer + "&bg=1";
            URI uri = new URI(fullUrl);
            String scheme = uri.getScheme();
            boolean useTls = "wss".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme);
            String host = uri.getHost();
            int port = uri.getPort() > 0 ? uri.getPort() : (useTls ? 443 : 80);
            String path = uri.getRawPath() + (uri.getRawQuery() != null ? "?" + uri.getRawQuery() : "");

            Socket s;
            if (useTls) {
                SSLSocketFactory sf = (SSLSocketFactory) SSLSocketFactory.getDefault();
                SSLSocket ssl = (SSLSocket) sf.createSocket();
                ssl.connect(new InetSocketAddress(host, port), 15000);
                SSLParameters params = ssl.getSSLParameters();
                params.setServerNames(Collections.singletonList(new SNIHostName(host)));
                ssl.setSSLParameters(params);
                ssl.startHandshake();
                s = ssl;
            } else {
                s = new Socket();
                s.connect(new InetSocketAddress(host, port), 15000);
            }
            s.setSoTimeout(65000);
            this.socket = s;

            OutputStream os = s.getOutputStream();
            this.out = os;
            byte[] keyBytes = new byte[16];
            RNG.nextBytes(keyBytes);
            String wsKey = Base64.encodeToString(keyBytes, Base64.NO_WRAP);

            String hostHeader = (port == 443 && useTls) || (port == 80 && !useTls) ? host : (host + ":" + port);
            String req =
                "GET " + path + " HTTP/1.1\r\n" +
                "Host: " + hostHeader + "\r\n" +
                "Upgrade: websocket\r\n" +
                "Connection: Upgrade\r\n" +
                "Sec-WebSocket-Key: " + wsKey + "\r\n" +
                "Sec-WebSocket-Version: 13\r\n" +
                "User-Agent: Hussh-Android/1.0\r\n\r\n";
            os.write(req.getBytes(StandardCharsets.US_ASCII));
            os.flush();

            DataInputStream dis = new DataInputStream(new BufferedInputStream(s.getInputStream()));
            String statusLine = readHttpLine(dis);
            if (statusLine == null || !statusLine.contains(" 101")) {
                throw new IOException("WebSocket upgrade failed");
            }
            while (true) {
                String hdr = readHttpLine(dis);
                if (hdr == null || hdr.isEmpty()) break;
            }

            ByteArrayOutputStream fragBuf = new ByteArrayOutputStream();
            while (running.get()) {
                int b0;
                try {
                    b0 = dis.readUnsignedByte();
                } catch (EOFException eof) {
                    break;
                }
                int b1 = dis.readUnsignedByte();
                boolean fin = (b0 & 0x80) != 0;
                int opcode = b0 & 0x0F;
                boolean masked = (b1 & 0x80) != 0;
                long len = b1 & 0x7F;
                if (len == 126) {
                    len = dis.readUnsignedShort();
                } else if (len == 127) {
                    len = dis.readLong();
                }
                if (len < 0 || len > 4 * 1024 * 1024) {
                    throw new IOException("Frame too large");
                }
                byte[] mask = null;
                if (masked) {
                    mask = new byte[4];
                    dis.readFully(mask);
                }
                byte[] payload = new byte[(int) len];
                dis.readFully(payload);
                if (masked && mask != null) {
                    for (int i = 0; i < payload.length; i++) {
                        payload[i] ^= mask[i % 4];
                    }
                }

                if (opcode == 0x8) {
                    break;
                } else if (opcode == 0x9) {
                    sendPong(payload);
                } else if (opcode == 0xA) {
                    // Pong
                } else if (opcode == 0x1 || opcode == 0x0) {
                    fragBuf.write(payload);
                    if (fin) {
                        String text = new String(fragBuf.toByteArray(), StandardCharsets.UTF_8);
                        fragBuf.reset();
                        onRelayText(text);
                    }
                }
            }
        }

        private void onRelayText(String raw) {
            try {
                JSONObject obj = new JSONObject(raw);
                if (!"relay".equals(obj.optString("type"))) return;
                String from = obj.optString("from", "");
                if (!ownPrefix.isEmpty() && from.startsWith(ownPrefix)) return;
                JSONObject payload = obj.optJSONObject("payload");
                if (payload == null) return;
                String ivB64 = payload.optString("iv", "");
                String ctB64 = payload.optString("ct", "");
                if (ivB64.isEmpty() || ctB64.isEmpty()) return;

                byte[] iv = Base64.decode(ivB64, Base64.DEFAULT);
                byte[] ct = Base64.decode(ctB64, Base64.DEFAULT);
                Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
                cipher.init(Cipher.DECRYPT_MODE, new SecretKeySpec(aesKeyBytes, "AES"), new GCMParameterSpec(128, iv));
                cipher.updateAAD(channelHash.getBytes(StandardCharsets.UTF_8));
                byte[] plain = cipher.doFinal(ct);
                String plainStr = new String(plain, StandardCharsets.UTF_8);
                handleDecryptedEvent(contactId, contactName, previews, from, plainStr);
            } catch (Exception ignored) {
                // Ignore non-decryptable or control frames
            }
        }

        private String readHttpLine(DataInputStream dis) throws IOException {
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            while (true) {
                int b = dis.read();
                if (b == -1) return null;
                if (b == '\n') break;
                if (b != '\r') baos.write(b);
            }
            return new String(baos.toByteArray(), StandardCharsets.US_ASCII);
        }
    }

    public static void ensureChannels(Context ctx) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        if (nm.getNotificationChannel(CH_SERVICE) == null) {
            NotificationChannel bgCh = new NotificationChannel(
                CH_SERVICE,
                "Background Connection",
                NotificationManager.IMPORTANCE_LOW
            );
            bgCh.setDescription("Keeps encrypted notifications active in the background");
            bgCh.setSound(null, null);
            bgCh.enableVibration(false);
            bgCh.setShowBadge(false);
            nm.createNotificationChannel(bgCh);
        }
        if (nm.getNotificationChannel(CH_MESSAGES) == null) {
            NotificationChannel msgCh = new NotificationChannel(
                CH_MESSAGES,
                "Messages",
                NotificationManager.IMPORTANCE_HIGH
            );
            msgCh.setDescription("Encrypted incoming Hussh messages");
            msgCh.enableVibration(true);
            nm.createNotificationChannel(msgCh);
        }
        if (nm.getNotificationChannel(CH_CALLS) == null) {
            NotificationChannel callCh = new NotificationChannel(
                CH_CALLS,
                "Incoming Calls",
                NotificationManager.IMPORTANCE_HIGH
            );
            callCh.setDescription("Encrypted incoming Hussh voice and video calls");
            callCh.enableVibration(true);
            callCh.setVibrationPattern(new long[] { 0, 450, 300, 450 });
            Uri ringUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
            AudioAttributes aa = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build();
            callCh.setSound(ringUri, aa);
            nm.createNotificationChannel(callCh);
        }
    }

    public static void showNotification(
        Context ctx,
        String idStr,
        String title,
        String body,
        String contactId,
        boolean isCall
    ) {
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        ensureChannels(ctx);

        Intent intent = new Intent(ctx, MainActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        if (contactId != null && !contactId.isEmpty()) {
            intent.putExtra("contactId", contactId);
        }
        int reqCode = (idStr + "_" + (contactId != null ? contactId : "")).hashCode();
        PendingIntent pi = PendingIntent.getActivity(
            ctx,
            reqCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        String channelId = isCall ? CH_CALLS : CH_MESSAGES;
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, channelId)
            .setSmallIcon(ctx.getApplicationInfo().icon)
            .setContentTitle(title)
            .setContentText(body)
            .setAutoCancel(true)
            .setContentIntent(pi)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            .setPriority(isCall ? NotificationCompat.PRIORITY_MAX : NotificationCompat.PRIORITY_HIGH);

        if (isCall) {
            b.setCategory(NotificationCompat.CATEGORY_CALL);
            b.setFullScreenIntent(pi, true);
        } else {
            b.setCategory(NotificationCompat.CATEGORY_MESSAGE);
        }
        nm.notify(idStr.hashCode(), b.build());
    }

    private static SecretKey getOrCreateKeystoreKey() throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if (!ks.containsAlias(KEY_ALIAS)) {
            KeyGenerator kg = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
            KeyGenParameterSpec spec = new KeyGenParameterSpec.Builder(
                KEY_ALIAS,
                KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT
            )
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build();
            kg.init(spec);
            kg.generateKey();
        }
        return (SecretKey) ks.getKey(KEY_ALIAS, null);
    }

    public static void saveEncryptedConfig(Context ctx, String jsonStr) {
        try {
            SecretKey key = getOrCreateKeystoreKey();
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, key);
            byte[] iv = cipher.getIV();
            byte[] ct = cipher.doFinal(jsonStr.getBytes(StandardCharsets.UTF_8));
            JSONObject wrapper = new JSONObject();
            wrapper.put("iv", Base64.encodeToString(iv, Base64.NO_WRAP));
            wrapper.put("ct", Base64.encodeToString(ct, Base64.NO_WRAP));
            SharedPreferences sp = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            sp.edit().putString(PREF_CIPHER_KEY, wrapper.toString()).apply();
        } catch (Exception ignored) {
            // Best-effort storage
        }
    }

    public static void clearEncryptedConfig(Context ctx) {
        SharedPreferences sp = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        sp.edit().remove(PREF_CIPHER_KEY).apply();
    }

    public static String loadDecryptedConfig(Context ctx) {
        try {
            SharedPreferences sp = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String raw = sp.getString(PREF_CIPHER_KEY, null);
            if (raw == null || raw.isEmpty()) return null;
            JSONObject wrapper = new JSONObject(raw);
            byte[] iv = Base64.decode(wrapper.getString("iv"), Base64.NO_WRAP);
            byte[] ct = Base64.decode(wrapper.getString("ct"), Base64.NO_WRAP);
            SecretKey key = getOrCreateKeystoreKey();
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, iv));
            return new String(cipher.doFinal(ct), StandardCharsets.UTF_8);
        } catch (Exception ex) {
            return null;
        }
    }
}
