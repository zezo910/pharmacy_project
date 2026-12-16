import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { PharmacistAuthGuard } from './pharmacist-auth.guard.js';

@Module({
  controllers: [AuthController],
  providers: [AuthService, PharmacistAuthGuard],
  exports: [AuthService, PharmacistAuthGuard],
})
export class AuthModule {}
