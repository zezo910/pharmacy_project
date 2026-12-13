import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { distanceKm, GeoPoint } from './geo.js';

// One row on the map / in the list: a pharmacy that has the drug now.
export interface PharmacyResult {
  stockItemId: number; // the frontend sends this when reserving
  pharmacy: { id: number; name: string; address: string; phone: string | null; latitude: number; longitude: number };
  drug: { id: number; name: string; strength: string; form: string; activeIngredient: string };
  available: number;
  price: number;
  distanceKm: number | null;
  updatedAt: Date;
}

export interface SearchResult {
  query: string;
  matchedDrugs: { id: number; name: string; strength: string; form: string }[];
  results: PharmacyResult[];
  // F2: filled only when no pharmacy has the drug itself.
  alternatives: PharmacyResult[];
}

// The shape Prisma returns for a stock row with its pharmacy and drug.
const stockInclude = {
  pharmacy: true,
  drug: { include: { activeIngredient: true } },
} as const;

type StockRow = {
  id: number;
  quantity: number;
  reserved: number;
  price: { toString(): string };
  updatedAt: Date;
  pharmacy: PharmacyResult['pharmacy'];
  drug: { id: number; name: string; strength: string; form: string; activeIngredient: { name: string } };
};

@Injectable()
export class SearchService {
  constructor(private readonly prisma: PrismaService) {}

  // F1: drug name → pharmacies that have it (available > 0), nearest first.
  async findNearest(drugName: string, location?: GeoPoint): Promise<SearchResult> {
    const query = drugName.trim();
    const matchedDrugs = await this.prisma.drug.findMany({
      where: { name: { contains: query, mode: 'insensitive' } },
      select: { id: true, name: true, strength: true, form: true },
      orderBy: { name: 'asc' },
    });

    const drugIds = matchedDrugs.map((d) => d.id);
    const results = rankByDistance(await this.findAvailableStock(drugIds), location);

    // F2: nothing in stock → suggest drugs with the same active ingredient.
    const alternatives =
      results.length === 0 && drugIds.length > 0
        ? await this.findAlternatives(drugIds, location)
        : [];

    return { query, matchedDrugs, results, alternatives };
  }

  // F2: pharmacies that have a drug equivalent to one of these drugs:
  // same active ingredient, same strength and same form (Panadol 500 mg
  // tablet → Paramol 500 mg tablet, but NOT Panadol syrup).
  async findAlternatives(drugIds: number[], location?: GeoPoint): Promise<PharmacyResult[]> {
    const originals = await this.prisma.drug.findMany({
      where: { id: { in: drugIds } },
      select: { activeIngredientId: true, strength: true, form: true },
    });
    if (originals.length === 0) return [];

    const equivalents = await this.prisma.drug.findMany({
      where: {
        id: { notIn: drugIds },
        OR: originals.map(({ activeIngredientId, strength, form }) => ({
          activeIngredientId,
          strength: { equals: strength, mode: 'insensitive' as const },
          form: { equals: form, mode: 'insensitive' as const },
        })),
      },
      select: { id: true },
    });

    const rows = await this.findAvailableStock(equivalents.map((d) => d.id));
    return rankByDistance(rows, location);
  }

  // Stock rows for these drugs where something is left to reserve.
  protected async findAvailableStock(drugIds: number[]): Promise<StockRow[]> {
    if (drugIds.length === 0) return [];
    return this.prisma.stockItem.findMany({
      where: {
        drugId: { in: drugIds },
        quantity: { gt: this.prisma.stockItem.fields.reserved }, // available > 0
      },
      include: stockInclude,
    });
  }
}

// Turns DB rows into results and sorts them: nearest first when we know where
// the customer is, otherwise the pharmacy with the most units first.
export function rankByDistance(rows: StockRow[], location?: GeoPoint): PharmacyResult[] {
  const results = rows.map((row) => ({
    stockItemId: row.id,
    pharmacy: {
      id: row.pharmacy.id,
      name: row.pharmacy.name,
      address: row.pharmacy.address,
      phone: row.pharmacy.phone,
      latitude: row.pharmacy.latitude,
      longitude: row.pharmacy.longitude,
    },
    drug: {
      id: row.drug.id,
      name: row.drug.name,
      strength: row.drug.strength,
      form: row.drug.form,
      activeIngredient: row.drug.activeIngredient.name,
    },
    available: row.quantity - row.reserved,
    price: Number(row.price.toString()),
    distanceKm: location ? distanceKm(location, row.pharmacy) : null,
    updatedAt: row.updatedAt,
  }));

  return results.sort((a, b) =>
    a.distanceKm !== null && b.distanceKm !== null
      ? a.distanceKm - b.distanceKm
      : b.available - a.available,
  );
}
