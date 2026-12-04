import jwt, { SignOptions } from 'jsonwebtoken';
import { PlayerRole } from '@domain/entities/player.entity';
import { UnauthorizedError } from '@domain/errors/domain.error';
import {
  AuthTokenPayload,
  ITokenService,
  TokenPair,
} from '@domain/gateways/token-service.interface';

export interface JwtTokenServiceConfig {
  accessSecret: string;
  refreshSecret: string;
  accessExpiresIn: string;
  refreshExpiresIn: string;
}

export class JwtTokenService implements ITokenService {
  constructor(private readonly config: JwtTokenServiceConfig) {}

  public generateTokens(payload: Omit<AuthTokenPayload, 'type'>): TokenPair {
    const accessPayload: AuthTokenPayload = {
      sub: payload.sub,
      email: payload.email,
      role: payload.role,
      type: 'access',
    };

    const refreshPayload: AuthTokenPayload = {
      sub: payload.sub,
      email: payload.email,
      role: payload.role,
      type: 'refresh',
    };

    const accessOptions: SignOptions = {
      expiresIn: this.config.accessExpiresIn as SignOptions['expiresIn'],
    };

    const refreshOptions: SignOptions = {
      expiresIn: this.config.refreshExpiresIn as SignOptions['expiresIn'],
    };

    const accessToken = jwt.sign(accessPayload, this.config.accessSecret, accessOptions);
    const refreshToken = jwt.sign(refreshPayload, this.config.refreshSecret, refreshOptions);

    return { accessToken, refreshToken };
  }

  public verifyAccessToken(token: string): AuthTokenPayload {
    return this.verifyToken(token, this.config.accessSecret, 'access');
  }

  public verifyRefreshToken(token: string): AuthTokenPayload {
    return this.verifyToken(token, this.config.refreshSecret, 'refresh');
  }

  private verifyToken(
    token: string,
    secret: string,
    expectedType: 'access' | 'refresh',
  ): AuthTokenPayload {
    try {
      const decoded = jwt.verify(token, secret) as Partial<AuthTokenPayload>;

      if (
        !decoded ||
        typeof decoded.sub !== 'string' ||
        typeof decoded.email !== 'string' ||
        (decoded.role !== 'PLAYER' && decoded.role !== 'ADMIN') ||
        decoded.type !== expectedType
      ) {
        throw new UnauthorizedError('Invalid authentication token payload.');
      }

      return {
        sub: decoded.sub,
        email: decoded.email,
        role: decoded.role as PlayerRole,
        type: decoded.type,
      };
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        throw error;
      }
      throw new UnauthorizedError('Invalid or expired authentication token.');
    }
  }
}
