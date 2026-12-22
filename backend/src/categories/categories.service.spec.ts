import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CategoriesService } from './categories.service.js';

// Unit tests for Shop by Category (PR #27). Prisma is mocked, so these check
// only the service's own logic: counting, filtering, sorting and prices.
describe('CategoriesService', () => {
  const pharmacy = (id: number, latitude: number, longitude: number) => ({
    id,
    name: `Pharmacy ${id}`,
    address: 'Somewhere',
    phone: null,
    latitude,
    longitude,
  });
  const stock = (id: number, quantity: number, reserved: number, price: number, ph = pharmacy(id, 30, 31)) => ({
    id,
    quantity,
    reserved,
    price: { toString: () => String(price) },
    updatedAt: new Date('2026-12-20T00:00:00Z'),
    pharmacy: ph,
  });

  function setup(prismaCategory: object) {
    const prisma = { category: prismaCategory };
    return new CategoriesService(prisma as unknown as PrismaService);
  }

  describe('listCategories', () => {
    it('counts all drugs, and as available only those with quantity > reserved somewhere', async () => {
      const service = setup({
        findMany: vi.fn().mockResolvedValue([
          {
            id: 1,
            name: 'Pain & Fever',
            slug: 'pain-fever',
            description: null,
            icon: null,
            sortOrder: 1,
            drugs: [
              { stockItems: [{ quantity: 5, reserved: 2 }] }, // available
              { stockItems: [{ quantity: 4, reserved: 4 }] }, // all reserved
              { stockItems: [] }, // no stock at all
            ],
          },
        ]),
      });

      const [category] = await service.listCategories();

      expect(category).toMatchObject({ slug: 'pain-fever', drugCount: 3, availableDrugCount: 1 });
      expect(category).not.toHaveProperty('drugs');
    });
  });

  describe('listCategoryDrugs', () => {
    const category = (drugs: object[]) => ({
      id: 1,
      name: 'Pain & Fever',
      slug: 'pain-fever',
      description: 'For pain',
      icon: 'pill',
      sortOrder: 1,
      drugs,
    });
    const drug = (stockItems: object[]) => ({
      id: 3,
      name: 'Panadol',
      strength: '500 mg',
      form: 'tablet',
      activeIngredient: { name: 'Paracetamol' },
      stockItems,
    });

    it('returns 404 when the category does not exist', async () => {
      const service = setup({ findUnique: vi.fn().mockResolvedValue(null) });

      await expect(service.listCategoryDrugs('nope')).rejects.toBeInstanceOf(NotFoundException);
    });

    it('keeps only pharmacies with available units, nearest first, and sums them', async () => {
      const customer = { latitude: 30.0444, longitude: 30.9763 };
      const near = stock(1, 5, 2, 60, pharmacy(1, 30.0201, 30.9806)); // ~2.7 km, 3 available
      const far = stock(2, 20, 0, 54, pharmacy(2, 30.0385, 31.2123)); // ~22.7 km, 20 available
      const allReserved = stock(3, 4, 4, 50, pharmacy(3, 30.0444, 30.9763)); // 0 available
      const service = setup({ findUnique: vi.fn().mockResolvedValue(category([drug([far, allReserved, near])])) });

      const { drugs } = await service.listCategoryDrugs('pain-fever', customer);

      expect(drugs[0].options.map((o) => o.stockItemId)).toEqual([1, 2]);
      expect(drugs[0].available).toBe(true);
      expect(drugs[0].totalAvailable).toBe(23);
      expect(drugs[0].startingPrice).toBe(54); // cheapest option, not the nearest
      expect(drugs[0].nearestDistanceKm).toBeCloseTo(2.7, 0);
    });

    it('without a location: no distances, most available first', async () => {
      const few = stock(1, 3, 0, 54);
      const many = stock(2, 9, 0, 54);
      const service = setup({ findUnique: vi.fn().mockResolvedValue(category([drug([few, many])])) });

      const { drugs } = await service.listCategoryDrugs('pain-fever');

      expect(drugs[0].options.map((o) => o.stockItemId)).toEqual([2, 1]);
      expect(drugs[0].nearestDistanceKm).toBeNull();
    });

    it('a drug with nothing available is listed as not available', async () => {
      const service = setup({ findUnique: vi.fn().mockResolvedValue(category([drug([stock(1, 2, 2, 54)])])) });

      const { drugs } = await service.listCategoryDrugs('pain-fever');

      expect(drugs[0]).toMatchObject({ available: false, totalAvailable: 0, startingPrice: null, options: [] });
    });

    it('returns the category details without its raw drug rows', async () => {
      const service = setup({ findUnique: vi.fn().mockResolvedValue(category([])) });

      const result = await service.listCategoryDrugs('pain-fever');

      expect(result.category).toEqual({
        id: 1,
        name: 'Pain & Fever',
        slug: 'pain-fever',
        description: 'For pain',
        icon: 'pill',
        sortOrder: 1,
      });
      expect(result.drugs).toEqual([]);
    });
  });
});
