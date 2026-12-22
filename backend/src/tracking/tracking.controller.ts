import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { ReservationsService } from '../reservations/reservations.service.js';
import { CancelReservationDto } from './dto/cancel-reservation.dto.js';
import { TrackingService } from './tracking.service.js';

@Controller()
export class TrackingController {
  constructor(
    private readonly tracking: TrackingService,
    private readonly reservations: ReservationsService,
  ) {}

  // Public on purpose: the customer has no account, only the code.
  @Get('reservations/track/:code')
  track(@Param('code') code: string) {
    return this.tracking.track(code);
  }

  // The phone number proves this is the customer who made the reservation.
  @Patch('reservations/track/:code/cancel')
  cancel(
    @Param('code') code: string,
    @Body() dto: CancelReservationDto,
  ) {
    return this.reservations.cancelByCustomer(code, dto.customerPhone);
  }
}