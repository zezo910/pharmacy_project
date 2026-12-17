import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateReservationDto } from './dto/create-reservation.dto.js';
import { ReservationsService } from './reservations.service.js';

describe('ReservationsService', () => {
  const dto: CreateReservationDto = {
    stockItemId: 7,
    customerName: 'Mona Ali',
    customerPhone: '01012345678',
    quantity: 2,
  };

  function setup(stockItem: object | null, updateCount = 1) {
    const tx = {
      stockItem: {
        findUnique: vi.fn().mockResolvedValue(stockItem),
        updateMany: vi.fn().mockResolvedValue({ count: updateCount }),
      },
      reservation: {
        create: vi.fn().mockResolvedValue({
          id: 1,
          ...dto,
          code: 'PL-123456789ABC',
          status: 'PENDING',
        }),
      },
    };
    const prisma = {
      $transaction: vi.fn((callback: (transaction: typeof tx) => unknown) =>
        callback(tx),
      ),
    };
    const service = new ReservationsService(prisma as unknown as PrismaService);
    return { service, prisma, tx };
  }

  it('creates a pending reservation and increments only reserved stock in a transaction', async () => {
    const { service, prisma, tx } = setup({ id: 7, quantity: 5, reserved: 1 });

    const reservation = await service.create(dto);

    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(tx.stockItem.updateMany).toHaveBeenCalledWith({
      where: { id: 7, quantity: 5, reserved: 1 },
      data: { reserved: { increment: 2 } },
    });
    expect(tx.reservation.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        customerName: dto.customerName,
        customerPhone: dto.customerPhone,
        quantity: dto.quantity,
        stockItemId: dto.stockItemId,
        code: expect.stringMatching(/^PL-[A-F0-9]{12}$/),
      }),
    });
    expect(reservation.status).toBe('PENDING');
  });

  it('returns 404 when the stock item does not exist', async () => {
    const { service, tx } = setup(null);

    await expect(service.create(dto)).rejects.toBeInstanceOf(NotFoundException);
    expect(tx.stockItem.updateMany).not.toHaveBeenCalled();
    expect(tx.reservation.create).not.toHaveBeenCalled();
  });

  it('returns 409 and makes no changes when available stock is insufficient', async () => {
    const { service, tx } = setup({ id: 7, quantity: 5, reserved: 4 });

    await expect(service.create(dto)).rejects.toBeInstanceOf(ConflictException);
    expect(tx.stockItem.updateMany).not.toHaveBeenCalled();
    expect(tx.reservation.create).not.toHaveBeenCalled();
  });

  it('returns 409 if another request changed stock after it was read', async () => {
    const { service, tx } = setup({ id: 7, quantity: 5, reserved: 1 }, 0);

    await expect(service.create(dto)).rejects.toBeInstanceOf(ConflictException);
    expect(tx.reservation.create).not.toHaveBeenCalled();
  });
});

