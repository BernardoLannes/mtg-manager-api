import { FastifyReply, FastifyRequest } from 'fastify';
import { LoginPlayerUseCase, RefreshTokenUseCase, RegisterPlayerUseCase } from '@application/index';
import {
  loginBodySchema,
  refreshTokenBodySchema,
  registerBodySchema,
} from '../schemas/zod/schemas';
import { validatePayload } from '../validators/zod.validator';

export class AuthController {
  constructor(
    private readonly registerPlayerUseCase: RegisterPlayerUseCase,
    private readonly loginPlayerUseCase: LoginPlayerUseCase,
    private readonly refreshTokenUseCase: RefreshTokenUseCase,
  ) {}

  public register = async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const body = validatePayload(registerBodySchema, request.body);
    const player = await this.registerPlayerUseCase.execute(body);
    reply.status(201).send(player);
  };

  public login = async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const body = validatePayload(loginBodySchema, request.body);
    const authResult = await this.loginPlayerUseCase.execute(body);
    reply.status(200).send(authResult);
  };

  public refresh = async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const body = validatePayload(refreshTokenBodySchema, request.body);
    const authResult = await this.refreshTokenUseCase.execute(body);
    reply.status(200).send(authResult);
  };
}
