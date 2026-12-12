import { PrismaService } from '../src/prisma/prisma.service.js';

// A small, fixed world for the e2e tests (different from the demo seed so
// tests never depend on demo data).
//
//   Customer stands in Sheikh Zayed (30.0444, 30.9763).
//   near  = 2.7 km away, far = 22.7 km away, empty = has stock rows at 0.
export const CUSTOMER = { lat: 30.0444, lng: 30.9763 };

export async function createWorld(prisma: PrismaService) {
  const near = await prisma.pharmacy.create({ data: { name: 'Near Pharmacy', address: 'Zayed', latitude: 30.0201, longitude: 30.9806 } });
  const far = await prisma.pharmacy.create({ data: { name: 'Far Pharmacy', address: 'Dokki', latitude: 30.0385, longitude: 31.2123 } });
  const empty = await prisma.pharmacy.create({ data: { name: 'Empty Pharmacy', address: 'Zayed', latitude: 30.0444, longitude: 30.9763 } });

  const paracetamol = await prisma.activeIngredient.create({ data: { name: 'Paracetamol' } });
  const diclofenac = await prisma.activeIngredient.create({ data: { name: 'Diclofenac Potassium' } });

  const drug = (name: string, activeIngredientId: number, strength = '500 mg', form = 'tablet') =>
    prisma.drug.create({ data: { name, activeIngredientId, strength, form } });

  const panadol = await drug('Panadol', paracetamol.id);
  const paramol = await drug('Paramol', paracetamol.id);
  const panadolSyrup = await drug('Panadol Syrup', paracetamol.id, '120 mg/5 ml', 'syrup');
  const cataflam = await drug('Cataflam', diclofenac.id, '50 mg');
  const olfen = await drug('Olfen', diclofenac.id, '50 mg');

  await prisma.stockItem.createMany({
    data: [
      { pharmacyId: far.id, drugId: panadol.id, quantity: 20, reserved: 0, price: 54 },
      { pharmacyId: near.id, drugId: panadol.id, quantity: 5, reserved: 2, price: 54 },
      { pharmacyId: empty.id, drugId: panadol.id, quantity: 4, reserved: 4, price: 54 }, // all reserved
      { pharmacyId: near.id, drugId: paramol.id, quantity: 8, reserved: 0, price: 22 },
      { pharmacyId: near.id, drugId: panadolSyrup.id, quantity: 3, reserved: 0, price: 30 },
      { pharmacyId: empty.id, drugId: cataflam.id, quantity: 0, reserved: 0, price: 66 }, // out of stock everywhere
      { pharmacyId: far.id, drugId: olfen.id, quantity: 9, reserved: 0, price: 45 },
      { pharmacyId: near.id, drugId: olfen.id, quantity: 1, reserved: 0, price: 45 },
    ],
  });

  return { near, far, empty, panadol, paramol, panadolSyrup, cataflam, olfen };
}
