import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createWorld, CUSTOMER } from './fixtures.js';
import { createTestApp, resetDatabase } from './helpers.js';

// Shop by Category (PR #27) through the real HTTP API and a real database.
//
// Test world (see fixtures.ts) plus two categories:
//   pain-fever:      Panadol, Paramol, Cataflam
//                    (Cataflam has 0 in stock, so 2 of 3 are available)
//   cough-cold:      Panadol Syrup
//   Olfen has no category.
describe('Categories (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let world: Awaited<ReturnType<typeof createWorld>>;

  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp());
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    world = await createWorld(prisma);
    const pain = await prisma.category.create({
      data: { name: 'Pain & Fever', slug: 'pain-fever', sortOrder: 2 },
    });
    const cough = await prisma.category.create({
      data: { name: 'Cough & Cold', slug: 'cough-cold', sortOrder: 1 },
    });
    await prisma.drug.updateMany({
      where: { id: { in: [world.panadol.id, world.paramol.id, world.cataflam.id] } },
      data: { categoryId: pain.id },
    });
    await prisma.drug.update({ where: { id: world.panadolSyrup.id }, data: { categoryId: cough.id } });
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /categories', () => {
    it('lists categories by sortOrder with how many drugs are available', async () => {
      const res = await http().get('/categories').expect(200);

      expect(res.body.map((c: any) => c.slug)).toEqual(['cough-cold', 'pain-fever']);
      const pain = res.body.find((c: any) => c.slug === 'pain-fever');
      expect(pain.drugCount).toBe(3);
      expect(pain.availableDrugCount).toBe(2); // Cataflam is out of stock
    });
  });

  describe('GET /categories/:slug/drugs', () => {
    it('returns each drug with its in-stock pharmacies, nearest first', async () => {
      const res = await http().get('/categories/pain-fever/drugs').query(CUSTOMER).expect(200);

      expect(res.body.category.slug).toBe('pain-fever');
      expect(res.body.drugs.map((d: any) => d.name)).toEqual(['Cataflam', 'Panadol', 'Paramol']);

      const panadol = res.body.drugs.find((d: any) => d.name === 'Panadol');
      // Empty Pharmacy has Panadol but all 4 are reserved, so it is not an option.
      expect(panadol.options.map((o: any) => o.pharmacy.name)).toEqual(['Near Pharmacy', 'Far Pharmacy']);
      expect(panadol.totalAvailable).toBe(3 + 20);
      expect(panadol.nearestDistanceKm).toBeCloseTo(2.7, 0);
      expect(panadol.startingPrice).toBe(54);
    });

    it('marks an out-of-stock drug as not available, with no options', async () => {
      const res = await http().get('/categories/pain-fever/drugs').expect(200);

      const cataflam = res.body.drugs.find((d: any) => d.name === 'Cataflam');
      expect(cataflam).toMatchObject({ available: false, totalAvailable: 0, startingPrice: null, options: [] });
    });

    it('has no distances when the customer location is not sent', async () => {
      const res = await http().get('/categories/pain-fever/drugs').expect(200);

      const panadol = res.body.drugs.find((d: any) => d.name === 'Panadol');
      expect(panadol.nearestDistanceKm).toBeNull();
      expect(panadol.options.every((o: any) => o.distanceKm === null)).toBe(true);
    });

    it('returns 404 for an unknown category', async () => {
      await http().get('/categories/no-such-category/drugs').expect(404);
    });
  });

  describe('GET /search with a category', () => {
    it('category only: returns the in-stock drugs of that category', async () => {
      const res = await http().get('/search').query({ category: 'cough-cold', ...CUSTOMER }).expect(200);

      expect(res.body.results.map((r: any) => r.drug.name)).toEqual(['Panadol Syrup']);
    });

    it('drug + category: only drugs that match both', async () => {
      const res = await http().get('/search').query({ drug: 'Panadol', category: 'pain-fever' }).expect(200);

      const names = new Set(res.body.results.map((r: any) => r.drug.name));
      expect(names).toEqual(new Set(['Panadol'])); // Panadol Syrup is in another category
    });

    it('returns 400 when neither a drug nor a category is sent', async () => {
      await http().get('/search').expect(400);
    });

    it('returns 400 for a category that is not a valid slug', async () => {
      await http().get('/search').query({ category: 'Pain Fever!' }).expect(400);
    });
  });
});
