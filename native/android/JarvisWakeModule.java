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
      android.app.ActivityManager manager = (android.app.ActivityManager) context.getSystemService(android.content.Context.ACTIVITY_SERVICE);
      boolean running = false;
      if (manager != null) {
        for (android.app.ActivityManager.RunningServiceInfo info : manager.getRunningServices(Integer.MAX_VALUE)) {
          if (JarvisWakeService.class.getName().equals(info.service.getClassName())) { running = true; break; }
        }
      }
      promise.resolve(running);
    } catch (Exception error) { promise.reject("JARVIS_STATUS_FAILED", error); }
  }

  @ReactMethod public void openAccessibilitySettings(Promise promise) {
    try {
      Intent intent = new Intent(android.provider.Settings.ACTION_ACCESSIBILITY_SETTINGS);
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      context.startActivity(intent);
      promise.resolve(true);
    } catch (Exception error) { promise.reject("ACCESSIBILITY_SETTINGS_FAILED", error); }
  }

  @ReactMethod public void isAccessibilityEnabled(Promise promise) {
    promise.resolve(CompanyAccessibilityService.isConnected());
  }

  @ReactMethod public void inspectAccessibilityUi(Promise promise) {
    com.facebook.react.bridge.UiThreadUtil.runOnUiThread(() -> {
      try { promise.resolve(CompanyAccessibilityService.describeCurrentUi()); }
      catch (Exception error) { promise.reject("ACCESSIBILITY_INSPECT_FAILED", error); }
    });
  }

  @ReactMethod public void tapAccessibilityText(String target, Promise promise) {
    com.facebook.react.bridge.UiThreadUtil.runOnUiThread(() -> {
      try { promise.resolve(CompanyAccessibilityService.clickText(target)); }
      catch (Exception error) { promise.reject("ACCESSIBILITY_TAP_FAILED", error); }
    });
  }

  @ReactMethod public void typeAccessibilityText(String value, Promise promise) {
    com.facebook.react.bridge.UiThreadUtil.runOnUiThread(() -> {
      try { promise.resolve(CompanyAccessibilityService.typeIntoFocusedField(value)); }
      catch (Exception error) { promise.reject("ACCESSIBILITY_TYPE_FAILED", error); }
    });
  }

  @ReactMethod public void pressAccessibilityAction(String action, Promise promise) {
    com.facebook.react.bridge.UiThreadUtil.runOnUiThread(() -> {
      try { promise.resolve(CompanyAccessibilityService.press(action)); }
      catch (Exception error) { promise.reject("ACCESSIBILITY_ACTION_FAILED", error); }
    });
  }
}
