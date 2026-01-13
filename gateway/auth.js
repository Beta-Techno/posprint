/**
 * Authentication middleware
 */

export function createAuthMiddleware(config) {
  const apiKeys = new Set(config.apiKeys || []);
  const enabled = config.enabled !== false;

  if (!enabled) {
    console.log('[Auth] Disabled');
    return (req, res, next) => next();
  }

  if (apiKeys.size === 0) {
    console.warn('[Auth] WARNING: No API keys configured, authentication disabled');
    return (req, res, next) => next();
  }

  console.log(`[Auth] Enabled with ${apiKeys.size} valid key(s)`);

  return (req, res, next) => {
    // Skip auth for health and metrics
    if (req.path === '/health' || req.path === '/metrics') {
      return next();
    }

    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        success: false,
        error: 'Missing authorization header'
      });
    }

    // Support "Bearer <token>" or just "<token>"
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7)
      : authHeader;

    if (!apiKeys.has(token)) {
      return res.status(403).json({
        success: false,
        error: 'Invalid API key'
      });
    }

    next();
  };
}

/**
 * Generate a random API key
 */
export function generateApiKey() {
  return crypto.randomUUID().replace(/-/g, '');
}
