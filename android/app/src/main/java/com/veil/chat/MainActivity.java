package com.veil.chat;

import android.content.Intent;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    public static volatile boolean isAppInForeground = false;

    private void handleNotifIntent(Intent intent) {
        if (intent == null) return;
        String cid = intent.getStringExtra("contactId");
        if (cid != null && !cid.isEmpty()) {
            VeilAudioPlugin.handleNotificationTap(cid);
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(VeilAudioPlugin.class);
        registerPlugin(VeilBiometricPlugin.class);
        registerPlugin(VeilOtaPlugin.class);
        registerPlugin(VeilGalleryPlugin.class);
        registerPlugin(VeilCameraPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        handleNotifIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleNotifIntent(intent);
    }

    @Override
    public void onResume() {
        isAppInForeground = true;
        VeilRelayService.setUiForegroundFlag(this, true);
        super.onResume();
    }

    @Override
    public void onPause() {
        isAppInForeground = false;
        VeilRelayService.setUiForegroundFlag(this, false);
        super.onPause();
    }

    @Override
    public void onDestroy() {
        isAppInForeground = false;
        VeilRelayService.setUiForegroundFlag(this, false);
        super.onDestroy();
    }
}
