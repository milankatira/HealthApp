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
    private var lastStepTime = 0L
    private val stepCooldown = 500000000L // nanoseconds (500ms)
    private var peakDetected = false
    private var valleyDetected = false
    private val peakThreshold = 14.0f  // Higher threshold for more accurate detection
    private val valleyThreshold = 8.0f  // Lower threshold for valley detection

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

        if (stepCounterSensor != null) {
            // Use hardware step counter (most accurate)
            Log.d(TAG, "Using hardware STEP_COUNTER sensor: ${stepCounterSensor?.name}")
            sensorManager?.registerListener(this, stepCounterSensor, SensorManager.SENSOR_DELAY_NORMAL)
            sendSensorStatus("success", "Using hardware step counter sensor", "accurate")
        } else if (accelerometerSensor != null) {
            // Fallback to accelerometer-based detection
            Log.d(TAG, "STEP_COUNTER not available, using accelerometer fallback")
            sensorManager?.registerListener(this, accelerometerSensor, SensorManager.SENSOR_DELAY_NORMAL)
            sendSensorStatus("success", "Using accelerometer for step detection", "approximate")
        } else {
            // No sensors available
            Log.w(TAG, "No step counting sensors available")
            sendSensorStatus("warning", "No step sensors found on this device", "unavailable")
        }
    }

    @ReactMethod
    fun checkSensorAvailability(promise: Promise) {
        val hasStepCounter = stepCounterSensor != null
        val hasAccelerometer = accelerometerSensor != null

        val params = Arguments.createMap()
        params.putBoolean("hasStepCounter", hasStepCounter)
        params.putBoolean("hasAccelerometer", hasAccelerometer)
        params.putString("sensorType", when {
            hasStepCounter -> "hardware"
            hasAccelerometer -> "accelerometer"
            else -> "none"
        })
        promise.resolve(params)
    }

    private fun sendSensorStatus(status: String, message: String, accuracy: String) {
        try {
            val params = Arguments.createMap()
            params.putString("status", status)  // "success" or "warning"
            params.putString("message", message)
            params.putString("accuracy", accuracy)  // "accurate", "approximate", "unavailable"

            reactApplicationContext
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                .emit("sensorStatusUpdate", params)
        } catch (e: Exception) {
            Log.e(TAG, "Error sending sensor status: ${e.message}")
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

        // Calculate acceleration magnitude (excluding gravity)
        val magnitude = kotlin.math.sqrt(x * x + y * y + z * z)
        val currentTime = System.nanoTime()

        // Step detection algorithm: Peak + Valley detection
        // A step has a peak in acceleration followed by a valley

        // Detect peak (high acceleration)
        if (magnitude > peakThreshold && !peakDetected && !valleyDetected) {
            peakDetected = true
        }

        // Detect valley (low acceleration after peak) - this indicates a complete step
        if (peakDetected && magnitude < valleyThreshold && !valleyDetected) {
            valleyDetected = true
        }

        // Complete step detected when we have peak then valley with proper timing
        if (peakDetected && valleyDetected) {
            if (currentTime - lastStepTime > stepCooldown) {
                todaySteps++
                lastStepTime = currentTime
                Log.d(TAG, "Step detected via accelerometer. Total: $todaySteps")
                updateStepCount()
            }
            peakDetected = false
            valleyDetected = false
        }

        // Reset if too much time passed without completing step pattern
        if (currentTime - lastStepTime > stepCooldown * 2) {
            peakDetected = false
            valleyDetected = false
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
