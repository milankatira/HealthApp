interface StepPattern {
  peakThreshold: number;
  valleyThreshold: number;
  minStepInterval: number; // milliseconds
  maxStepInterval: number; // milliseconds
  windowSize: number;
  smoothingFactor: number;
}

interface CadenceInfo {
  currentCadence: number; // steps per minute
  averageCadence: number; // steps per minute over last minute
  peakCadence: number; // maximum cadence in last 5 minutes
  isWalking: boolean;
  isRunning: boolean;
}

interface StepDetectionResult {
  stepDetected: boolean;
  confidence: number; // 0-1
  cadence: number;
  walkingType: 'standing' | 'walking' | 'running' | 'unknown';
}

class StepDetectionAlgorithm {
  private pattern: StepPattern = {
    peakThreshold: 10.5, // Above gravity + movement
    valleyThreshold: 9.0, // Below gravity
    minStepInterval: 250, // 250ms = 240 steps/min max
    maxStepInterval: 1500, // 1500ms = 40 steps/min min
    windowSize: 10,
    smoothingFactor: 0.3,
  };

  // Data buffers
  private accelBuffer: number[] = [];
  private timeBuffer: number[] = [];
  private stepTimestamps: number[] = [];
  private recentCadences: number[] = [];

  // State variables
  private lastPeakTime = 0;
  private lastValleyTime = 0;
  private isAboveThreshold = false;
  private totalSteps = 0;
  private lastStepCount = 0;

  // Calibration data
  private userStrideLength = 0.78; // meters (will be calibrated)
  private walkingSpeedThreshold = 1.0; // m/s
  private runningSpeedThreshold = 2.5; // m/s

  constructor() {
    this.reset();
  }

  reset(): void {
    this.accelBuffer = [];
    this.timeBuffer = [];
    this.stepTimestamps = [];
    this.recentCadences = [];
    this.lastPeakTime = 0;
    this.lastValleyTime = 0;
    this.isAboveThreshold = false;
    this.totalSteps = 0;
    this.lastStepCount = 0;
  }

  // Main step detection method
  detectStep(
    accelData: {x: number; y: number; z: number},
    timestamp: number,
  ): StepDetectionResult {
    // Calculate magnitude of acceleration
    const magnitude = Math.sqrt(
      accelData.x * accelData.x +
        accelData.y * accelData.y +
        accelData.z * accelData.z,
    );

    // Add to buffer
    this.addToBuffer(magnitude, timestamp);

    // Apply smoothing
    const smoothedValue = this.applySmoothing(magnitude);

    // Peak detection
    const peakDetected = this.detectPeak(smoothedValue, timestamp);

    // Valley detection for more accurate step counting
    this.detectValley(smoothedValue, timestamp);

    // Step detection logic
    let stepDetected = false;
    let confidence = 0;

    if (peakDetected && this.isValidStepInterval(timestamp)) {
      stepDetected = true;
      this.lastStepCount = this.totalSteps;
      this.totalSteps++;

      // Calculate confidence based on pattern matching
      confidence = this.calculateConfidence(smoothedValue);

      // Record step timestamp
      this.stepTimestamps.push(timestamp);
      this.cleanupOldTimestamps(timestamp);
    }

    // Calculate current cadence
    const cadence = this.calculateCadence(timestamp);

    // Determine walking type
    const walkingType = this.determineWalkingType(cadence);

    return {
      stepDetected,
      confidence,
      cadence,
      walkingType,
    };
  }

  private addToBuffer(magnitude: number, timestamp: number): void {
    this.accelBuffer.push(magnitude);
    this.timeBuffer.push(timestamp);

    // Maintain buffer size
    while (this.accelBuffer.length > this.pattern.windowSize) {
      this.accelBuffer.shift();
      this.timeBuffer.shift();
    }
  }

  private applySmoothing(value: number): number {
    if (this.accelBuffer.length < 2) return value;

    // Exponential moving average
    const lastSmoothed = this.accelBuffer[this.accelBuffer.length - 2];
    return lastSmoothed + this.pattern.smoothingFactor * (value - lastSmoothed);
  }

  private detectPeak(value: number, timestamp: number): boolean {
    // Check if we have enough data points
    if (this.accelBuffer.length < 3) return false;

    const currentIndex = this.accelBuffer.length - 1;
    const prevValue = this.accelBuffer[currentIndex - 1];
    const prevPrevValue = this.accelBuffer[currentIndex - 2];

    // Peak detection: current > previous AND previous > previous-2 AND above threshold
    const isPeak =
      value > prevValue &&
      prevValue > prevPrevValue &&
      prevValue > this.pattern.peakThreshold;

    if (isPeak && !this.isAboveThreshold) {
      this.lastPeakTime = timestamp;
      this.isAboveThreshold = true;
      return true;
    }

    // Reset threshold crossing
    if (value < this.pattern.valleyThreshold) {
      this.isAboveThreshold = false;
    }

    return false;
  }

  private detectValley(value: number, timestamp: number): boolean {
    if (this.accelBuffer.length < 3) return false;

    const currentIndex = this.accelBuffer.length - 1;
    const prevValue = this.accelBuffer[currentIndex - 1];
    const prevPrevValue = this.accelBuffer[currentIndex - 2];

    // Valley detection: current < previous AND previous < previous-2 AND below threshold
    const isValley =
      value < prevValue &&
      prevValue < prevPrevValue &&
      prevValue < this.pattern.valleyThreshold;

    if (isValley) {
      this.lastValleyTime = timestamp;
      return true;
    }

    return false;
  }

  private isValidStepInterval(timestamp: number): boolean {
    if (this.lastPeakTime === 0) return true;

    const interval = timestamp - this.lastPeakTime;
    return (
      interval >= this.pattern.minStepInterval &&
      interval <= this.pattern.maxStepInterval
    );
  }

