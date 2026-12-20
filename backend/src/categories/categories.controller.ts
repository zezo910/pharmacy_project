import { Controller, Get, Param, Query } from '@nestjs/common';
import { LocationQueryDto } from '../drugs/dto/location-query.dto.js';
import { CategoriesService } from './categories.service.js';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  // GET /categories
  @Get()
  listCategories() {
    return this.categories.listCategories();
  }

  // GET /categories/pain-fever/drugs?lat=30.04&lng=30.97
  @Get(':slug/drugs')
  listCategoryDrugs(@Param('slug') slug: string, @Query() { lat, lng }: LocationQueryDto) {
    const location =
      lat !== undefined && lng !== undefined ? { latitude: lat, longitude: lng } : undefined;
    return this.categories.listCategoryDrugs(slug, location);
  }
}