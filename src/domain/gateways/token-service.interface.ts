import { PlayerRole } from '../entities/player.entity';

export interface AuthTokenPayload {
  sub: string;
  email: string;
  role: PlayerRole;
  type: 'access' | 'refresh';
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface ITokenService {
  generateTokens(payload: Omit<AuthTokenPayload, 'type'>): TokenPair;
  verifyAccessToken(token: string): AuthTokenPayload;
  verifyRefreshToken(token: string): AuthTokenPayload;
}
