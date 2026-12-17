import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentPharmacist } from '../auth/current-pharmacist.decorator.js';
import type { AuthenticatedPharmacist } from '../auth/current-pharmacist.decorator.js';
import { PharmacistAuthGuard } from '../auth/pharmacist-auth.guard.js';
import { CreateReservationDto } from './dto/create-reservation.dto.js';
import { ReservationsService } from './reservations.service.js';

@Controller()
export class ReservationsController {
  constructor(private readonly reservations: ReservationsService) {}

  @Post('reservations')
  create(@Body() dto: CreateReservationDto) {
    return this.reservations.create(dto);
  }

  @Get('pharmacy/reservations')
  @UseGuards(PharmacistAuthGuard)
  listPending(@CurrentPharmacist() pharmacist: AuthenticatedPharmacist) {
    return this.reservations.listPending(pharmacist.pharmacyId);
  }

  @Patch('reservations/:id/collect')
  @UseGuards(PharmacistAuthGuard)
  collect(
    @Param('id', ParseIntPipe) id: number,
    @CurrentPharmacist() pharmacist: AuthenticatedPharmacist,
  ) {
    return this.reservations.collect(id, pharmacist.pharmacyId);
  }

  @Patch('reservations/:id/cancel')
  @UseGuards(PharmacistAuthGuard)
  cancel(
    @Param('id', ParseIntPipe) id: number,
    @CurrentPharmacist() pharmacist: AuthenticatedPharmacist,
  ) {
    return this.reservations.cancel(id, pharmacist.pharmacyId);
  }
}
