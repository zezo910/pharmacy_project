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
  await prisma.$executeRaw`TRUNCATE "Reservation", "Pharmacist", "StockItem", "Drug", "Category", "ActiveIngredient", "Pharmacy" RESTART IDENTITY CASCADE`;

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

  const category = (
    name: string,
    slug: string,
    description: string,
    icon: string,
    sortOrder: number,
  ) => prisma.category.create({ data: { name, slug, description, icon, sortOrder } });

  const [painFever, coldFlu, digestive, vitamins, skinCare, allergy] = await Promise.all([
    category('Pain & Fever', 'pain-fever', 'Pain relievers and fever reducers', 'pill', 1),
    category('Cold & Flu', 'cold-flu', 'Relief for cold and flu symptoms', 'thermometer', 2),
    category('Digestive Health', 'digestive-health', 'Stomach and digestion care', 'stomach', 3),
    category('Vitamins & Supplements', 'vitamins-supplements', 'Daily vitamins and supplements', 'vitamin', 4),
    category('Skin Care', 'skin-care', 'Creams and skin treatments', 'cream', 5),
    category('Allergy', 'allergy', 'Allergy and hay fever relief', 'allergy', 6),
  ]);

  const ingredient = (name: string) => prisma.activeIngredient.create({ data: { name } });
  const [
    paracetamol,
    diclofenac,
    ibuprofen,
    coldFormula,
    nifuroxazide,
    domperidone,
    multivitamins,
    ascorbicAcid,
    dexpanthenol,
    fusidicAcid,
    cetirizine,
    loratadine,
  ] = await Promise.all([
    ingredient('Paracetamol'),
    ingredient('Diclofenac Potassium'),
    ingredient('Ibuprofen'),
    ingredient('Paracetamol + Pseudoephedrine'),
    ingredient('Nifuroxazide'),
    ingredient('Domperidone'),
    ingredient('Multivitamins'),
    ingredient('Ascorbic Acid'),
    ingredient('Dexpanthenol'),
    ingredient('Fusidic Acid'),
    ingredient('Cetirizine'),
    ingredient('Loratadine'),
  ]);

  const drug = (
    name: string,
    activeIngredientId: number,
    categoryId: number,
    strength: string,
    form: string,
  ) => prisma.drug.create({ data: { name, activeIngredientId, categoryId, strength, form } });

  const [
    panadol,
    paramol,
    abimol,
    cataflam,
    olfen,
    brufen,
    congestal,
    antinal,
    motilium,
    centrum,
    vitaminC,
    panthenol,
    fucidin,
    zyrtec,
    claritine,
  ] = await Promise.all([
    drug('Panadol', paracetamol.id, painFever.id, '500 mg', 'tablet'),
    drug('Paramol', paracetamol.id, painFever.id, '500 mg', 'tablet'),
    drug('Abimol', paracetamol.id, painFever.id, '500 mg', 'tablet'),
    drug('Cataflam', diclofenac.id, painFever.id, '50 mg', 'tablet'),
    drug('Olfen', diclofenac.id, painFever.id, '50 mg', 'tablet'),
    drug('Brufen', ibuprofen.id, painFever.id, '400 mg', 'tablet'),
    drug('Congestal', coldFormula.id, coldFlu.id, '650 mg / 60 mg', 'tablet'),
    drug('Antinal', nifuroxazide.id, digestive.id, '200 mg', 'capsule'),
    drug('Motilium', domperidone.id, digestive.id, '10 mg', 'tablet'),
    drug('Centrum', multivitamins.id, vitamins.id, '1 tablet', 'tablet'),
    drug('Vitamin C', ascorbicAcid.id, vitamins.id, '1000 mg', 'effervescent tablet'),
    drug('Panthenol', dexpanthenol.id, skinCare.id, '5%', 'cream'),
    drug('Fucidin', fusidicAcid.id, skinCare.id, '2%', 'cream'),
    drug('Zyrtec', cetirizine.id, allergy.id, '10 mg', 'tablet'),
    drug('Claritine', loratadine.id, allergy.id, '10 mg', 'tablet'),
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
      // One or more available drugs for every category.
      stock(shifa.id, congestal.id, 8, 42),
      stock(amal.id, antinal.id, 10, 36),
      stock(nour.id, motilium.id, 7, 58),
      stock(hayah.id, centrum.id, 15, 320),
      stock(shifa.id, vitaminC.id, 25, 95),
      stock(amal.id, panthenol.id, 18, 65),
      stock(dawaa.id, fucidin.id, 4, 110),
      stock(nour.id, zyrtec.id, 9, 75),
      stock(hayah.id, claritine.id, 11, 68),
    ],
  });

  console.log('Seeded 5 pharmacies, 6 categories, 12 active ingredients, 15 drugs and their stock.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());