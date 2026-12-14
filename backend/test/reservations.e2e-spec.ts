import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createWorld } from './fixtures.js';
import { createTestApp, resetDatabase } from './helpers.js';

describe('POST /reservations (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let world: Awaited<ReturnType<typeof createWorld>>;

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp());
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    world = await createWorld(prisma);
  });

  afterAll(async () => {
    await app.close();
  });

  const reserve = (body: Record<string, unknown>) =>
    request(app.getHttpServer()).post('/reservations').send(body);

  it('creates a reservation and holds the requested quantity', async () => {
    const stockBefore = await prisma.stockItem.findUniqueOrThrow({
      where: { pharmacyId_drugId: { pharmacyId: world.near.id, drugId: world.panadol.id } },
    });

    const response = await reserve({
      stockItemId: stockBefore.id,
      customerName: 'Mona Ali',
      customerPhone: '01012345678',
      quantity: 2,
    })
      .expect(201);

    expect(response.body).toMatchObject({
      customerName: 'Mona Ali',
      customerPhone: '01012345678',
      quantity: 2,
      status: 'PENDING',
      stockItemId: stockBefore.id,
    });
    expect(response.body.code).toMatch(/^PL-[A-F0-9]{12}$/);

    const [stockAfter, reservation] = await Promise.all([
      prisma.stockItem.findUniqueOrThrow({ where: { id: stockBefore.id } }),
      prisma.reservation.findUniqueOrThrow({ where: { id: response.body.id } }),
    ]);
    expect(stockAfter.quantity).toBe(stockBefore.quantity);
    expect(stockAfter.reserved).toBe(stockBefore.reserved + 2);
    expect(reservation.status).toBe('PENDING');
  });

  it('accepts numeric strings for stock item ID and quantity', async () => {
    const stockItem = await prisma.stockItem.findFirstOrThrow({
      where: { pharmacyId: world.near.id, drugId: world.panadol.id },
    });

    await reserve({
      stockItemId: String(stockItem.id),
      customerName: 'Mona Ali',
      customerPhone: '01012345678',
      quantity: '2',
    }).expect(201);
  });

  it('requires stockItemId and quantity', async () => {
    const customer = { customerName: 'Mona Ali', customerPhone: '01012345678' };

    await reserve({ ...customer, quantity: 1 }).expect(400);
    await reserve({ ...customer, stockItemId: 1 }).expect(400);
  });

  it.each([
    ['blank name', { stockItemId: 1, customerName: '   ', customerPhone: '01012345678', quantity: 1 }],
    [
      'name longer than 100 characters',
      { stockItemId: 1, customerName: 'a'.repeat(101), customerPhone: '01012345678', quantity: 1 },
    ],
    ['invalid phone', { stockItemId: 1, customerName: 'Mona', customerPhone: '12345', quantity: 1 }],
    ['zero quantity', { stockItemId: 1, customerName: 'Mona', customerPhone: '01012345678', quantity: 0 }],
    ['fractional quantity', { stockItemId: 1, customerName: 'Mona', customerPhone: '01012345678', quantity: 1.5 }],
    [
      'invalid stock item id',
      { stockItemId: 'not-an-id', customerName: 'Mona', customerPhone: '01012345678', quantity: 1 },
    ],
    [
      'boolean stock item id',
      { stockItemId: true, customerName: 'Mona', customerPhone: '01012345678', quantity: 1 },
    ],
    ['boolean quantity', { stockItemId: 1, customerName: 'Mona', customerPhone: '01012345678', quantity: true }],
    [
      'object stock item id',
      { stockItemId: { id: 1 }, customerName: 'Mona', customerPhone: '01012345678', quantity: 1 },
    ],
    ['array quantity', { stockItemId: 1, customerName: 'Mona', customerPhone: '01012345678', quantity: [1] }],
    [
      'stock item ID above the Prisma Int range',
      { stockItemId: 2_147_483_648, customerName: 'Mona', customerPhone: '01012345678', quantity: 1 },
    ],
    [
      'quantity above the Prisma Int range',
      { stockItemId: 1, customerName: 'Mona', customerPhone: '01012345678', quantity: 2_147_483_648 },
    ],
  ])('rejects %s with 400', async (_label, body) => {
    await reserve(body).expect(400);
  });

  it('returns 404 for an unknown stock item', async () => {
    await reserve({
      stockItemId: 99999,
      customerName: 'Mona Ali',
      customerPhone: '01012345678',
      quantity: 1,
    }).expect(404);
  });

  it('returns 409 and leaves stock unchanged when there is not enough available', async () => {
    const stockItem = await prisma.stockItem.findFirstOrThrow({
      where: { pharmacyId: world.near.id, drugId: world.panadol.id },
    });
    const before = { quantity: stockItem.quantity, reserved: stockItem.reserved };

    await reserve({
      stockItemId: stockItem.id,
      customerName: 'Mona Ali',
      customerPhone: '01012345678',
      quantity: 4,
    }).expect(409);

    const [after, reservations] = await Promise.all([
      prisma.stockItem.findUniqueOrThrow({ where: { id: stockItem.id } }),
      prisma.reservation.count(),
    ]);
    expect(after).toMatchObject(before);
    expect(reservations).toBe(0);
  });

  it('rolls back the stock update if reservation creation fails', async () => {
    await prisma.$executeRaw`DROP TRIGGER IF EXISTS f3_test_reject_reservation_insert ON "Reservation"`;
    await prisma.$executeRaw`DROP FUNCTION IF EXISTS f3_test_reject_reservation_insert()`;

    try {
      await prisma.$executeRaw`
        CREATE FUNCTION f3_test_reject_reservation_insert()
        RETURNS trigger
        LANGUAGE plpgsql
        AS $function$
        BEGIN
          RAISE EXCEPTION 'Intentional reservation insert failure from e2e test';
          RETURN NEW;
        END;
        $function$
      `;
      await prisma.$executeRaw`
        CREATE TRIGGER f3_test_reject_reservation_insert
        BEFORE INSERT ON "Reservation"
        FOR EACH ROW EXECUTE FUNCTION f3_test_reject_reservation_insert()
      `;

      const stockItem = await prisma.stockItem.findFirstOrThrow({
        where: { pharmacyId: world.near.id, drugId: world.panadol.id },
      });
      const before = { quantity: stockItem.quantity, reserved: stockItem.reserved };

      await reserve({
        stockItemId: stockItem.id,
        customerName: 'Mona Ali',
        customerPhone: '01012345678',
        quantity: 2,
      }).expect(500);

      const [after, reservations] = await Promise.all([
        prisma.stockItem.findUniqueOrThrow({ where: { id: stockItem.id } }),
        prisma.reservation.count(),
      ]);
      expect(after).toMatchObject(before);
      expect(reservations).toBe(0);
    } finally {
      await prisma.$executeRaw`DROP TRIGGER IF EXISTS f3_test_reject_reservation_insert ON "Reservation"`;
      await prisma.$executeRaw`DROP FUNCTION IF EXISTS f3_test_reject_reservation_insert()`;
    }
  });

  it('does not oversell when requests compete for the same remaining stock', async () => {
    const stockItem = await prisma.stockItem.findFirstOrThrow({
      where: { pharmacyId: world.near.id, drugId: world.panadol.id },
    });
    const body = {
      stockItemId: stockItem.id,
      customerName: 'Mona Ali',
      customerPhone: '01012345678',
      quantity: 2,
    };

    const responses = await Promise.all([reserve(body), reserve(body)]);

    expect(responses.map(({ status }) => status).sort()).toEqual([201, 409]);
    const [after, reservationCount] = await Promise.all([
      prisma.stockItem.findUniqueOrThrow({ where: { id: stockItem.id } }),
      prisma.reservation.count(),
    ]);
    expect(after.reserved).toBe(stockItem.reserved + 2);
    expect(after.quantity).toBe(stockItem.quantity);
    expect(reservationCount).toBe(1);
  });
});
