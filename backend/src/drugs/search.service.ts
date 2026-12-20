import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { distanceKm, GeoPoint } from './geo.js';

export interface PharmacyResult {
  stockItemId: number;
  pharmacy: { id: number; name: string; address: string; phone: string | null; latitude: number; longitude: number };
  drug: {
    id: number;
    name: string;
    strength: string;
    form: string;
    activeIngredient: string;
    category: { name: string; slug: string } | null;
  };
  available: number;
  price: number;
  distanceKm: number | null;
  updatedAt: Date;
}

export interface SearchResult {
  query: string;
  category: string | null;
  matchedDrugs: {
    id: number;
    name: string;
    strength: string;
    form: string;
    category: { name: string; slug: string } | null;
  }[];
  results: PharmacyResult[];
  alternatives: PharmacyResult[];
}

const stockInclude = {
  pharmacy: true,
  drug: { include: { activeIngredient: true, category: true } },
} as const;

type StockRow = {
  id: number;
  quantity: number;
  reserved: number;
  price: { toString(): string };
  updatedAt: Date;
  pharmacy: PharmacyResult['pharmacy'];
  drug: {
    id: number;
    name: string;
    strength: string;
    form: string;
    activeIngredient: { name: string };
    category: { name: string; slug: string } | null;
  };
};

@Injectable()
export class SearchService {
  constructor(private readonly prisma: PrismaService) {}

  async findNearest(
    drugName: string | undefined,
    location?: GeoPoint,
    categorySlug?: string,
  ): Promise<SearchResult> {
    const query = drugName?.trim() ?? '';

    if (!query && !categorySlug) {
      return { query, category: null, matchedDrugs: [], results: [], alternatives: [] };
    }

    const matchedDrugs = await this.prisma.drug.findMany({
      where: {
        ...(query ? { name: { contains: query, mode: 'insensitive' as const } } : {}),
        ...(categorySlug ? { category: { slug: categorySlug } } : {}),
      },
      select: {
        id: true,
        name: true,
        strength: true,
        form: true,
        category: { select: { name: true, slug: true } },
      },
      orderBy: { name: 'asc' },
    });

    const drugIds = matchedDrugs.map((d) => d.id);
    const results = rankByDistance(await this.findAvailableStock(drugIds), location);

    const alternatives =
      query && results.length === 0 && drugIds.length > 0
        ? await this.findAlternatives(drugIds, location, categorySlug)
        : [];

    return { query, category: categorySlug ?? null, matchedDrugs, results, alternatives };
  }

  async findAlternatives(
    drugIds: number[],
    location?: GeoPoint,
    categorySlug?: string,
  ): Promise<PharmacyResult[]> {
    const originals = await this.prisma.drug.findMany({
      where: { id: { in: drugIds } },
      select: { activeIngredientId: true, strength: true, form: true },
    });
    if (originals.length === 0) return [];

    const equivalents = await this.prisma.drug.findMany({
      where: {
        id: { notIn: drugIds },
        ...(categorySlug ? { category: { slug: categorySlug } } : {}),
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

  protected async findAvailableStock(drugIds: number[]): Promise<StockRow[]> {
    if (drugIds.length === 0) return [];
    return this.prisma.stockItem.findMany({
      where: {
        drugId: { in: drugIds },
        quantity: { gt: this.prisma.stockItem.fields.reserved },
      },
      include: stockInclude,
    });
  }
}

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
      category: row.drug.category
        ? { name: row.drug.category.name, slug: row.drug.category.slug }
        : null,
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