import { randomBytes } from 'node:crypto';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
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

  private async createWithCodeRetry(dto: CreateReservationDto, attemptsRemaining: number): Promise<Reservation> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const stockItem = await tx.stockItem.findUnique({
          where: { id: dto.stockItemId },
          select: { id: true, quantity: true, reserved: true },
        });

        if (!stockItem) {
          throw new NotFoundException(`Stock item ${dto.stockItemId} not found`);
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
          throw new ConflictException('Stock changed while creating the reservation; please try again');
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

function isUniqueConstraintError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';
}
