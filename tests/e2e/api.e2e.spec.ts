import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { FastifyInstance } from 'fastify';
import { Player } from '@domain/entities/player.entity';
import { ScryfallCardNotFoundError } from '@domain/errors/domain.error';
import { IScryfallGateway, ScryfallCardDto } from '@domain/gateways/scryfall.gateway.interface';
import { buildApp } from '@main/config/app';
import { getInMemoryRepositories } from '@main/factories/repository.factory';
import { getPasswordHasher } from '@main/factories/security.factory';

class FakeScryfallGateway implements IScryfallGateway {
  private readonly catalog: Record<string, ScryfallCardDto> = {
    'lightning bolt': {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Lightning Bolt',
      manaCost: '{R}',
      cmc: 1,
      typeLine: 'Instant',
      oracleText: 'Lightning Bolt deals 3 damage to any target.',
      colors: ['R'],
      rarity: 'common',
      set: 'LEA',
      imageUrl: 'https://cards.scryfall.io/normal/front/e/2/e2e-bolt.jpg',
    },
    'dark ritual': {
      id: '22222222-2222-4222-8222-222222222222',
      name: 'Dark Ritual',
      manaCost: '{B}',
      cmc: 1,
      typeLine: 'Instant',
      oracleText: 'Add {B}{B}{B}.',
      colors: ['B'],
      rarity: 'common',
      set: 'LEA',
      imageUrl: 'https://cards.scryfall.io/normal/front/e/2/e2e-ritual.jpg',
    },
  };

  public async searchCardByName(name: string): Promise<ScryfallCardDto> {
    const found = this.catalog[name.trim().toLowerCase()];
    if (!found) {
      throw new ScryfallCardNotFoundError(name);
    }
    return found;
  }
}

