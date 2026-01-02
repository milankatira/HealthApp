package com.milankatira.healthapp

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
import android.os.Handler
import android.os.IBinder
import android.os.Looper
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
import java.util.Locale

class StepCounterForegroundService : Service() {
    companion object {
        const val TAG = "StepCounterService"
        const val CHANNEL_ID = "step_tracking_channel"
        const val MILESTONE_CHANNEL_ID = "milestone_alerts_channel"
        const val NOTIFICATION_ID = 1001
        const val ACTION_START = "ACTION_START"
        const val ACTION_STOP = "ACTION_STOP"
        const val ACTION_REFRESH = "ACTION_REFRESH"
        const val ACTION_MILESTONE = "ACTION_MILESTONE"

        private var isRunning = false
        fun isServiceRunning(): Boolean = isRunning
    }

    private lateinit var sensorManager: SensorManager
    private var stepCounterSensor: Sensor? = null
    private var stepDetectorSensor: Sensor? = null
    private var wakeLock: PowerManager.WakeLock? = null
    private var serviceJob: Job? = null
    @Volatile var currentTodaySteps = 0
        private set
    private var reactContext: ReactContext? = null
    private var savedBootSteps = -1
    private var lastSentSteps = -1
    private var lastMilestoneNotified = 0
    private var wakeLockHandler: Handler? = null
    private var wakeLockRenewer: Runnable? = null
    private var notificationHandler: Handler? = null
    private var notificationUpdater: Runnable? = null
    private var initialSensorValue = -1
    private var sensorRegistered = false
    private var lastStepDetectorTimestamp: Long = 0L
    private var todayActiveTimeMs: Long = 0L
    private val recentStepTimes: MutableList<Long> = mutableListOf()

    private val sensorEventListener = object : SensorEventListener {
        override fun onSensorChanged(event: SensorEvent) {
            Log.d(TAG, "Sensor changed: ${event.sensor.type}, value: ${event.values[0].toInt()}")

            when (event.sensor.type) {
                Sensor.TYPE_STEP_COUNTER -> handleStepCounterEvent(event.values[0].toInt())
                Sensor.TYPE_STEP_DETECTOR -> handleStepDetectorEvent()
            }
        }
        override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {
            Log.d(TAG, "Sensor accuracy changed: $accuracy")
        }
    }

