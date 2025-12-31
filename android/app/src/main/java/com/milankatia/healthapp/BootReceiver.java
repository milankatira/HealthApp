package com.milankatia.healthapp;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.util.Log;

public class BootReceiver extends BroadcastReceiver {
    private static final String TAG = "BootReceiver";
    private static final String PREFS_NAME = "StepCounterPrefs";
    private static final String PREF_TRACKING_ENABLED = "trackingEnabled";
    private static final String PREF_LAST_BOOT_TIME = "lastBootTime";

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();
        Log.d(TAG, "Boot received: " + action);

        if (Intent.ACTION_BOOT_COMPLETED.equals(action) ||
            "android.intent.action.QUICKBOOT_POWERON".equals(action) ||
            Intent.ACTION_MY_PACKAGE_REPLACED.equals(action) ||
            Intent.ACTION_PACKAGE_REPLACED.equals(action)) {

            long lastBootTime = getLastBootTime(context);
            long currentTime = System.currentTimeMillis();

            if (currentTime - lastBootTime > 30000) {
                setLastBootTime(context, currentTime);

                SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
                boolean trackingEnabled = prefs.getBoolean(PREF_TRACKING_ENABLED, true);

                Log.d(TAG, "Tracking enabled: " + trackingEnabled);

                if (trackingEnabled) {
                    Log.d(TAG, "Starting step counter service after boot");
                    startStepCounterService(context);
                }
            }
        }
    }

    private void startStepCounterService(Context context) {
        try {
            Intent serviceIntent = new Intent(context, StepCounterService.class);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(serviceIntent);
            } else {
                context.startService(serviceIntent);
            }

            Log.d(TAG, "Service start command sent");
        } catch (Exception e) {
            Log.e(TAG, "Error starting service: " + e.getMessage());
        }
    }

    private long getLastBootTime(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        return prefs.getLong(PREF_LAST_BOOT_TIME, 0);
    }

    private void setLastBootTime(Context context, long time) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putLong(PREF_LAST_BOOT_TIME, time).apply();
    }
}