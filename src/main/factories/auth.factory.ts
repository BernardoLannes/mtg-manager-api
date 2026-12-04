import { LoginPlayerUseCase, RefreshTokenUseCase, RegisterPlayerUseCase } from '@application/index';
import { AuthController } from '../controllers/auth.controller';
import { getPlayerRepository } from './repository.factory';
import { getPasswordHasher, getTokenService } from './security.factory';

export function makeAuthController(): AuthController {
  const playerRepository = getPlayerRepository();
  const passwordHasher = getPasswordHasher();
  const tokenService = getTokenService();

  const registerPlayerUseCase = new RegisterPlayerUseCase(playerRepository, passwordHasher);
  const loginPlayerUseCase = new LoginPlayerUseCase(playerRepository, passwordHasher, tokenService);
  const refreshTokenUseCase = new RefreshTokenUseCase(playerRepository, tokenService);

  return new AuthController(registerPlayerUseCase, loginPlayerUseCase, refreshTokenUseCase);
}
