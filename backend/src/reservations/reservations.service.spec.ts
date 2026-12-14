import { ConflictException, NotFoundException } from '@nestjs/common';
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
      $transaction: vi.fn((callback: (transaction: typeof tx) => unknown) => callback(tx)),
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
