import { Player, PlayerRole } from '@domain/entities/player.entity';
import { CardMapper, CardOutputDto } from './card.dto';

export interface CreatePlayerInputDto {
  name: string;
  email: string;
}

export interface RegisterPlayerInputDto {
  name: string;
  email: string;
  password: string;
}

export interface LoginInputDto {
  email: string;
  password: string;
}

export interface RefreshTokenInputDto {
  refreshToken: string;
}

export interface UpdatePlayerRoleInputDto {
  playerId: string;
  role: PlayerRole;
}

export interface PlayerOutputDto {
  id: string;
  name: string;
  email: string;
  role: PlayerRole;
  totalCards: number;
  createdAt: string;
  updatedAt: string;
}

export interface AuthOutputDto {
  accessToken: string;
  refreshToken: string;
  player: PlayerOutputDto;
}

export interface AddCardToDeckInputDto {
  playerId: string;
  cardName: string;
  quantity?: number;
}

export interface RemoveCardFromDeckInputDto {
  playerId: string;
  cardId: string;
  quantity?: number;
}

export interface DeckItemOutputDto {
  card: CardOutputDto;
  quantity: number;
}

export interface PlayerDeckOutputDto {
  playerId: string;
  playerName: string;
  playerEmail: string;
  totalCards: number;
  deck: DeckItemOutputDto[];
}

export class PlayerMapper {
  // Explicitly omits passwordHash so credentials never leak in API responses
  public static toOutput(player: Player): PlayerOutputDto {
    return {
      id: player.id,
      name: player.name,
      email: player.email,
      role: player.role,
      totalCards: player.getTotalDeckSize(),
      createdAt: player.createdAt.toISOString(),
      updatedAt: player.updatedAt.toISOString(),
    };
  }

  public static toDeckOutput(player: Player): PlayerDeckOutputDto {
    return {
      playerId: player.id,
      playerName: player.name,
      playerEmail: player.email,
      totalCards: player.getTotalDeckSize(),
      deck: player.deck.map((item) => ({
        card: CardMapper.toOutput(item.card),
        quantity: item.quantity,
      })),
    };
  }
}
