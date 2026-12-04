import path from 'path';
import fastify, { FastifyError, FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import fastifyStatic from '@fastify/static';
import { ZodError } from 'zod';
import { AppError } from '@domain/errors/domain.error';
import { IScryfallGateway } from '@domain/gateways/scryfall.gateway.interface';
import { env } from './env';
import { authRoutes } from '../routes/auth.routes';
import { cardRoutes } from '../routes/card.routes';
import { playerRoutes } from '../routes/player.routes';
import { scryfallRoutes } from '../routes/scryfall.routes';

export interface BuildAppOptions {
  scryfallGateway?: IScryfallGateway;
  logger?: boolean;
}

export function buildApp(options: BuildAppOptions = {}): FastifyInstance {
  const enableLogger = options.logger ?? env.NODE_ENV !== 'test';

  const app = fastify({
    logger: enableLogger
      ? {
          level: env.LOG_LEVEL,
        }
      : false,
    ajv: {
      customOptions: {
        strict: false,
      },
    },
  });

  // OWASP Hardening: HTTP Security Headers via Helmet
  app.register(helmet, {
    contentSecurityPolicy: false, // Allows Swagger UI and CDN Tailwind dashboard to render cleanly
    crossOriginEmbedderPolicy: false,
  });

  // OWASP Hardening: Configurable CORS
  const corsOrigins =
    env.CORS_ORIGIN === '*'
      ? true
      : env.CORS_ORIGIN.split(',')
          .map((o) => o.trim())
          .filter(Boolean);

  app.register(cors, {
    origin: corsOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // OWASP Hardening: Rate Limiting (Brute-force & DoS mitigation)
  app.register(rateLimit, {
    max: env.NODE_ENV === 'test' ? 1000 : env.RATE_LIMIT_MAX,
    timeWindow: env.RATE_LIMIT_TIME_WINDOW,
    errorResponseBuilder: (_request, context) => ({
      statusCode: 429,
      error: 'Too Many Requests',
      message: `Rate limit exceeded. Try again in ${context.after}.`,
    }),
  });

  // Serve static UI assets from /public
  app.register(fastifyStatic, {
    root: path.join(process.cwd(), 'public'),
    prefix: '/',
  });

  // Swagger (OpenAPI 3.0) with JWT Bearer Auth support
  app.register(swagger, {
    openapi: {
      info: {
        title: 'MTG Manager API',
        description:
          'Magic: The Gathering Deck & Card Management API built with Clean Architecture, Node.js, Fastify, Prisma ORM, JWT/RBAC Security, OWASP Hardening, and Scryfall API integration.',
        version: '3.0.0',
        contact: {
          name: 'Bernardo Lannes',
          email: 'bernardolannes2003@gmail.com',
        },
      },
      servers: [
        {
          url: '/',
          description: 'Current Server (Cloud / Docker / Local)',
        },
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
            description: 'Enter your JWT Access Token obtained from POST /api/v1/auth/login',
          },
        },
      },
      tags: [
        { name: 'Auth', description: 'Registration, JWT Login, and Refresh Token operations' },
        {
          name: 'Me (Authenticated)',
          description: 'Protected deck operations for the authenticated Planeswalker',
        },
        { name: 'Cards', description: 'Magic: The Gathering card catalog operations' },
        {
          name: 'Players',
          description: 'Planeswalker registration, deck management, and RBAC administration',
        },
        {
          name: 'Scryfall Gateway',
          description: 'Real-time external card data search and consumption',
        },
        { name: 'Health', description: 'API health checks' },
      ],
    },
  });

  // Swagger UI at /api/docs
  app.register(swaggerUi, {
    routePrefix: '/api/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: true,
    },
    staticCSP: false,
  });

  // Global Error Handler (AppError, Domain exceptions, Zod errors, Rate limit, and Prisma)
  app.setErrorHandler((error: FastifyError | Error, _request, reply) => {
    // 1. Domain and Application AppErrors
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        statusCode: error.statusCode,
        error: error.name,
        message: error.message,
      });
    }

    // 2. Zod Payload Validation Errors
    if (error instanceof ZodError) {
      return reply.status(400).send({
        statusCode: 400,
        error: 'Validation Error',
        message: 'Request payload validation failed.',
        issues: error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      });
    }

    // 3. Rate Limit Error (429)
    if ('statusCode' in error && error.statusCode === 429) {
      return reply.status(429).send({
        statusCode: 429,
        error: 'Too Many Requests',
        message: error.message,
      });
    }

    // 4. Fastify Schema Validation Errors
    if ('validation' in error && error.validation) {
      return reply.status(400).send({
        statusCode: 400,
        error: 'Validation Error',
        message: error.message,
      });
    }

    // 5. Prisma Unique Constraint Violation (P2002)
    if ('code' in error && error.code === 'P2002') {
      return reply.status(409).send({
        statusCode: 409,
        error: 'Conflict Error',
        message: 'A record with this unique field already exists.',
      });
    }

    // 6. Prisma Record Not Found (P2025)
    if ('code' in error && error.code === 'P2025') {
      return reply.status(404).send({
        statusCode: 404,
        error: 'Not Found',
        message: 'The requested database record was not found.',
      });
    }

    // 7. Unexpected internal error (never expose stack trace in response - OWASP)
    app.log.error(error);
    return reply.status(500).send({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'An unexpected internal server error occurred.',
    });
  });

  // Health check
  app.get(
    '/api/v1/health',
    {
      schema: {
        summary: 'Health check',
        tags: ['Health'],
        response: {
          200: {
            type: 'object',
            properties: {
              status: { type: 'string', example: 'ok' },
              uptime: { type: 'number' },
              timestamp: { type: 'string' },
            },
          },
        },
      },
    },
    async () => {
      return {
        status: 'ok',
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
      };
    },
  );

  // Register Routes under /api/v1
  app.register(authRoutes, { prefix: '/api/v1' });
  app.register(cardRoutes, { prefix: '/api/v1' });
  app.register(playerRoutes, { prefix: '/api/v1', scryfallGateway: options.scryfallGateway });
  app.register(scryfallRoutes, { prefix: '/api/v1' });

  return app;
}
