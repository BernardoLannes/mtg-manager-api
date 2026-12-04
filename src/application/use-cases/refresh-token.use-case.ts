import { UnauthorizedError } from '@domain/errors/domain.error';
import { ITokenService } from '@domain/gateways/token-service.interface';
import { IPlayerRepository } from '@domain/repositories/player.repository.interface';
import { AuthOutputDto, PlayerMapper, RefreshTokenInputDto } from '../dtos/player.dto';

export class RefreshTokenUseCase {
  constructor(
    private readonly playerRepository: IPlayerRepository,
    private readonly tokenService: ITokenService,
  ) {}

  public async execute(input: RefreshTokenInputDto): Promise<AuthOutputDto> {
    const payload = this.tokenService.verifyRefreshToken(input.refreshToken);

    const player = await this.playerRepository.findById(payload.sub);
    if (!player) {
      throw new UnauthorizedError('Player associated with this token no longer exists.');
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
