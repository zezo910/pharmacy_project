// Additive nationwide demonstration seed. No database access without --apply.
// Medicine identity data: Egyptian Drug Authority OTC list, June 2026.
// Locations: governorate capital coordinates (PCGN Egypt Administrative Structure).
// All pharmacy identities, branch markers, inventory and prices are SYNTHETIC.
import { createHash } from 'node:crypto';

type City = [governorate: string, city: string, lat: number, lng: number];
const cities: City[] = [
  ['Cairo', 'Cairo', 30.025000, 31.237500],
  ['Giza', 'Giza', 30.008056, 31.210833],
  ['Alexandria', 'Alexandria', 31.200000, 29.900000],
  ['Dakahlia', 'Mansoura', 31.036389, 31.380556],
  ['Red Sea', 'Hurghada', 27.252778, 33.818056],
  ['Beheira', 'Damanhur', 31.039167, 30.469167],
  ['Faiyum', 'Faiyum', 29.310000, 30.841667],
  ['Gharbia', 'Tanta', 30.788333, 31.001944],
  ['Ismailia', 'Ismailia', 30.604167, 32.272222],
  ['Monufia', 'Shibin El Kom', 30.552500, 31.009167],
  ['Minya', 'Minya', 28.110000, 30.750278],
  ['Qalyubia', 'Banha', 30.466667, 31.183333],
  ['Luxor', 'Luxor', 25.696389, 32.645833],
  ['New Valley', 'Kharga', 25.451389, 30.546389],
  ['Sharqia', 'Zagazig', 30.587778, 31.501944],
  ['Suez', 'Suez', 29.973611, 32.526389],
  ['Aswan', 'Aswan', 24.093333, 32.906944],
  ['Assiut', 'Assiut', 27.180833, 31.183611],
  ['Beni Suef', 'Beni Suef', 29.074444, 31.097778],
  ['Port Said', 'Port Said', 31.256667, 32.284167],
  ['Damietta', 'Damietta', 31.416667, 31.816667],
  ['South Sinai', 'El Tor', 28.236389, 33.625278],
  ['Kafr El Sheikh', 'Kafr El Sheikh', 31.114167, 30.940000],
  ['Matrouh', 'Marsa Matrouh', 31.352500, 27.245278],
  ['Qena', 'Qena', 26.164167, 32.726667],
  ['North Sinai', 'El Arish', 31.131667, 33.798333],
  ['Sohag', 'Sohag', 26.556944, 31.694722],
];

