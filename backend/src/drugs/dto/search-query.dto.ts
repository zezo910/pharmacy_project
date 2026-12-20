import { IsOptional, IsString, Matches, MinLength } from 'class-validator';
import { LocationQueryDto } from './location-query.dto.js';

// GET /search?drug=Panadol&category=pain-fever&lat=30.04&lng=30.97
// drug and category are optional filters, but at least one should be sent.
export class SearchQueryDto extends LocationQueryDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  drug?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  category?: string;
}