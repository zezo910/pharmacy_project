import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

// Starts the whole app, configured like production.
export async function createTestApp() {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app: INestApplication = moduleRef.createNestApplication();
  setupApp(app);
  await app.init();
  return { app, prisma: app.get(PrismaService) };
}

// Empties every table so each test starts from a known state.
export async function resetDatabase(prisma: PrismaService) {
  await prisma.$executeRaw`TRUNCATE "Reservation", "Pharmacist", "StockItem", "Drug", "Category", "ActiveIngredient", "Pharmacy" RESTART IDENTITY CASCADE`;
}
