import { PrismaService } from '../prisma/prisma.service.js';
import { rankByDistance, SearchService } from './search.service.js';

// A fake stock row, like the ones Prisma returns.
function row(id: number, pharmacy: { latitude: number; longitude: number }, quantity: number, reserved = 0) {
  return {
    id,
    quantity,
    reserved,
    price: { toString: () => '54.00' },
    updatedAt: new Date('2026-12-12T10:00:00Z'),
    pharmacy: { id, name: `Pharmacy ${id}`, address: 'Somewhere', phone: null, ...pharmacy },
    drug: {
      id: 1,
      name: 'Panadol',
      strength: '500 mg',
      form: 'tablet',
      activeIngredient: { name: 'Paracetamol' },
      category: { name: 'Pain & Fever', slug: 'pain-fever' },
    },
  };
}

const customer = { latitude: 30.0444, longitude: 30.9763 }; // Sheikh Zayed
const near = { latitude: 30.0201, longitude: 30.9806 }; // ~2.7 km
const far = { latitude: 30.0385, longitude: 31.2123 }; // ~22.7 km

describe('rankByDistance', () => {
  it('puts the nearest pharmacy first', () => {
    const results = rankByDistance([row(1, far, 5), row(2, near, 5)], customer);
    expect(results.map((r) => r.pharmacy.id)).toEqual([2, 1]);
    expect(results[0].distanceKm).toBeLessThan(results[1].distanceKm!);
  });

  it('computes available = quantity - reserved', () => {
    const [result] = rankByDistance([row(1, near, 10, 3)], customer);
    expect(result.available).toBe(7);
  });

  it('turns the Decimal price into a number', () => {
    const [result] = rankByDistance([row(1, near, 1)], customer);
    expect(result.price).toBe(54);
  });

  it('without a location: no distance, most available first', () => {
    const results = rankByDistance([row(1, near, 2), row(2, far, 9)]);
    expect(results.map((r) => r.distanceKm)).toEqual([null, null]);
    expect(results.map((r) => r.pharmacy.id)).toEqual([2, 1]);
  });

  it('returns an empty list for no rows', () => {
    expect(rankByDistance([], customer)).toEqual([]);
  });
});

describe('SearchService.findNearest', () => {
  function fakePrisma(drugs: object[], stockRows: object[]) {
    return {
      drug: { findMany: vi.fn().mockResolvedValue(drugs) },
      stockItem: {
        findMany: vi.fn().mockResolvedValue(stockRows),
        fields: { reserved: 'reserved-field-ref' },
      },
    };
  }

  it('searches drug names without caring about case or spaces', async () => {
    const prisma = fakePrisma([], []);
    const service = new SearchService(prisma as unknown as PrismaService);

    await service.findNearest('  panadol ', customer);

    expect(prisma.drug.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { name: { contains: 'panadol', mode: 'insensitive' } } }),
    );
  });

  it('does not query stock when no drug matches', async () => {
    const prisma = fakePrisma([], []);
    const service = new SearchService(prisma as unknown as PrismaService);

    const result = await service.findNearest('Unknown', customer);

    expect(result).toEqual({
      query: 'Unknown',
      category: null,
      matchedDrugs: [],
      results: [],
      alternatives: [],
    });
    expect(prisma.stockItem.findMany).not.toHaveBeenCalled();
  });

  it('asks only for rows where quantity > reserved, then ranks them', async () => {
    const prisma = fakePrisma(
      [
        {
          id: 1,
          name: 'Panadol',
          strength: '500 mg',
          form: 'tablet',
          category: { name: 'Pain & Fever', slug: 'pain-fever' },
        },
      ],
      [row(1, far, 5), row(2, near, 5)],
    );
    const service = new SearchService(prisma as unknown as PrismaService);

    const result = await service.findNearest('Panadol', customer);

    expect(prisma.stockItem.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { drugId: { in: [1] }, quantity: { gt: 'reserved-field-ref' } },
      }),
    );
    expect(result.results.map((r) => r.pharmacy.id)).toEqual([2, 1]);
  });

  it('filters by category slug together with the drug name', async () => {
    const prisma = fakePrisma(
      [
        {
          id: 1,
          name: 'Panadol',
          strength: '500 mg',
          form: 'tablet',
          category: { name: 'Pain & Fever', slug: 'pain-fever' },
        },
      ],
      [row(1, near, 5)],
    );
    const service = new SearchService(prisma as unknown as PrismaService);

    const result = await service.findNearest('Panadol', customer, 'pain-fever');

    expect(prisma.drug.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          name: { contains: 'Panadol', mode: 'insensitive' },
          category: { slug: 'pain-fever' },
        },
      }),
    );
    expect(result.category).toBe('pain-fever');
    expect(result.results).toHaveLength(1);
  });

  it('searches by category without a drug name', async () => {
    const zyrtecRow = {
      ...row(3, near, 4),
      drug: {
        id: 14,
        name: 'Zyrtec',
        strength: '10 mg',
        form: 'tablet',
        activeIngredient: { name: 'Cetirizine' },
        category: { name: 'Allergy', slug: 'allergy' },
      },
    };
    const prisma = fakePrisma(
      [
        {
          id: 14,
          name: 'Zyrtec',
          strength: '10 mg',
          form: 'tablet',
          category: { name: 'Allergy', slug: 'allergy' },
        },
      ],
      [zyrtecRow],
    );
    const service = new SearchService(prisma as unknown as PrismaService);

    const result = await service.findNearest(undefined, customer, 'allergy');

    expect(prisma.drug.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { category: { slug: 'allergy' } },
      }),
    );
    expect(result.query).toBe('');
    expect(result.category).toBe('allergy');
    expect(result.results[0].drug.name).toBe('Zyrtec');
  });
});

