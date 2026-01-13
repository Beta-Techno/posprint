/**
 * Prometheus metrics
 */

import { Registry, Counter, Histogram, Gauge } from 'prom-client';

export class Metrics {
  constructor() {
    this.register = new Registry();

    // Print job counters
    this.printJobsTotal = new Counter({
      name: 'posprint_jobs_total',
      help: 'Total print jobs submitted',
      labelNames: ['template', 'destination', 'status'],
      registers: [this.register]
    });

    this.printJobDuration = new Histogram({
      name: 'posprint_job_duration_ms',
      help: 'Print job processing duration in milliseconds',
      labelNames: ['template', 'destination'],
      buckets: [10, 25, 50, 100, 250, 500, 1000, 2500, 5000],
      registers: [this.register]
    });

    this.printJobBytes = new Histogram({
      name: 'posprint_job_bytes',
      help: 'Print job size in bytes',
      labelNames: ['template'],
      buckets: [100, 500, 1000, 2500, 5000, 10000, 25000],
      registers: [this.register]
    });

    // Error counters
    this.validationErrors = new Counter({
      name: 'posprint_validation_errors_total',
      help: 'Total validation errors',
      labelNames: ['type'],
      registers: [this.register]
    });

    this.renderErrors = new Counter({
      name: 'posprint_render_errors_total',
      help: 'Total rendering errors',
      labelNames: ['template'],
      registers: [this.register]
    });

    this.cupsErrors = new Counter({
      name: 'posprint_cups_errors_total',
      help: 'Total CUPS submission errors',
      labelNames: ['queue'],
      registers: [this.register]
    });

    // Idempotency
    this.idempotencyHits = new Counter({
      name: 'posprint_idempotency_hits_total',
      help: 'Total idempotency cache hits',
      registers: [this.register]
    });

    // Queue status (updated periodically)
    this.queueStatus = new Gauge({
      name: 'posprint_queue_status',
      help: 'CUPS queue status (1=available, 0=unavailable)',
      labelNames: ['queue'],
      registers: [this.register]
    });

    console.log('[Metrics] Prometheus metrics initialized');
  }

  recordJob(template, destination, status, durationMs, bytes) {
    this.printJobsTotal.inc({ template, destination, status });
    this.printJobDuration.observe({ template, destination }, durationMs);
    if (bytes) {
      this.printJobBytes.observe({ template }, bytes);
    }
  }

  recordValidationError(type) {
    this.validationErrors.inc({ type });
  }

  recordRenderError(template) {
    this.renderErrors.inc({ template });
  }

  recordCupsError(queue) {
    this.cupsErrors.inc({ queue });
  }

  recordIdempotencyHit() {
    this.idempotencyHits.inc();
  }

  updateQueueStatus(queue, available) {
    this.queueStatus.set({ queue }, available ? 1 : 0);
  }

  async getMetrics() {
    return await this.register.metrics();
  }
}

export default Metrics;
