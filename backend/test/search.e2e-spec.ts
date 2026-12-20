import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createWorld, CUSTOMER } from './fixtures.js';
import { createTestApp, resetDatabase } from './helpers.js';

// F1: search a drug and get the nearest pharmacies that have it.
describe('GET /search (e2e)', () => {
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

  const search = (query: Record<string, string | number>) =>
    request(app.getHttpServer()).get('/search').query(query);

  it('returns pharmacies that have Panadol, nearest first', async () => {
    const res = await search({ drug: 'Panadol', ...CUSTOMER }).expect(200);

    const panadolRows = res.body.results.filter((r: any) => r.drug.name === 'Panadol');
    expect(panadolRows.map((r: any) => r.pharmacy.name)).toEqual(['Near Pharmacy', 'Far Pharmacy']);
    expect(panadolRows[0].distanceKm).toBeCloseTo(2.7, 0);
    expect(panadolRows[1].distanceKm).toBeCloseTo(22.7, 0);
  });

  it('gives what the map needs: coordinates, available units, price, stock id', async () => {
    const res = await search({ drug: 'Panadol', ...CUSTOMER }).expect(200);
    const near = res.body.results.find((r: any) => r.pharmacy.name === 'Near Pharmacy' && r.drug.name === 'Panadol');

    expect(near).toMatchObject({
      pharmacy: { latitude: 30.0201, longitude: 30.9806 },
      drug: { name: 'Panadol', activeIngredient: 'Paracetamol', strength: '500 mg' },
      available: 3, // 5 in stock - 2 reserved
      price: 54,
    });
    expect(near.stockItemId).toEqual(expect.any(Number));
  });

  it('hides a pharmacy whose units are all reserved', async () => {
    const res = await search({ drug: 'Panadol', ...CUSTOMER }).expect(200);
    expect(res.body.results.map((r: any) => r.pharmacy.name)).not.toContain('Empty Pharmacy');
  });

  it('matches part of the name, any letter case', async () => {
    const res = await search({ drug: 'pana', ...CUSTOMER }).expect(200);
    expect(res.body.matchedDrugs.map((d: any) => d.name)).toEqual(['Panadol', 'Panadol Syrup']);
  });

  it('works without a location (no distance)', async () => {
    const res = await search({ drug: 'Panadol' }).expect(200);
    expect(res.body.results.length).toBeGreaterThan(0);
    expect(res.body.results.every((r: any) => r.distanceKm === null)).toBe(true);
  });

  it('returns empty results for a drug we do not know', async () => {
    const res = await search({ drug: 'Xyzzy', ...CUSTOMER }).expect(200);
    expect(res.body).toMatchObject({ query: 'Xyzzy', matchedDrugs: [], results: [] });
  });

  // Partition testing: invalid inputs are rejected with 400.
  it.each([
    ['no drug name or category', { ...CUSTOMER }],
    ['a 1-letter drug name', { drug: 'P', ...CUSTOMER }],
    ['latitude above 90', { drug: 'Panadol', lat: 91, lng: 30 }],
    ['longitude below -180', { drug: 'Panadol', lat: 30, lng: -181 }],
    ['latitude that is not a number', { drug: 'Panadol', lat: 'abc', lng: 30 }],
  ])('rejects %s with 400', async (_label, query) => {
    await search(query).expect(400);
  });

  it('keeps the world unchanged (search never writes)', async () => {
    const before = await prisma.stockItem.findMany({ orderBy: { id: 'asc' } });
    await search({ drug: 'Panadol', ...CUSTOMER }).expect(200);
    const after = await prisma.stockItem.findMany({ orderBy: { id: 'asc' } });
    expect(after).toEqual(before);
    expect(world.panadol.id).toBeDefined();
  });
});
