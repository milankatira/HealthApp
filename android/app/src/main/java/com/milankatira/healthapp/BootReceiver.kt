package com.milankatira.healthapp

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log

class BootReceiver : BroadcastReceiver() {
    companion object {
        const val TAG = "BootReceiver"
    }

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED) {
            Log.d(TAG, "Device booted, starting step counter service")

            // Start the foreground service
            val serviceIntent = Intent(context, StepCounterForegroundService::class.java).apply {
                action = StepCounterForegroundService.ACTION_START
            }
            context.startForegroundService(serviceIntent)
        }
    }
}
