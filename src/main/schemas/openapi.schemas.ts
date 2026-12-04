export const scryfallCardResponseSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    name: { type: 'string', example: 'Black Lotus' },
    manaCost: { type: 'string', example: '{0}' },
    cmc: { type: 'number', example: 0 },
    typeLine: { type: 'string', example: 'Artifact' },
    oracleText: { type: 'string' },
    colors: { type: 'array', items: { type: 'string' } },
    rarity: { type: 'string', example: 'rare' },
    set: { type: 'string', example: 'LEA' },
    power: { type: 'string' },
    toughness: { type: 'string' },
    imageUrl: { type: 'string', format: 'uri' },
    scryfallUri: { type: 'string', format: 'uri' },
  },
  required: ['id', 'name', 'manaCost', 'cmc', 'typeLine', 'colors', 'rarity', 'set'],
};

export const playerResponseSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    name: { type: 'string', example: 'Jace Beleren' },
    email: { type: 'string', format: 'email', example: 'jace@ravnica.org' },
    role: { type: 'string', enum: ['PLAYER', 'ADMIN'], example: 'PLAYER' },
    totalCards: { type: 'number', example: 0 },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
  required: ['id', 'name', 'email', 'role', 'totalCards', 'createdAt', 'updatedAt'],
};

export const authResponseSchema = {
  type: 'object',
  properties: {
    accessToken: { type: 'string', description: 'JWT Bearer Access Token' },
    refreshToken: { type: 'string', description: 'JWT Refresh Token' },
    player: playerResponseSchema,
  },
  required: ['accessToken', 'refreshToken', 'player'],
};

export const playerDeckResponseSchema = {
  type: 'object',
  properties: {
    playerId: { type: 'string', format: 'uuid' },
    playerName: { type: 'string', example: 'Jace Beleren' },
    playerEmail: { type: 'string', example: 'jace@ravnica.org' },
    totalCards: { type: 'number', example: 4 },
    deck: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          card: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              name: { type: 'string' },
              manaCost: { type: 'string' },
              cmc: { type: 'number' },
              typeLine: { type: 'string' },
              colors: { type: 'array', items: { type: 'string' } },
              rarity: { type: 'string' },
              set: { type: 'string' },
              imageUrl: { type: 'string' },
            },
          },
          quantity: { type: 'number', example: 4 },
        },
      },
    },
  },
};

export const registerRouteSchema = {
  summary: 'Register a new Planeswalker account with encrypted password',
  description:
    'Creates a new player account storing a bcrypt password hash (never exposed in JSON).',
  tags: ['Auth'],
  body: {
    type: 'object',
    required: ['name', 'email', 'password'],
    properties: {
      name: { type: 'string', example: 'Liliana Vess' },
      email: { type: 'string', format: 'email', example: 'liliana@innistrad.org' },
      password: { type: 'string', minLength: 6, example: 'SecretPlaneswalker123!' },
    },
  },
  response: {
    201: playerResponseSchema,
  },
};

export const loginRouteSchema = {
  summary: 'Authenticate and receive JWT Access & Refresh Tokens',
  description: 'Validates credentials and returns a JWT Bearer Access Token and Refresh Token.',
  tags: ['Auth'],
  body: {
    type: 'object',
    required: ['email', 'password'],
    properties: {
      email: { type: 'string', format: 'email', example: 'liliana@innistrad.org' },
      password: { type: 'string', example: 'SecretPlaneswalker123!' },
    },
  },
  response: {
    200: authResponseSchema,
  },
};

export const refreshTokenRouteSchema = {
  summary: 'Renew JWT Access Token using Refresh Token',
  description: 'Validates the refresh token and issues a fresh pair of Access and Refresh tokens.',
  tags: ['Auth'],
  body: {
    type: 'object',
    required: ['refreshToken'],
    properties: {
      refreshToken: { type: 'string' },
    },
  },
  response: {
    200: authResponseSchema,
  },
};

export const searchScryfallRouteSchema = {
  summary: 'Search card directly on official Scryfall API',
  description:
    'Queries the official public Scryfall API in real time and returns formatted card DTO.',
  tags: ['Scryfall Gateway'],
  querystring: {
    type: 'object',
    required: ['name'],
    properties: {
      name: { type: 'string', description: 'Name of the card to search' },
    },
  },
  response: {
    200: scryfallCardResponseSchema,
  },
};

