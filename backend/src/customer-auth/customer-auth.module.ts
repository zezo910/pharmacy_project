import { Module } from '@nestjs/common';
import { CustomerAttemptGuard } from './customer-attempt.guard.js';
import { CustomerAuthController } from './customer-auth.controller.js';
import { CustomerAuthService } from './customer-auth.service.js';

@Module({
  controllers: [CustomerAuthController],
  providers: [CustomerAuthService, CustomerAttemptGuard],
})
export class CustomerAuthModule {}
