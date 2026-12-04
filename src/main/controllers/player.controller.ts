import { FastifyReply, FastifyRequest } from 'fastify';
import {
  AddCardToDeckUseCase,
  CreatePlayerUseCase,
  GetPlayerDeckUseCase,
  ListPlayersUseCase,
  RemoveCardFromDeckUseCase,
  UpdatePlayerRoleUseCase,
} from '@application/index';
import { UnauthorizedError } from '@domain/errors/domain.error';
import {
  addCardToDeckBodySchema,
  createPlayerBodySchema,
  playerIdParamSchema,
  playerParamsSchema,
  removeCardFromDeckParamsSchema,
  removeCardFromDeckQuerySchema,
  updatePlayerRoleBodySchema,
} from '../schemas/zod/schemas';
import { validatePayload } from '../validators/zod.validator';

export class PlayerController {
  constructor(
    private readonly createPlayerUseCase: CreatePlayerUseCase,
    private readonly listPlayersUseCase: ListPlayersUseCase,
    private readonly addCardToDeckUseCase: AddCardToDeckUseCase,
    private readonly getPlayerDeckUseCase: GetPlayerDeckUseCase,
    private readonly removeCardFromDeckUseCase: RemoveCardFromDeckUseCase,
    private readonly updatePlayerRoleUseCase: UpdatePlayerRoleUseCase,
  ) {}

  public list = async (_request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const players = await this.listPlayersUseCase.execute();
    reply.status(200).send(players);
  };

  public create = async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const body = validatePayload(createPlayerBodySchema, request.body);
    const player = await this.createPlayerUseCase.execute(body);
    reply.status(201).send(player);
  };

  public addCard = async (
    request: FastifyRequest<{ Params: { playerId: string } }>,
    reply: FastifyReply,
  ): Promise<void> => {
    const params = validatePayload(playerParamsSchema, request.params);
    const body = validatePayload(addCardToDeckBodySchema, request.body);

    const deck = await this.addCardToDeckUseCase.execute({
      playerId: params.playerId,
      cardName: body.cardName,
      quantity: body.quantity,
    });

    reply.status(201).send(deck);
  };

  public getDeck = async (
    request: FastifyRequest<{ Params: { playerId: string } }>,
    reply: FastifyReply,
  ): Promise<void> => {
    const params = validatePayload(playerParamsSchema, request.params);
    const deck = await this.getPlayerDeckUseCase.execute(params.playerId);
    reply.status(200).send(deck);
  };

  // Protected route: uses authenticated player ID extracted from JWT token
  public addCardToMyDeck = async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    if (!request.authUser) {
      throw new UnauthorizedError();
    }

    const body = validatePayload(addCardToDeckBodySchema, request.body);

    const deck = await this.addCardToDeckUseCase.execute({
      playerId: request.authUser.sub,
      cardName: body.cardName,
      quantity: body.quantity,
    });

    reply.status(201).send(deck);
  };

  // Protected route: fetches authenticated player's own deck
  public getMyDeck = async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    if (!request.authUser) {
      throw new UnauthorizedError();
    }

    const deck = await this.getPlayerDeckUseCase.execute(request.authUser.sub);
    reply.status(200).send(deck);
  };

  // Protected route: only the authenticated owner can remove cards from their own deck
  public removeCardFromMyDeck = async (
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void> => {
    if (!request.authUser) {
      throw new UnauthorizedError();
    }

    const params = validatePayload(removeCardFromDeckParamsSchema, request.params);
    const query = validatePayload(removeCardFromDeckQuerySchema, request.query ?? {});

    const deck = await this.removeCardFromDeckUseCase.execute({
      playerId: request.authUser.sub,
      cardId: params.cardId,
      quantity: query.quantity,
    });

    reply.status(200).send(deck);
  };

  // Protected by RBAC: ADMIN only
  public updateRole = async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const params = validatePayload(playerIdParamSchema, request.params);
    const body = validatePayload(updatePlayerRoleBodySchema, request.body);

    const updatedPlayer = await this.updatePlayerRoleUseCase.execute({
      playerId: params.id,
      role: body.role,
    });

    reply.status(200).send(updatedPlayer);
  };
}
