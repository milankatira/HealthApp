package com.milankatira.healthapp

import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.Promise
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.facebook.react.bridge.Arguments
import android.content.Context
import android.content.Intent
import android.hardware.Sensor
import android.hardware.SensorManager
import android.util.Log
import java.util.Locale

class StepCounterModule(reactApplicationContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactApplicationContext) {
    companion object {
        const val TAG = "StepCounterModule"
        private const val PREFS_NAME = "StepCounterPrefs"
    }

    private var sensorManager: SensorManager? = null
    private var stepCounterSensor: Sensor? = null
    private var todaySteps = 0
    private var lastResetDate = ""
    private var bootStepsOnStart = -1

    init {
        sensorManager = reactApplicationContext.getSystemService(Context.SENSOR_SERVICE) as SensorManager
        stepCounterSensor = sensorManager?.getDefaultSensor(Sensor.TYPE_STEP_COUNTER)
        loadTodayData()
        Log.d(TAG, "StepCounterModule initialized. Sensor available: ${stepCounterSensor != null}")
    }

    private fun loadTodayData() {
        val prefs = reactApplicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        lastResetDate = prefs.getString("lastResetDate", "") ?: ""
        todaySteps = prefs.getInt("todaySteps", 0)
        bootStepsOnStart = prefs.getInt("bootSteps", -1)

        val today = getTodayDateString()
        if (lastResetDate != today) {
            todaySteps = 0
            bootStepsOnStart = -1
            lastResetDate = today
            saveTodayData()
            Log.d(TAG, "New day detected, steps reset to 0")
        }
    }

    private fun saveTodayData() {
        val prefs = reactApplicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit()
            .putString("lastResetDate", lastResetDate)
            .putInt("todaySteps", todaySteps)
            .putInt("bootSteps", bootStepsOnStart)
            .apply()
    }

    @ReactMethod
    fun startStepCounting() {
        Log.d(TAG, "startStepCounting called")
        Log.d(TAG, "Step sensor available: ${stepCounterSensor != null}")

        if (stepCounterSensor == null) {
            Log.w(TAG, "No STEP_COUNTER sensor available!")
            sendSensorStatus("warning", "No step sensor available", "unavailable")
            return
        }

        val intent = Intent(reactApplicationContext, StepCounterForegroundService::class.java).apply {
            action = StepCounterForegroundService.ACTION_START
        }
        Log.d(TAG, "Starting foreground service")
        try {
            reactApplicationContext.startForegroundService(intent)
            Log.d(TAG, "Foreground service started successfully")
        } catch (e: Exception) {
            Log.e(TAG, "Error starting foreground service: ${e.message}")
        }
    }

    @ReactMethod
    fun stopStepCounting() {
        Log.d(TAG, "stopStepCounting called")

        val intent = Intent(reactApplicationContext, StepCounterForegroundService::class.java).apply {
            action = StepCounterForegroundService.ACTION_STOP
        }
        reactApplicationContext.startService(intent)
        Log.d(TAG, "Stop command sent to service")
    }

    @ReactMethod
    fun checkSensorAvailability(promise: Promise) {
        val hasStepCounter = stepCounterSensor != null

        val params = Arguments.createMap()
        params.putBoolean("hasStepCounter", hasStepCounter)
        params.putBoolean("hasAccelerometer", sensorManager?.getDefaultSensor(Sensor.TYPE_ACCELEROMETER) != null)
        params.putString("sensorType", when {
            hasStepCounter -> "hardware"
            else -> "none"
        })
        promise.resolve(params)
    }

    @ReactMethod
    fun getCurrentSteps(promise: Promise) {
        try {
            val today = getTodayDateString()
            val prefs = reactApplicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val savedDate = prefs.getString("lastResetDate", "") ?: ""
            val savedBootSteps = prefs.getInt("bootSteps", -1)

            if (savedDate == today && savedBootSteps != -1) {
                val todaySteps = prefs.getInt("todaySteps", 0)
                promise.resolve(todaySteps)
            } else {
                promise.resolve(0)
            }
        } catch (e: Exception) {
            promise.reject("ERROR", "Failed to get steps", e)
        }
    }

    @ReactMethod
    fun startBackgroundService() {
        val intent = Intent(reactApplicationContext, StepCounterForegroundService::class.java).apply {
            action = StepCounterForegroundService.ACTION_START
        }
        reactApplicationContext.startForegroundService(intent)
    }

    @ReactMethod
    fun stopBackgroundService() {
        val intent = Intent(reactApplicationContext, StepCounterForegroundService::class.java).apply {
            action = StepCounterForegroundService.ACTION_STOP
        }
        reactApplicationContext.startService(intent)
    }

    @ReactMethod
    fun isServiceRunning(promise: Promise) {
        promise.resolve(StepCounterForegroundService.isServiceRunning())
    }

    @ReactMethod
    fun requestBackgroundPermissions(promise: Promise) {
        promise.resolve(true)
    }

    @ReactMethod
    fun refreshNotification() {
        try {
            val intent = Intent(reactApplicationContext, StepCounterForegroundService::class.java).apply {
                action = StepCounterForegroundService.ACTION_REFRESH
            }
            reactApplicationContext.startService(intent)
        } catch (e: Exception) {
            Log.e(TAG, "Error refreshing notification: ${e.message}")
        }
    }

    @ReactMethod
    fun onMilestoneReached(steps: Int) {
        try {
            val intent = Intent(reactApplicationContext, StepCounterForegroundService::class.java).apply {
                action = StepCounterForegroundService.ACTION_MILESTONE
                putExtra("milestone_steps", steps)
            }
            reactApplicationContext.startService(intent)
        } catch (e: Exception) {
            Log.e(TAG, "Error handling milestone: ${e.message}")
        }
    }

    override fun getName(): String = "StepCounterModule"

    private fun sendSensorStatus(status: String, message: String, accuracy: String) {
        try {
            val params = Arguments.createMap()
            params.putString("status", status)
            params.putString("message", message)
            params.putString("accuracy", accuracy)

            reactApplicationContext
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                .emit("sensorStatusUpdate", params)
        } catch (e: Exception) {
            Log.e(TAG, "Error sending sensor status: ${e.message}")
        }
    }

    private fun getTodayDateString(): String {
        val calendar = java.util.Calendar.getInstance()
        return String.format(Locale.US, "%04d-%02d-%02d",
            calendar.get(java.util.Calendar.YEAR),
            calendar.get(java.util.Calendar.MONTH) + 1,
            calendar.get(java.util.Calendar.DAY_OF_MONTH))
    }
}
