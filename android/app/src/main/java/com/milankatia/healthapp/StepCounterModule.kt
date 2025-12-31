package com.milankatia.healthapp

import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.Promise
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.facebook.react.bridge.WritableMap
import com.facebook.react.bridge.Arguments
import android.content.Context
import android.content.SharedPreferences
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Build
import android.util.Log
import java.util.Calendar

class StepCounterModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext), SensorEventListener {
    companion object {
        const val TAG = "StepCounterModule"
        private const val PREFS_NAME = "StepCounterPrefs"
    }

    private var sensorManager: SensorManager? = null
    private var stepCounterSensor: Sensor? = null
    private var accelerometerSensor: Sensor? = null
    private var currentSteps = 0
    private var todaySteps = 0
    private var lastResetDate = ""
    private var stepDetected = false
    private var lastAccelTime = 0L
    private val stepCooldown = 250000000L // nanoseconds

    init {
        initializeSensors()
    }

    private fun initializeSensors() {
        sensorManager = reactApplicationContext.getSystemService(Context.SENSOR_SERVICE) as? SensorManager
        stepCounterSensor = sensorManager?.getDefaultSensor(Sensor.TYPE_STEP_COUNTER)
        accelerometerSensor = sensorManager?.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
        loadTodayData()
    }

    @ReactMethod
    fun startStepCounting() {
        Log.d(TAG, "Starting step counting")
        sensorManager?.registerListener(this, stepCounterSensor, SensorManager.SENSOR_DELAY_UI)
        if (stepCounterSensor == null) {
            sensorManager?.registerListener(this, accelerometerSensor, SensorManager.SENSOR_DELAY_UI)
        }
    }

    @ReactMethod
    fun stopStepCounting() {
        Log.d(TAG, "Stopping step counting")
        sensorManager?.unregisterListener(this)
    }

    @ReactMethod
    fun getCurrentSteps(promise: Promise) {
        promise.resolve(todaySteps.toDouble())
    }

    @ReactMethod
    fun startBackgroundService() {
        Log.d(TAG, "Background service started")
    }

    @ReactMethod
    fun stopBackgroundService() {
        Log.d(TAG, "Background service stopped")
    }

    @ReactMethod
    fun isServiceRunning(promise: Promise) {
        promise.resolve(false)
    }

    @ReactMethod
    fun requestBackgroundPermissions(promise: Promise) {
        promise.resolve(true)
    }

    override fun getName(): String = "StepCounterModule"

    override fun onSensorChanged(event: SensorEvent) {
        if (event.sensor.type == Sensor.TYPE_STEP_COUNTER) {
            currentSteps = event.values[0].toInt()
            updateStepCount()
        } else if (event.sensor.type == Sensor.TYPE_ACCELEROMETER) {
            detectStep(event)
        }
    }

    private fun detectStep(event: SensorEvent) {
        val x = event.values[0]
        val y = event.values[1]
        val z = event.values[2]
        val magnitude = kotlin.math.sqrt(x * x + y * y + z * z)

        if (magnitude > 11.0f) {
            val currentTime = System.nanoTime()
            if (currentTime - lastAccelTime > stepCooldown && !stepDetected) {
                stepDetected = true
                todaySteps++
                lastAccelTime = currentTime
                updateStepCount()
            }
        } else if (magnitude < 10.0f) {
            stepDetected = false
        }
    }

    private fun updateStepCount() {
        val today = getTodayDateString()
        if (lastResetDate != today) {
            todaySteps = 0
            lastResetDate = today
        }

        saveStepData()
        sendStepCountToReactNative()
    }

    private fun loadTodayData() {
        val prefs = reactApplicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        lastResetDate = prefs.getString("lastResetDate", "") ?: ""
        todaySteps = prefs.getInt("todaySteps", 0)

        val today = getTodayDateString()
        if (lastResetDate != today) {
            todaySteps = 0
            lastResetDate = today
            saveStepData()
        }
    }

    private fun saveStepData() {
        val prefs = reactApplicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit()
            .putString("lastResetDate", lastResetDate)
            .putInt("todaySteps", todaySteps)
            .apply()
    }

    private fun sendStepCountToReactNative() {
        try {
            val params = Arguments.createMap()
            params.putInt("steps", todaySteps)
            params.putDouble("distance", todaySteps * 0.78)
            params.putDouble("calories", calculateCalories(todaySteps.toDouble()))
            params.putString("date", getTodayDateString())
            params.putDouble("timestamp", System.currentTimeMillis().toDouble())

            reactApplicationContext
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                .emit("stepCountUpdate", params)
        } catch (e: Exception) {
            Log.e(TAG, "Error sending event: ${e.message}")
        }
    }

    private fun calculateCalories(steps: Double): Double = steps * 0.04

    private fun getTodayDateString(): String {
        val calendar = Calendar.getInstance()
        return String.format("%04d-%02d-%02d",
            calendar.get(Calendar.YEAR),
            calendar.get(Calendar.MONTH) + 1,
            calendar.get(Calendar.DAY_OF_MONTH))
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {}
}
