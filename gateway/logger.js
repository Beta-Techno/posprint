/**
 * Structured logging
 */

export class Logger {
  constructor(config = {}) {
    this.json = config.json !== false; // JSON format by default
    this.level = config.level || 'info';
    this.levels = { error: 0, warn: 1, info: 2, debug: 3 };
  }

  log(level, message, meta = {}) {
    if (this.levels[level] > this.levels[this.level]) {
      return; // Skip if level is lower than configured
    }

    if (this.json) {
      const entry = {
        timestamp: new Date().toISOString(),
        level,
        message,
        ...meta
      };
      console.log(JSON.stringify(entry));
    } else {
      const timestamp = new Date().toISOString();
      const metaStr = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
      console.log(`[${timestamp}] ${level.toUpperCase()} ${message}${metaStr}`);
    }
  }

  error(message, meta) {
    this.log('error', message, meta);
  }

  warn(message, meta) {
    this.log('warn', message, meta);
  }

  info(message, meta) {
    this.log('info', message, meta);
  }

  debug(message, meta) {
    this.log('debug', message, meta);
  }

  // Request logger middleware
  middleware() {
    return (req, res, next) => {
      const start = Date.now();

      // Log after response
      res.on('finish', () => {
        const duration = Date.now() - start;
        this.info('HTTP request', {
          method: req.method,
          path: req.path,
          status: res.statusCode,
          duration_ms: duration,
          ip: req.ip
        });
      });

      next();
    };
  }
}

export default Logger;
