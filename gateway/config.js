/**
 * Gateway configuration
 */

export const CONFIG = {
  server: {
    port: process.env.PORT || 3000,
    host: process.env.HOST || '0.0.0.0'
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

  // Idempotency
  idempotencyTTL: 300000,  // 5 minutes in ms
};

export default CONFIG;
