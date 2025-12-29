package com.milankatia.healthapp;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.util.Log;

public class BootReceiver extends BroadcastReceiver {
    private static final String TAG = "BootReceiver";
    private static final String PREFS_NAME = "StepCounterPrefs";
    private static final String PREF_TRACKING_ENABLED = "trackingEnabled";

    @Override
    public void onReceive(Context context, Intent intent) {
        Log.d(TAG, "Boot received: " + intent.getAction());
        
        if (Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction()) ||
            Intent.ACTION_MY_PACKAGE_REPLACED.equals(intent.getAction()) ||
            Intent.ACTION_PACKAGE_REPLACED.equals(intent.getAction())) {
            
            // Check if step tracking was enabled before reboot
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            boolean trackingEnabled = prefs.getBoolean(PREF_TRACKING_ENABLED, true);
            
            if (trackingEnabled) {
                Log.d(TAG, "Starting step counter service after boot");
                Intent serviceIntent = new Intent(context, StepCounterService.class);
                if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
                    context.startForegroundService(serviceIntent);
                } else {
                    context.startService(serviceIntent);
                }
            }
        }
    }
}