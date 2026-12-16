import { Test } from '@nestjs/testing';
import type { ExecutionContext, INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PharmacistAuthGuard } from '../auth/pharmacist-auth.guard.js';
import type { PharmacistRequest } from '../auth/current-pharmacist.decorator.js';
import { ReservationsController } from './reservations.controller.js';
import { ReservationsService } from './reservations.service.js';

describe('ReservationsController', () => {
  const pharmacist = { pharmacistId: 8, pharmacyId: 23 };
  const service = {
    create: vi.fn(),
    listPending: vi.fn(),
    collect: vi.fn(),
    cancel: vi.fn(),
  };
  const guard = {
    canActivate: vi.fn((context: ExecutionContext) => {
      const currentRequest = context
        .switchToHttp()
        .getRequest<PharmacistRequest>();
      currentRequest.pharmacist = pharmacist;
      return true;
    }),
  };

  let app: INestApplication | undefined;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ReservationsController],
      providers: [{ provide: ReservationsService, useValue: service }],
    })
      .overrideGuard(PharmacistAuthGuard)
      .useValue(guard)
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('lists reservations for the authenticated pharmacist pharmacy', async () => {
    const reservations = [{ id: 5, status: 'PENDING' }];
    service.listPending.mockResolvedValue(reservations);

    await request(app!.getHttpServer())
      .get('/pharmacy/reservations')
      .expect(200)
      .expect(reservations);

    expect(guard.canActivate).toHaveBeenCalledOnce();
    expect(service.listPending).toHaveBeenCalledWith(pharmacist.pharmacyId);
  });

  it('collects using the route reservation ID and authenticated pharmacy ID', async () => {
    const reservation = { id: 5, status: 'COLLECTED' };
    service.collect.mockResolvedValue(reservation);

    await request(app!.getHttpServer())
      .patch('/reservations/5/collect')
      .expect(200)
      .expect(reservation);

    expect(guard.canActivate).toHaveBeenCalledOnce();
    expect(service.collect).toHaveBeenCalledWith(5, pharmacist.pharmacyId);
  });

  it('cancels using the route reservation ID and authenticated pharmacy ID', async () => {
    const reservation = { id: 5, status: 'CANCELLED' };
    service.cancel.mockResolvedValue(reservation);

    await request(app!.getHttpServer())
      .patch('/reservations/5/cancel')
      .expect(200)
      .expect(reservation);

    expect(guard.canActivate).toHaveBeenCalledOnce();
    expect(service.cancel).toHaveBeenCalledWith(5, pharmacist.pharmacyId);
  });

  it('rejects a non-integer reservation ID with 400 before calling the service', async () => {
    await request(app!.getHttpServer())
      .patch('/reservations/not-an-id/collect')
      .expect(400);

    expect(service.collect).not.toHaveBeenCalled();
  });

  it('creates a reservation without invoking the pharmacist guard', async () => {
    const dto = {
      stockItemId: 4,
      customerName: 'Mona Ali',
      customerPhone: '01012345678',
      quantity: 1,
    };
    const reservation = { id: 9, code: 'PL-123456789ABC', status: 'PENDING' };
    service.create.mockResolvedValue(reservation);

    await request(app!.getHttpServer())
      .post('/reservations')
      .send(dto)
      .expect(201)
      .expect(reservation);

    expect(guard.canActivate).not.toHaveBeenCalled();
    expect(service.create).toHaveBeenCalledWith(dto);
  });
});
