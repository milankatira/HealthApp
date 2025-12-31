package com.milankatia.healthapp

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import android.util.Log
import androidx.core.app.NotificationCompat
import com.facebook.react.ReactApplication
import com.facebook.react.bridge.ReactContext
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.facebook.react.bridge.Arguments
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

class StepCounterForegroundService : Service() {
    companion object {
        const val TAG = "StepCounterService"
        const val CHANNEL_ID = "step_tracking_channel"
        const val NOTIFICATION_ID = 1001
        const val ACTION_START = "ACTION_START"
        const val ACTION_STOP = "ACTION_STOP"

        private var isRunning = false
        fun isServiceRunning(): Boolean = isRunning
    }

    private lateinit var sensorManager: SensorManager
    private var stepCounterSensor: Sensor? = null
    private var wakeLock: PowerManager.WakeLock? = null
    private var serviceJob: Job? = null
    private var currentTodaySteps = 0
    private var reactContext: ReactContext? = null
    private var savedBootSteps = -1

    private val sensorEventListener = object : SensorEventListener {
        override fun onSensorChanged(event: SensorEvent) {
            if (event.sensor.type == Sensor.TYPE_STEP_COUNTER) {
                handleStepCounterEvent(event.values[0].toInt())
            }
        }
        override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {}
    }

    override fun onCreate() {
        super.onCreate()
        Log.d(TAG, "Service onCreate")

        sensorManager = getSystemService(Context.SENSOR_SERVICE) as SensorManager
        stepCounterSensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER)

        if (stepCounterSensor == null) {
            Log.e(TAG, "No STEP_COUNTER sensor available!")
            sendEventToReact("sensorStatusUpdate", mapOf(
                "status" to "error",
                "message" to "No step counter sensor available",
                "accuracy" to "unavailable"
            ))
            stopSelf()
            return
        }

        stepCounterSensor?.let { sensor ->
            Log.d(TAG, "STEP_COUNTER sensor found: ${sensor.name}")
        }

        acquireWakeLock()

        try {
            val reactApplication = application as? ReactApplication
            reactContext = reactApplication?.reactNativeHost?.reactInstanceManager?.currentReactContext
        } catch (e: Exception) {
            Log.e(TAG, "Error getting React context: ${e.message}")
        }

        loadTodaySteps()
        createNotificationChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        Log.d(TAG, "Service onStartCommand: ${intent?.action}")

        when (intent?.action) {
            ACTION_START -> startTracking()
            ACTION_STOP -> stopTracking()
        }

        return START_STICKY
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onDestroy() {
        super.onDestroy()
        Log.d(TAG, "Service onDestroy")
        stopTracking()
        releaseWakeLock()
    }

    private fun startTracking() {
        if (isRunning) {
            Log.d(TAG, "Service already running")
            return
        }

        if (stepCounterSensor == null) {
            Log.e(TAG, "Cannot start tracking - no sensor available")
            return
        }

        isRunning = true
        Log.d(TAG, "Starting REAL step tracking with hardware sensor")

        // Load saved boot steps and check for day reset
        val prefs = getSharedPreferences("StepCounterPrefs", Context.MODE_PRIVATE)
        val today = getTodayDateString()
        savedBootSteps = prefs.getInt("bootSteps", -1)
        val savedDate = prefs.getString("lastResetDate", "") ?: ""

        if (savedDate != today || savedBootSteps == -1) {
            currentTodaySteps = 0
            savedBootSteps = -1
            Log.d(TAG, "New day detected, resetting steps")
        } else {
            currentTodaySteps = prefs.getInt("todaySteps", 0)
        }

        // Register for STEP_COUNTER sensor (REAL hardware data)
        sensorManager.registerListener(
            sensorEventListener,
            stepCounterSensor,
            SensorManager.SENSOR_DELAY_NORMAL
        )
        Log.d(TAG, "Registered STEP_COUNTER sensor listener")

        // Start foreground notification
        startForeground(NOTIFICATION_ID, createNotification(currentTodaySteps))

        // Send success status
        sendEventToReact("sensorStatusUpdate", mapOf(
            "status" to "success",
            "message" to "Using hardware step counter for accurate tracking",
            "accuracy" to "accurate"
        ))

        // Start periodic save
        startPeriodicSave()

        // Send initial status
        sendEventToReact("serviceStatusUpdate", mapOf(
            "status" to "started",
            "steps" to currentTodaySteps
        ))
    }

    private fun stopTracking() {
        Log.d(TAG, "Stopping step tracking service")
        isRunning = false

        sensorManager.unregisterListener(sensorEventListener)
        serviceJob?.cancel()

        saveTodaySteps()

        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()

        sendEventToReact("serviceStatusUpdate", mapOf(
            "status" to "stopped",
            "steps" to currentTodaySteps
        ))
    }

