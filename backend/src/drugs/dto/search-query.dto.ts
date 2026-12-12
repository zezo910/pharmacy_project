import { IsString, MinLength } from 'class-validator';
import { LocationQueryDto } from './location-query.dto.js';

// GET /search?drug=Panadol&lat=30.04&lng=30.97
// lat/lng are optional: without them results are not sorted by distance.
export class SearchQueryDto extends LocationQueryDto {
  @IsString()
  @MinLength(2)
  drug: string;
}
