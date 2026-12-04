import { IPasswordHasher } from '@domain/gateways/password-hasher.interface';
import { ITokenService } from '@domain/gateways/token-service.interface';
import { BcryptPasswordHasher } from '@infrastructure/security/bcrypt-password-hasher';
import { JwtTokenService } from '@infrastructure/security/jwt-token.service';
import { env } from '../config/env';

const passwordHasher: IPasswordHasher = new BcryptPasswordHasher(env.NODE_ENV === 'test' ? 4 : 10);

const tokenService: ITokenService = new JwtTokenService({
  accessSecret: env.JWT_SECRET,
  refreshSecret: env.JWT_REFRESH_SECRET,
  accessExpiresIn: env.JWT_EXPIRES_IN,
  refreshExpiresIn: env.JWT_REFRESH_EXPIRES_IN,
});

export function getPasswordHasher(): IPasswordHasher {
  return passwordHasher;
}

export function getTokenService(): ITokenService {
  return tokenService;
}
