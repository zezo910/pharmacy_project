import { INestApplication } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createWorld, CUSTOMER } from './fixtures.js';
import { createTestApp, resetDatabase } from './helpers.js';

// System testing (Chapter 8): the whole story through the real HTTP API and a
// real database, the way the customer and the pharmacist use the site:
//
//   customer searches → reserves → pharmacist logs in → sees it → Collected
//   → stock goes down.   (and the Cancel and "sold out → alternative" paths)
describe('System test: search → reserve → pharmacist collects / cancels (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let world: Awaited<ReturnType<typeof createWorld>>;
  const PASSWORD = 'near-pharmacist-pass';

  const http = () => request(app.getHttpServer());

  // Pharmacy that has Panadol nearest to the customer, as the customer sees it.
  async function nearestPanadol() {
    const res = await http().get('/search').query({ drug: 'Panadol', ...CUSTOMER }).expect(200);
    return res.body.results.find((r: any) => r.drug.name === 'Panadol');
  }

  async function loginAs(email: string) {
    const res = await http().post('/auth/login').send({ email, password: PASSWORD }).expect(200);
    return `Bearer ${res.body.accessToken}`;
  }

  async function stockOf(stockItemId: number) {
    return prisma.stockItem.findUniqueOrThrow({ where: { id: stockItemId } });
  }

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp());
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    world = await createWorld(prisma);
    const passwordHash = await bcrypt.hash(PASSWORD, 4); // low cost: tests only
    await prisma.pharmacist.createMany({
      data: [
        { name: 'Near Pharmacist', email: 'near@pharmalink.test', passwordHash, pharmacyId: world.near.id },
        { name: 'Far Pharmacist', email: 'far@pharmalink.test', passwordHash, pharmacyId: world.far.id },
      ],
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it('happy path: reserve 2 → pharmacist marks Collected → quantity goes down by 2', async () => {
    // 1. Customer searches and picks the nearest pharmacy.
    const nearest = await nearestPanadol();
    expect(nearest.pharmacy.name).toBe('Near Pharmacy');
    expect(nearest.available).toBe(3); // 5 in stock - 2 already reserved
    const before = await stockOf(nearest.stockItemId);

    // 2. Customer reserves 2 units with name + phone only.
    const reservation = await http()
      .post('/reservations')
      .send({ stockItemId: nearest.stockItemId, customerName: 'Mona Ali', customerPhone: '01012345678', quantity: 2 })
      .expect(201);
    expect(reservation.body).toMatchObject({ status: 'PENDING', quantity: 2 });
    expect(reservation.body.code).toMatch(/^PL-/);

    // The units are held: other customers now see only 1 available.
    expect((await nearestPanadol()).available).toBe(1);

    // 3. Pharmacist logs in and sees the reservation on the dashboard.
    const auth = await loginAs('near@pharmalink.test');
    const dashboard = await http().get('/pharmacy/reservations').set('Authorization', auth).expect(200);
    expect(dashboard.body.map((r: any) => r.code)).toContain(reservation.body.code);

    // 4. Customer arrives, pharmacist marks it Collected.
    await http()
      .patch(`/reservations/${reservation.body.id}/collect`)
      .set('Authorization', auth)
      .expect(200)
      .expect((res) => expect(res.body.status).toBe('COLLECTED'));

    // 5. Stock in the database went down; the hold is released.
    const after = await stockOf(nearest.stockItemId);
    expect(after.quantity).toBe(before.quantity - 2);
    expect(after.reserved).toBe(before.reserved);

    // It leaves the dashboard and can't be collected twice.
    const dashboardAfter = await http().get('/pharmacy/reservations').set('Authorization', auth).expect(200);
    expect(dashboardAfter.body.map((r: any) => r.code)).not.toContain(reservation.body.code);
    await http().patch(`/reservations/${reservation.body.id}/collect`).set('Authorization', auth).expect(409);
  });

  it('cancel path: reserve → pharmacist cancels → the units are available again', async () => {
    const nearest = await nearestPanadol();
    const before = await stockOf(nearest.stockItemId);

    const reservation = await http()
      .post('/reservations')
      .send({ stockItemId: nearest.stockItemId, customerName: 'Omar Said', customerPhone: '01123456789', quantity: 3 })
      .expect(201);

    // All 3 available units are held, so the nearest pharmacy disappears from search.
    expect(await nearestPanadol()).toMatchObject({ pharmacy: { name: 'Far Pharmacy' } });

    const auth = await loginAs('near@pharmalink.test');
    await http()
      .patch(`/reservations/${reservation.body.id}/cancel`)
      .set('Authorization', auth)
      .expect(200)
      .expect((res) => expect(res.body.status).toBe('CANCELLED'));

    expect(await stockOf(nearest.stockItemId)).toMatchObject({ quantity: before.quantity, reserved: before.reserved });
    expect(await nearestPanadol()).toMatchObject({ pharmacy: { name: 'Near Pharmacy' }, available: 3 });
  });

  it('sold out: once every Paramol is reserved, search suggests Panadol (same ingredient) instead', async () => {
    const before = await http().get('/search').query({ drug: 'Paramol', ...CUSTOMER }).expect(200);
    expect(before.body.results).toHaveLength(1);
    const [row] = before.body.results;

    // Someone reserves every unit left.
    await http()
      .post('/reservations')
      .send({ stockItemId: row.stockItemId, customerName: 'Bulk Buyer', customerPhone: '01234567890', quantity: row.available })
      .expect(201);

    // Next customer: no pharmacy has Paramol now → alternatives, nearest first.
    const after = await http().get('/search').query({ drug: 'Paramol', ...CUSTOMER }).expect(200);
    expect(after.body.results).toEqual([]);
    expect(after.body.alternatives.map((a: any) => [a.drug.name, a.pharmacy.name])).toEqual([
      ['Panadol', 'Near Pharmacy'],
      ['Panadol', 'Far Pharmacy'],
    ]);

    // Reserving more than what's left is refused and changes nothing.
    await http()
      .post('/reservations')
      .send({ stockItemId: row.stockItemId, customerName: 'Late Buyer', customerPhone: '01234567891', quantity: 1 })
      .expect(409);
  });

  it('security: no login → 401, and a pharmacist cannot touch another pharmacy\'s reservation', async () => {
    const nearest = await nearestPanadol();
    const reservation = await http()
      .post('/reservations')
      .send({ stockItemId: nearest.stockItemId, customerName: 'Mona Ali', customerPhone: '01012345678', quantity: 1 })
      .expect(201);

    await http().get('/pharmacy/reservations').expect(401);
    await http().patch(`/reservations/${reservation.body.id}/collect`).expect(401);
    await http().post('/auth/login').send({ email: 'near@pharmalink.test', password: 'wrong-password-123' }).expect(401);

    const farAuth = await loginAs('far@pharmalink.test');
    await http().patch(`/reservations/${reservation.body.id}/collect`).set('Authorization', farAuth).expect(404);
    expect(await stockOf(nearest.stockItemId)).toMatchObject({ quantity: 5, reserved: 3 });
  });
});
