import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Reservation } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateReservationDto } from './dto/create-reservation.dto.js';

const CODE_GENERATION_ATTEMPTS = 3;

@Injectable()
export class ReservationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateReservationDto) {
    return this.createWithCodeRetry(dto, CODE_GENERATION_ATTEMPTS);
  }

  async listPending(pharmacyId: number) {
    assertPositiveId(pharmacyId, 'pharmacyId');

    return this.prisma.reservation.findMany({
      where: {
        status: 'PENDING',
        stockItem: { pharmacyId },
      },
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
  }

  collect(reservationId: number, pharmacyId: number): Promise<Reservation> {
    return this.transitionReservation(reservationId, pharmacyId, 'COLLECTED');
  }

  cancel(reservationId: number, pharmacyId: number): Promise<Reservation> {
    return this.transitionReservation(reservationId, pharmacyId, 'CANCELLED');
  }
  
  async cancelByCustomer(
  rawCode: string,
  customerPhone: string,
): Promise<{ code: string; status: 'CANCELLED' }> {
  const code = rawCode.trim().toUpperCase();

  if (!/^PL-[A-F0-9]{12}$/.test(code)) {
    throw new BadRequestException(
      'A reservation code looks like PL-3F2A9B7C1D0E',
    );
  }

  const reservation = await this.prisma.reservation.findUnique({
    where: { code },
    select: {
      id: true,
      code: true,
      customerPhone: true,
      status: true,
      stockItem: { select: { pharmacyId: true } },
    },
  });

  if (!reservation || reservation.customerPhone !== customerPhone) {
    throw new NotFoundException(
      'Reservation not found or phone number does not match',
    );
  }

  if (reservation.status !== 'PENDING') {
    throw new ConflictException(
      'Only a pending reservation can be cancelled',
    );
  }

  try {
    await this.transitionReservation(
      reservation.id,
      reservation.stockItem.pharmacyId,
      'CANCELLED',
    );
  } catch (error) {
    if (error instanceof ConflictException) {
      throw new ConflictException(
        'Only a pending reservation can be cancelled',
      );
    }
    throw error;
  }

  return { code: reservation.code, status: 'CANCELLED' };
}

  private async transitionReservation(
    reservationId: number,
    pharmacyId: number,
    status: 'COLLECTED' | 'CANCELLED',
  ): Promise<Reservation> {
    assertPositiveId(reservationId, 'reservationId');
    assertPositiveId(pharmacyId, 'pharmacyId');

    return this.prisma.$transaction(async (tx) => {
      const reservation = await tx.reservation.findUnique({
        where: { id: reservationId },
        select: {
          id: true,
          status: true,
          quantity: true,
          stockItemId: true,
          stockItem: { select: { pharmacyId: true } },
        },
      });

      if (!reservation || reservation.stockItem.pharmacyId !== pharmacyId) {
        throw new NotFoundException(`Reservation ${reservationId} not found`);
      }

      if (reservation.status !== 'PENDING') {
        throw new ConflictException(
          `Reservation ${reservationId} is not pending`,
        );
      }

      if (
        !Number.isInteger(reservation.quantity) ||
        reservation.quantity <= 0
      ) {
        throw new ConflictException(
          `Reservation ${reservationId} has an invalid quantity`,
        );
      }

      const transition = await tx.reservation.updateMany({
        where: {
          id: reservationId,
          status: 'PENDING',
          stockItem: { pharmacyId },
        },
        data: { status },
      });

      if (transition.count !== 1) {
        throw new ConflictException(
          `Reservation ${reservationId} is no longer pending`,
        );
      }

      const stockUpdate = await tx.stockItem.updateMany({
        where: {
          id: reservation.stockItemId,
          pharmacyId,
          reserved: { gte: reservation.quantity },
          ...(status === 'COLLECTED'
            ? { quantity: { gte: reservation.quantity } }
            : {}),
        },
        data:
          status === 'COLLECTED'
            ? {
                quantity: { decrement: reservation.quantity },
                reserved: { decrement: reservation.quantity },
              }
            : { reserved: { decrement: reservation.quantity } },
      });

      if (stockUpdate.count !== 1) {
        throw new ConflictException(
          'Stock changed or is inconsistent; reservation was not updated',
        );
      }

      return tx.reservation.findUniqueOrThrow({ where: { id: reservationId } });
    });
  }

  private async createWithCodeRetry(
    dto: CreateReservationDto,
    attemptsRemaining: number,
  ): Promise<Reservation> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const stockItem = await tx.stockItem.findUnique({
          where: { id: dto.stockItemId },
          select: { id: true, quantity: true, reserved: true },
        });

        if (!stockItem) {
          throw new NotFoundException(
            `Stock item ${dto.stockItemId} not found`,
          );
        }

        if (stockItem.quantity - stockItem.reserved < dto.quantity) {
          throw new ConflictException('Not enough stock available');
        }

        // Compare the values read above so only one concurrent request can reserve
        // against the same stock state.
        const updated = await tx.stockItem.updateMany({
          where: {
            id: stockItem.id,
            quantity: stockItem.quantity,
            reserved: stockItem.reserved,
          },
          data: { reserved: { increment: dto.quantity } },
        });

        if (updated.count !== 1) {
          throw new ConflictException(
            'Stock changed while creating the reservation; please try again',
          );
        }

        return tx.reservation.create({
          data: {
            code: `PL-${randomBytes(6).toString('hex').toUpperCase()}`,
            customerName: dto.customerName,
            customerPhone: dto.customerPhone,
            quantity: dto.quantity,
            stockItemId: stockItem.id,
          },
        });
      });
    } catch (error) {
      if (isUniqueConstraintError(error) && attemptsRemaining > 1) {
        return this.createWithCodeRetry(dto, attemptsRemaining - 1);
      }
      throw error;
    }
  }
}

function assertPositiveId(id: number, field: string): void {
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) {
    throw new BadRequestException(`${field} must be a positive integer`);
  }
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'P2002'
  );
}
