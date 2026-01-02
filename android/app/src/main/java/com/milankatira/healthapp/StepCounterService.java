package com.milankatira.healthapp;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.util.Log;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

import com.facebook.react.modules.core.DeviceEventManagerModule;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.bridge.Arguments;

import java.util.Calendar;

public class StepCounterService extends Service implements SensorEventListener {
    private static final String TAG = "StepCounterService";
    private static final String CHANNEL_ID = "StepCounterChannel";
    private static final String CHANNEL_ID_FOREGROUND = "StepCounterForegroundChannel";
    private static final int NOTIFICATION_ID = 1001;
    private static final int FOREGROUND_NOTIFICATION_ID = 1002;
    private static final String PREFS_NAME = "StepCounterPrefs";
    private static final String PREF_TRACKING_ENABLED = "trackingEnabled";

    private SensorManager sensorManager;
    private Sensor stepCounterSensor;
    private Sensor accelerometerSensor;
    private PowerManager.WakeLock wakeLock;
    private Handler wakeLockHandler;
    private Runnable wakeLockRenewer;

    private int currentSteps = 0;
    private int todaySteps = 0;
    private String lastResetDate = "";

    private boolean stepDetected = false;
    private long lastAccelTime = 0;
    private static final float STEP_THRESHOLD = 11.0f;
    private static final long STEP_DELAY_NS = 250000000L;

    private static long lastNotificationUpdate = 0;
    private static final long NOTIFICATION_UPDATE_INTERVAL = 5000L;