// F2: alternatives with the same active ingredient.
describe('SearchService alternatives', () => {
  const panadol = { id: 1, name: 'Panadol', strength: '500 mg', form: 'tablet' };

  // drug.findMany is called: 1) search by name, 2) original drug details, 3) equivalents
  function fakePrisma(opts: { nameMatches: object[]; originals?: object[]; equivalents?: object[]; stockCalls: object[][] }) {
    const stockFindMany = vi.fn();
    for (const rows of opts.stockCalls) stockFindMany.mockResolvedValueOnce(rows);
    return {
      drug: {
        findMany: vi
          .fn()
          .mockResolvedValueOnce(opts.nameMatches)
          .mockResolvedValueOnce(opts.originals ?? [])
          .mockResolvedValueOnce(opts.equivalents ?? []),
      },
      stockItem: { findMany: stockFindMany, fields: { reserved: 'reserved-field-ref' } },
    };
  }

  it('does not look for alternatives when the drug itself is available', async () => {
    const prisma = fakePrisma({ nameMatches: [panadol], stockCalls: [[row(1, near, 5)]] });
    const service = new SearchService(prisma as unknown as PrismaService);

    const result = await service.findNearest('Panadol', customer);

    expect(result.results).toHaveLength(1);
    expect(result.alternatives).toEqual([]);
    expect(prisma.drug.findMany).toHaveBeenCalledTimes(1);
  });

  it('suggests in-stock equivalents when no pharmacy has the drug', async () => {
    const paramolRow = {
      ...row(7, near, 8),
      drug: {
        id: 2,
        name: 'Paramol',
        strength: '500 mg',
        form: 'tablet',
        activeIngredient: { name: 'Paracetamol' },
        category: { name: 'Pain & Fever', slug: 'pain-fever' },
      },
    };
    const prisma = fakePrisma({
      nameMatches: [panadol],
      originals: [{ activeIngredientId: 10, strength: '500 mg', form: 'tablet' }],
      equivalents: [{ id: 2 }],
      stockCalls: [[], [paramolRow]],
    });
    const service = new SearchService(prisma as unknown as PrismaService);

    const result = await service.findNearest('Panadol', customer);

    expect(result.results).toEqual([]);
    expect(result.alternatives.map((a) => a.drug.name)).toEqual(['Paramol']);
  });

  it('looks for same ingredient + strength + form, excluding the drug itself', async () => {
    const prisma = fakePrisma({
      nameMatches: [panadol],
      originals: [{ activeIngredientId: 10, strength: '500 mg', form: 'tablet' }],
      equivalents: [],
      stockCalls: [[]],
    });
    const service = new SearchService(prisma as unknown as PrismaService);

    await service.findNearest('Panadol', customer);

    expect(prisma.drug.findMany).toHaveBeenNthCalledWith(3, {
      where: {
        id: { notIn: [1] },
        OR: [
          {
            activeIngredientId: 10,
            strength: { equals: '500 mg', mode: 'insensitive' },
            form: { equals: 'tablet', mode: 'insensitive' },
          },
        ],
      },
      select: { id: true },
    });
  });

  it('returns no alternatives when the drug name matched nothing', async () => {
    const prisma = fakePrisma({ nameMatches: [], stockCalls: [] });
    const service = new SearchService(prisma as unknown as PrismaService);

    const result = await service.findNearest('Xyzzy', customer);

    expect(result.alternatives).toEqual([]);
    expect(prisma.drug.findMany).toHaveBeenCalledTimes(1);
  });
});