describe('MTG Manager API (E2E / Integration)', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = buildApp({
      scryfallGateway: new FakeScryfallGateway(),
      logger: false,
    });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    const { playerRepository } = getInMemoryRepositories();
    playerRepository.clear();
  });

  describe('Health & OWASP Security Headers', () => {
    it('GET /api/v1/health should return 200 and include Helmet OWASP headers', async () => {
      const response = await request(app.server).get('/api/v1/health');

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('ok');
      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(response.headers['x-frame-options']).toBeDefined();
    });
  });

  describe('Auth Flow (Register, Login, Refresh)', () => {
    it('should register, login, and refresh tokens without leaking passwordHash', async () => {
      // 1. Register
      const registerRes = await request(app.server).post('/api/v1/auth/register').send({
        name: 'Jace Beleren',
        email: 'jace@ravnica.org',
        password: 'MindSculptor123!',
      });

      expect(registerRes.status).toBe(201);
      expect(registerRes.body.email).toBe('jace@ravnica.org');
      expect(registerRes.body.role).toBe('PLAYER');
      expect(registerRes.body.passwordHash).toBeUndefined();

      // 2. Login with wrong password -> 401
      const wrongPassRes = await request(app.server).post('/api/v1/auth/login').send({
        email: 'jace@ravnica.org',
        password: 'WrongPassword!',
      });
      expect(wrongPassRes.status).toBe(401);

      // 3. Login with valid password -> 200 + Bearer Access & Refresh Tokens
      const loginRes = await request(app.server).post('/api/v1/auth/login').send({
        email: 'jace@ravnica.org',
        password: 'MindSculptor123!',
      });
      expect(loginRes.status).toBe(200);
      expect(loginRes.body.accessToken).toBeTruthy();
      expect(loginRes.body.refreshToken).toBeTruthy();
      expect(loginRes.body.player.passwordHash).toBeUndefined();

      // 4. Refresh token -> 200
      const refreshRes = await request(app.server).post('/api/v1/auth/refresh').send({
        refreshToken: loginRes.body.refreshToken,
      });
      expect(refreshRes.status).toBe(200);
      expect(refreshRes.body.accessToken).toBeTruthy();
    });
  });

  describe('Protected Deck Routes (/api/v1/me/deck)', () => {
    it('should block unauthenticated requests with 401', async () => {
      const res = await request(app.server)
        .post('/api/v1/me/deck/cards')
        .send({ cardName: 'Lightning Bolt', quantity: 1 });

      expect(res.status).toBe(401);
    });

    it('should allow authenticated player to add, list, and remove cards from their own deck', async () => {
      await request(app.server).post('/api/v1/auth/register').send({
        name: 'Chandra Nalaar',
        email: 'chandra@kaladesh.org',
        password: 'Fireball123!',
      });

      const loginRes = await request(app.server).post('/api/v1/auth/login').send({
        email: 'chandra@kaladesh.org',
        password: 'Fireball123!',
      });
      const token = loginRes.body.accessToken as string;

      // Add card to own deck via JWT
      const addRes = await request(app.server)
        .post('/api/v1/me/deck/cards')
        .set('Authorization', `Bearer ${token}`)
        .send({ cardName: 'Dark Ritual', quantity: 4 });

      expect(addRes.status).toBe(201);
      expect(addRes.body.totalCards).toBe(4);
      const cardId = addRes.body.deck[0].card.id as string;

      // Violate max 4 copies rule -> 422
      const violateRes = await request(app.server)
        .post('/api/v1/me/deck/cards')
        .set('Authorization', `Bearer ${token}`)
        .send({ cardName: 'Dark Ritual', quantity: 1 });
      expect(violateRes.status).toBe(422);

      // Get own deck -> 200
      const getDeckRes = await request(app.server)
        .get('/api/v1/me/deck')
        .set('Authorization', `Bearer ${token}`);
      expect(getDeckRes.status).toBe(200);
      expect(getDeckRes.body.totalCards).toBe(4);

      // Register another player and confirm they cannot remove Chandra's card
      await request(app.server).post('/api/v1/auth/register').send({
        name: 'Garruk Wildspeaker',
        email: 'garruk@shandalar.org',
        password: 'Beasts123!',
      });
      const garrukLogin = await request(app.server).post('/api/v1/auth/login').send({
        email: 'garruk@shandalar.org',
        password: 'Beasts123!',
      });
      const garrukDelete = await request(app.server)
        .delete(`/api/v1/me/deck/cards/${cardId}`)
        .set('Authorization', `Bearer ${garrukLogin.body.accessToken}`);
      expect(garrukDelete.status).toBe(404);

      // Owner removes 1 copy -> totalCards becomes 3
      const partialDelRes = await request(app.server)
        .delete(`/api/v1/me/deck/cards/${cardId}?quantity=1`)
        .set('Authorization', `Bearer ${token}`);
      expect(partialDelRes.status).toBe(200);
      expect(partialDelRes.body.totalCards).toBe(3);

      // Owner removes remaining copies -> totalCards becomes 0
      const fullDelRes = await request(app.server)
        .delete(`/api/v1/me/deck/cards/${cardId}`)
        .set('Authorization', `Bearer ${token}`);
      expect(fullDelRes.status).toBe(200);
      expect(fullDelRes.body.totalCards).toBe(0);
    });
  });

  describe('RBAC Authorization (PATCH /api/v1/players/:id/role)', () => {
    it('should forbid PLAYER role (403) and allow ADMIN role (200) to change player roles', async () => {
      // Create regular PLAYER via HTTP register
      const regRes = await request(app.server).post('/api/v1/auth/register').send({
        name: 'Ajani Goldmane',
        email: 'ajani@alara.org',
        password: 'Pridemate123!',
      });
      const targetPlayerId = regRes.body.id as string;

      const playerLogin = await request(app.server).post('/api/v1/auth/login').send({
        email: 'ajani@alara.org',
        password: 'Pridemate123!',
      });

      // Regular PLAYER tries to escalate own role -> 403 Forbidden
      const forbiddenRes = await request(app.server)
        .patch(`/api/v1/players/${targetPlayerId}/role`)
        .set('Authorization', `Bearer ${playerLogin.body.accessToken}`)
        .send({ role: 'ADMIN' });
      expect(forbiddenRes.status).toBe(403);

      // Seed an ADMIN account in repository
      const { playerRepository } = getInMemoryRepositories();
      const adminHash = await getPasswordHasher().hash('AdminSecret123!');
      const adminPlayer = new Player({
        name: 'Nicol Bolas',
        email: 'admin@multiverse.org',
        passwordHash: adminHash,
        role: 'ADMIN',
      });
      await playerRepository.create(adminPlayer);

      const adminLogin = await request(app.server).post('/api/v1/auth/login').send({
        email: 'admin@multiverse.org',
        password: 'AdminSecret123!',
      });

      // ADMIN promotes Ajani to ADMIN -> 200 OK
      const promoteRes = await request(app.server)
        .patch(`/api/v1/players/${targetPlayerId}/role`)
        .set('Authorization', `Bearer ${adminLogin.body.accessToken}`)
        .send({ role: 'ADMIN' });

      expect(promoteRes.status).toBe(200);
      expect(promoteRes.body.role).toBe('ADMIN');
    });
  });

  describe('Cards Catalog Endpoints (/api/v1/cards)', () => {
    it('should list cards and support creating a new card', async () => {
      const listRes = await request(app.server).get('/api/v1/cards');
      expect(listRes.status).toBe(200);
      expect(Array.isArray(listRes.body)).toBe(true);
      expect(listRes.body.length).toBeGreaterThanOrEqual(5);

      const createRes = await request(app.server).post('/api/v1/cards').send({
        name: 'Swords to Plowshares',
        manaCost: '{W}',
        cmc: 1,
        typeLine: 'Instant',
        oracleText: 'Exile target creature.',
        colors: ['W'],
        rarity: 'uncommon',
        set: 'LEA',
      });
      expect(createRes.status).toBe(201);
      expect(createRes.body.name).toBe('Swords to Plowshares');
    });
  });
});
