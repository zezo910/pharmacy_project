import { INestApplication } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createWorld } from './fixtures.js';
import { createTestApp, resetDatabase } from './helpers.js';

// F9: the customer tracks a reservation by its code, through the real API.
describe('GET /reservations/track/:code (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let world: Awaited<ReturnType<typeof createWorld>>;
  const PASSWORD = 'near-pharmacist-pass';

  const http = () => request(app.getHttpServer());

  async function reservePanadolAtNear(quantity = 1): Promise<{ id: number; code: string }> {
    const stock = await prisma.stockItem.findUniqueOrThrow({
      where: { pharmacyId_drugId: { pharmacyId: world.near.id, drugId: world.panadol.id } },
    });
    const res = await http()
      .post('/reservations')
      .send({ stockItemId: stock.id, customerName: 'Mona Ali', customerPhone: '01012345678', quantity })
      .expect(201);
    return res.body;
  }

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

  it('shows a new reservation as PENDING with its drug and pharmacy', async () => {
    const { code } = await reservePanadolAtNear(2);

    const res = await http().get(`/reservations/track/${code}`).expect(200);

    expect(res.body).toMatchObject({
      code,
      status: 'PENDING',
      quantity: 2,
      drug: { name: 'Panadol' },
      pharmacy: { name: 'Near Pharmacy' },
    });
  });

  it('does not reveal the customer name or phone', async () => {
    const { code } = await reservePanadolAtNear();

    const res = await http().get(`/reservations/track/${code}`).expect(200);

    expect(JSON.stringify(res.body)).not.toContain('Mona Ali');
    expect(JSON.stringify(res.body)).not.toContain('01012345678');
  });

  it('shows CANCELLED after the pharmacist cancels it', async () => {
    const { id, code } = await reservePanadolAtNear();
    await prisma.pharmacist.create({
      data: {
        name: 'Near Pharmacist',
        email: 'near@pharmalink.test',
        passwordHash: await bcrypt.hash(PASSWORD, 4), // low cost: tests only
        pharmacyId: world.near.id,
      },
    });
    const login = await http()
      .post('/auth/login')
      .send({ email: 'near@pharmalink.test', password: PASSWORD })
      .expect(200);
    await http()
      .patch(`/reservations/${id}/cancel`)
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(200);

    const res = await http().get(`/reservations/track/${code}`).expect(200);

    expect(res.body.status).toBe('CANCELLED');
  });

  it('accepts the code in lower case', async () => {
    const { code } = await reservePanadolAtNear();

    await http().get(`/reservations/track/${code.toLowerCase()}`).expect(200);
  });

  it('returns 404 for an unknown code and 400 for something that is not a code', async () => {
    await http().get('/reservations/track/PL-000000000000').expect(404);
    await http().get('/reservations/track/hello').expect(400);
  });
});
