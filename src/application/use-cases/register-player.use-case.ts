import { Player } from '@domain/entities/player.entity';
import { PlayerAlreadyExistsError } from '@domain/errors/domain.error';
import { IPasswordHasher } from '@domain/gateways/password-hasher.interface';
import { IPlayerRepository } from '@domain/repositories/player.repository.interface';
import { PlayerMapper, PlayerOutputDto, RegisterPlayerInputDto } from '../dtos/player.dto';

export class RegisterPlayerUseCase {
  constructor(
    private readonly playerRepository: IPlayerRepository,
    private readonly passwordHasher: IPasswordHasher,
  ) {}

  public async execute(input: RegisterPlayerInputDto): Promise<PlayerOutputDto> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await this.playerRepository.findByEmail(normalizedEmail);
    if (existing) {
      throw new PlayerAlreadyExistsError(normalizedEmail);
    }

    const passwordHash = await this.passwordHasher.hash(input.password);

    const player = new Player({
      name: input.name,
      email: normalizedEmail,
      passwordHash,
      role: 'PLAYER',
    });

    const saved = await this.playerRepository.create(player);
    return PlayerMapper.toOutput(saved);
  }
}
