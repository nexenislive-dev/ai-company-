package com.nexenislive.aicompanyultimate;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public final class JarvisWakeStopReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context context, Intent intent) {
    context.getSharedPreferences("jarvis_wake_settings", Context.MODE_PRIVATE).edit().putBoolean("enabled", false).apply();
    context.stopService(new Intent(context, JarvisWakeService.class));
  }
}
