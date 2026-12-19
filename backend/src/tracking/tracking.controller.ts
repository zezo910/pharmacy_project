import { Controller, Get, Param } from '@nestjs/common';
import { TrackingService } from './tracking.service.js';

@Controller()
export class TrackingController {
  constructor(private readonly tracking: TrackingService) {}

  // Public on purpose: the customer has no account, only the code.
  @Get('reservations/track/:code')
  track(@Param('code') code: string) {
    return this.tracking.track(code);
  }
}