type Product = [name: string, ingredient: string, strength: string, form: string];
// Single-ingredient products only, because the current Drug schema has one
// activeIngredientId. Keep different release mechanisms/forms distinct.
// Brand names and strengths are product identifiers, NOT dosing advice.
const products: Product[] = [
  ['Abimol', 'Paracetamol', '500 mg', 'tablet'],
  ['Cetal', 'Paracetamol', '500 mg', 'tablet'],
  ['Paragesic', 'Paracetamol', '500 mg', 'tablet'],
  ['Panadol Advance', 'Paracetamol', '500 mg', 'film-coated tablet'],
  ['Arkadolow', 'Paracetamol', '500 mg', 'film-coated tablet'],
  ['Doliprane', 'Paracetamol', '1000 mg', 'tablet'],
  ['Mashparadol', 'Paracetamol', '1000 mg', 'tablet'],
  ['Paragesic Forte', 'Paracetamol', '1000 mg', 'tablet'],
  ['Stopadol', 'Paracetamol', '500 mg', 'caplet'],
  ['Stopadol', 'Paracetamol', '1000 mg', 'tablet'],
  ['Cetal', 'Paracetamol', '1000 mg', 'tablet'],
  ['Brufen', 'Ibuprofen', '400 mg', 'tablet'], // existing project's broad form
  ['Brufen', 'Ibuprofen', '200 mg', 'sugar-coated tablet'],
  ['Flabu', 'Ibuprofen', '400 mg', 'film-coated tablet'],
  ['Ibuprofen-EVA Pharma', 'Ibuprofen', '200 mg', 'soft gelatin capsule'],
  ['Ibuprofen-EVA Pharma', 'Ibuprofen', '400 mg', 'soft gelatin capsule'],
  ['Fastum', 'Ketoprofen', '2.5%', 'topical gel'],
  ['Ketolgin', 'Ketoprofen', '2.5%', 'topical gel'],
  ['Ketofan', 'Ketoprofen', '2.5%', 'topical gel'],
  ['Nerhafluks', 'Famotidine', '20 mg', 'orodispersible film'],
  ['Rani-F', 'Famotidine', '20 mg', 'effervescent granules'],
  ['Novapantolix', 'Pantoprazole', '20 mg', 'delayed-release tablet'],
  ['Delpanto', 'Pantoprazole', '20 mg', 'enteric-coated tablet'],
  ['Controloc', 'Pantoprazole', '20 mg', 'gastro-resistant tablet'],
  ['Antopral', 'Pantoprazole', '20 mg', 'gastro-resistant tablet'],
  ['Perloc', 'Pantoprazole', '20 mg', 'delayed-release enteric-coated tablet'],
  ['Healsec', 'Omeprazole', '20 mg', 'enteric-coated pellet capsule'],
  ['Napizole', 'Omeprazole', '20 mg', 'enteric-coated pellet capsule'],
  ['Nexicure', 'Esomeprazole', '20 mg', 'film-coated pellet tablet'],
  ['Esomeprazole Eva Pharma', 'Esomeprazole', '20 mg', 'enteric-coated tablet'],
  ['Rasecasec', 'Racecadotril', '100 mg', 'hard capsule'],
  ['Imodium Instants', 'Loperamide HCl', '2 mg', 'orodispersible tablet'],
  ['Lactulose HEK', 'Lactulose', '67 g/100 ml', 'syrup'],
  ['Duphalac', 'Lactulose', '667 mg/ml', 'syrup'],
  ['Egycusate', 'Docusate Sodium', '20 mg/5 ml', 'syrup'],
  ['Mebefac', 'Mebeverine HCl', '200 mg', 'sustained-release film-coated tablet'],
  ['Duspatalin Retard', 'Mebeverine HCl', '200 mg', 'modified-release capsule'],
  ['Spasmomen', 'Otilonium Bromide', '40 mg', 'film-coated tablet'],
  ['Buscopan', 'Hyoscine N-Butylbromide', '10 mg', 'sugar-coated tablet'],
  ['Spasulance', 'Simethicone', '62.5 mg', 'orodispersible film'],
  ['Flaticon', 'Simethicone', '62.5 mg', 'oral strip'],
  ['Trimcopent', 'Triamcinolone Acetonide', '55 mcg/spray', 'metered nasal spray'],
  ['Otrivin', 'Xylometazoline HCl', '1 mg/ml', 'nasal drops'],
  ['Otrivin', 'Xylometazoline HCl', '0.5 mg/ml', 'nasal drops'],
  ['Otrivin', 'Xylometazoline HCl', '0.1%', 'nasal spray'],
  ['Normifrin', 'Oxymetazoline HCl', '0.5 mg/ml', 'nasal spray'],
  ['Oxymet', 'Oxymetazoline HCl', '0.5 mg/ml', 'nasal drops'],
  ['Oxymet', 'Oxymetazoline HCl', '0.25 mg/ml', 'nasal drops'],
  ['Otrivin Baby Saline', 'Sodium Chloride', '7.4 mg/ml', 'nasal drops'],
  ['Rhinocort Aqua', 'Budesonide', '64 mcg/dose', 'nasal spray'],
  ['Meclizigo', 'Meclizine HCl', '25 mg', 'oral dissolvable film'],
  ['Lergicare', 'Levocetirizine Dihydrochloride', '5 mg', 'film-coated tablet'],
  ['Levoctivan', 'Levocetirizine Dihydrochloride', '5 mg', 'film-coated tablet'],
  ['Levcet', 'Levocetirizine Dihydrochloride', '5 mg', 'melt-in-mouth tablet'],
  ['Floracerta', 'Levocetirizine Dihydrochloride', '5 mg', 'orodispersible tablet'],
  ['Histazine-1', 'Cetirizine Dihydrochloride', '10 mg', 'tablet'],
  ['Alerid', 'Cetirizine Dihydrochloride', '10 mg', 'film-coated tablet'],
  ['Zyrtec', 'Cetirizine Dihydrochloride', '10 mg', 'film-coated tablet'],
  ['Claritine', 'Loratadine', '10 mg', 'tablet'],
  ['Mosedin', 'Loratadine', '10 mg', 'tablet'],
  ['Deslorat', 'Desloratadine', '5 mg', 'film-coated tablet'],
  ['DESA', 'Desloratadine', '5 mg', 'film-coated tablet'],
  ['Allerfen', 'Fexofenadine HCl', '120 mg', 'film-coated tablet'],
  ['Allerfen', 'Fexofenadine HCl', '180 mg', 'film-coated tablet'],
  ['Telfast', 'Fexofenadine HCl', '120 mg', 'film-coated tablet'],
  ['Telfast', 'Fexofenadine HCl', '180 mg', 'film-coated tablet'],
  ['Bilastigec', 'Bilastine', '20 mg', 'tablet'],
  ['Ebastine-Borg', 'Ebastine', '10 mg', 'film-coated tablet'],
  ['Evastine', 'Ebastine', '10 mg', 'film-coated tablet'],
  ['Bradozen', 'Domiphen Bromide', '0.5 mg', 'lozenge'],
  ['Sinecod', 'Butamirate Citrate', '0.15%', 'syrup'],
  ['Tussistop', 'Levodropropizine', '60 mg', 'tablet'],
  ['Tussistop', 'Levodropropizine', '30 mg/5 ml', 'syrup'],
  ['Omegacough', 'Levodropropizine', '30 mg/5 ml', 'syrup'],
  ['Ambropro', 'Ambroxol HCl', '21 mg', 'lozenge'],
  ['Windy', 'Acetylcysteine', '600 mg', 'oral granules'],
  ['Mucobrave', 'Acetylcysteine', '600 mg', 'granules for oral solution'],
  ['Hyfresh', 'Sodium Hyaluronate', '2 mg/ml', 'ophthalmic solution'],
  ['Pharma Tears', 'Carboxymethylcellulose Sodium', '5 mg/ml', 'ophthalmic solution'],
];

