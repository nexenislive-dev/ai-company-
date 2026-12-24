package com.nexenislive.aicompanyultimate;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public final class JarvisWakeStopReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context context, Intent intent) {
    context.stopService(new Intent(context, JarvisWakeService.class));
  }
}