    override fun onCreate() {
        super.onCreate()
        Log.d(TAG, "Service onCreate")

        createNotificationChannel()

        sensorManager = getSystemService(Context.SENSOR_SERVICE) as SensorManager
        stepCounterSensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER)
        stepDetectorSensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_DETECTOR)

        Log.d(TAG, "STEP_COUNTER sensor: ${stepCounterSensor != null}")
        Log.d(TAG, "STEP_DETECTOR sensor: ${stepDetectorSensor != null}")

        acquireWakeLock()

        wakeLockHandler = Handler(Looper.getMainLooper())
        wakeLockRenewer = object : Runnable {
            override fun run() {
                renewWakeLock()
                if (isRunning) {
                    wakeLockHandler?.postDelayed(this, 30 * 60 * 1000L)
                }
            }
        }
        wakeLockHandler?.post(wakeLockRenewer!!)

        notificationHandler = Handler(Looper.getMainLooper())
        notificationUpdater = object : Runnable {
            override fun run() {
                if (isRunning) {
                    Log.d(TAG, "Periodic notification update: $currentTodaySteps steps")
                    refreshNotification()
                    notificationHandler?.postDelayed(this, 10000) // Update every 10 seconds
                }
            }
        }
        notificationHandler?.post(notificationUpdater!!)

        loadTodaySteps()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        Log.d(TAG, "Service onStartCommand: ${intent?.action}")

        when (intent?.action) {
            ACTION_START -> startTracking()
            ACTION_STOP -> stopTracking()
            ACTION_REFRESH -> refreshNotification()
            ACTION_MILESTONE -> {
                val steps = intent.getIntExtra("milestone_steps", 0)
                if (steps > 0) {
                    showMilestoneNotification(steps)
                }
            }
        }

        return START_STICKY
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onTaskRemoved(rootIntent: Intent?) {
        super.onTaskRemoved(rootIntent)
        Log.d(TAG, "Task removed - restarting service")

        val restartIntent = Intent(applicationContext, StepCounterForegroundService::class.java).apply {
            action = ACTION_START
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            startForegroundService(restartIntent)
        } else {
            startService(restartIntent)
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        Log.d(TAG, "Service onDestroy")
        stopTracking()
        releaseWakeLock()
        wakeLockHandler?.removeCallbacks(wakeLockRenewer!!)
        wakeLockHandler = null
        wakeLockRenewer = null
        notificationHandler?.removeCallbacks(notificationUpdater!!)
        notificationHandler = null
        notificationUpdater = null
    }

    private fun startTracking() {
        if (isRunning) {
            Log.d(TAG, "Service already running")
            return
        }

        isRunning = true

        val prefs = getSharedPreferences("StepCounterPrefs", Context.MODE_PRIVATE)
        val today = getTodayDateString()
        savedBootSteps = prefs.getInt("bootSteps", -1)
        val savedDate = prefs.getString("lastResetDate", "") ?: ""
        lastMilestoneNotified = prefs.getInt("lastMilestone", 0)

        Log.d(TAG, "Saved date: $savedDate, Today: $today")
        Log.d(TAG, "Saved bootSteps: $savedBootSteps")

        if (savedDate != today || savedBootSteps == -1) {
            currentTodaySteps = 0
            savedBootSteps = -1
            lastMilestoneNotified = 0
            prefs.edit()
                .putString("lastResetDate", today)
                .putInt("bootSteps", -1)
                .putInt("todaySteps", 0)
                .putInt("lastMilestone", 0)
                .apply()
            Log.d(TAG, "New day detected, reset steps")
        } else {
            currentTodaySteps = prefs.getInt("todaySteps", 0)
            Log.d(TAG, "Loaded saved steps: $currentTodaySteps")
        }

        // Register for sensors
        registerSensors()

        // Start foreground with notification
        val notification = createNotification(currentTodaySteps)
        startForeground(NOTIFICATION_ID, notification)
        Log.d(TAG, "Started foreground with $currentTodaySteps steps")

        // Send initial status to React
        sendEventToReact("sensorStatusUpdate", mapOf(
            "status" to "success",
            "message" to if (stepCounterSensor != null) "Using hardware step counter" else "Using step detector fallback",
            "accuracy" to "accurate"
        ))

        sendEventToReact("serviceStatusUpdate", mapOf(
            "status" to "started",
            "steps" to currentTodaySteps
        ))

        startPeriodicSave()
    }

    private fun registerSensors() {
        sensorRegistered = false

        // Try STEP_COUNTER first (most accurate)
        if (stepCounterSensor != null) {
            try {
                val success = sensorManager.registerListener(
                    sensorEventListener,
                    stepCounterSensor,
                    SensorManager.SENSOR_DELAY_UI
                )
                Log.d(TAG, "STEP_COUNTER registration: $success")
                if (success) {
                    sensorRegistered = true
                }
            } catch (e: Exception) {
                Log.e(TAG, "Error registering STEP_COUNTER: ${e.message}")
            }
        }

        // If STEP_COUNTER fails, try STEP_DETECTOR
        if (!sensorRegistered && stepDetectorSensor != null) {
            try {
                val success = sensorManager.registerListener(
                    sensorEventListener,
                    stepDetectorSensor,
                    SensorManager.SENSOR_DELAY_UI
                )
                Log.d(TAG, "STEP_DETECTOR registration: $success")
                if (success) {
                    sensorRegistered = true
                    // Initialize with 0 for step detector
                    initialSensorValue = 0
                }
            } catch (e: Exception) {
                Log.e(TAG, "Error registering STEP_DETECTOR: ${e.message}")
            }
        }

        if (!sensorRegistered) {
            Log.w(TAG, "No sensors could be registered!")
            sendEventToReact("sensorStatusUpdate", mapOf(
                "status" to "error",
                "message" to "No step sensors available",
                "accuracy" to "unavailable"
            ))
        }
    }

    private fun unregisterSensors() {
        try {
            sensorManager.unregisterListener(sensorEventListener)
            sensorRegistered = false
            Log.d(TAG, "Sensors unregistered")
        } catch (e: Exception) {
            Log.e(TAG, "Error unregistering sensors: ${e.message}")
        }
    }

    private fun handleStepCounterEvent(totalStepsSinceBoot: Int) {
        Log.d(TAG, "Step counter event: $totalStepsSinceBoot")

        val prefs = getSharedPreferences("StepCounterPrefs", Context.MODE_PRIVATE)
        val today = getTodayDateString()
        var bootStepsRef = prefs.getInt("bootSteps", -1)
        val savedDate = prefs.getString("lastResetDate", "") ?: ""

        // Check for day change
        if (savedDate != today) {
            Log.d(TAG, "Day changed, resetting steps")
            currentTodaySteps = 0
            bootStepsRef = totalStepsSinceBoot
            savedBootSteps = totalStepsSinceBoot
            lastMilestoneNotified = 0
            initialSensorValue = totalStepsSinceBoot
            todayActiveTimeMs = 0L
            lastStepDetectorTimestamp = 0L
            prefs.edit()
                .putString("lastResetDate", today)
                .putInt("bootSteps", totalStepsSinceBoot)
                .putInt("todaySteps", 0)
                .putInt("lastMilestone", 0)
                .putLong("todayActiveMs", 0L)
                .apply()
        }

        // Initialize bootSteps if needed
        if (bootStepsRef == -1) {
            bootStepsRef = totalStepsSinceBoot
            savedBootSteps = totalStepsSinceBoot
            initialSensorValue = totalStepsSinceBoot
            prefs.edit()
                .putInt("bootSteps", totalStepsSinceBoot)
                .apply()
            Log.d(TAG, "Initialized bootSteps to $bootStepsRef")
        }

        // Calculate today's steps
        if (totalStepsSinceBoot >= bootStepsRef) {
            currentTodaySteps = totalStepsSinceBoot - bootStepsRef
        } else {
            // Sensor might have reset
            currentTodaySteps = totalStepsSinceBoot
            Log.d(TAG, "Sensor value lower than reference, using raw value")
        }

        Log.d(TAG, "Calculated today steps: $currentTodaySteps (bootRef: $bootStepsRef, sensor: $totalStepsSinceBoot)")

        // Update notification and send to React
        updateNotification(currentTodaySteps)
        sendStepUpdateToReact(currentTodaySteps)
        checkMilestone(currentTodaySteps)
        saveTodaySteps()
    }

    private fun handleStepDetectorEvent() {
        val now = System.currentTimeMillis()
        recentStepTimes.add(now)
        val oneMinuteAgo = now - 60000L
        while (recentStepTimes.isNotEmpty() && recentStepTimes.first() < oneMinuteAgo) {
            recentStepTimes.removeAt(0)
        }
        val cadence = recentStepTimes.size
        val thresholdMs = when {
            cadence >= 130 -> 2000L
            cadence >= 80 -> 2500L
            else -> 3000L
        }
        if (lastStepDetectorTimestamp > 0) {
            val diff = now - lastStepDetectorTimestamp
            if (diff < thresholdMs) {
                todayActiveTimeMs += diff
            }
        }
        lastStepDetectorTimestamp = now
        currentTodaySteps++
        Log.d(TAG, "Step detected! Total: $currentTodaySteps, ActiveMs: $todayActiveTimeMs")

        updateNotification(currentTodaySteps)
        sendStepUpdateToReact(currentTodaySteps)
        checkMilestone(currentTodaySteps)
        saveTodaySteps()
    }

    private fun sendStepUpdateToReact(steps: Int) {
        if (steps != lastSentSteps) {
            lastSentSteps = steps
            Log.d(TAG, "Sending step update to React: $steps")
            sendEventToReact("stepCountUpdate", mapOf(
                "steps" to steps,
                "distance" to steps * 0.78,
                "calories" to steps * 0.04,
                "timestamp" to System.currentTimeMillis(),
                "activeMinutes" to (todayActiveTimeMs / 60000).toInt()
            ))
        }
    }

    private fun checkMilestone(steps: Int) {
        val milestones = listOf(1000, 2500, 5000, 7500, 10000, 12500, 15000, 20000)
        val prefs = getSharedPreferences("StepCounterPrefs", Context.MODE_PRIVATE)

        for (milestone in milestones) {
            if (steps >= milestone && lastMilestoneNotified < milestone) {
                lastMilestoneNotified = milestone
                prefs.edit().putInt("lastMilestone", milestone).apply()
                Log.d(TAG, "Milestone reached: $milestone!")
                showMilestoneNotification(milestone)
                break
            }
        }
    }

    private fun showMilestoneNotification(steps: Int) {
        val title = when {
            steps >= 20000 -> "🏆 Superhuman!"
            steps >= 15000 -> "👑 Step Legend!"
            steps >= 12500 -> "🌟 Beyond Amazing!"
            steps >= 10000 -> "🎉 GOAL MASTER!"
            steps >= 7500 -> "🔥 On Fire!"
            steps >= 5000 -> "🏃 Halfway Champion!"
            steps >= 2500 -> "💪 Getting Stronger!"
            else -> "🚀 First Steps!"
        }

        val message = when {
            steps >= 20000 -> "20,000 steps! You're unstoppable!"
            steps >= 15000 -> "15,000 steps! Walking legend!"
            steps >= 12500 -> "12,500 steps! Above and beyond!"
            steps >= 10000 -> "10,000 steps! Goal achieved!"
            steps >= 7500 -> "7,500 steps! Almost there!"
            steps >= 5000 -> "5,000 steps! Halfway done!"
            steps >= 2500 -> "2,500 steps! Great progress!"
            else -> "1,000 steps! Keep going!"
        }

        val intent = packageManager.getLaunchIntentForPackage(packageName)
        val pendingIntent = PendingIntent.getActivity(
            this, 0, intent,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        val notification = NotificationCompat.Builder(this, MILESTONE_CHANNEL_ID)
            .setContentTitle(title)
            .setContentText(message)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentIntent(pendingIntent)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_STATUS)
            .setAutoCancel(true)
            .build()

        val notificationManager = getSystemService(NotificationManager::class.java)
        notificationManager.notify(2000 + steps, notification)
    }

    private fun startPeriodicSave() {
        serviceJob = CoroutineScope(Dispatchers.Default).launch {
            while (isActive && isRunning) {
                delay(30000) // Save every 30 seconds
                if (isRunning) {
                    checkDayRollover()
                    saveTodaySteps()
                    if (!isServiceRunning()) {
                        restartSelf()
                    }
                }
            }
        }
    }

    private fun checkDayRollover() {
        try {
            val prefs = getSharedPreferences("StepCounterPrefs", Context.MODE_PRIVATE)
            val today = getTodayDateString()
            val savedDate = prefs.getString("lastResetDate", "") ?: ""
            if (savedDate != today) {
                Log.d(TAG, "Daily rollover detected (periodic check). Resetting counters.")
                currentTodaySteps = 0
                todayActiveTimeMs = 0L
                lastStepDetectorTimestamp = 0L
                lastMilestoneNotified = 0
                prefs.edit()
                    .putString("lastResetDate", today)
                    .putInt("todaySteps", 0)
                    .putInt("lastMilestone", 0)
                    .putLong("todayActiveMs", 0L)
                    .apply()
                updateNotification(currentTodaySteps)
                sendStepUpdateToReact(currentTodaySteps)
            }
        } catch (_: Exception) { }
    }

    private fun restartSelf() {
        try {
            val intent = Intent(applicationContext, StepCounterForegroundService::class.java).apply {
                action = ACTION_START
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                startForegroundService(intent)
            } else {
                startService(intent)
            }
        } catch (e: Exception) {}
    }

    private fun refreshNotification() {
        if (isRunning) {
            updateNotification(currentTodaySteps)
        }
    }

    private fun loadTodaySteps() {
        val prefs = getSharedPreferences("StepCounterPrefs", Context.MODE_PRIVATE)
        val today = getTodayDateString()
        val savedDate = prefs.getString("lastResetDate", "") ?: ""

        if (savedDate == today) {
            currentTodaySteps = prefs.getInt("todaySteps", 0)
            savedBootSteps = prefs.getInt("bootSteps", -1)
            lastMilestoneNotified = prefs.getInt("lastMilestone", 0)
            todayActiveTimeMs = prefs.getLong("todayActiveMs", 0L)
            Log.d(TAG, "Loaded today steps: $currentTodaySteps")
        } else {
            currentTodaySteps = 0
            savedBootSteps = -1
            lastMilestoneNotified = 0
            todayActiveTimeMs = 0L
        }
    }

    private fun saveTodaySteps() {
        try {
            val prefs = getSharedPreferences("StepCounterPrefs", Context.MODE_PRIVATE)
            prefs.edit()
                .putString("lastResetDate", getTodayDateString())
                .putInt("todaySteps", currentTodaySteps)
                .putInt("bootSteps", savedBootSteps)
                .putInt("lastMilestone", lastMilestoneNotified)
                .putLong("todayActiveMs", todayActiveTimeMs)
                .apply()
            Log.d(TAG, "Saved steps: $currentTodaySteps")
        } catch (e: Exception) {
            Log.e(TAG, "Error saving steps: ${e.message}")
        }
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Step Tracking",
                NotificationManager.IMPORTANCE_MIN
            ).apply {
                description = "Persistent step tracking indicator"
                setShowBadge(false)
                enableVibration(false)
                setSound(null, null)
            }

            val milestoneChannel = NotificationChannel(
                MILESTONE_CHANNEL_ID,
                "Milestone Alerts",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Celebration notifications for reaching step goals"
                enableVibration(true)
                setShowBadge(true)
            }

            val notificationManager = getSystemService(NotificationManager::class.java)
            notificationManager.createNotificationChannel(channel)
            notificationManager.createNotificationChannel(milestoneChannel)
            Log.d(TAG, "Notification channels created")
        }
    }

    private fun createNotification(steps: Int): android.app.Notification {
        val intent = packageManager.getLaunchIntentForPackage(packageName)
        val pendingIntent = PendingIntent.getActivity(
            this, 0, intent,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        val goal = 10000
        val progressPercent = if (goal > 0) (steps * 100 / goal).coerceIn(0, 100) else 0
        val calories = (steps * 0.04).toInt()

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("🚶 HealthApp")
            .setContentText("$steps steps • $calories kcal • $progressPercent%")
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentIntent(pendingIntent)
            .setOngoing(true)
            .setPriority(NotificationCompat.PRIORITY_MIN)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .setProgress(goal, steps, false)
            .build()
    }

    private fun updateNotification(steps: Int) {
        try {
            val notification = createNotification(steps)
            val notificationManager = getSystemService(NotificationManager::class.java)
            notificationManager.notify(NOTIFICATION_ID, notification)
            Log.d(TAG, "Notification updated to $steps steps")
        } catch (e: Exception) {
            Log.e(TAG, "Error updating notification: ${e.message}")
        }
    }

    private fun acquireWakeLock() {
        val powerManager = getSystemService(Context.POWER_SERVICE) as PowerManager
        wakeLock = powerManager.newWakeLock(
            PowerManager.PARTIAL_WAKE_LOCK,
            "HealthApp:StepCounterWakeLock"
        ).apply {
            acquire(8 * 60 * 60 * 1000L)
        }
        Log.d(TAG, "WakeLock acquired")
    }

    private fun renewWakeLock() {
        try {
            val lock = wakeLock
            if (lock != null && !lock.isHeld) {
                lock.acquire(8 * 60 * 60 * 1000L)
                Log.d(TAG, "WakeLock renewed")
            }
        } catch (e: Exception) {}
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

    private fun stopTracking() {
        Log.d(TAG, "Stopping step tracking service")
        isRunning = false
        unregisterSensors()
        serviceJob?.cancel()
        saveTodaySteps()
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
        sendEventToReact("serviceStatusUpdate", mapOf(
            "status" to "stopped",
            "steps" to currentTodaySteps
        ))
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

            var context: ReactContext? = null
            try {
                val reactApplication = application as? ReactApplication
                context = reactApplication?.reactNativeHost?.reactInstanceManager?.currentReactContext
            } catch (e: Exception) {}

            if (context == null) {
                context = MainApplication.getReactContext()
            }

            if (context != null && context.hasActiveCatalystInstance()) {
                context.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                    ?.emit(eventName, map)
                Log.d(TAG, "Sent event to React: $eventName")
            } else {
                Log.w(TAG, "Could not send event - no React context")
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error sending event: ${e.message}")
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
