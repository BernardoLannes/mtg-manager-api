import { PlayerNotFoundError } from '@domain/errors/domain.error';
import { IPlayerRepository } from '@domain/repositories/player.repository.interface';
import { PlayerDeckOutputDto, PlayerMapper, RemoveCardFromDeckInputDto } from '../dtos/player.dto';

export class RemoveCardFromDeckUseCase {
  constructor(private readonly playerRepository: IPlayerRepository) {}

  public async execute(input: RemoveCardFromDeckInputDto): Promise<PlayerDeckOutputDto> {
    const player = await this.playerRepository.findById(input.playerId);
    if (!player) {
      throw new PlayerNotFoundError(input.playerId);
    }

    player.removeCard(input.cardId, input.quantity);
    await this.playerRepository.save(player);

    return PlayerMapper.toDeckOutput(player);
  }
}