  private calculateConfidence(value: number): number {
    // Confidence based on how well the peak matches expected pattern
    const peakHeight = value - this.pattern.valleyThreshold;
    const expectedPeakHeight =
      this.pattern.peakThreshold - this.pattern.valleyThreshold;

    let confidence = Math.min(1.0, peakHeight / expectedPeakHeight);

    // Boost confidence if we have consistent cadence
    if (this.recentCadences.length >= 3) {
      const cadenceVariance = this.calculateVariance(this.recentCadences);
      const cadenceConsistency = Math.max(0, 1 - cadenceVariance / 100);
      confidence = confidence * 0.7 + cadenceConsistency * 0.3;
    }

    return confidence;
  }

  private calculateCadence(timestamp: number): number {
    if (this.stepTimestamps.length < 2) return 0;

    // Get steps from last 60 seconds
    const oneMinuteAgo = timestamp - 60000;
    const recentSteps = this.stepTimestamps.filter(t => t > oneMinuteAgo);

    return recentSteps.length; // steps per minute
  }

  private determineWalkingType(
    cadence: number,
  ): 'standing' | 'walking' | 'running' | 'unknown' {
    if (cadence < 30) return 'standing';
    if (cadence < 120) return 'walking';
    if (cadence < 180) return 'running';
    return 'unknown';
  }

  private cleanupOldTimestamps(currentTime: number): void {
    const fiveMinutesAgo = currentTime - 300000; // 5 minutes
    this.stepTimestamps = this.stepTimestamps.filter(t => t > fiveMinutesAgo);
  }

  private calculateVariance(values: number[]): number {
    if (values.length === 0) return 0;

    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const squaredDiffs = values.map(x => Math.pow(x - mean, 2));
    const avgSquaredDiff =
      squaredDiffs.reduce((a, b) => a + b, 0) / squaredDiffs.length;

    return Math.sqrt(avgSquaredDiff);
  }

  // Get detailed cadence information
  getCadenceInfo(): CadenceInfo {
    const timestamp = Date.now();
    const currentCadence = this.calculateCadence(timestamp);

    // Average cadence over last minute
    let averageCadence = currentCadence;
    if (this.recentCadences.length > 0) {
      averageCadence =
        this.recentCadences.reduce((a, b) => a + b, 0) /
        this.recentCadences.length;
    }

    // Peak cadence in last 5 minutes
    const peakCadence = Math.max(...this.recentCadences, currentCadence);

    const isWalking = currentCadence >= 30 && currentCadence < 120;
    const isRunning = currentCadence >= 120 && currentCadence < 180;

    return {
      currentCadence,
      averageCadence,
      peakCadence,
      isWalking,
      isRunning,
    };
  }

  // Calibrate user-specific parameters
  calibrate(knownSteps: number, knownDistance: number, duration: number): void {
    // Calibrate stride length
    if (knownSteps > 0) {
      this.userStrideLength = knownDistance / knownSteps;
    }

    // Calibrate walking speed thresholds
    const avgSpeed = knownDistance / (duration / 1000); // m/s
    this.walkingSpeedThreshold = avgSpeed * 0.8;
    this.runningSpeedThreshold = avgSpeed * 1.5;

    // Adjust detection thresholds based on user pattern
    this.adjustThresholdsForUser();
  }

  private adjustThresholdsForUser(): void {
    // Fine-tune thresholds based on user characteristics
    const userAvgCadence =
      this.recentCadences.length > 0
        ? this.recentCadences.reduce((a, b) => a + b, 0) /
          this.recentCadences.length
        : 100;

    if (userAvgCadence > 130) {
      // User tends to walk/run faster, adjust thresholds
      this.pattern.minStepInterval = 200; // Allow faster steps
      this.pattern.peakThreshold = 11.0; // Higher threshold for more movement
    } else if (userAvgCadence < 70) {
      // User walks slower
      this.pattern.minStepInterval = 400; // Allow slower steps
      this.pattern.peakThreshold = 10.0; // Lower threshold
    }
  }

  // Update cadence history
  updateCadenceHistory(timestamp: number): void {
    const currentCadence = this.calculateCadence(timestamp);
    this.recentCadences.push(currentCadence);

    // Keep only last 10 cadence measurements
    if (this.recentCadences.length > 10) {
      this.recentCadences.shift();
    }
  }

  // Get step detection statistics
  getStatistics(): {
    totalSteps: number;
    averageCadence: number;
    detectionAccuracy: number;
    userStrideLength: number;
  } {
    const avgCadence =
      this.recentCadences.length > 0
        ? this.recentCadences.reduce((a, b) => a + b, 0) /
          this.recentCadences.length
        : 0;

    return {
      totalSteps: this.totalSteps,
      averageCadence: avgCadence,
      detectionAccuracy: 0.95, // This would be calculated based on ground truth
      userStrideLength: this.userStrideLength,
    };
  }

  // Update detection pattern for different activity levels
  setActivityMode(mode: 'low' | 'normal' | 'high'): void {
    switch (mode) {
      case 'low':
        this.pattern.peakThreshold = 10.0;
        this.pattern.minStepInterval = 400;
        break;
      case 'normal':
        this.pattern.peakThreshold = 10.5;
        this.pattern.minStepInterval = 250;
        break;
      case 'high':
        this.pattern.peakThreshold = 11.0;
        this.pattern.minStepInterval = 200;
        break;
    }
  }

  // Get current pattern settings
  getPattern(): StepPattern {
    return {...this.pattern};
  }

  // Update pattern settings
  updatePattern(newPattern: Partial<StepPattern>): void {
    this.pattern = {...this.pattern, ...newPattern};
  }
}

export default StepDetectionAlgorithm;
