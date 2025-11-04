// circuitBreaker.js

const STATE = {
  CLOSED: 'CLOSED',
  OPEN: 'OPEN',
  HALF_OPEN: 'HALF_OPEN',
};

const circuitBreaker = {
  state: STATE.CLOSED,
  failureCount: 0,
  lastFailureTime: null,
  failureWindowMs: 30000,
  backoffPeriodMs: 30000,
  failureThreshold: 3,

  reset() {
    this.state = STATE.CLOSED;
    this.failureCount = 0;
    this.lastFailureTime = null;
  },

  onFailure() {
    const now = Date.now();
    if (this.state === STATE.HALF_OPEN) {
      this.trip();
    } else {
      if (this.lastFailureTime && (now - this.lastFailureTime) > this.failureWindowMs) {
        // It's been too long since the last failure, so reset the count
        this.failureCount = 1;
      } else {
        this.failureCount++;
      }
      this.lastFailureTime = now;

      if (this.failureCount >= this.failureThreshold) {
        this.trip();
      }
    }
  },

  onSuccess() {
    if (this.state === STATE.HALF_OPEN) {
      this.reset();
      console.log('Circuit breaker is now CLOSED.');
    }
  },

  trip() {
    this.state = STATE.OPEN;
    this.lastFailureTime = Date.now(); // Start the backoff period now
    console.log('Circuit breaker has been tripped and is now OPEN.');
    setTimeout(() => {
      this.state = STATE.HALF_OPEN;
      console.log('Circuit breaker is now HALF_OPEN.');
    }, this.backoffPeriodMs);
  },

  async execute(action) {
    if (this.state === STATE.OPEN) {
      throw new Error('Circuit is open. Try again later.');
    }

    try {
      const result = await action();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  },
};

module.exports = circuitBreaker;
