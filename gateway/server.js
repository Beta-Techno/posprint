/**
 * Print Gateway Service
 * HTTP API for submitting print jobs
 */

import express from 'express';
import { createPrintJob } from '../printkit/schema/print-job.js';
import { renderTemplate } from '../printkit/templates/index.js';
import { renderToEscPos } from '../printkit/renderers/escpos.js';
import TSP100_80MM from '../printkit/profiles/tsp100.js';
import { submitToCups, hashBytes } from '../printkit/utils/cups.js';
import CONFIG from './config.js';

const app = express();
app.use(express.json());

// Simple in-memory idempotency store
const idempotencyStore = new Map();

// Request logging
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path}`);
  next();
});

/**
 * POST /print - Submit a print job
 */
app.post('/print', async (req, res) => {
  const startTime = Date.now();

  try {
    // Create and validate print job
    const job = createPrintJob(req.body);
    const validation = job.validate();

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: validation.errors
      });
    }

    // Check idempotency
    if (job.idempotency_key) {
      const existing = idempotencyStore.get(job.idempotency_key);
      if (existing) {
        console.log(`[Idempotent] Returning cached result for ${job.idempotency_key}`);
        return res.json(existing);
      }
    }

    // Validate template
    if (!CONFIG.allowedTemplates.includes(job.templateKey)) {
      return res.status(403).json({
        success: false,
        error: `Template not allowed: ${job.templateKey}`
      });
    }

    // Validate destination
    if (!CONFIG.allowedDestinations.includes(job.destination)) {
      return res.status(403).json({
        success: false,
        error: `Destination not allowed: ${job.destination}`
      });
    }

    // Get CUPS queue for destination
    const cupsQueue = CONFIG.destinations[job.destination];
    if (!cupsQueue) {
      return res.status(400).json({
        success: false,
        error: `Unknown destination: ${job.destination}`
      });
    }

    // Get printer profile
    const profile = TSP100_80MM;

    // Render template to AST
    console.log(`[Render] ${job.templateKey} for ${job.destination}`);
    const ast = renderTemplate(job.templateKey, job.data, profile);

    // Render AST to ESC/POS bytes
    const bytes = await renderToEscPos(ast, profile);
    const bytesHash = hashBytes(bytes);

    console.log(`[Render] Generated ${bytes.length} bytes (sha256: ${bytesHash.substring(0, 16)}...)`);

    // Submit to CUPS
    console.log(`[Submit] Sending to CUPS queue: ${cupsQueue}`);
    const cupsResult = await submitToCups(cupsQueue, bytes, {
      title: `${job.templateKey} - ${job.request_id}`,
      copies: job.copies
    });

    const renderTime = Date.now() - startTime;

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
      idempotencyStore.set(job.idempotency_key, response);
      setTimeout(() => {
        idempotencyStore.delete(job.idempotency_key);
      }, CONFIG.idempotencyTTL);
    }

    console.log(`[Success] Job ${cupsResult.cupsJobId} submitted in ${renderTime}ms`);

    res.json(response);

  } catch (error) {
    console.error('[Error]', error);

    res.status(500).json({
      success: false,
      error: error.message,
      request_id: req.body.request_id
    });
  }
});

/**
 * GET /health - Health check
 */
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'print-gateway',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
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
  console.error('[ERROR]', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
});

// Start server
const server = app.listen(CONFIG.server.port, CONFIG.server.host, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════╗
║  POSPrint Gateway - Production Print Platform             ║
╚═══════════════════════════════════════════════════════════╝

Server:      http://${CONFIG.server.host}:${CONFIG.server.port}
Templates:   ${CONFIG.allowedTemplates.join(', ')}
Destinations: ${Object.keys(CONFIG.destinations).join(', ')}

Ready to accept print jobs.
`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, closing server...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

export default app;
