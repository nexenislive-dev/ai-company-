package com.nexenislive.aicompanyultimate;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.os.Bundle;
import androidx.core.app.NotificationCompat;
import java.util.ArrayList;
import java.util.Locale;

public final class JarvisWakeService extends Service {
  public static final String ACTION_START = "com.nexenislive.aicompanyultimate.JARVIS_START";
  private static final String ACTION_STOP = "com.nexenislive.aicompanyultimate.JARVIS_STOP";
  private static final String CHANNEL_ID = "jarvis_wake_word";
  private static final int NOTIFICATION_ID = 7412;
  private final Handler handler = new Handler(Looper.getMainLooper());
  private SpeechRecognizer recognizer;
  private boolean active = false;
  private boolean launching = false;

  @Override public void onCreate() {
    super.onCreate();
    createChannel();
  }

  @Override public int onStartCommand(Intent intent, int flags, int startId) {
    if (intent != null && ACTION_STOP.equals(intent.getAction())) {
      stopSelf();
      return START_NOT_STICKY;
    }
    active = true;
    Notification notification = notification("Listening for “Hello Jarvis”. Microphone is active.");
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE);
    } else {
      startForeground(NOTIFICATION_ID, notification);
    }
    handler.removeCallbacks(restartListening);
    startListening();
    return START_STICKY;
  }

  private void createChannel() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      NotificationChannel channel = new NotificationChannel(CHANNEL_ID, "Hello Jarvis wake word", NotificationManager.IMPORTANCE_LOW);
      channel.setDescription("Visible notification while the wake-word microphone service is active.");
      NotificationManager manager = getSystemService(NotificationManager.class);
      if (manager != null) manager.createNotificationChannel(channel);
    }
  }

  private Notification notification(String message) {
    Intent stopIntent = new Intent(this, JarvisWakeStopReceiver.class);
    stopIntent.setAction(ACTION_STOP);
    PendingIntent stopPending = PendingIntent.getBroadcast(this, 7413, stopIntent,
      PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
    NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_ID)
      .setSmallIcon(android.R.drawable.ic_btn_speak_now)
      .setContentTitle("AI Company · Hello Jarvis")
      .setContentText(message)
      .setStyle(new NotificationCompat.BigTextStyle().bigText(message + " You can stop listening from this notification."))
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .addAction(android.R.drawable.ic_media_pause, "Stop listening", stopPending);
    return builder.build();
  }

  private void updateNotification(String message) {
    NotificationManager manager = getSystemService(NotificationManager.class);
    if (manager != null) manager.notify(NOTIFICATION_ID, notification(message));
  }

  private final Runnable restartListening = new Runnable() {
    @Override public void run() { startListening(); }
  };

  private void startListening() {
    if (!active || launching) return;
    if (!SpeechRecognizer.isRecognitionAvailable(this)) {
      updateNotification("Speech recognition is unavailable on this device. Wake-word listening is paused.");
      handler.postDelayed(restartListening, 10000);
      return;
    }
    try {
      if (recognizer != null) {
        try { recognizer.cancel(); } catch (Exception ignored) {}
        recognizer.destroy();
      }
      recognizer = SpeechRecognizer.createSpeechRecognizer(this);
      recognizer.setRecognitionListener(new RecognitionListener() {
        @Override public void onReadyForSpeech(Bundle params) {}
        @Override public void onBeginningOfSpeech() {}
        @Override public void onRmsChanged(float rmsdB) {}
        @Override public void onBufferReceived(byte[] buffer) {}
        @Override public void onEndOfSpeech() { scheduleRestart(500); }
        @Override public void onError(int error) { scheduleRestart(error == SpeechRecognizer.ERROR_RECOGNIZER_BUSY ? 1800 : 900); }
        @Override public void onResults(Bundle results) { inspect(results); scheduleRestart(700); }
        @Override public void onPartialResults(Bundle results) { inspect(results); }
        @Override public void onEvent(int eventType, Bundle params) {}
      });
      Intent speech = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
      speech.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
      speech.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "en-IN");
      speech.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
      speech.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 4);
      speech.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);
      recognizer.startListening(speech);
    } catch (Exception error) {
      updateNotification("Wake-word listener could not start: " + error.getClass().getSimpleName());
      scheduleRestart(2500);
    }
  }

  private void inspect(Bundle results) {
    if (!active || launching || results == null) return;
    ArrayList<String> phrases = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
    if (phrases == null) return;
    for (String phrase : phrases) {
      String normalized = phrase == null ? "" : phrase.toLowerCase(Locale.ROOT).replaceAll("[^a-z ]", " ").replaceAll("\\s+", " ").trim();
      if (normalized.contains("hello jarvis") || normalized.contains("hey jarvis")) {
        launchVoice();
        return;
      }
    }
  }

  private void launchVoice() {
    if (launching) return;
    launching = true;
    active = false;
    handler.removeCallbacks(restartListening);
    try {
      if (recognizer != null) { recognizer.cancel(); recognizer.destroy(); recognizer = null; }
    } catch (Exception ignored) {}
    updateNotification("Wake phrase detected. Opening AI Company voice…");
    Intent launch = getPackageManager().getLaunchIntentForPackage(getPackageName());
    if (launch != null) {
      launch.setAction(Intent.ACTION_VIEW);
      launch.setData(Uri.parse("aicompanyultimate://voice"));
      launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
      try { startActivity(launch); } catch (Exception ignored) {}
    }
    stopSelf();
  }

  private void scheduleRestart(long delay) {
    if (!active || launching) return;
    handler.removeCallbacks(restartListening);
    handler.postDelayed(restartListening, delay);
  }

  @Override public void onDestroy() {
    active = false;
    handler.removeCallbacksAndMessages(null);
    if (recognizer != null) {
      try { recognizer.cancel(); } catch (Exception ignored) {}
      recognizer.destroy();
      recognizer = null;
    }
    stopForeground(true);
    super.onDestroy();
  }

  @Override public IBinder onBind(Intent intent) { return null; }
}
