import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AuthModule } from './auth/auth.module.js';
import { CategoriesModule } from './categories/categories.module.js';
import { CustomerAuthModule } from './customer-auth/customer-auth.module.js';
import { DrugsModule } from './drugs/drugs.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ReservationsModule } from './reservations/reservations.module.js';
import { TrackingModule } from './tracking/tracking.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    DrugsModule,
    CategoriesModule,
    ReservationsModule,
    AuthModule,
    CustomerAuthModule,
    TrackingModule,
  ],
  controllers: [AppController],
})
export class AppModule {}