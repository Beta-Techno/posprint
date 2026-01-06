const express = require('express');
const config = require('./config');
const printerService = require('./services/printer');
const routes = require('./routes');

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    printer: printerService.isConnected() ? 'connected' : 'disconnected',
    uptime: process.uptime()
  });
});

// Print routes
app.use('/print', routes.print);

// Error handling
app.use((err, req, res, next) => {
  console.error('[ERROR]', err);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Start server
const server = app.listen(config.server.port, config.server.host, () => {
  console.log(`POSPrint server running on http://${config.server.host}:${config.server.port}`);
  console.log(`Printer: ${config.printer.interface}`);
  console.log('Ready to accept print jobs');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, closing server...');
  server.close(() => {
    printerService.disconnect();
    console.log('Server closed');
    process.exit(0);
  });
});

module.exports = app;
