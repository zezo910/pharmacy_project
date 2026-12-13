import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createWorld, CUSTOMER } from './fixtures.js';
import { createTestApp, resetDatabase } from './helpers.js';

// F2: when no pharmacy has the drug, suggest one with the same active ingredient.
describe('Alternatives (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let world: Awaited<ReturnType<typeof createWorld>>;

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp());
    await resetDatabase(prisma);
    world = await createWorld(prisma);
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  describe('GET /search falls back to alternatives', () => {
    it('Cataflam is out of stock → suggests Olfen, nearest first', async () => {
      const res = await http().get('/search').query({ drug: 'Cataflam', ...CUSTOMER }).expect(200);

      expect(res.body.results).toEqual([]);
      expect(res.body.alternatives.map((a: any) => [a.drug.name, a.pharmacy.name])).toEqual([
        ['Olfen', 'Near Pharmacy'],
        ['Olfen', 'Far Pharmacy'],
      ]);
      expect(res.body.alternatives[0].drug.activeIngredient).toBe('Diclofenac Potassium');
    });

    it('Panadol is available → no alternatives are suggested', async () => {
      const res = await http().get('/search').query({ drug: 'Panadol', ...CUSTOMER }).expect(200);
      expect(res.body.results.length).toBeGreaterThan(0);
      expect(res.body.alternatives).toEqual([]);
    });

    it('unknown drug → no results and no alternatives', async () => {
      const res = await http().get('/search').query({ drug: 'Xyzzy' }).expect(200);
      expect(res.body.alternatives).toEqual([]);
    });
  });

  describe('GET /drugs/:id/alternatives', () => {
    it('Panadol 500 mg tablet → Paramol 500 mg tablet, not Panadol syrup', async () => {
      const res = await http().get(`/drugs/${world.panadol.id}/alternatives`).query(CUSTOMER).expect(200);

      const names = res.body.alternatives.map((a: any) => a.drug.name);
      expect(res.body.drug.name).toBe('Panadol');
      expect(names).toEqual(['Paramol']); // syrup has a different strength and form
    });

    it('never suggests the drug itself', async () => {
      const res = await http().get(`/drugs/${world.olfen.id}/alternatives`).expect(200);
      expect(res.body.alternatives.map((a: any) => a.drug.name)).not.toContain('Olfen');
    });

    it('skips equivalents that are out of stock', async () => {
      // Cataflam has 0 units, so it must not be suggested for Olfen.
      const res = await http().get(`/drugs/${world.olfen.id}/alternatives`).expect(200);
      expect(res.body.alternatives).toEqual([]);
    });

    it('returns 404 for a drug id that does not exist', async () => {
      await http().get('/drugs/999999/alternatives').expect(404);
    });

    it('returns 400 for an id that is not a number', async () => {
      await http().get('/drugs/abc/alternatives').expect(400);
    });
  });
});
