import {
  BadRequestException,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { LocationQueryDto } from './dto/location-query.dto.js';
import { SearchQueryDto } from './dto/search-query.dto.js';
import { SearchService } from './search.service.js';

@Controller()
export class DrugsController {
  constructor(
    private readonly search: SearchService,
    private readonly prisma: PrismaService,
  ) {}

  // GET /search?drug=Panadol&category=pain-fever&lat=30.04&lng=30.97
  @Get('search')
  searchNearest(@Query() { drug, category, lat, lng }: SearchQueryDto) {
    if (!drug?.trim() && !category) {
      throw new BadRequestException('Provide a drug name or a category');
    }

    const location =
      lat !== undefined && lng !== undefined
        ? { latitude: lat, longitude: lng }
        : undefined;

    return this.search.findNearest(drug, location, category);
  }

  // GET /drugs/3/alternatives?lat=30.04&lng=30.97
  @Get('drugs/:id/alternatives')
  async alternatives(
    @Param('id', ParseIntPipe) id: number,
    @Query() { lat, lng }: LocationQueryDto,
  ) {
    const drug = await this.prisma.drug.findUnique({ where: { id } });
    if (!drug) throw new NotFoundException(`Drug ${id} not found`);

    const location =
      lat !== undefined && lng !== undefined
        ? { latitude: lat, longitude: lng }
        : undefined;

    return {
      drug,
      alternatives: await this.search.findAlternatives([id], location),
    };
  }
}