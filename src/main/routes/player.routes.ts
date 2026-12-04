import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { IScryfallGateway } from '@domain/gateways/scryfall.gateway.interface';
import { makePlayerController } from '../factories/player.factory';
import { getTokenService } from '../factories/security.factory';
import { authorizeRoles, createAuthenticateMiddleware } from '../middlewares/auth.middleware';
import {
  addCardToDeckRouteSchema,
  addCardToMyDeckRouteSchema,
  createPlayerRouteSchema,
  getMyDeckRouteSchema,
  getPlayerDeckRouteSchema,
  listPlayersRouteSchema,
  removeCardFromMyDeckRouteSchema,
  updatePlayerRoleRouteSchema,
} from '../schemas/openapi.schemas';

export interface PlayerRoutesOptions {
  scryfallGateway?: IScryfallGateway;
}

export const playerRoutes: FastifyPluginAsync<PlayerRoutesOptions> = async (
  app: FastifyInstance,
  options: PlayerRoutesOptions,
) => {
  const controller = makePlayerController(options.scryfallGateway);
  const authenticate = createAuthenticateMiddleware(getTokenService());

  // Public / Catalog Player Endpoints
  app.get('/players', { schema: listPlayersRouteSchema }, controller.list);
  app.post('/players', { schema: createPlayerRouteSchema }, controller.create);
  app.post(
    '/players/:playerId/deck/cards',
    { schema: addCardToDeckRouteSchema },
    controller.addCard,
  );
  app.get('/players/:playerId/deck', { schema: getPlayerDeckRouteSchema }, controller.getDeck);

  // Authenticated Player Deck Endpoints (extracts playerId from JWT Bearer Token)
  app.get(
    '/me/deck',
    {
      preHandler: [authenticate],
      schema: getMyDeckRouteSchema,
    },
    controller.getMyDeck,
  );

  app.post(
    '/me/deck/cards',
    {
      preHandler: [authenticate],
      schema: addCardToMyDeckRouteSchema,
    },
    controller.addCardToMyDeck,
  );

  app.delete(
    '/me/deck/cards/:cardId',
    {
      preHandler: [authenticate],
      schema: removeCardFromMyDeckRouteSchema,
    },
    controller.removeCardFromMyDeck,
  );

  // RBAC Protected Endpoint: ADMIN only
  app.patch(
    '/players/:id/role',
    {
      preHandler: [authenticate, authorizeRoles('ADMIN')],
      schema: updatePlayerRoleRouteSchema,
    },
    controller.updateRole,
  );
};