    private fun handleStepCounterEvent(totalStepsSinceBoot: Int) {
        val prefs = getSharedPreferences("StepCounterPrefs", Context.MODE_PRIVATE)
        val today = getTodayDateString()
        var bootStepsRef = prefs.getInt("bootSteps", -1)
        val savedDate = prefs.getString("lastResetDate", "") ?: ""

        // Check if new day
        if (savedDate != today) {
            currentTodaySteps = 0
            bootStepsRef = totalStepsSinceBoot
            savedBootSteps = totalStepsSinceBoot
            prefs.edit()
                .putString("lastResetDate", today)
                .putInt("bootSteps", totalStepsSinceBoot)
                .putInt("todaySteps", 0)
                .apply()
            Log.d(TAG, "New day detected. Boot ref: $totalStepsSinceBoot")
        }

        // Initialize boot steps on first event
        if (bootStepsRef == -1) {
            bootStepsRef = totalStepsSinceBoot
            savedBootSteps = totalStepsSinceBoot
            prefs.edit().putInt("bootSteps", totalStepsSinceBoot).apply()
        }

        // Calculate today's steps from hardware sensor
        if (totalStepsSinceBoot >= bootStepsRef) {
            currentTodaySteps = totalStepsSinceBoot - bootStepsRef
        } else {
            currentTodaySteps = totalStepsSinceBoot
            Log.d(TAG, "Device reboot detected")
        }

        Log.d(TAG, "Hardware step update: Today=$currentTodaySteps")

        // Update notification
        updateNotification(currentTodaySteps)

        // Send REAL step data to React Native
        sendEventToReact("stepCountUpdate", mapOf(
            "steps" to currentTodaySteps,
            "distance" to currentTodaySteps * 0.78,
            "calories" to currentTodaySteps * 0.04,
            "timestamp" to System.currentTimeMillis()
        ))
    }

    private fun startPeriodicSave() {
        serviceJob = CoroutineScope(Dispatchers.Default).launch {
            while (isActive && isRunning) {
                delay(30000) // Save every 30 seconds
                if (isRunning) {
                    saveTodaySteps()
                }
            }
        }
    }

    private fun loadTodaySteps() {
        val prefs = getSharedPreferences("StepCounterPrefs", Context.MODE_PRIVATE)
        val today = getTodayDateString()
        val savedDate = prefs.getString("lastResetDate", "") ?: ""

        if (savedDate == today) {
            currentTodaySteps = prefs.getInt("todaySteps", 0)
            savedBootSteps = prefs.getInt("bootSteps", -1)
        } else {
            currentTodaySteps = 0
            savedBootSteps = -1
        }
        Log.d(TAG, "Loaded today steps: $currentTodaySteps")
    }

    private fun saveTodaySteps() {
        val prefs = getSharedPreferences("StepCounterPrefs", Context.MODE_PRIVATE)
        prefs.edit()
            .putString("lastResetDate", getTodayDateString())
            .putInt("todaySteps", currentTodaySteps)
            .putInt("bootSteps", savedBootSteps)
            .apply()
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Step Tracking",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Shows when step tracking is active"
                setShowBadge(false)
            }
            val notificationManager = getSystemService(NotificationManager::class.java)
            notificationManager.createNotificationChannel(channel)
        }
    }

    private fun createNotification(steps: Int): android.app.Notification {
        val intent = packageManager.getLaunchIntentForPackage(packageName)
        val pendingIntent = PendingIntent.getActivity(
            this, 0, intent,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        val stopIntent = Intent(this, StepCounterForegroundService::class.java).apply {
            action = ACTION_STOP
        }
        val stopPendingIntent = PendingIntent.getService(
            this, 1, stopIntent,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("🚶 Tracking Steps")
            .setContentText("$steps steps today • Keep moving!")
            .setSmallIcon(android.R.drawable.ic_menu_directions)
            .setContentIntent(pendingIntent)
            .setOngoing(true)
            .setSilent(true)
            .addAction(android.R.drawable.ic_media_pause, "Stop", stopPendingIntent)
            .build()
    }

    private fun updateNotification(steps: Int) {
        val notification = createNotification(steps)
        val notificationManager = getSystemService(NotificationManager::class.java)
        notificationManager.notify(NOTIFICATION_ID, notification)
    }

    private fun acquireWakeLock() {
        val powerManager = getSystemService(Context.POWER_SERVICE) as PowerManager
        wakeLock = powerManager.newWakeLock(
            PowerManager.PARTIAL_WAKE_LOCK,
            "HealthApp:StepCounterWakeLock"
        ).apply {
            acquire(4 * 60 * 60 * 1000L)
        }
        Log.d(TAG, "WakeLock acquired")
    }

    private fun releaseWakeLock() {
        wakeLock?.let {
            if (it.isHeld) {
                it.release()
                Log.d(TAG, "WakeLock released")
            }
        }
        wakeLock = null
    }

    private fun sendEventToReact(eventName: String, params: Map<String, Any>) {
        try {
            val map = Arguments.createMap()
            params.forEach { (key, value) ->
                when (value) {
                    is Int -> map.putInt(key, value)
                    is Double -> map.putDouble(key, value)
                    is String -> map.putString(key, value)
                    is Boolean -> map.putBoolean(key, value)
                }
            }
            reactContext?.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                ?.emit(eventName, map)
        } catch (e: Exception) {
            Log.e(TAG, "Error sending event to React: ${e.message}")
        }
    }

    private fun getTodayDateString(): String {
        val calendar = java.util.Calendar.getInstance()
        return String.format("%04d-%02d-%02d",
            calendar.get(java.util.Calendar.YEAR),
            calendar.get(java.util.Calendar.MONTH) + 1,
            calendar.get(java.util.Calendar.DAY_OF_MONTH))
    }
}
