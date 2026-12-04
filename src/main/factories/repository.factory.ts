import { ICardRepository } from '@domain/repositories/card.repository.interface';
import { IPlayerRepository } from '@domain/repositories/player.repository.interface';
import { InMemoryCardRepository } from '@infrastructure/repositories/in-memory-card.repository';
import { InMemoryPlayerRepository } from '@infrastructure/repositories/in-memory-player.repository';
import { PrismaCardRepository } from '@infrastructure/repositories/prisma-card.repository';
import { PrismaPlayerRepository } from '@infrastructure/repositories/prisma-player.repository';
import { env } from '../config/env';

const inMemoryCardRepo = new InMemoryCardRepository();
const inMemoryPlayerRepo = new InMemoryPlayerRepository();

const prismaCardRepo = new PrismaCardRepository();
const prismaPlayerRepo = new PrismaPlayerRepository();

export function getCardRepository(): ICardRepository {
  return env.USE_PRISMA ? prismaCardRepo : inMemoryCardRepo;
}

export function getPlayerRepository(): IPlayerRepository {
  return env.USE_PRISMA ? prismaPlayerRepo : inMemoryPlayerRepo;
}

export function getInMemoryRepositories(): {
  cardRepository: InMemoryCardRepository;
  playerRepository: InMemoryPlayerRepository;
} {
  return {
    cardRepository: inMemoryCardRepo,
    playerRepository: inMemoryPlayerRepo,
  };
}