const pharmacies = cities.flatMap(([governorate, city, latitude, longitude]) =>
  ['A', 'B'].map((branch, i) => ({
    name: `PharmaLink DEMO - ${city} ${branch}`,
    address: `DEMO ONLY - not a real pharmacy, ${city}, ${governorate}, Egypt`,
    latitude: Number((latitude + (i === 0 ? -0.001 : 0.001)).toFixed(6)),
    longitude: Number((longitude + (i === 0 ? -0.001 : 0.001)).toFixed(6)),
    phone: null,
  })),
);
const ingredients = [...new Set(products.map((product) => product[1]))];
function hash(value: string): number {
  return createHash('sha256').update(value).digest().readUInt32BE(0);
}
function productKey(name: string, ingredientId: number, strength: string, form: string): string {
  return JSON.stringify([name, ingredientId, strength, form]);
}
const demoStock = pharmacies.flatMap((pharmacy, branchIndex) => {
  // Two branches in each governorate together cover all catalog items.
  // Panadol Advance and Cetal are always available at both branches.
  const chosen = products.map((product, index) => ({ product, index })).filter(({ index }) =>
    index % 2 === branchIndex % 2 || index === 3 || index === 1,
  );
  return chosen.map(({ index, product }) => {
    const h = hash(`${pharmacy.name}|${JSON.stringify(product)}`);
    // Do not use these generated values as actual retail price or availability.
    const quantity = index === 1 || index === 3 ? 10 + h % 40 : h % 6 === 0 ? 0 : 1 + h % 75;
    return { pharmacyName: pharmacy.name, index, quantity, price: (15 + (h % 1800) / 10).toFixed(2) };
  });
});

function verify() {
  if (cities.length !== 27 || new Set(cities.map((c) => c[0])).size !== 27) {
    throw new Error('Expected exactly 27 distinct governorates.');
  }
  if (new Set(pharmacies.map((p) => p.name)).size !== pharmacies.length) throw new Error('Duplicate pharmacy names.');
  if (new Set(products.map((p) => JSON.stringify(p))).size !== products.length) throw new Error('Duplicate products.');
  if (pharmacies.some((p) => p.latitude < 22 || p.latitude > 32 || p.longitude < 25 || p.longitude > 36)) {
    throw new Error('A demo location is outside the expected coordinate bounds.');
  }
  for (const [i] of cities.entries()) {
    const names = new Set(pharmacies.slice(i * 2, i * 2 + 2).map((p) => p.name));
    const rows = demoStock.filter((s) => names.has(s.pharmacyName));
    if (new Set(rows.map((s) => s.index)).size !== products.length) throw new Error('Incomplete governorate catalog.');
    if (!rows.some((s) => s.index === 3 && s.quantity > 0)) throw new Error('Missing Panadol demo availability.');
  }
  if (demoStock.some((s) => s.quantity < 0 || Number(s.price) <= 0)) throw new Error('Invalid synthetic stock.');
}

