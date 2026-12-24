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
      context.getSharedPreferences("jarvis_wake_settings", android.content.Context.MODE_PRIVATE).edit().putBoolean("enabled", true).apply();
      Intent intent = new Intent(context, JarvisWakeService.class);
      intent.setAction(JarvisWakeService.ACTION_START);
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) ContextCompat.startForegroundService(context, intent);
      else context.startService(intent);
      promise.resolve(true);
    } catch (Exception error) { promise.reject("JARVIS_START_FAILED", error); }
  }

  @ReactMethod public void stop(Promise promise) {
    try {
      context.getSharedPreferences("jarvis_wake_settings", android.content.Context.MODE_PRIVATE).edit().putBoolean("enabled", false).apply();
      context.stopService(new Intent(context, JarvisWakeService.class));
      promise.resolve(true);
    } catch (Exception error) { promise.reject("JARVIS_STOP_FAILED", error); }
  }

  @ReactMethod public void pauseForVoice(Promise promise) {
    try { context.stopService(new Intent(context, JarvisWakeService.class)); promise.resolve(true); }
    catch (Exception error) { promise.reject("JARVIS_PAUSE_FAILED", error); }
  }

  @ReactMethod public void resumeIfEnabled(Promise promise) {
    try {
      boolean enabled = context.getSharedPreferences("jarvis_wake_settings", android.content.Context.MODE_PRIVATE).getBoolean("enabled", false);
      if (!enabled) { promise.resolve(false); return; }
      if (androidx.core.content.ContextCompat.checkSelfPermission(context, android.Manifest.permission.RECORD_AUDIO) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
        promise.resolve(false);
        return;
      }
      if (Build.VERSION.SDK_INT >= 33 && androidx.core.content.ContextCompat.checkSelfPermission(context, "android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED) {
        promise.resolve(false);
        return;
      }
      android.app.ActivityManager manager = (android.app.ActivityManager) context.getSystemService(android.content.Context.ACTIVITY_SERVICE);
      if (manager != null) {
        for (android.app.ActivityManager.RunningServiceInfo info : manager.getRunningServices(Integer.MAX_VALUE)) {
          if (JarvisWakeService.class.getName().equals(info.service.getClassName())) { promise.resolve(true); return; }
        }
      }
      Intent intent = new Intent(context, JarvisWakeService.class);
      intent.setAction(JarvisWakeService.ACTION_START);
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) ContextCompat.startForegroundService(context, intent);
      else context.startService(intent);
      promise.resolve(true);
    } catch (Exception error) { promise.reject("JARVIS_RESUME_FAILED", error); }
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

  @ReactMethod public void launchApp(String appName, Promise promise) {
    try {
      String requested = appName == null ? "" : appName.trim().toLowerCase(java.util.Locale.ROOT);
      java.util.Map<String, String> aliases = new java.util.HashMap<>();
      aliases.put("whatsapp", "com.whatsapp");
      aliases.put("youtube", "com.google.android.youtube");
      aliases.put("chrome", "com.android.chrome");
      aliases.put("telegram", "org.telegram.messenger");
      aliases.put("instagram", "com.instagram.android");
      aliases.put("facebook", "com.facebook.katana");
      aliases.put("gmail", "com.google.android.gm");
      aliases.put("maps", "com.google.android.apps.maps");
      aliases.put("settings", "com.android.settings");
      aliases.put("messages", "com.google.android.apps.messaging");
      aliases.put("phone", "com.google.android.dialer");
      aliases.put("spotify", "com.spotify.music");
      String packageName = aliases.containsKey(requested) ? aliases.get(requested) : requested;
      if (!packageName.matches("[a-zA-Z0-9_]+(\\.[a-zA-Z0-9_]+)+")) {
        promise.reject("APP_NAME_INVALID", "Use a supported app name or a valid Android package ID.");
        return;
      }
      Intent launch = context.getPackageManager().getLaunchIntentForPackage(packageName);
      if (launch == null) {
        promise.reject("APP_NOT_FOUND", "The app is not installed or Android does not expose a launcher activity: " + packageName);
        return;
      }
      launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      context.startActivity(launch);
      promise.resolve(packageName);
    } catch (Exception error) { promise.reject("APP_LAUNCH_FAILED", error); }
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
