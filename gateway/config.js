/**
 * Gateway configuration
 */

export const CONFIG = {
  server: {
    port: process.env.PORT || 3000,
    host: process.env.HOST || '0.0.0.0'
  },

  // Authentication
  auth: {
    enabled: process.env.AUTH_ENABLED !== 'false',
    apiKeys: process.env.API_KEYS ? process.env.API_KEYS.split(',') : []
  },

  // Redis (for idempotency)
  redis: {
    url: process.env.REDIS_URL || 'memory', // 'memory' for in-memory fallback
    ttl: parseInt(process.env.IDEMPOTENCY_TTL || '300', 10) // 5 minutes
  },

  // Logging
  logging: {
    json: process.env.LOG_JSON === 'true',
    level: process.env.LOG_LEVEL || 'info'
  },

  // Rate limiting
  rateLimit: {
    enabled: process.env.RATE_LIMIT_ENABLED !== 'false',
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW || '60000', 10), // 1 minute
    max: parseInt(process.env.RATE_LIMIT_MAX || '100', 10) // 100 requests per minute
  },

  // Queue monitoring
  monitoring: {
    enabled: process.env.MONITORING_ENABLED !== 'false',
    interval: parseInt(process.env.MONITOR_INTERVAL || '30000', 10) // 30 seconds
  },

  // Destination mapping (logical name -> CUPS queue)
  destinations: {
    'front_counter': 'StarTSP100_Test',
    'back_office': 'StarTSP100_Test',
    'default': 'StarTSP100_Test'
  },

  // Default printer profile
  defaultProfile: 'tsp100_80mm',

  // Security
  allowedTemplates: ['receipt@1', 'test@1'],
  allowedDestinations: ['front_counter', 'back_office', 'default'],
  maxCopies: 10,
};

export default CONFIG;
