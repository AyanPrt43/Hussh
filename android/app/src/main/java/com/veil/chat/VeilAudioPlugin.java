package com.veil.chat;

import android.Manifest;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.media.AudioDeviceInfo;
import android.media.AudioFocusRequest;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.os.Build;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.view.HapticFeedbackConstants;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.lang.ref.WeakReference;
import java.util.List;

@CapacitorPlugin(
    name = "VeilAudio",
    permissions = {
        @Permission(strings = { Manifest.permission.POST_NOTIFICATIONS }, alias = "notifications")
    }
)
public class VeilAudioPlugin extends Plugin {
    private static WeakReference<VeilAudioPlugin> activeInstance = new WeakReference<>(null);
    private static volatile String pendingContactId = null;
    private PowerManager.WakeLock proximityWakeLock = null;
    private AudioFocusRequest activeAudioFocusRequest = null;

    @Override
    public void load() {
        super.load();
        activeInstance = new WeakReference<>(this);
    }

    @Override
    protected void handleOnDestroy() {
        updateProximityLock(false);
        super.handleOnDestroy();
    }

    private synchronized void updateProximityLock(boolean enable) {
        try {
            if (enable) {
                if (proximityWakeLock == null) {
                    PowerManager pm = (PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
                    if (pm != null && pm.isWakeLockLevelSupported(PowerManager.PROXIMITY_SCREEN_OFF_WAKE_LOCK)) {
                        proximityWakeLock = pm.newWakeLock(PowerManager.PROXIMITY_SCREEN_OFF_WAKE_LOCK, "Hussh:CallProximity");
                        proximityWakeLock.setReferenceCounted(false);
                    }
                }
                if (proximityWakeLock != null && !proximityWakeLock.isHeld()) {
                    proximityWakeLock.acquire(4 * 60 * 60 * 1000L);
                }
            } else if (proximityWakeLock != null && proximityWakeLock.isHeld()) {
                proximityWakeLock.release(PowerManager.RELEASE_FLAG_WAIT_FOR_NO_PROXIMITY);
            }
        } catch (Exception ignored) {
            // Proximity wake lock may be unsupported on some devices
        }
    }

    public static void handleNotificationTap(String contactId) {
        if (contactId == null || contactId.isEmpty()) return;
        pendingContactId = contactId;
        VeilAudioPlugin inst = activeInstance.get();
        if (inst != null) {
            JSObject data = new JSObject();
            data.put("contactId", contactId);
            inst.notifyListeners("notifClick", data, true);
        }
    }

    @PluginMethod
    public void consumePendingNotificationContact(PluginCall call) {
        String cid = pendingContactId;
        pendingContactId = null;
        JSObject res = new JSObject();
        res.put("contactId", cid);
        call.resolve(res);
    }

    private void requestVoiceFocus(AudioManager am) {
        if (am == null) return;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                if (activeAudioFocusRequest == null) {
                    AudioAttributes attrs = new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                        .build();
                    activeAudioFocusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                        .setAudioAttributes(attrs)
                        .setWillPauseWhenDucked(false)
                        .build();
                }
                am.requestAudioFocus(activeAudioFocusRequest);
            } else {
                am.requestAudioFocus(null, AudioManager.STREAM_VOICE_CALL, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT);
            }
        } catch (Exception ignored) {}
    }

    private AudioDeviceInfo findOutputDevice(AudioManager am, String kind) {
        AudioDeviceInfo[] devs = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
            ? am.getAvailableCommunicationDevices().toArray(new AudioDeviceInfo[0])
            : am.getDevices(AudioManager.GET_DEVICES_OUTPUTS);
        for (AudioDeviceInfo d : devs) {
            int t = d.getType();
            if ("bluetooth".equals(kind)) {
                if (t == AudioDeviceInfo.TYPE_BLE_HEADSET || t == AudioDeviceInfo.TYPE_BLUETOOTH_SCO || t == AudioDeviceInfo.TYPE_HEARING_AID || t == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP) {
                    return d;
                }
            } else if ("wired".equals(kind)) {
                if (t == AudioDeviceInfo.TYPE_WIRED_HEADSET || t == AudioDeviceInfo.TYPE_WIRED_HEADPHONES || t == AudioDeviceInfo.TYPE_USB_HEADSET) {
                    return d;
                }
            } else if ("speaker".equals(kind)) {
                if (t == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER) return d;
            } else if ("earpiece".equals(kind)) {
                if (t == AudioDeviceInfo.TYPE_BUILTIN_EARPIECE) return d;
            }
        }
        return null;
    }

    @PluginMethod
    public void listAudioRoutes(PluginCall call) {
        AudioManager am = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        JSArray routes = new JSArray();
        JSObject ep = new JSObject();
        ep.put("id", "earpiece");
        ep.put("label", "Phone Earpiece");
        ep.put("kind", "earpiece");
        routes.put(ep);

        JSObject spk = new JSObject();
        spk.put("id", "speaker");
        spk.put("label", "Speaker");
        spk.put("kind", "speaker");
        routes.put(spk);

        String btName = "";
        boolean hasBt = false;
        String current = am != null && am.isSpeakerphoneOn() ? "speaker" : "earpiece";
        if (am != null) {
            AudioDeviceInfo wired = findOutputDevice(am, "wired");
            if (wired != null) {
                JSObject wObj = new JSObject();
                wObj.put("id", "wired");
                CharSequence pName = wired.getProductName();
                wObj.put("label", pName != null && pName.length() > 0 ? pName.toString() : "Wired Headset");
                wObj.put("kind", "wired");
                routes.put(wObj);
            }
            AudioDeviceInfo bt = findOutputDevice(am, "bluetooth");
            if (bt != null) {
                hasBt = true;
                CharSequence pName = bt.getProductName();
                btName = pName != null && pName.length() > 0 ? pName.toString() : "Bluetooth Headset";
                JSObject bObj = new JSObject();
                bObj.put("id", "bluetooth");
                bObj.put("label", btName);
                bObj.put("kind", "bluetooth");
                routes.put(bObj);
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                AudioDeviceInfo curDev = am.getCommunicationDevice();
                if (curDev != null) {
                    int t = curDev.getType();
                    if (t == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER) current = "speaker";
                    else if (t == AudioDeviceInfo.TYPE_BLE_HEADSET || t == AudioDeviceInfo.TYPE_BLUETOOTH_SCO || t == AudioDeviceInfo.TYPE_HEARING_AID) current = "bluetooth";
                    else if (t == AudioDeviceInfo.TYPE_WIRED_HEADSET || t == AudioDeviceInfo.TYPE_WIRED_HEADPHONES || t == AudioDeviceInfo.TYPE_USB_HEADSET) current = "wired";
                    else current = "earpiece";
                }
            } else if (am.isBluetoothScoOn()) {
                current = "bluetooth";
            }
        }
        JSObject res = new JSObject();
        res.put("supported", true);
        res.put("currentRoute", current);
        res.put("hasBluetooth", hasBt);
        res.put("bluetoothName", btName);
        res.put("routes", routes);
        call.resolve(res);
    }

    private void applyAndroidAudioRoute(String route, PluginCall call) {
        AudioManager am = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        if (am == null) {
            call.reject("AudioManager unavailable.");
            return;
        }
        String r = route == null ? "earpiece" : route.toLowerCase();
        try {
            if (am.getMode() != AudioManager.MODE_IN_COMMUNICATION) {
                am.setMode(AudioManager.MODE_IN_COMMUNICATION);
            }
            if (am.isMicrophoneMute()) {
                am.setMicrophoneMute(false);
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                AudioDeviceInfo target = findOutputDevice(am, r);
                boolean switched = target != null && am.setCommunicationDevice(target);
                if (!switched) {
                    am.clearCommunicationDevice();
                    am.setSpeakerphoneOn("speaker".equals(r));
                }
            } else {
                if ("bluetooth".equals(r)) {
                    am.setSpeakerphoneOn(false);
                    try {
                        am.startBluetoothSco();
                        am.setBluetoothScoOn(true);
                    } catch (Exception ignored) {}
                } else {
                    try {
                        if (am.isBluetoothScoOn()) {
                            am.setBluetoothScoOn(false);
                            am.stopBluetoothSco();
                        }
                    } catch (Exception ignored) {}
                    am.setSpeakerphoneOn("speaker".equals(r));
                }
            }

            updateProximityLock("earpiece".equals(r));

            AudioDeviceInfo bt = findOutputDevice(am, "bluetooth");
            String btName = bt != null && bt.getProductName() != null ? bt.getProductName().toString() : "";
            JSObject res = new JSObject();
            res.put("supported", true);
            res.put("route", r);
            res.put("speakerOn", "speaker".equals(r));
            res.put("hasBluetooth", bt != null);
            res.put("bluetoothName", btName);
            call.resolve(res);
        } catch (Exception ex) {
            call.reject("Failed to switch audio route: " + ex.getMessage());
        }
    }

    @PluginMethod
    public void setAudioRoute(PluginCall call) {
        applyAndroidAudioRoute(call.getString("route", "earpiece"), call);
    }

    @PluginMethod
    public void setProximityEnabled(PluginCall call) {
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        updateProximityLock(enabled);
        call.resolve(new JSObject().put("enabled", enabled));
    }

    @PluginMethod
    public void setSpeakerphoneOn(PluginCall call) {
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        applyAndroidAudioRoute(enabled ? "speaker" : "earpiece", call);
    }

    @PluginMethod
    public void resetAudioRoute(PluginCall call) {
        updateProximityLock(false);
        AudioManager am = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        if (am != null) {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && activeAudioFocusRequest != null) {
                    am.abandonAudioFocusRequest(activeAudioFocusRequest);
                    activeAudioFocusRequest = null;
                }
                try {
                    if (am.isBluetoothScoOn()) {
                        am.setBluetoothScoOn(false);
                        am.stopBluetoothSco();
                    }
                } catch (Exception ignored) {}
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    am.clearCommunicationDevice();
                }
                am.setSpeakerphoneOn(false);
                am.setMode(AudioManager.MODE_NORMAL);
            } catch (Exception ignored) {
                // Ignore cleanup failure
            }
        }
        JSObject res = new JSObject();
        res.put("reset", true);
        call.resolve(res);
    }

    @PluginMethod
    public void hapticFeedback(PluginCall call) {
        String style = call.getString("style", "medium");
        try {
            Vibrator vib = null;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                VibratorManager vm = (VibratorManager) getContext().getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                if (vm != null) vib = vm.getDefaultVibrator();
            } else {
                vib = (Vibrator) getContext().getSystemService(Context.VIBRATOR_SERVICE);
            }
            if (vib != null && vib.hasVibrator()) {
                if ("error".equals(style)) {
                    long[] timings = new long[] { 0, 45, 50, 75 };
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        vib.vibrate(VibrationEffect.createWaveform(timings, -1));
                    } else {
                        vib.vibrate(timings, -1);
                    }
                } else {
                    long ms = "heavy".equals(style) ? 35L : ("light".equals(style) ? 16L : 24L);
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        vib.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE));
                    } else {
                        vib.vibrate(ms);
                    }
                }
            } else if (getBridge() != null && getBridge().getWebView() != null) {
                getActivity().runOnUiThread(() ->
                    getBridge().getWebView().performHapticFeedback(HapticFeedbackConstants.LONG_PRESS)
                );
            }
        } catch (Exception ignored) {
            // Best-effort haptics
        }
        JSObject res = new JSObject();
        res.put("ok", true);
        call.resolve(res);
    }

    @PluginMethod
    public void getNotificationPermissionStatus(PluginCall call) {
        JSObject res = new JSObject();
        if (Build.VERSION.SDK_INT >= 33) {
            PermissionState st = getPermissionState("notifications");
            String statusStr = st == PermissionState.GRANTED ? "granted" : (st == PermissionState.DENIED ? "denied" : "default");
            res.put("status", statusStr);
        } else {
            res.put("status", "granted");
        }
        call.resolve(res);
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) {
            requestPermissionForAlias("notifications", call, "notifPermCallback");
            return;
        }
        VeilRelayService.ensureChannels(getContext());
        JSObject res = new JSObject();
        res.put("granted", true);
        call.resolve(res);
    }

    @PermissionCallback
    private void notifPermCallback(PluginCall call) {
        boolean granted = getPermissionState("notifications") == PermissionState.GRANTED;
        if (granted) {
            VeilRelayService.ensureChannels(getContext());
        }
        JSObject res = new JSObject();
        res.put("granted", granted);
        call.resolve(res);
    }

    @PluginMethod
    public void showNotification(PluginCall call) {
        String idStr = call.getString("id", "hussh_msg");
        String title = call.getString("title", "Hussh");
        String body = call.getString("body", "New encrypted message");
        String contactId = call.getString("contactId", "");
        boolean isCall = Boolean.TRUE.equals(call.getBoolean("isCall", false));
        VeilRelayService.showNotification(getContext(), idStr, title, body, contactId, isCall);
        call.resolve(new JSObject().put("shown", true));
    }

    @PluginMethod
    public void cancelNotification(PluginCall call) {
        String idStr = call.getString("id", "");
        NotificationManager nm = (NotificationManager) getContext().getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null && idStr != null && !idStr.isEmpty()) {
            nm.cancel(idStr.hashCode());
        }
        call.resolve(new JSObject().put("ok", true));
    }

    @PluginMethod
    public void syncBackgroundWatchers(PluginCall call) {
        JSObject data = call.getData();
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", true));
        int count = 0;
        if (data != null && data.has("watchers")) {
            try {
                count = data.getJSONArray("watchers").length();
            } catch (Exception ignored) {}
        }
        Context ctx = getContext();
        if (!enabled || count == 0) {
            VeilRelayService.clearEncryptedConfig(ctx);
            ctx.stopService(new Intent(ctx, VeilRelayService.class));
            call.resolve(new JSObject().put("saved", 0));
            return;
        }
        VeilRelayService.saveEncryptedConfig(ctx, data.toString());
        try {
            Intent svc = new Intent(ctx, VeilRelayService.class);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ctx.startForegroundService(svc);
            } else {
                ctx.startService(svc);
            }
        } catch (Exception ignored) {
            // Foreground service may require app in foreground
        }
        call.resolve(new JSObject().put("saved", count));
    }

    @PluginMethod
    public void clearBackgroundWatchers(PluginCall call) {
        Context ctx = getContext();
        VeilRelayService.clearEncryptedConfig(ctx);
        ctx.stopService(new Intent(ctx, VeilRelayService.class));
        call.resolve(new JSObject().put("ok", true));
    }
}
