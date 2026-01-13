/**
 * Print Gateway Service - Production Ready
 * HTTP API for submitting print jobs with full observability
 */

import express from 'express';
import rateLimit from 'express-rate-limit';
import { createPrintJob } from '../printkit/schema/print-job.js';
import { renderTemplate } from '../printkit/templates/index.js';
import { renderToEscPos } from '../printkit/renderers/escpos.js';
import { renderToPng } from '../printkit/renderers/png-preview.js';
import TSP100_80MM from '../printkit/profiles/tsp100.js';
import { submitToCups, hashBytes } from '../printkit/utils/cups.js';
import CONFIG from './config.js';
import IdempotencyStore from './idempotency.js';
import { createAuthMiddleware } from './auth.js';
import Metrics from './metrics.js';
import QueueMonitor from './queue-monitor.js';
import Logger from './logger.js';

const app = express();

// Initialize core services
const logger = new Logger(CONFIG.logging);
const metrics = new Metrics();
const idempotencyStore = new IdempotencyStore({
  redisUrl: CONFIG.redis.url,
  ttl: CONFIG.redis.ttl
});

// Queue monitoring
let queueMonitor = null;
if (CONFIG.monitoring.enabled) {
  queueMonitor = new QueueMonitor(CONFIG.destinations, metrics, CONFIG.monitoring.interval);
  queueMonitor.start();
}

// Middleware
app.use(express.json());

// Structured logging
app.use(logger.middleware());

// Rate limiting
if (CONFIG.rateLimit.enabled) {
  const limiter = rateLimit({
    windowMs: CONFIG.rateLimit.windowMs,
    max: CONFIG.rateLimit.max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      logger.warn('Rate limit exceeded', { ip: req.ip, path: req.path });
      res.status(429).json({
        success: false,
        error: 'Too many requests, please try again later'
      });
    }
  });
  app.use('/print', limiter);
  logger.info('Rate limiting enabled', {
    window_ms: CONFIG.rateLimit.windowMs,
    max: CONFIG.rateLimit.max
  });
}

// Authentication
const authMiddleware = createAuthMiddleware(CONFIG.auth);
app.use(authMiddleware);

/**
 * POST /print - Submit a print job
 */
app.post('/print', async (req, res) => {
  const startTime = Date.now();
  let template_key = 'unknown';
  let destination = 'unknown';

  try {
    // Create and validate print job
    const job = createPrintJob(req.body);
    const validation = job.validate();

    if (!validation.valid) {
      metrics.recordValidationError('schema');
      logger.warn('Validation failed', {
        request_id: job.request_id,
        errors: validation.errors
      });

      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: validation.errors
      });
    }

    template_key = job.templateKey;
    destination = job.destination;

    // Check idempotency
    if (job.idempotency_key) {
      const existing = await idempotencyStore.get(job.idempotency_key);
      if (existing) {
        metrics.recordIdempotencyHit();
        logger.info('Idempotency hit', {
          request_id: job.request_id,
          idempotency_key: job.idempotency_key
        });
        return res.json(existing);
      }
    }

    // Validate template
    if (!CONFIG.allowedTemplates.includes(job.templateKey)) {
      metrics.recordValidationError('template');
      logger.warn('Template not allowed', {
        request_id: job.request_id,
        template: job.templateKey
      });

      return res.status(403).json({
        success: false,
        error: `Template not allowed: ${job.templateKey}`
      });
    }

    // Validate destination
    if (!CONFIG.allowedDestinations.includes(job.destination)) {
      metrics.recordValidationError('destination');
      logger.warn('Destination not allowed', {
        request_id: job.request_id,
        destination: job.destination
      });

      return res.status(403).json({
        success: false,
        error: `Destination not allowed: ${job.destination}`
      });
    }

    // Get CUPS queue for destination
    const cupsQueue = CONFIG.destinations[job.destination];
    if (!cupsQueue) {
      metrics.recordValidationError('destination');
      return res.status(400).json({
        success: false,
        error: `Unknown destination: ${job.destination}`
      });
    }

    // Get printer profile
    const profile = TSP100_80MM;

    // Render template to AST
    logger.debug('Rendering template', {
      request_id: job.request_id,
      template: job.templateKey,
      destination: job.destination
    });

    let ast;
    try {
      ast = renderTemplate(job.templateKey, job.data, profile);
    } catch (error) {
      metrics.recordRenderError(job.templateKey);
      logger.error('Template render failed', {
        request_id: job.request_id,
        template: job.templateKey,
        error: error.message
      });
      throw error;
    }

    // Render AST to ESC/POS bytes
    const bytes = await renderToEscPos(ast, profile);
    const bytesHash = hashBytes(bytes);

    logger.debug('Rendered bytes', {
      request_id: job.request_id,
      bytes_length: bytes.length,
      bytes_sha256: bytesHash.substring(0, 16) + '...'
    });

    // Submit to CUPS
    logger.debug('Submitting to CUPS', {
      request_id: job.request_id,
      cups_queue: cupsQueue
    });

    let cupsResult;
    try {
      cupsResult = await submitToCups(cupsQueue, bytes, {
        title: `${job.templateKey} - ${job.request_id}`,
        copies: job.copies
      });
    } catch (error) {
      metrics.recordCupsError(cupsQueue);
      logger.error('CUPS submission failed', {
        request_id: job.request_id,
        cups_queue: cupsQueue,
        error: error.message
      });
      throw error;
    }

    const renderTime = Date.now() - startTime;

    // Record metrics
    metrics.recordJob(job.templateKey, job.destination, 'success', renderTime, bytes.length);

    // Build response
    const response = {
      success: true,
      request_id: job.request_id,
      template: job.templateKey,
      destination: job.destination,
      cups_queue: cupsQueue,
      cups_job_id: cupsResult.cupsJobId,
      bytes_length: bytes.length,
      bytes_sha256: bytesHash,
      render_ms: renderTime,
      meta: job.meta
    };

    // Store for idempotency
    if (job.idempotency_key) {
      await idempotencyStore.set(job.idempotency_key, response);
    }

    logger.info('Print job success', {
      request_id: job.request_id,
      cups_job_id: cupsResult.cupsJobId,
      template: job.templateKey,
      render_ms: renderTime
    });

    res.json(response);

  } catch (error) {
    const renderTime = Date.now() - startTime;
    metrics.recordJob(template_key, destination, 'error', renderTime);

    logger.error('Print job failed', {
      request_id: req.body.request_id,
      error: error.message,
      stack: error.stack
    });

    res.status(500).json({
      success: false,
      error: error.message,
      request_id: req.body.request_id
    });
  }
});