describe('ReservationsService management methods', () => {
  const reservationId = 12;
  const pharmacyId = 4;
  const reservationQuantity = 2;

  type ManagedReservation = {
    id: number;
    code: string;
    customerName: string;
    customerPhone: string;
    quantity: number;
    status: 'PENDING' | 'COLLECTED' | 'CANCELLED' | 'EXPIRED';
    stockItemId: number;
    stockItem: { pharmacyId: number };
  };

  type StockUpdateArgs = {
    where: {
      id: number;
      pharmacyId: number;
      reserved: { gte: number };
      quantity?: { gte: number };
    };
    data: {
      reserved: { decrement: number };
      quantity?: { decrement: number };
    };
  };

  function setup(
    options: {
      reservation?: ManagedReservation | null;
      stockItem?: {
        id: number;
        pharmacyId: number;
        quantity: number;
        reserved: number;
      } | null;
      reservationUpdateCount?: number;
      pendingReservations?: unknown[];
    } = {},
  ) {
    const state = {
      reservation:
        options.reservation === undefined
          ? {
              id: reservationId,
              code: 'PL-123456789ABC',
              customerName: 'Mona Ali',
              customerPhone: '01012345678',
              quantity: reservationQuantity,
              status: 'PENDING' as const,
              stockItemId: 31,
              stockItem: { pharmacyId },
            }
          : options.reservation,
      stockItem:
        options.stockItem === undefined
          ? { id: 31, pharmacyId, quantity: 8, reserved: 2 }
          : options.stockItem,
    };
    const tx = {
      reservation: {
        findMany: vi.fn().mockResolvedValue([]),
        findUnique: vi.fn(async () =>
          state.reservation
            ? {
                id: state.reservation.id,
                status: state.reservation.status,
                quantity: state.reservation.quantity,
                stockItemId: state.reservation.stockItemId,
                stockItem: {
                  pharmacyId: state.reservation.stockItem.pharmacyId,
                },
              }
            : null,
        ),
        updateMany: vi.fn(
          async (args: {
            where: {
              id: number;
              status: 'PENDING';
              stockItem: { pharmacyId: number };
            };
            data: { status: 'COLLECTED' | 'CANCELLED' };
          }) => {
            if (
              !state.reservation ||
              state.reservation.id !== args.where.id ||
              state.reservation.status !== args.where.status ||
              state.reservation.stockItem.pharmacyId !==
                args.where.stockItem.pharmacyId
            ) {
              return { count: 0 };
            }
            if (options.reservationUpdateCount === 0) return { count: 0 };

            state.reservation.status = args.data.status;
            return { count: 1 };
          },
        ),
        findUniqueOrThrow: vi.fn(async () => state.reservation),
      },
      stockItem: {
        updateMany: vi.fn(async (args: StockUpdateArgs) => {
          const stock = state.stockItem;
          if (
            !stock ||
            stock.id !== args.where.id ||
            stock.pharmacyId !== args.where.pharmacyId ||
            stock.reserved < args.where.reserved.gte ||
            (args.where.quantity && stock.quantity < args.where.quantity.gte)
          ) {
            return { count: 0 };
          }

          stock.reserved -= args.data.reserved.decrement;
          if (args.data.quantity)
            stock.quantity -= args.data.quantity.decrement;
          return { count: 1 };
        }),
      },
    };
    const prisma = {
      $transaction: vi.fn(
        async (callback: (transaction: typeof tx) => Promise<unknown>) => {
          const reservationSnapshot = state.reservation
            ? {
                ...state.reservation,
                stockItem: { ...state.reservation.stockItem },
              }
            : null;
          const stockItemSnapshot = state.stockItem
            ? { ...state.stockItem }
            : null;

          try {
            return await callback(tx);
          } catch (error) {
            state.reservation = reservationSnapshot;
            state.stockItem = stockItemSnapshot;
            throw error;
          }
        },
      ),
      reservation: {
        findMany: vi.fn().mockResolvedValue(options.pendingReservations ?? []),
      },
    };

    return {
      service: new ReservationsService(prisma as unknown as PrismaService),
      prisma,
      tx,
      state,
    };
  }

  it('lists only pending reservations for the requested pharmacy in stable order', async () => {
    const { service, prisma } = setup();

    await service.listPending(pharmacyId);

    expect(prisma.reservation.findMany).toHaveBeenCalledWith({
      where: { status: 'PENDING', stockItem: { pharmacyId } },
      include: {
        stockItem: {
          select: {
            id: true,
            drug: {
              select: { id: true, name: true, strength: true, form: true },
            },
          },
        },
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
  });

  it('returns reservation and stock/drug details for pending reservations', async () => {
    const expected = [
      {
        id: reservationId,
        code: 'PL-123456789ABC',
        customerName: 'Mona Ali',
        customerPhone: '01012345678',
        quantity: reservationQuantity,
        status: 'PENDING',
        stockItemId: 31,
        createdAt: new Date('2026-12-14T10:00:00.000Z'),
        updatedAt: new Date('2026-12-14T10:00:00.000Z'),
        stockItem: {
          id: 31,
          drug: {
            id: 7,
            name: 'Panadol',
            strength: '500 mg',
            form: 'tablet',
          },
        },
      },
    ];
    const { service } = setup({ pendingReservations: expected });

    await expect(service.listPending(pharmacyId)).resolves.toEqual(expected);
  });

  it('collects a pending reservation and decrements quantity and reserved by its quantity', async () => {
    const { service, prisma, tx, state } = setup();

    const result = await service.collect(reservationId, pharmacyId);

    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(tx.reservation.updateMany).toHaveBeenCalledWith({
      where: {
        id: reservationId,
        status: 'PENDING',
        stockItem: { pharmacyId },
      },
      data: { status: 'COLLECTED' },
    });
    expect(tx.stockItem.updateMany).toHaveBeenCalledWith({
      where: {
        id: 31,
        pharmacyId,
        reserved: { gte: reservationQuantity },
        quantity: { gte: reservationQuantity },
      },
      data: {
        quantity: { decrement: reservationQuantity },
        reserved: { decrement: reservationQuantity },
      },
    });
    expect(result?.status).toBe('COLLECTED');
    expect(state.stockItem).toMatchObject({ quantity: 6, reserved: 0 });
  });

  it('cancels a pending reservation and decrements only reserved stock', async () => {
    const { service, tx, state } = setup();

    const result = await service.cancel(reservationId, pharmacyId);

    expect(tx.reservation.updateMany).toHaveBeenCalledWith({
      where: {
        id: reservationId,
        status: 'PENDING',
        stockItem: { pharmacyId },
      },
      data: { status: 'CANCELLED' },
    });
    expect(tx.stockItem.updateMany).toHaveBeenCalledWith({
      where: { id: 31, pharmacyId, reserved: { gte: reservationQuantity } },
      data: { reserved: { decrement: reservationQuantity } },
    });
    expect(result?.status).toBe('CANCELLED');
    expect(state.stockItem).toMatchObject({ quantity: 8, reserved: 0 });
  });

  it.each(['collect', 'cancel'] as const)(
    'returns 404 for a missing reservation on %s',
    async (action) => {
      const { service, tx } = setup({ reservation: null });

      await expect(
        service[action](reservationId, pharmacyId),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(tx.reservation.updateMany).not.toHaveBeenCalled();
      expect(tx.stockItem.updateMany).not.toHaveBeenCalled();
    },
  );

  it.each(['collect', 'cancel'] as const)(
    'returns 404 for a reservation from another pharmacy on %s',
    async (action) => {
      const otherPharmacyReservation = {
        id: reservationId,
        code: 'PL-123456789ABC',
        customerName: 'Mona Ali',
        customerPhone: '01012345678',
        quantity: reservationQuantity,
        status: 'PENDING' as const,
        stockItemId: 31,
        stockItem: { pharmacyId: pharmacyId + 1 },
      };
      const { service, tx } = setup({ reservation: otherPharmacyReservation });

      await expect(
        service[action](reservationId, pharmacyId),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(tx.reservation.updateMany).not.toHaveBeenCalled();
      expect(tx.stockItem.updateMany).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['collect', 'COLLECTED'],
    ['collect', 'CANCELLED'],
    ['cancel', 'COLLECTED'],
    ['cancel', 'CANCELLED'],
  ] as const)(
    '%s rejects an already %s reservation without changing stock',
    async (action, status) => {
      const reservation = {
        id: reservationId,
        code: 'PL-123456789ABC',
        customerName: 'Mona Ali',
        customerPhone: '01012345678',
        quantity: reservationQuantity,
        status,
        stockItemId: 31,
        stockItem: { pharmacyId },
      };
      const { service, tx, state } = setup({ reservation });
      const stockBefore = { ...state.stockItem };

      await expect(
        service[action](reservationId, pharmacyId),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(tx.reservation.updateMany).not.toHaveBeenCalled();
      expect(tx.stockItem.updateMany).not.toHaveBeenCalled();
      expect(state.stockItem).toEqual(stockBefore);
    },
  );

  it('rejects a concurrent transition when the conditional reservation update matches no row', async () => {
    const { service, tx } = setup({ reservationUpdateCount: 0 });

    await expect(
      service.collect(reservationId, pharmacyId),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(tx.stockItem.updateMany).not.toHaveBeenCalled();
  });

  it.each([
    ['collection', 'collect', { quantity: 1, reserved: 2 }],
    ['collection', 'collect', { quantity: 8, reserved: 1 }],
    ['cancellation', 'cancel', { quantity: 8, reserved: 1 }],
  ] as const)(
    'rolls back the reservation status when %s stock is insufficient',
    async (_label, action, stockItem) => {
      const { service, tx, state } = setup({
        stockItem: { id: 31, pharmacyId, ...stockItem },
      });
      const before = {
        status: state.reservation?.status,
        stockItem: state.stockItem ? { ...state.stockItem } : null,
      };

      await expect(
        service[action](reservationId, pharmacyId),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(tx.reservation.updateMany).toHaveBeenCalledOnce();
      expect(tx.stockItem.updateMany).toHaveBeenCalledOnce();
      expect(state.reservation?.status).toBe(before.status);
      expect(state.stockItem).toEqual(before.stockItem);
    },
  );

  it.each([
    [-2, 'collect'],
    [0, 'collect'],
    [-2, 'cancel'],
    [0, 'cancel'],
  ] as const)(
    'rejects invalid quantity %i before %s changes status or stock',
    async (quantity, action) => {
      const { service, tx, state } = setup({
        reservation: {
          id: reservationId,
          code: 'PL-123456789ABC',
          customerName: 'Mona Ali',
          customerPhone: '01012345678',
          quantity,
          status: 'PENDING',
          stockItemId: 31,
          stockItem: { pharmacyId },
        },
      });
      const stockBefore = state.stockItem ? { ...state.stockItem } : null;

      await expect(
        service[action](reservationId, pharmacyId),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(state.reservation?.status).toBe('PENDING');
      expect(tx.reservation.updateMany).not.toHaveBeenCalled();
      expect(tx.stockItem.updateMany).not.toHaveBeenCalled();
      expect(state.stockItem).toEqual(stockBefore);
    },
  );

  it.each(['collect', 'cancel'] as const)(
    'rejects fractional quantity before %s changes reservation or stock',
    async (action) => {
      const { service, tx, state } = setup({
        reservation: {
          id: reservationId,
          code: 'PL-123456789ABC',
          customerName: 'Mona Ali',
          customerPhone: '01012345678',
          quantity: 1.5,
          status: 'PENDING',
          stockItemId: 31,
          stockItem: { pharmacyId },
        },
      });
      const stockBefore = state.stockItem ? { ...state.stockItem } : null;

      await expect(
        service[action](reservationId, pharmacyId),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(state.reservation?.status).toBe('PENDING');
      expect(tx.reservation.updateMany).not.toHaveBeenCalled();
      expect(tx.stockItem.updateMany).not.toHaveBeenCalled();
      expect(state.stockItem).toEqual(stockBefore);
    },
  );

  it('rejects invalid reservation and pharmacy IDs', async () => {
    const { service, prisma } = setup();

    await expect(service.collect(0, pharmacyId)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(service.cancel(reservationId, -1)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(service.listPending(1.5)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
