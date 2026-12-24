package com.nexenislive.aicompanyultimate;

import android.content.Intent;
import android.os.Build;
import androidx.core.content.ContextCompat;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;

public final class JarvisWakeModule extends ReactContextBaseJavaModule {
  private final ReactApplicationContext context;
  public JarvisWakeModule(ReactApplicationContext context) { super(context); this.context = context; }
  @Override public String getName() { return "JarvisWake"; }

  @ReactMethod public void start(Promise promise) {
    try {
      Intent intent = new Intent(context, JarvisWakeService.class);
      intent.setAction(JarvisWakeService.ACTION_START);
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) ContextCompat.startForegroundService(context, intent);
      else context.startService(intent);
      promise.resolve(true);
    } catch (Exception error) { promise.reject("JARVIS_START_FAILED", error); }
  }

  @ReactMethod public void stop(Promise promise) {
    try {
      context.stopService(new Intent(context, JarvisWakeService.class));
      promise.resolve(true);
    } catch (Exception error) { promise.reject("JARVIS_STOP_FAILED", error); }
  }

  @ReactMethod public void isRunning(Promise promise) {
    try {
      android.app.ActivityManager manager = (android.app.ActivityManager) context.getSystemService(ReactApplicationContext.ACTIVITY_SERVICE);
      boolean running = false;
      if (manager != null) {
        for (android.app.ActivityManager.RunningServiceInfo info : manager.getRunningServices(Integer.MAX_VALUE)) {
          if (JarvisWakeService.class.getName().equals(info.service.getClassName())) { running = true; break; }
        }
      }
      promise.resolve(running);
    } catch (Exception error) { promise.reject("JARVIS_STATUS_FAILED", error); }
  }
}
