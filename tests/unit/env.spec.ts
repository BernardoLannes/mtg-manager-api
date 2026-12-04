import { describe, expect, it } from 'vitest';
import { parseEnv } from '@main/config/env';

describe('Environment Configuration Validation (Zod)', () => {
  it('should parse valid default environment variables', () => {
    const config = parseEnv({
      NODE_ENV: 'test',
      PORT: '4000',
      USE_PRISMA: 'false',
      JWT_SECRET: 'valid-jwt-secret-with-16-plus-chars',
      JWT_REFRESH_SECRET: 'valid-refresh-secret-16-plus-chars',
    });

    expect(config.PORT).toBe(4000);
    expect(config.USE_PRISMA).toBe(false);
    expect(config.NODE_ENV).toBe('test');
  });

  it('should fail when JWT_SECRET is shorter than 16 characters', () => {
    expect(() =>
      parseEnv({
        JWT_SECRET: 'short',
      }),
    ).toThrow(/JWT_SECRET/);
  });

  it('should fail when USE_PRISMA is true but DATABASE_URL is missing', () => {
    expect(() =>
      parseEnv({
        USE_PRISMA: 'true',
        DATABASE_URL: '',
      }),
    ).toThrow(/DATABASE_URL/);
  });
});
