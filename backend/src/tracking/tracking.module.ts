import { Module } from '@nestjs/common';
import { ReservationsModule } from '../reservations/reservations.module.js';
import { TrackingController } from './tracking.controller.js';
import { TrackingService } from './tracking.service.js';

@Module({
  imports: [ReservationsModule],
  controllers: [TrackingController],
  providers: [TrackingService],
})
export class TrackingModule {}