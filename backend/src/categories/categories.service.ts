import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { distanceKm, GeoPoint } from '../drugs/geo.js';

export interface CategorySummary {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  sortOrder: number;
  drugCount: number;
  availableDrugCount: number;
}

export interface CategoryDrugOption {
  stockItemId: number;
  pharmacy: {
    id: number;
    name: string;
    address: string;
    phone: string | null;
    latitude: number;
    longitude: number;
  };
  available: number;
  price: number;
  distanceKm: number | null;
  updatedAt: Date;
}

export interface CategoryDrug {
  id: number;
  name: string;
  strength: string;
  form: string;
  activeIngredient: string;
  available: boolean;
  totalAvailable: number;
  startingPrice: number | null;
  nearestDistanceKm: number | null;
  options: CategoryDrugOption[];
}

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async listCategories(): Promise<CategorySummary[]> {
    const categories = await this.prisma.category.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        drugs: {
          select: {
            stockItems: {
              select: { quantity: true, reserved: true },
            },
          },
        },
      },
    });

    return categories.map(({ drugs, ...category }) => ({
      ...category,
      drugCount: drugs.length,
      availableDrugCount: drugs.filter((drug) =>
        drug.stockItems.some((stock) => stock.quantity > stock.reserved),
      ).length,
    }));
  }

  async listCategoryDrugs(slug: string, location?: GeoPoint) {
    const category = await this.prisma.category.findUnique({
      where: { slug },
      include: {
        drugs: {
          orderBy: { name: 'asc' },
          include: {
            activeIngredient: true,
            stockItems: {
              include: { pharmacy: true },
            },
          },
        },
      },
    });

    if (!category) {
      throw new NotFoundException(`Category ${slug} not found`);
    }

    const drugs: CategoryDrug[] = category.drugs.map((drug) => {
      const options = drug.stockItems
        .filter((stock) => stock.quantity > stock.reserved)
        .map((stock) => ({
          stockItemId: stock.id,
          pharmacy: {
            id: stock.pharmacy.id,
            name: stock.pharmacy.name,
            address: stock.pharmacy.address,
            phone: stock.pharmacy.phone,
            latitude: stock.pharmacy.latitude,
            longitude: stock.pharmacy.longitude,
          },
          available: stock.quantity - stock.reserved,
          price: Number(stock.price.toString()),
          distanceKm: location ? distanceKm(location, stock.pharmacy) : null,
          updatedAt: stock.updatedAt,
        }))
        .sort((a, b) =>
          a.distanceKm !== null && b.distanceKm !== null
            ? a.distanceKm - b.distanceKm
            : b.available - a.available,
        );

      return {
        id: drug.id,
        name: drug.name,
        strength: drug.strength,
        form: drug.form,
        activeIngredient: drug.activeIngredient.name,
        available: options.length > 0,
        totalAvailable: options.reduce((sum, option) => sum + option.available, 0),
        startingPrice: options.length ? Math.min(...options.map((option) => option.price)) : null,
        nearestDistanceKm: options[0]?.distanceKm ?? null,
        options,
      };
    });

    return {
      category: {
        id: category.id,
        name: category.name,
        slug: category.slug,
        description: category.description,
        icon: category.icon,
        sortOrder: category.sortOrder,
      },
      drugs,
    };
  }
}