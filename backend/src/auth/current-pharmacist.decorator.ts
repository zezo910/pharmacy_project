import { createParamDecorator, UnauthorizedException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';

export interface AuthenticatedPharmacist {
  pharmacistId: number;
  pharmacyId: number;
}

export interface PharmacistRequest {
  headers: { authorization?: string };
  pharmacist?: AuthenticatedPharmacist;
}

export const CurrentPharmacist = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedPharmacist => {
    const pharmacist = context.switchToHttp().getRequest<PharmacistRequest>().pharmacist;
    if (!pharmacist) {
      throw new UnauthorizedException('Pharmacist authentication required');
    }
    return pharmacist;
  },
);
