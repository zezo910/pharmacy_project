import { Type } from 'class-transformer';
import { IsLatitude, IsLongitude, IsOptional, IsString, MinLength } from 'class-validator';

// GET /search?drug=Panadol&lat=30.04&lng=30.97
// lat/lng are optional: without them results are not sorted by distance.
export class SearchQueryDto {
  @IsString()
  @MinLength(2)
  drug: string;

  @IsOptional()
  @Type(() => Number)
  @IsLatitude()
  lat?: number;

  @IsOptional()
  @Type(() => Number)
  @IsLongitude()
  lng?: number;
}
