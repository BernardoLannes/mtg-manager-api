import { beforeEach, describe, expect, it } from 'vitest';
import {
  CreateCardUseCase,
  DeleteCardUseCase,
  GetCardByIdUseCase,
  ListCardsUseCase,
  UpdateCardUseCase,
} from '@application/index';
import { CardAlreadyExistsError, CardNotFoundError } from '@domain/errors/domain.error';
import { InMemoryCardRepository } from '@infrastructure/repositories/in-memory-card.repository';

describe('Card Catalog Use Cases (Unit)', () => {
  let cardRepository: InMemoryCardRepository;
  let createCard: CreateCardUseCase;
  let listCards: ListCardsUseCase;
  let getCardById: GetCardByIdUseCase;
  let updateCard: UpdateCardUseCase;
  let deleteCard: DeleteCardUseCase;

  beforeEach(() => {
    cardRepository = new InMemoryCardRepository();
    createCard = new CreateCardUseCase(cardRepository);
    listCards = new ListCardsUseCase(cardRepository);
    getCardById = new GetCardByIdUseCase(cardRepository);
    updateCard = new UpdateCardUseCase(cardRepository);
    deleteCard = new DeleteCardUseCase(cardRepository);
  });

  it('should list seeded cards and filter by rarity', async () => {
    const all = await listCards.execute({});
    expect(all.length).toBeGreaterThanOrEqual(5);

    const rares = await listCards.execute({ rarity: 'rare' });
    expect(rares.every((c) => c.rarity === 'rare')).toBe(true);
  });

  it('should create, retrieve, update, and delete a card', async () => {
    const created = await createCard.execute({
      name: 'Sol Ring',
      manaCost: '{1}',
      cmc: 1,
      typeLine: 'Artifact',
      oracleText: '{T}: Add {C}{C}.',
      colors: [],
      rarity: 'uncommon',
      set: 'CMD',
    });

    expect(created.name).toBe('Sol Ring');

    const fetched = await getCardById.execute(created.id);
    expect(fetched.id).toBe(created.id);

    const updated = await updateCard.execute(created.id, { rarity: 'rare' });
    expect(updated.rarity).toBe('rare');

    await deleteCard.execute(created.id);
    await expect(getCardById.execute(created.id)).rejects.toThrow(CardNotFoundError);
  });

  it('should prevent duplicate card names', async () => {
    await expect(
      createCard.execute({
        name: 'Black Lotus',
        manaCost: '{0}',
        cmc: 0,
        typeLine: 'Artifact',
        colors: [],
        rarity: 'rare',
        set: 'LEA',
      }),
    ).rejects.toThrow(CardAlreadyExistsError);
  });
});
