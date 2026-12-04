import { beforeEach, describe, expect, it } from 'vitest';
import { AddCardToDeckUseCase, RemoveCardFromDeckUseCase } from '@application/index';
import { Player } from '@domain/entities/player.entity';
import {
  CardNotInDeckError,
  DeckLimitExceededError,
  MaxCardCopiesExceededError,
  PlayerNotFoundError,
  ScryfallCardNotFoundError,
} from '@domain/errors/domain.error';
import { IScryfallGateway, ScryfallCardDto } from '@domain/gateways/scryfall.gateway.interface';
import { InMemoryCardRepository } from '@infrastructure/repositories/in-memory-card.repository';
import { InMemoryPlayerRepository } from '@infrastructure/repositories/in-memory-player.repository';

class MockScryfallGateway implements IScryfallGateway {
  private readonly cards: Record<string, ScryfallCardDto> = {
    'lightning bolt': {
      id: 'sf-bolt',
      name: 'Lightning Bolt',
      manaCost: '{R}',
      cmc: 1,
      typeLine: 'Instant',
      oracleText: 'Lightning Bolt deals 3 damage to any target.',
      colors: ['R'],
      rarity: 'common',
      set: 'LEA',
      imageUrl: 'https://cards.scryfall.io/normal/front/l/b/lightning-bolt.jpg',
    },
    mountain: {
      id: 'sf-mountain',
      name: 'Mountain',
      manaCost: '',
      cmc: 0,
      typeLine: 'Basic Land — Mountain',
      oracleText: '({T}: Add {R}.)',
      colors: [],
      rarity: 'common',
      set: 'LEA',
      imageUrl: 'https://cards.scryfall.io/normal/front/m/o/mountain.jpg',
    },
    island: {
      id: 'sf-island',
      name: 'Island',
      manaCost: '',
      cmc: 0,
      typeLine: 'Basic Land — Island',
      oracleText: '({T}: Add {U}.)',
      colors: [],
      rarity: 'common',
      set: 'LEA',
      imageUrl: 'https://cards.scryfall.io/normal/front/i/s/island.jpg',
    },
  };

  public async searchCardByName(name: string): Promise<ScryfallCardDto> {
    const found = this.cards[name.trim().toLowerCase()];
    if (!found) {
      throw new ScryfallCardNotFoundError(name);
    }
    return found;
  }
}

describe('Deck Rules Use Cases (Unit)', () => {
  let playerRepository: InMemoryPlayerRepository;
  let cardRepository: InMemoryCardRepository;
  let scryfallGateway: MockScryfallGateway;
  let addCardUseCase: AddCardToDeckUseCase;
  let removeCardUseCase: RemoveCardFromDeckUseCase;
  let player: Player;

  beforeEach(async () => {
    playerRepository = new InMemoryPlayerRepository();
    cardRepository = new InMemoryCardRepository();
    scryfallGateway = new MockScryfallGateway();
    addCardUseCase = new AddCardToDeckUseCase(playerRepository, cardRepository, scryfallGateway);
    removeCardUseCase = new RemoveCardFromDeckUseCase(playerRepository);

    player = new Player({
      name: 'Chandra Nalaar',
      email: 'chandra@kaladesh.org',
      passwordHash: 'hashed',
      role: 'PLAYER',
    });
    await playerRepository.create(player);
  });

  it('should add up to 4 copies of a non-basic land card to a player deck', async () => {
    const deck = await addCardUseCase.execute({
      playerId: player.id,
      cardName: 'Lightning Bolt',
      quantity: 4,
    });

    expect(deck.totalCards).toBe(4);
    expect(deck.deck).toHaveLength(1);
    expect(deck.deck[0].card.name).toBe('Lightning Bolt');
    expect(deck.deck[0].quantity).toBe(4);
  });

  it('should throw MaxCardCopiesExceededError when adding more than 4 copies of a non-basic card', async () => {
    await addCardUseCase.execute({
      playerId: player.id,
      cardName: 'Lightning Bolt',
      quantity: 4,
    });

    await expect(
      addCardUseCase.execute({
        playerId: player.id,
        cardName: 'Lightning Bolt',
        quantity: 1,
      }),
    ).rejects.toThrow(MaxCardCopiesExceededError);
  });

  it('should allow more than 4 copies of a Basic Land card', async () => {
    const deck = await addCardUseCase.execute({
      playerId: player.id,
      cardName: 'Mountain',
      quantity: 20,
    });

    expect(deck.totalCards).toBe(20);
    expect(deck.deck[0].quantity).toBe(20);
  });

  it('should throw DeckLimitExceededError when exceeding the 60-card deck limit', async () => {
    await addCardUseCase.execute({
      playerId: player.id,
      cardName: 'Mountain',
      quantity: 40,
    });
    await addCardUseCase.execute({
      playerId: player.id,
      cardName: 'Island',
      quantity: 20,
    });

    await expect(
      addCardUseCase.execute({
        playerId: player.id,
        cardName: 'Lightning Bolt',
        quantity: 1,
      }),
    ).rejects.toThrow(DeckLimitExceededError);
  });

  it('should throw PlayerNotFoundError when player does not exist', async () => {
    await expect(
      addCardUseCase.execute({
        playerId: '00000000-0000-0000-0000-000000000000',
        cardName: 'Lightning Bolt',
        quantity: 1,
      }),
    ).rejects.toThrow(PlayerNotFoundError);
  });

  it('should throw ScryfallCardNotFoundError when card is not found on Scryfall', async () => {
    await expect(
      addCardUseCase.execute({
        playerId: player.id,
        cardName: 'Non Existent Card XYZ',
        quantity: 1,
      }),
    ).rejects.toThrow(ScryfallCardNotFoundError);
  });

  it('should remove partial and full card quantities from deck', async () => {
    const added = await addCardUseCase.execute({
      playerId: player.id,
      cardName: 'Lightning Bolt',
      quantity: 4,
    });
    const cardId = added.deck[0].card.id;

    const afterPartial = await removeCardUseCase.execute({
      playerId: player.id,
      cardId,
      quantity: 1,
    });
    expect(afterPartial.totalCards).toBe(3);

    const afterFull = await removeCardUseCase.execute({
      playerId: player.id,
      cardId,
    });
    expect(afterFull.totalCards).toBe(0);
    expect(afterFull.deck).toHaveLength(0);
  });

  it('should throw CardNotInDeckError when trying to remove a card not in deck', async () => {
    await expect(
      removeCardUseCase.execute({
        playerId: player.id,
        cardId: '00000000-0000-0000-0000-000000000001',
      }),
    ).rejects.toThrow(CardNotInDeckError);
  });
});
