import { PlayerNotFoundError } from '@domain/errors/domain.error';
import { IPlayerRepository } from '@domain/repositories/player.repository.interface';
import { PlayerMapper, PlayerOutputDto, UpdatePlayerRoleInputDto } from '../dtos/player.dto';

export class UpdatePlayerRoleUseCase {
  constructor(private readonly playerRepository: IPlayerRepository) {}

  public async execute(input: UpdatePlayerRoleInputDto): Promise<PlayerOutputDto> {
    const player = await this.playerRepository.findById(input.playerId);
    if (!player) {
      throw new PlayerNotFoundError(input.playerId);
    }

    player.changeRole(input.role);
    await this.playerRepository.save(player);

    return PlayerMapper.toOutput(player);
  }
}
