export function validateEnvironment(config: Record<string, unknown>) {
  const port = Number(config.PORT ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }

  const origins = String(config.CORS_ORIGINS ?? 'http://localhost:3000,http://127.0.0.1:3000')
    .split(',')
    .map((origin) => origin.trim());
  if (!origins.length || origins.some((origin) => {
    try {
      const url = new URL(origin);
      return !['http:', 'https:'].includes(url.protocol) || url.origin !== origin;
    } catch {
      return true;
    }
  })) {
    throw new Error('CORS_ORIGINS must contain comma-separated HTTP(S) origins without trailing slashes.');
  }

  const environment = String(config.NODE_ENV ?? 'development');
  if (!['development', 'test', 'production'].includes(environment)) {
    throw new Error('NODE_ENV must be development, test, or production.');
  }
  const databaseUrl = String(config.DATABASE_URL ?? '');
  try {
    const url = new URL(databaseUrl);
    if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || !url.username || url.pathname.length < 2) {
      throw new Error('invalid');
    }
  } catch {
    throw new Error('DATABASE_URL is missing or invalid. Configure it in apps/api/.env; never commit database credentials.');
  }
  const sessionHours = Number(config.AUTH_SESSION_HOURS ?? 8);
  if (!Number.isInteger(sessionHours) || sessionHours < 1 || sessionHours > 24) {
    throw new Error('AUTH_SESSION_HOURS must be an integer between 1 and 24.');
  }
  const cookieSecure = String(config.AUTH_COOKIE_SECURE ?? (environment === 'production' ? 'true' : 'false'));
  if (!['true', 'false'].includes(cookieSecure) || (environment === 'production' && cookieSecure !== 'true')) {
    throw new Error('AUTH_COOKIE_SECURE must be true/false and must be true in production (HTTPS).');
  }
  return { ...config, PORT: port, CORS_ORIGINS: origins, NODE_ENV: environment, DATABASE_URL: databaseUrl,
    AUTH_SESSION_HOURS: sessionHours, AUTH_COOKIE_SECURE: cookieSecure === 'true' };
}
