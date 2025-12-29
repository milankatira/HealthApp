package com.milankatia.healthapp;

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
import android.os.IBinder;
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
    private static final int NOTIFICATION_ID = 1001;
    private static final String PREFS_NAME = "StepCounterPrefs";
    
    private SensorManager sensorManager;
    private Sensor stepCounterSensor;
    private Sensor accelerometerSensor;
    private PowerManager.WakeLock wakeLock;
    
    private int currentSteps = 0;
    private int todaySteps = 0;
    private long lastStepTime = 0;
    private String lastResetDate = "";
    
    // Step detection variables
    private float[] accelValues = new float[3];
    private boolean stepDetected = false;
    private long lastAccelTime = 0;
    private static final float STEP_THRESHOLD = 11.0f;
    private static final int STEP_DELAY_NS = 250000000;
    
    @Override
    public void onCreate() {
        super.onCreate();
        Log.d(TAG, "StepCounterService created");
        
        createNotificationChannel();
        initializeSensors();
        loadTodayData();
    }
    
    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        Log.d(TAG, "StepCounterService started");
        
        startForeground(NOTIFICATION_ID, createNotification());
        acquireWakeLock();
        
        return START_STICKY;
    }
    
    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
    
    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "Step Counter Service",
                NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("Tracks your steps in the background");
            NotificationManager manager = getSystemService(NotificationManager.class);
            manager.createNotificationChannel(channel);
        }
    }
    
    private Notification createNotification() {
        Intent notificationIntent = new Intent(this, MainActivity.class);
        PendingIntent pendingIntent = PendingIntent.getActivity(
            this, 0, notificationIntent, 
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        
        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("HealthApp - Step Counter")
            .setContentText("Tracking your steps: " + todaySteps)
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentIntent(pendingIntent)
            .setOngoing(true)
            .build();
    }
    
    private void initializeSensors() {
        sensorManager = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        
        // Try to use hardware step counter first
        stepCounterSensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
        if (stepCounterSensor != null) {
            sensorManager.registerListener(
                this, stepCounterSensor, SensorManager.SENSOR_DELAY_UI
            );
            Log.d(TAG, "Using hardware step counter");
        } else {
            // Fallback to accelerometer-based step detection
            accelerometerSensor = sensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
            if (accelerometerSensor != null) {
                sensorManager.registerListener(
                    this, accelerometerSensor, SensorManager.SENSOR_DELAY_UI
                );
                Log.d(TAG, "Using accelerometer for step detection");
            }
        }
    }
    
    private void acquireWakeLock() {
        PowerManager powerManager = (PowerManager) getSystemService(Context.POWER_SERVICE);
        wakeLock = powerManager.newWakeLock(
            PowerManager.PARTIAL_WAKE_LOCK,
            "HealthApp:StepCounterWakeLock"
        );
        wakeLock.acquire(10 * 60 * 1000L); // 10 minutes
    }
    
    private void loadTodayData() {
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        String today = getTodayDateString();
        
        lastResetDate = prefs.getString("lastResetDate", "");
        todaySteps = prefs.getInt("todaySteps", 0);
        
        if (!lastResetDate.equals(today)) {
            // New day, reset steps
            todaySteps = 0;
            lastResetDate = today;
            prefs.edit()
                .putString("lastResetDate", lastResetDate)
                .putInt("todaySteps", todaySteps)
                .apply();
        }
        
        Log.d(TAG, "Loaded today's data: " + todaySteps + " steps");
    }
    
    private void saveStepData() {
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        prefs.edit()
            .putString("lastResetDate", lastResetDate)
            .putInt("todaySteps", todaySteps)
            .apply();
        
        // Update notification
        updateNotification();
        
        // Send event to React Native
        sendStepCountToReactNative();
    }
    
    private void updateNotification() {
        Notification notification = createNotification();
        NotificationManager manager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        manager.notify(NOTIFICATION_ID, notification);
    }
    
    private void sendStepCountToReactNative() {
        try {
            ReactApplicationContext reactContext = MainApplication.getReactContext();
            if (reactContext != null && reactContext.hasActiveCatalystInstance()) {
                WritableMap params = Arguments.createMap();
                params.putInt("steps", todaySteps);
                params.putDouble("distance", todaySteps * 0.78); // meters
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
        // Simplified calorie calculation: 0.04 kcal per step for 70kg person
        return steps * 0.04;
    }
    
    private String getTodayDateString() {
        Calendar calendar = Calendar.getInstance();
        return String.format("%04d-%02d-%02d", 
            calendar.get(Calendar.YEAR),
            calendar.get(Calendar.MONTH) + 1,
            calendar.get(Calendar.DAY_OF_MONTH));
    }
    
    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event.sensor.getType() == Sensor.TYPE_STEP_COUNTER) {
            // Hardware step counter
            currentSteps = (int) event.values[0];
            updateStepCount();
        } else if (event.sensor.getType() == Sensor.TYPE_ACCELEROMETER) {
            // Accelerometer-based step detection
            detectStep(event);
        }
    }
    
    private void detectStep(SensorEvent event) {
        float x = event.values[0];
        float y = event.values[1];
        float z = event.values[2];
        
        // Calculate magnitude
        float magnitude = (float) Math.sqrt(x * x + y * y + z * z);
        
        // Simple step detection algorithm
        long currentTime = System.nanoTime();
        if (magnitude > STEP_THRESHOLD && currentTime - lastAccelTime > STEP_DELAY_NS) {
            if (!stepDetected) {
                stepDetected = true;
                todaySteps++;
                updateStepCount();
            }
            lastAccelTime = currentTime;
        } else if (magnitude < STEP_THRESHOLD) {
            stepDetected = false;
        }
    }
    
    private void updateStepCount() {
        String today = getTodayDateString();
        
        if (!lastResetDate.equals(today)) {
            // New day detected
            todaySteps = 1; // Start counting from 1 for the new step
            lastResetDate = today;
        } else {
            todaySteps++;
        }
        
        saveStepData();
        Log.d(TAG, "Step count updated: " + todaySteps);
    }
    
    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {
        Log.d(TAG, "Sensor accuracy changed: " + accuracy);
    }
    
    @Override
    public void onDestroy() {
        super.onDestroy();
        Log.d(TAG, "StepCounterService destroyed");
        
        if (sensorManager != null) {
            sensorManager.unregisterListener(this);
        }
        
        if (wakeLock != null && wakeLock.isHeld()) {
            wakeLock.release();
        }
        
        // Restart service if it was destroyed
        Intent restartService = new Intent(getApplicationContext(), this.getClass());
        restartService.setPackage(getPackageName());
        getApplicationContext().startService(restartService);
    }
}