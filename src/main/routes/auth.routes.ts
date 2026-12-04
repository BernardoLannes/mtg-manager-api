import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { env } from '../config/env';
import { makeAuthController } from '../factories/auth.factory';
import {
  loginRouteSchema,
  refreshTokenRouteSchema,
  registerRouteSchema,
} from '../schemas/openapi.schemas';

export const authRoutes: FastifyPluginAsync = async (app: FastifyInstance) => {
  const controller = makeAuthController();

  // Stricter rate limit on authentication endpoints to prevent brute-force attacks (OWASP)
  const authRateLimitConfig =
    env.NODE_ENV === 'test'
      ? undefined
      : {
          rateLimit: {
            max: 10,
            timeWindow: '1 minute',
          },
        };

  app.post(
    '/auth/register',
    {
      schema: registerRouteSchema,
      config: authRateLimitConfig,
    },
    controller.register,
  );

  app.post(
    '/auth/login',
    {
      schema: loginRouteSchema,
      config: authRateLimitConfig,
    },
    controller.login,
  );

  app.post(
    '/auth/refresh',
    {
      schema: refreshTokenRouteSchema,
      config: authRateLimitConfig,
    },
    controller.refresh,
  );
};
