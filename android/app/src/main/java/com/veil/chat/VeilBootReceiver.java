package com.veil.chat;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

public class VeilBootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (context == null) return;
        String cfg = VeilRelayService.loadDecryptedConfig(context);
        if (cfg == null || cfg.isEmpty()) return;
        try {
            Intent svc = new Intent(context, VeilRelayService.class);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(svc);
            } else {
                context.startService(svc);
            }
        } catch (Exception ignored) {
            // Respect OS background start restrictions if restricted on this ROM
        }
    }
}