/**
 * GET /preview/:template - Preview a template as PNG
 */
app.post('/preview/:template', async (req, res) => {
  try {
    const templateKey = `${req.params.template}@1`; // Default to v1
    const data = req.body;

    const profile = TSP100_80MM;
    const ast = renderTemplate(templateKey, data, profile);
    const png = await renderToPng(ast, profile);

    res.setHeader('Content-Type', 'image/png');
    res.send(png);

  } catch (error) {
    logger.error('Preview failed', {
      template: req.params.template,
      error: error.message
    });

    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /health - Health check
 */
app.get('/health', (req, res) => {
  const queueStatuses = queueMonitor ? queueMonitor.getAllStatus() : {};
  const allQueuesHealthy = Object.values(queueStatuses).every(s => s.available);

  res.status(allQueuesHealthy ? 200 : 503).json({
    status: allQueuesHealthy ? 'healthy' : 'degraded',
    service: 'print-gateway',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    queues: queueStatuses
  });
});

/**
 * GET /metrics - Prometheus metrics
 */
app.get('/metrics', async (req, res) => {
  try {
    res.setHeader('Content-Type', metrics.register.contentType);
    res.send(await metrics.getMetrics());
  } catch (error) {
    res.status(500).send(error.message);
  }
});

/**
 * GET /templates - List available templates
 */
app.get('/templates', (req, res) => {
  res.json({
    templates: CONFIG.allowedTemplates,
    destinations: CONFIG.allowedDestinations
  });
});

/**
 * 404 handler
 */
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

/**
 * Error handler
 */
app.use((err, req, res, next) => {
  logger.error('Unhandled error', { error: err.message, stack: err.stack });
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
});

// Start server
const server = app.listen(CONFIG.server.port, CONFIG.server.host, () => {
  logger.info('POSPrint Gateway started', {
    host: CONFIG.server.host,
    port: CONFIG.server.port,
    templates: CONFIG.allowedTemplates,
    destinations: Object.keys(CONFIG.destinations),
    auth_enabled: CONFIG.auth.enabled,
    redis_mode: CONFIG.redis.url === 'memory' ? 'in-memory' : 'redis',
    rate_limit_enabled: CONFIG.rateLimit.enabled,
    monitoring_enabled: CONFIG.monitoring.enabled
  });

  console.log(`
╔═══════════════════════════════════════════════════════════╗
║  POSPrint Gateway - Production Print Platform             ║
╚═══════════════════════════════════════════════════════════╝

Server:      http://${CONFIG.server.host}:${CONFIG.server.port}
Templates:   ${CONFIG.allowedTemplates.join(', ')}
Destinations: ${Object.keys(CONFIG.destinations).join(', ')}

Features:
  ✓ ESC/POS rendering
  ✓ CUPS integration
  ✓ Template versioning
  ${CONFIG.auth.enabled ? '✓' : '✗'} Authentication
  ${CONFIG.redis.url !== 'memory' ? '✓ Redis' : '✗ In-memory'} idempotency
  ${CONFIG.rateLimit.enabled ? '✓' : '✗'} Rate limiting
  ${CONFIG.monitoring.enabled ? '✓' : '✗'} Queue monitoring
  ✓ Prometheus metrics

Endpoints:
  POST /print       - Submit print job
  POST /preview/:t  - Preview template as PNG
  GET  /health      - Health check
  GET  /metrics     - Prometheus metrics
  GET  /templates   - List templates

Ready to accept print jobs.
`);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');

  server.close(async () => {
    if (queueMonitor) queueMonitor.stop();
    await idempotencyStore.close();
    logger.info('Server shutdown complete');
    process.exit(0);
  });
});

export default app;
