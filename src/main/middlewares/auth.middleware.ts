import { FastifyReply, FastifyRequest } from 'fastify';
import { PlayerRole } from '@domain/entities/player.entity';
import { ForbiddenError, UnauthorizedError } from '@domain/errors/domain.error';
import { AuthTokenPayload, ITokenService } from '@domain/gateways/token-service.interface';

declare module 'fastify' {
  interface FastifyRequest {
    authUser?: AuthTokenPayload;
  }
}

export function createAuthenticateMiddleware(tokenService: ITokenService) {
  return async (request: FastifyRequest, _reply: FastifyReply): Promise<void> => {
    const authHeader = request.headers.authorization;

    if (!authHeader) {
      throw new UnauthorizedError('Missing Authorization header.');
    }

    const parts = authHeader.trim().split(/\s+/);
    if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
      throw new UnauthorizedError('Invalid Authorization header format. Expected: Bearer <token>.');
    }

    const token = parts[1];
    const payload = tokenService.verifyAccessToken(token);
    request.authUser = payload;
  };
}

export function authorizeRoles(...allowedRoles: PlayerRole[]) {
  return async (request: FastifyRequest, _reply: FastifyReply): Promise<void> => {
    if (!request.authUser) {
      throw new UnauthorizedError();
    }

    if (!allowedRoles.includes(request.authUser.role)) {
      throw new ForbiddenError(
        `Access denied. Required role: ${allowedRoles.join(' or ')}. Current role: ${request.authUser.role}.`,
      );
    }
  };
}
