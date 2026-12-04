import { InvalidCredentialsError } from '@domain/errors/domain.error';
import { IPasswordHasher } from '@domain/gateways/password-hasher.interface';
import { ITokenService } from '@domain/gateways/token-service.interface';
import { IPlayerRepository } from '@domain/repositories/player.repository.interface';
import { AuthOutputDto, LoginInputDto, PlayerMapper } from '../dtos/player.dto';

export class LoginPlayerUseCase {
  constructor(
    private readonly playerRepository: IPlayerRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly tokenService: ITokenService,
  ) {}

  public async execute(input: LoginInputDto): Promise<AuthOutputDto> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const player = await this.playerRepository.findByEmail(normalizedEmail);

    if (!player || !player.passwordHash) {
      throw new InvalidCredentialsError();
    }

    const isPasswordValid = await this.passwordHasher.compare(input.password, player.passwordHash);
    if (!isPasswordValid) {
      throw new InvalidCredentialsError();
    }

    const tokens = this.tokenService.generateTokens({
      sub: player.id,
      email: player.email,
      role: player.role,
    });

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      player: PlayerMapper.toOutput(player),
    };
  }
}
