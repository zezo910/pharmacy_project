import { Controller, Get, Query } from '@nestjs/common';
import { SearchQueryDto } from './dto/search-query.dto.js';
import { SearchService } from './search.service.js';

@Controller()
export class DrugsController {
  constructor(private readonly search: SearchService) {}

  // F1: GET /search?drug=Panadol&lat=30.04&lng=30.97
  @Get('search')
  searchNearest(@Query() { drug, lat, lng }: SearchQueryDto) {
    const location = lat !== undefined && lng !== undefined ? { latitude: lat, longitude: lng } : undefined;
    return this.search.findNearest(drug, location);
  }
}
