import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

// Same shape the reservation service generates: PL- + 12 hex characters.
const CODE_PATTERN = /^PL-[A-F0-9]{12}$/;

// What the customer sees when they track their reservation. It never includes
// the customer's name or phone: anyone who has the code can open this page.
export interface TrackedReservation {
  code: string;
  status: 'PENDING' | 'COLLECTED' | 'CANCELLED' | 'EXPIRED';
  quantity: number;
  createdAt: Date;
  updatedAt: Date;
  drug: { name: string; strength: string; form: string };
  pharmacy: { name: string; address: string; phone: string | null; latitude: number; longitude: number };
}

// F9: the customer types their reservation code and sees its status.
@Injectable()
export class TrackingService {
  constructor(private readonly prisma: PrismaService) {}

  async track(rawCode: string): Promise<TrackedReservation> {
    // Customers may type it in lower case or with spaces: " pl-3f2a... ".
    const code = normalizeCode(rawCode);
    if (!CODE_PATTERN.test(code)) {
      throw new BadRequestException('A reservation code looks like PL-3F2A9B7C1D0E');
    }

    const reservation = await this.prisma.reservation.findUnique({
      where: { code },
      select: {
        code: true,
        status: true,
        quantity: true,
        createdAt: true,
        updatedAt: true,
        stockItem: {
          select: {
            drug: { select: { name: true, strength: true, form: true } },
            pharmacy: {
              select: { name: true, address: true, phone: true, latitude: true, longitude: true },
            },
          },
        },
      },
    });

    if (!reservation) {
      throw new NotFoundException(`No reservation with code ${code}`);
    }

    const { stockItem, ...rest } = reservation;
    return { ...rest, drug: stockItem.drug, pharmacy: stockItem.pharmacy };
  }
}

export function normalizeCode(rawCode: string): string {
  return rawCode.trim().toUpperCase();
}