    @Override
    public void onCreate() {
        super.onCreate();
        Log.d(TAG, "StepCounterService created");

        createNotificationChannels();
        initializeSensors();
        loadTodayData();

        wakeLockHandler = new Handler(Looper.getMainLooper());
        wakeLockRenewer = this::acquireWakeLock;

        acquireWakeLock();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        Log.d(TAG, "StepCounterService started");

        setTrackingEnabled(true);

        startForeground(FOREGROUND_NOTIFICATION_ID, createForegroundNotification());

        return START_STICKY;
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void createNotificationChannels() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager manager = getSystemService(NotificationManager.class);

            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "Step Counter Service",
                NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("Tracks your steps in the background");
            channel.setShowBadge(false);
            manager.createNotificationChannel(channel);

            NotificationChannel foregroundChannel = new NotificationChannel(
                CHANNEL_ID_FOREGROUND,
                "Step Counter Active",
                NotificationManager.IMPORTANCE_MIN
            );
            foregroundChannel.setDescription("Shows when step counter is active");
            foregroundChannel.setShowBadge(false);
            manager.createNotificationChannel(foregroundChannel);
        }
    }

    private Notification createForegroundNotification() {
        Intent notificationIntent = new Intent(this, MainActivity.class);
        PendingIntent pendingIntent = PendingIntent.getActivity(
            this, 0, notificationIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_ID_FOREGROUND)
            .setContentTitle("HealthApp - Step Counter")
            .setContentText("Tracking: " + todaySteps + " steps today")
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentIntent(pendingIntent)
            .setOngoing(true)
            .setSilent(true)
            .setPriority(NotificationCompat.PRIORITY_MIN);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            builder.setCategory(NotificationCompat.CATEGORY_SERVICE);
        }

        return builder.build();
    }

    private Notification createStepUpdateNotification(int steps) {
        Intent notificationIntent = new Intent(this, MainActivity.class);
        PendingIntent pendingIntent = PendingIntent.getActivity(
            this, 0, notificationIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("Steps Today")
            .setContentText(steps + " steps")
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentIntent(pendingIntent)
            .setOngoing(false)
            .setAutoCancel(true)
            .build();
    }

    private void initializeSensors() {
        sensorManager = (SensorManager) getSystemService(Context.SENSOR_SERVICE);

        stepCounterSensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
        if (stepCounterSensor != null) {
            sensorManager.registerListener(
                this, stepCounterSensor, SensorManager.SENSOR_DELAY_NORMAL
            );
            Log.d(TAG, "Using hardware step counter");
        } else {
            accelerometerSensor = sensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
            if (accelerometerSensor != null) {
                sensorManager.registerListener(
                    this, accelerometerSensor, SensorManager.SENSOR_DELAY_NORMAL
                );
                Log.d(TAG, "Using accelerometer for step detection");
            } else {
                Log.e(TAG, "No step sensors available");
            }
        }
    }

    private void acquireWakeLock() {
        if (wakeLock == null) {
            PowerManager powerManager = (PowerManager) getSystemService(Context.POWER_SERVICE);
            wakeLock = powerManager.newWakeLock(
                PowerManager.PARTIAL_WAKE_LOCK,
                "HealthApp:StepCounterWakeLock"
            );
        }

        if (!wakeLock.isHeld()) {
            wakeLock.acquire(5 * 60 * 1000L);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                wakeLock.setReferenceCounted(false);
            }
        }

        wakeLockHandler.removeCallbacks(wakeLockRenewer);
        wakeLockHandler.postDelayed(wakeLockRenewer, 4 * 60 * 1000L);
    }

    private void releaseWakeLock() {
        wakeLockHandler.removeCallbacks(wakeLockRenewer);
        if (wakeLock != null && wakeLock.isHeld()) {
            wakeLock.release();
        }
    }

    private void loadTodayData() {
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        String today = getTodayDateString();

        lastResetDate = prefs.getString("lastResetDate", "");
        todaySteps = prefs.getInt("todaySteps", 0);

        if (!lastResetDate.equals(today)) {
            todaySteps = 0;
            lastResetDate = today;
            saveStepData();
        }

        Log.d(TAG, "Loaded today's data: " + todaySteps + " steps");
    }

    private void saveStepData() {
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        prefs.edit()
            .putString("lastResetDate", lastResetDate)
            .putInt("todaySteps", todaySteps)
            .apply();

        long now = System.currentTimeMillis();
        if (now - lastNotificationUpdate > NOTIFICATION_UPDATE_INTERVAL) {
            lastNotificationUpdate = now;
            updateNotification();
        }

        sendStepCountToReactNative();
    }

    private void updateNotification() {
        try {
            Notification notification = createForegroundNotification();
            NotificationManager manager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            manager.notify(FOREGROUND_NOTIFICATION_ID, notification);
        } catch (Exception e) {
            Log.e(TAG, "Error updating notification: " + e.getMessage());
        }
    }

    private void sendStepCountToReactNative() {
        try {
            ReactApplicationContext reactContext = MainApplication.getReactContext();
            if (reactContext != null && reactContext.hasActiveCatalystInstance()) {
                WritableMap params = Arguments.createMap();
                params.putInt("steps", todaySteps);
                params.putDouble("distance", todaySteps * 0.78);
                params.putDouble("calories", calculateCalories(todaySteps));
                params.putString("date", getTodayDateString());
                params.putDouble("timestamp", System.currentTimeMillis());

                reactContext
                    .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
                    .emit("stepCountUpdate", params);
            }
        } catch (Exception e) {
            Log.e(TAG, "Error sending step count to React Native: " + e.getMessage());
        }
    }

    private double calculateCalories(int steps) {
        return steps * 0.04;
    }

    private String getTodayDateString() {
        Calendar calendar = Calendar.getInstance();
        return String.format("%04d-%02d-%02d",
            calendar.get(Calendar.YEAR),
            calendar.get(Calendar.MONTH) + 1,
            calendar.get(Calendar.DAY_OF_MONTH));
    }

    private void setTrackingEnabled(boolean enabled) {
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        prefs.edit().putBoolean(PREF_TRACKING_ENABLED, enabled).apply();
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event.sensor.getType() == Sensor.TYPE_STEP_COUNTER) {
            currentSteps = (int) event.values[0];
            updateStepCount();
        } else if (event.sensor.getType() == Sensor.TYPE_ACCELEROMETER) {
            detectStep(event);
        }
    }

    private void detectStep(SensorEvent event) {
        float x = event.values[0];
        float y = event.values[1];
        float z = event.values[2];

        float magnitude = (float) Math.sqrt(x * x + y * y + z * z);

        long currentTime = System.nanoTime();
        if (magnitude > STEP_THRESHOLD && currentTime - lastAccelTime > STEP_DELAY_NS) {
            if (!stepDetected) {
                stepDetected = true;
                todaySteps++;
                updateStepCount();
            }
            lastAccelTime = currentTime;
        } else if (magnitude < STEP_THRESHOLD - 1.0f) {
            stepDetected = false;
        }
    }

    private void updateStepCount() {
        String today = getTodayDateString();

        if (!lastResetDate.equals(today)) {
            todaySteps = 1;
            lastResetDate = today;
        }

        saveStepCount();
        Log.d(TAG, "Step count updated: " + todaySteps);
    }

    private void saveStepCount() {
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        prefs.edit()
            .putString("lastResetDate", lastResetDate)
            .putInt("todaySteps", todaySteps)
            .apply();

        long now = System.currentTimeMillis();
        if (now - lastNotificationUpdate > NOTIFICATION_UPDATE_INTERVAL) {
            lastNotificationUpdate = now;
            updateNotification();
        }

        sendStepCountToReactNative();
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {
        Log.d(TAG, "Sensor accuracy changed: " + accuracy);
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        Log.d(TAG, "StepCounterService destroyed");

        releaseWakeLock();

        if (sensorManager != null) {
            sensorManager.unregisterListener(this);
        }

        boolean wasTrackingEnabled = getSharedPreferences(PREFS_NAME, MODE_PRIVATE)
            .getBoolean(PREF_TRACKING_ENABLED, true);

        if (wasTrackingEnabled) {
            Log.d(TAG, "Service destroyed, restarting...");
            restartService();
        }
    }

    private void restartService() {
        try {
            Intent serviceIntent = new Intent(getApplicationContext(), StepCounterService.class);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                startForegroundService(serviceIntent);
            } else {
                startService(serviceIntent);
            }
        } catch (Exception e) {
            Log.e(TAG, "Error restarting service: " + e.getMessage());
        }
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        super.onTaskRemoved(rootIntent);
        Log.d(TAG, "Task removed, restarting service");

        Intent serviceIntent = new Intent(getApplicationContext(), StepCounterService.class);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            startForegroundService(serviceIntent);
        } else {
            startService(serviceIntent);
        }
    }
}
