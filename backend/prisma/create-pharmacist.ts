import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

async function main() {
  const email = process.env.PHARMACIST_EMAIL?.trim().toLowerCase();
  const name = process.env.PHARMACIST_NAME?.trim() ?? 'Demo Pharmacist';
  const password = process.env.PHARMACIST_PASSWORD;
  const pharmacyId = Number(process.env.PHARMACIST_PHARMACY_ID);
  const url = process.env.DATABASE_URL;

  if (!url) throw new Error('DATABASE_URL is missing');
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Set a valid PHARMACIST_EMAIL');
  if (!password || password.length < 12 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('Password must have at least 12 characters and at most 72 UTF-8 bytes');
  }
  if (!Number.isInteger(pharmacyId) || pharmacyId < 1) throw new Error('Set a positive PHARMACIST_PHARMACY_ID');

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    const pharmacy = await prisma.pharmacy.findUnique({ where: { id: pharmacyId } });
    if (!pharmacy) throw new Error('Pharmacy does not exist');
    const existing = await prisma.pharmacist.findUnique({ where: { email } });
    if (existing) throw new Error('Email already exists. No changes were made.');
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.pharmacist.create({
      data: { name, email, passwordHash, pharmacyId },
      select: { id: true, email: true, pharmacyId: true },
    });
    console.log('Pharmacist account created:', user);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Account creation failed');
  process.exitCode = 1;
});
