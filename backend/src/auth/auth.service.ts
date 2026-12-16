import { Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaService } from '../prisma/prisma.service.js';
import type { LoginDto } from './dto/login.dto.js';

// A valid cost-12 hash, used to avoid skipping password verification for unknown accounts.
const DUMMY_HASH = '$2b$12$RLKiy1ZmC8Vxd8JIvvBcluLaBu5sz1.arUXEe8mGdL4H.Cwn6hIXO';
export const JWT_ISSUER = 'pharmalink';
export const JWT_AUDIENCE = 'pharmalink-pharmacist';

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async login(dto: LoginDto) {
    if (Buffer.byteLength(dto.password, 'utf8') > 72) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const pharmacist = await this.prisma.pharmacist.findUnique({
      where: { email: dto.email.trim().toLowerCase() },
      select: { id: true, name: true, email: true, pharmacyId: true, passwordHash: true },
    });

    const valid = await bcrypt.compare(dto.password, pharmacist?.passwordHash ?? DUMMY_HASH)
      .catch(() => false);
    if (!pharmacist || !valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const secret = process.env.JWT_SECRET;
    if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
      throw new ServiceUnavailableException('Authentication is not configured');
    }

    const accessToken = jwt.sign(
      { role: 'pharmacist', pharmacyId: pharmacist.pharmacyId },
      secret,
      {
        algorithm: 'HS256',
        subject: String(pharmacist.id),
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
        expiresIn: '1h',
      },
    );

    return {
      accessToken,
      pharmacist: {
        id: pharmacist.id,
        name: pharmacist.name,
        email: pharmacist.email,
        pharmacyId: pharmacist.pharmacyId,
      },
    };
  }
}
