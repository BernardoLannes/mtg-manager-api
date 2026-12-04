import {
  AddCardToDeckUseCase,
  CreatePlayerUseCase,
  GetPlayerDeckUseCase,
  ListPlayersUseCase,
  RemoveCardFromDeckUseCase,
  UpdatePlayerRoleUseCase,
} from '@application/index';
import { IScryfallGateway } from '@domain/gateways/scryfall.gateway.interface';
import { ScryfallProvider } from '@infrastructure/providers/scryfall.provider';
import { PlayerController } from '../controllers/player.controller';
import { getCardRepository, getPlayerRepository } from './repository.factory';

export function makePlayerController(scryfallGateway?: IScryfallGateway): PlayerController {
  const playerRepository = getPlayerRepository();
  const cardRepository = getCardRepository();
  const gateway = scryfallGateway ?? new ScryfallProvider();

  const createPlayerUseCase = new CreatePlayerUseCase(playerRepository);
  const listPlayersUseCase = new ListPlayersUseCase(playerRepository);
  const addCardToDeckUseCase = new AddCardToDeckUseCase(playerRepository, cardRepository, gateway);
  const getPlayerDeckUseCase = new GetPlayerDeckUseCase(playerRepository);
  const removeCardFromDeckUseCase = new RemoveCardFromDeckUseCase(playerRepository);
  const updatePlayerRoleUseCase = new UpdatePlayerRoleUseCase(playerRepository);

  return new PlayerController(
    createPlayerUseCase,
    listPlayersUseCase,
    addCardToDeckUseCase,
    getPlayerDeckUseCase,
    removeCardFromDeckUseCase,
    updatePlayerRoleUseCase,
  );
}
