import { beforeEach, describe, expect, it } from 'vitest';
import {
  LoginPlayerUseCase,
  RefreshTokenUseCase,
  RegisterPlayerUseCase,
  UpdatePlayerRoleUseCase,
} from '@application/index';
import {
  InvalidCredentialsError,
  PlayerAlreadyExistsError,
  PlayerNotFoundError,
  UnauthorizedError,
} from '@domain/errors/domain.error';
import { InMemoryPlayerRepository } from '@infrastructure/repositories/in-memory-player.repository';
import { BcryptPasswordHasher } from '@infrastructure/security/bcrypt-password-hasher';
import { JwtTokenService } from '@infrastructure/security/jwt-token.service';

describe('Authentication & RBAC Use Cases (Unit)', () => {
  let playerRepository: InMemoryPlayerRepository;
  let passwordHasher: BcryptPasswordHasher;
  let tokenService: JwtTokenService;
  let registerUseCase: RegisterPlayerUseCase;
  let loginUseCase: LoginPlayerUseCase;
  let refreshTokenUseCase: RefreshTokenUseCase;
  let updatePlayerRoleUseCase: UpdatePlayerRoleUseCase;

  beforeEach(() => {
    playerRepository = new InMemoryPlayerRepository();
    passwordHasher = new BcryptPasswordHasher(4);
    tokenService = new JwtTokenService({
      accessSecret: 'unit-test-access-secret-key-1234',
      refreshSecret: 'unit-test-refresh-secret-key-5678',
      accessExpiresIn: '15m',
      refreshExpiresIn: '7d',
    });

    registerUseCase = new RegisterPlayerUseCase(playerRepository, passwordHasher);
    loginUseCase = new LoginPlayerUseCase(playerRepository, passwordHasher, tokenService);
    refreshTokenUseCase = new RefreshTokenUseCase(playerRepository, tokenService);
    updatePlayerRoleUseCase = new UpdatePlayerRoleUseCase(playerRepository);
  });

  it('should register a player with hashed password and never expose passwordHash in DTO', async () => {
    const output = await registerUseCase.execute({
      name: 'Liliana Vess',
      email: 'liliana@innistrad.org',
      password: 'StrongPassword123!',
    });

    expect(output.name).toBe('Liliana Vess');
    expect(output.email).toBe('liliana@innistrad.org');
    expect(output.role).toBe('PLAYER');
    expect('passwordHash' in output).toBe(false);

    const stored = await playerRepository.findByEmail('liliana@innistrad.org');
    expect(stored).not.toBeNull();
    expect(stored!.passwordHash).not.toBe('StrongPassword123!');
    expect(stored!.passwordHash.startsWith('$2')).toBe(true);
  });

  it('should reject duplicate registration with PlayerAlreadyExistsError', async () => {
    await registerUseCase.execute({
      name: 'Jace Beleren',
      email: 'jace@ravnica.org',
      password: 'Password123!',
    });

    await expect(
      registerUseCase.execute({
        name: 'Jace Clone',
        email: 'jace@ravnica.org',
        password: 'OtherPassword123!',
      }),
    ).rejects.toThrow(PlayerAlreadyExistsError);
  });

  it('should login with valid credentials and return valid JWT access & refresh tokens', async () => {
    await registerUseCase.execute({
      name: 'Nissa Revane',
      email: 'nissa@zendikar.org',
      password: 'ForestPower123!',
    });

    const auth = await loginUseCase.execute({
      email: 'nissa@zendikar.org',
      password: 'ForestPower123!',
    });

    expect(auth.accessToken).toBeTruthy();
    expect(auth.refreshToken).toBeTruthy();
    expect(auth.player.email).toBe('nissa@zendikar.org');
    expect('passwordHash' in auth.player).toBe(false);

    const decodedAccess = tokenService.verifyAccessToken(auth.accessToken);
    expect(decodedAccess.sub).toBe(auth.player.id);
    expect(decodedAccess.role).toBe('PLAYER');
    expect(decodedAccess.type).toBe('access');
  });

  it('should throw InvalidCredentialsError for wrong password or unknown email', async () => {
    await registerUseCase.execute({
      name: 'Gideon Jura',
      email: 'gideon@theros.org',
      password: 'Shield123!',
    });

    await expect(
      loginUseCase.execute({
        email: 'gideon@theros.org',
        password: 'WrongPassword!',
      }),
    ).rejects.toThrow(InvalidCredentialsError);

    await expect(
      loginUseCase.execute({
        email: 'unknown@planes.org',
        password: 'Shield123!',
      }),
    ).rejects.toThrow(InvalidCredentialsError);
  });

  it('should renew tokens using a valid refreshToken and reject accessToken as refreshToken', async () => {
    await registerUseCase.execute({
      name: 'Teferi',
      email: 'teferi@dominaria.org',
      password: 'TimeMagic123!',
    });

    const loginResult = await loginUseCase.execute({
      email: 'teferi@dominaria.org',
      password: 'TimeMagic123!',
    });

    const refreshed = await refreshTokenUseCase.execute({
      refreshToken: loginResult.refreshToken,
    });

    expect(refreshed.accessToken).toBeTruthy();
    expect(refreshed.player.email).toBe('teferi@dominaria.org');

    await expect(
      refreshTokenUseCase.execute({
        refreshToken: loginResult.accessToken,
      }),
    ).rejects.toThrow(UnauthorizedError);
  });

  it('should update player role via UpdatePlayerRoleUseCase', async () => {
    const created = await registerUseCase.execute({
      name: 'Urza',
      email: 'urza@dominaria.org',
      password: 'Artifacts123!',
    });

    const promoted = await updatePlayerRoleUseCase.execute({
      playerId: created.id,
      role: 'ADMIN',
    });

    expect(promoted.role).toBe('ADMIN');

    await expect(
      updatePlayerRoleUseCase.execute({
        playerId: '00000000-0000-0000-0000-000000000099',
        role: 'ADMIN',
      }),
    ).rejects.toThrow(PlayerNotFoundError);
  });
});