async function main() {
  verify();
  console.log('PHARMALINK EGYPT DEMO - NOT REAL PHARMACY AVAILABILITY OR PRICES');
  console.log({ governorates: cities.length, demoPharmacies: pharmacies.length, catalogProducts: products.length, activeIngredients: ingredients.length, plannedStockRows: demoStock.length });
  if (!process.argv.includes('--apply')) {
    console.log('DRY RUN OK. No database connection and no data changed. Add --apply to insert.');
    return;
  }
  // Load database dependencies only in apply mode.
  await import('dotenv/config');
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is missing. Run from backend with your local .env configured.');
  const { PrismaPg } = await import('@prisma/adapter-pg');
  const { PrismaClient } = await import('../src/generated/prisma/client.js');
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    const inserted = await prisma.$transaction(async (tx) => {
      // Serialize this seed against simultaneous executions of itself.
      await tx.$queryRaw`SELECT 1::integer AS locked FROM pg_advisory_xact_lock(74126019)`;
      const ingredientInsert = await tx.activeIngredient.createMany({
        data: ingredients.map((name) => ({ name })),
        skipDuplicates: true,
      });
      const ingredientIds = new Map((await tx.activeIngredient.findMany({
        where: { name: { in: ingredients } }, select: { id: true, name: true },
      })).map((row) => [row.name, row.id]));
      const wantedProducts = products.map(([name, ingredient, strength, form]) => {
        const activeIngredientId = ingredientIds.get(ingredient);
        if (activeIngredientId === undefined) throw new Error('Ingredient not found.');
        return { name, activeIngredientId, strength, form };
      });
      const drugKey = (row: typeof wantedProducts[number]) => productKey(row.name, row.activeIngredientId, row.strength, row.form);
      const wantedNames = [...new Set(wantedProducts.map((d) => d.name))];
      const drugSelect = { id: true, name: true, activeIngredientId: true, strength: true, form: true } as const;
      const previousDrugs = await tx.drug.findMany({ where: { name: { in: wantedNames } }, select: drugSelect, orderBy: { id: 'asc' } });
      const oldDrugKeys = new Set(previousDrugs.map(drugKey));
      const missingDrugs = wantedProducts.filter((d) => !oldDrugKeys.has(drugKey(d)));
      const drugInsert = missingDrugs.length ? await tx.drug.createMany({ data: missingDrugs }) : { count: 0 };
      const drugIds = new Map<string, number>();
      for (const row of await tx.drug.findMany({ where: { name: { in: wantedNames } }, select: drugSelect, orderBy: { id: 'asc' } })) {
        if (!drugIds.has(drugKey(row))) drugIds.set(drugKey(row), row.id);
      }
      const pharmacyNames = pharmacies.map((p) => p.name);
      const previousPharmacies = await tx.pharmacy.findMany({ where: { name: { in: pharmacyNames } }, select: { name: true, address: true } });
      if (previousPharmacies.some((p) => !p.address.startsWith('DEMO ONLY -'))) throw new Error('A demo name conflicts with a non-demo pharmacy.');
      if (new Set(previousPharmacies.map((p) => p.name)).size !== previousPharmacies.length) throw new Error('Existing duplicate demo pharmacy names.');
      const oldPharmacyNames = new Set(previousPharmacies.map((p) => p.name));
      const missingPharmacies = pharmacies.filter((p) => !oldPharmacyNames.has(p.name));
      const pharmacyInsert = missingPharmacies.length ? await tx.pharmacy.createMany({ data: missingPharmacies }) : { count: 0 };
      const pharmacyIds = new Map((await tx.pharmacy.findMany({
        where: { name: { in: pharmacyNames } }, select: { id: true, name: true },
      })).map((p) => [p.name, p.id]));
      const stockRows = demoStock.map(({ pharmacyName, index, quantity, price }) => {
        const pharmacyId = pharmacyIds.get(pharmacyName);
        const drugId = drugIds.get(drugKey(wantedProducts[index]!));
        if (pharmacyId === undefined || drugId === undefined) throw new Error('Stock relation not found.');
        return { pharmacyId, drugId, quantity, reserved: 0, price };
      });
      // No UPDATE: preserves any existing prices, stock levels, or reservations.
      const stockInsert = await tx.stockItem.createMany({ data: stockRows, skipDuplicates: true });
      return { ingredientsAdded: ingredientInsert.count, productsAdded: drugInsert.count, pharmaciesAdded: pharmacyInsert.count, stockRowsAdded: stockInsert.count };
    }, { timeout: 120_000, maxWait: 15_000 });
    console.log('EGYPT DEMO IMPORT COMPLETE:', inserted);
    console.log('Existing accounts, reservations, and stock rows were not modified.');
  } finally {
    await prisma.$disconnect();
  }
}
main().catch((error: unknown) => {
  // Never print connection strings or other credentials.
  console.error('Egypt demo import failed:', error instanceof Error ? error.name : 'Unknown error');
  process.exitCode = 1;
});
