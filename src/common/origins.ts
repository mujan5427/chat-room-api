import type { CorsOptions } from 'cors';

export function getClientOrigins(): string[] {
  const value = process.env.CLIENT_ORIGINS ?? 'http://localhost:5173';
  const origins = value.split(',').map((origin) => origin.trim()).filter(Boolean);
  if (origins.includes('*')) throw new Error('CLIENT_ORIGINS must list explicit origins; wildcard is not allowed');
  return origins;
}

export function createCorsOptions(origins: string[]): CorsOptions {
  return {
    origin(origin, callback) {
      if (!origin || origins.includes(origin)) return callback(null, true);
      return callback(new Error('Origin is not allowed by CORS'));
    },
    credentials: true,
  };
}