export const listPlayersRouteSchema = {
  summary: 'List all registered players',
  description: 'Retrieves all registered players with summary of their card counts (safe DTO).',
  tags: ['Players'],
  response: {
    200: {
      type: 'array',
      items: playerResponseSchema,
    },
  },
};

export const createPlayerRouteSchema = {
  summary: 'Register new Player / Planeswalker in database',
  description: 'Creates a new player record in the relational database.',
  tags: ['Players'],
  body: {
    type: 'object',
    required: ['name', 'email'],
    properties: {
      name: { type: 'string', example: 'Chandra Nalaar' },
      email: { type: 'string', format: 'email', example: 'chandra@kaladesh.org' },
    },
  },
  response: {
    201: playerResponseSchema,
  },
};

export const addCardToDeckRouteSchema = {
  summary: 'Add card to player deck',
  description:
    'Fetches card from Scryfall API, validates deck rules (max 60 cards, max 4 copies of non-basic land), and persists card to player deck.',
  tags: ['Players'],
  params: {
    type: 'object',
    required: ['playerId'],
    properties: {
      playerId: { type: 'string', format: 'uuid', description: 'Player UUID' },
    },
  },
  body: {
    type: 'object',
    required: ['cardName'],
    properties: {
      cardName: { type: 'string', example: 'Lightning Bolt' },
      quantity: { type: 'number', minimum: 1, default: 1, example: 4 },
    },
  },
  response: {
    201: playerDeckResponseSchema,
  },
};

export const getPlayerDeckRouteSchema = {
  summary: "Get player's active deck",
  description: "Lists all cards and quantities currently in the player's active deck.",
  tags: ['Players'],
  params: {
    type: 'object',
    required: ['playerId'],
    properties: {
      playerId: { type: 'string', format: 'uuid', description: 'Player UUID' },
    },
  },
  response: {
    200: playerDeckResponseSchema,
  },
};

export const getMyDeckRouteSchema = {
  summary: "Get authenticated player's active deck (JWT)",
  description: 'Returns the deck belonging to the player identified by the JWT Bearer token.',
  tags: ['Me (Authenticated)'],
  security: [{ bearerAuth: [] }],
  response: {
    200: playerDeckResponseSchema,
  },
};

export const addCardToMyDeckRouteSchema = {
  summary: 'Add card to authenticated player deck (JWT)',
  description:
    'Protected route. Extracts playerId from JWT Bearer token, fetches card from Scryfall, validates MTG rules, and adds card to deck.',
  tags: ['Me (Authenticated)'],
  security: [{ bearerAuth: [] }],
  body: {
    type: 'object',
    required: ['cardName'],
    properties: {
      cardName: { type: 'string', example: 'Lightning Bolt' },
      quantity: { type: 'number', minimum: 1, default: 1, example: 1 },
    },
  },
  response: {
    201: playerDeckResponseSchema,
  },
};

export const removeCardFromMyDeckRouteSchema = {
  summary: 'Remove card from authenticated player deck (JWT)',
  description:
    'Protected route. Only the authenticated deck owner can remove a card from their own deck.',
  tags: ['Me (Authenticated)'],
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['cardId'],
    properties: {
      cardId: { type: 'string', format: 'uuid', description: 'Card UUID to remove' },
    },
  },
  querystring: {
    type: 'object',
    properties: {
      quantity: {
        type: 'number',
        minimum: 1,
        description: 'Optional quantity to remove (omitting removes all copies of the card)',
      },
    },
  },
  response: {
    200: playerDeckResponseSchema,
  },
};

export const updatePlayerRoleRouteSchema = {
  summary: 'Update player access role (RBAC: ADMIN only)',
  description:
    'Protected by JWT and RBAC. Only users with the ADMIN role can modify another player access role.',
  tags: ['Players'],
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid', description: 'Target Player UUID' },
    },
  },
  body: {
    type: 'object',
    required: ['role'],
    properties: {
      role: { type: 'string', enum: ['PLAYER', 'ADMIN'], example: 'ADMIN' },
    },
  },
  response: {
    200: playerResponseSchema,
  },
};
