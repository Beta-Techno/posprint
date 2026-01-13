/**
 * CUPS Queue Health Monitor
 * Periodically checks queue status and updates metrics
 */

import { getCupsQueueStatus } from '../printkit/utils/cups.js';

export class QueueMonitor {
  constructor(queues, metrics, interval = 30000) {
    this.queues = queues;
    this.metrics = metrics;
    this.interval = interval;
    this.timer = null;
    this.status = new Map();
  }

  start() {
    console.log(`[QueueMonitor] Starting (checking every ${this.interval/1000}s)`);

    // Check immediately
    this.check();

    // Then check periodically
    this.timer = setInterval(() => this.check(), this.interval);
  }

  async check() {
    for (const [name, queueName] of Object.entries(this.queues)) {
      try {
        const status = await getCupsQueueStatus(queueName);
        const available = status.available;

        this.status.set(queueName, {
          available,
          lastCheck: new Date(),
          error: null
        });

        // Update metrics
        if (this.metrics) {
          this.metrics.updateQueueStatus(queueName, available);
        }

        if (!available) {
          console.warn(`[QueueMonitor] Queue ${queueName} is NOT available`);
        }
      } catch (error) {
        console.error(`[QueueMonitor] Error checking ${queueName}:`, error.message);

        this.status.set(queueName, {
          available: false,
          lastCheck: new Date(),
          error: error.message
        });

        if (this.metrics) {
          this.metrics.updateQueueStatus(queueName, false);
        }
      }
    }
  }

  getStatus(queueName) {
    return this.status.get(queueName) || {
      available: false,
      lastCheck: null,
      error: 'Unknown queue'
    };
  }

  getAllStatus() {
    const result = {};
    for (const [queue, status] of this.status.entries()) {
      result[queue] = status;
    }
    return result;
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
      console.log('[QueueMonitor] Stopped');
    }
  }
}

export default QueueMonitor;
