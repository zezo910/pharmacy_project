// Adds the shop categories to a database that already has drugs (e.g. the live
// site) and links each drug to its category by active ingredient.
// Unlike `npm run db:seed`, it deletes nothing: pharmacies, stock, reservations
// and accounts stay as they are. Running it twice is safe.
// Run: npm run db:categories
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const categories = [
  {
    name: 'Pain & Fever',
    slug: 'pain-fever',
    description: 'Pain relievers and fever reducers',
    icon: 'pill',
    sortOrder: 1,
    ingredients: ['Paracetamol', 'Diclofenac Potassium', 'Ibuprofen', 'Ketoprofen'],
  },
  {
    name: 'Cold & Flu',
    slug: 'cold-flu',
    description: 'Relief for cold and flu symptoms',
    icon: 'thermometer',
    sortOrder: 2,
    ingredients: [
      'Paracetamol + Pseudoephedrine',
      'Xylometazoline HCl',
      'Oxymetazoline HCl',
      'Domiphen Bromide',
      'Butamirate Citrate',
      'Levodropropizine',
      'Ambroxol HCl',
      'Acetylcysteine',
    ],
  },
  {
    name: 'Digestive Health',
    slug: 'digestive-health',
    description: 'Stomach and digestion care',
    icon: 'stomach',
    sortOrder: 3,
    ingredients: [
      'Nifuroxazide',
      'Domperidone',
      'Famotidine',
      'Pantoprazole',
      'Omeprazole',
      'Esomeprazole',
      'Racecadotril',
      'Loperamide HCl',
      'Lactulose',
      'Docusate Sodium',
      'Mebeverine HCl',
      'Otilonium Bromide',
      'Hyoscine N-Butylbromide',
      'Simethicone',
    ],
  },
  {
    name: 'Vitamins & Supplements',
    slug: 'vitamins-supplements',
    description: 'Daily vitamins and supplements',
    icon: 'vitamin',
    sortOrder: 4,
    ingredients: ['Multivitamins', 'Ascorbic Acid'],
  },
  {
    name: 'Skin Care',
    slug: 'skin-care',
    description: 'Creams and skin treatments',
    icon: 'cream',
    sortOrder: 5,
    ingredients: ['Dexpanthenol', 'Fusidic Acid'],
  },
  {
    name: 'Allergy',
    slug: 'allergy',
    description: 'Allergy and hay fever relief',
    icon: 'allergy',
    sortOrder: 6,
    ingredients: [
      'Cetirizine',
      'Cetirizine Dihydrochloride',
      'Levocetirizine Dihydrochloride',
      'Loratadine',
      'Desloratadine',
      'Fexofenadine HCl',
      'Bilastine',
      'Ebastine',
      'Triamcinolone Acetonide',
      'Budesonide',
    ],
  },
];

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is missing');

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    await prisma.$transaction(async (tx) => {
      for (const { ingredients, ...category } of categories) {
        const drugs = { activeIngredient: { name: { in: ingredients } } };

        // An empty category would only show a button with no medicines.
        if ((await tx.drug.count({ where: drugs })) === 0) {
          console.log(`${category.name}: skipped, no matching drugs`);
          continue;
        }

        const { id } = await tx.category.upsert({
          where: { slug: category.slug },
          create: category,
          update: {},
        });
        // Only drugs without a category, so a manual choice is never overwritten.
        const linked = await tx.drug.updateMany({
          where: { ...drugs, categoryId: null },
          data: { categoryId: id },
        });
        console.log(`${category.name}: ${linked.count} drugs linked`);
      }
    }, { timeout: 60_000 });

    const left = await prisma.drug.count({ where: { categoryId: null } });
    console.log(`Done. Drugs without a category: ${left}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  // Never print the connection string.
  console.error('Adding categories failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
