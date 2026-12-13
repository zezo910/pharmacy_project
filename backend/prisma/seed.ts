// Demo data for local development and the live demo.
// Run: npm run db:seed   (it empties the tables first)
// Prices and quantities are made up for the demo.
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  await prisma.$executeRaw`TRUNCATE "Reservation", "Pharmacist", "StockItem", "Drug", "ActiveIngredient", "Pharmacy" RESTART IDENTITY CASCADE`;

  // Pharmacies around Sheikh Zayed, 6th of October and Dokki.
  const [shifa, amal, nour, hayah, dawaa] = await Promise.all(
    [
      { name: 'El Shifa Pharmacy', address: 'Sheikh Zayed, 1st District', latitude: 30.0444, longitude: 30.9763, phone: '01000000001' },
      { name: 'El Amal Pharmacy', address: 'Sheikh Zayed, Arkan area', latitude: 30.0201, longitude: 30.9806, phone: '01000000002' },
      { name: 'Nour Pharmacy', address: '6th of October, 2nd District', latitude: 29.9737, longitude: 30.9431, phone: '01000000003' },
      { name: 'El Hayah Pharmacy', address: '6th of October, Hosary Square', latitude: 29.9668, longitude: 30.9248, phone: '01000000004' },
      { name: 'Dawaa Pharmacy', address: 'Dokki, Tahrir Street', latitude: 30.0385, longitude: 31.2123, phone: '01000000005' },
    ].map((data) => prisma.pharmacy.create({ data })),
  );

  const ingredient = (name: string) => prisma.activeIngredient.create({ data: { name } });
  const [paracetamol, diclofenac, ibuprofen] = await Promise.all([
    ingredient('Paracetamol'),
    ingredient('Diclofenac Potassium'),
    ingredient('Ibuprofen'),
  ]);

  const drug = (name: string, activeIngredientId: number, strength: string, form: string) =>
    prisma.drug.create({ data: { name, activeIngredientId, strength, form } });
  const [panadol, paramol, abimol, cataflam, olfen, brufen] = await Promise.all([
    drug('Panadol', paracetamol.id, '500 mg', 'tablet'),
    drug('Paramol', paracetamol.id, '500 mg', 'tablet'),
    drug('Abimol', paracetamol.id, '500 mg', 'tablet'),
    drug('Cataflam', diclofenac.id, '50 mg', 'tablet'),
    drug('Olfen', diclofenac.id, '50 mg', 'tablet'),
    drug('Brufen', ibuprofen.id, '400 mg', 'tablet'),
  ]);

  const stock = (pharmacyId: number, drugId: number, quantity: number, price: number) => ({ pharmacyId, drugId, quantity, price });
  await prisma.stockItem.createMany({
    data: [
      // Panadol: in stock in October and Dokki only.
      stock(shifa.id, panadol.id, 0, 54),
      stock(nour.id, panadol.id, 3, 54),
      stock(hayah.id, panadol.id, 7, 54),
      stock(dawaa.id, panadol.id, 20, 54),
      // Same active ingredient as Panadol.
      stock(shifa.id, paramol.id, 12, 22),
      stock(amal.id, abimol.id, 5, 18),
      // Cataflam is out of stock everywhere, so the app suggests Olfen.
      stock(shifa.id, cataflam.id, 0, 66),
      stock(amal.id, olfen.id, 9, 45),
      stock(nour.id, brufen.id, 6, 48),
    ],
  });

  console.log('Seeded 5 pharmacies, 3 active ingredients, 6 drugs and their stock.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
