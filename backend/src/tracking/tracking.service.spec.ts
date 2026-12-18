import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { normalizeCode, TrackingService } from './tracking.service.js';

describe('TrackingService', () => {
  const row = {
    code: 'PL-3F2A9B7C1D0E',
    status: 'PENDING',
    quantity: 2,
    createdAt: new Date('2026-12-18T10:00:00Z'),
    updatedAt: new Date('2026-12-18T10:00:00Z'),
    stockItem: {
      drug: { name: 'Panadol', strength: '500 mg', form: 'tablet' },
      pharmacy: { name: 'Dawaa Pharmacy', address: 'Dokki', phone: '0100', latitude: 30.03, longitude: 31.21 },
    },
  };

  function setup(found: object | null) {
    const prisma = { reservation: { findUnique: vi.fn().mockResolvedValue(found) } };
    return { service: new TrackingService(prisma as unknown as PrismaService), prisma };
  }

  it('returns status, drug and pharmacy for a known code', async () => {
    const { service } = setup(row);

    const tracked = await service.track('PL-3F2A9B7C1D0E');

    expect(tracked).toEqual({
      code: 'PL-3F2A9B7C1D0E',
      status: 'PENDING',
      quantity: 2,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      drug: row.stockItem.drug,
      pharmacy: row.stockItem.pharmacy,
    });
  });

  it('never asks the database for the customer name or phone', async () => {
    const { service, prisma } = setup(row);

    await service.track('PL-3F2A9B7C1D0E');

    const { select } = prisma.reservation.findUnique.mock.calls[0][0];
    expect(select).not.toHaveProperty('customerName');
    expect(select).not.toHaveProperty('customerPhone');
  });

  it('accepts a code typed in lower case with spaces', async () => {
    const { service, prisma } = setup(row);

    await service.track('  pl-3f2a9b7c1d0e ');

    expect(prisma.reservation.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { code: 'PL-3F2A9B7C1D0E' } }),
    );
  });

  it('returns 404 for a code that does not exist', async () => {
    const { service } = setup(null);

    await expect(service.track('PL-000000000000')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns 400 for something that is not a code, without querying the database', async () => {
    const { service, prisma } = setup(row);

    await expect(service.track('hello')).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.reservation.findUnique).not.toHaveBeenCalled();
  });

  it('normalizeCode trims and upper-cases', () => {
    expect(normalizeCode(' pl-abc ')).toBe('PL-ABC');
  });
});
