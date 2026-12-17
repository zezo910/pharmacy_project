import { Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import jwt from 'jsonwebtoken';
import type { JwtPayload } from 'jsonwebtoken';
import { PrismaService } from '../prisma/prisma.service.js';
import { JWT_AUDIENCE, JWT_ISSUER } from './auth.service.js';
import type { PharmacistRequest } from './current-pharmacist.decorator.js';

@Injectable()
export class PharmacistAuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<PharmacistRequest>();
    const authorization = request.headers.authorization;
    const token = typeof authorization === 'string'
      ? /^Bearer ([^\s,]+)$/i.exec(authorization)?.[1]
      : undefined;

    if (!token) {
      throw new UnauthorizedException('Pharmacist authentication required');
    }

    const secret = process.env.JWT_SECRET;
    if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
      throw new ServiceUnavailableException('Authentication is not configured');
    }

    let payload: JwtPayload | string;
    try {
      payload = jwt.verify(token, secret, {
        algorithms: ['HS256'],
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }

    if (
      typeof payload === 'string' ||
      payload.role !== 'pharmacist' ||
      typeof payload.exp !== 'number' ||
      typeof payload.sub !== 'string' ||
      !/^[1-9]\d*$/.test(payload.sub)
    ) {
      throw new UnauthorizedException('Invalid pharmacist access token');
    }

    const pharmacistId = Number(payload.sub);
    if (!Number.isSafeInteger(pharmacistId) || pharmacistId > 2147483647) {
      throw new UnauthorizedException('Invalid pharmacist access token');
    }

    // Resolve the current account and pharmacy from the database, not request input
    // or the token's potentially outdated pharmacyId claim.
    const pharmacist = await this.prisma.pharmacist.findUnique({
      where: { id: pharmacistId },
      select: { id: true, pharmacyId: true },
    });
    if (!pharmacist) {
      throw new UnauthorizedException('Pharmacist account not found');
    }

    request.pharmacist = {
      pharmacistId: pharmacist.id,
      pharmacyId: pharmacist.pharmacyId,
    };
    return true;
  }
}
