import { Transform } from 'class-transformer';
import { IsString, Matches } from 'class-validator';

export class CancelReservationDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Matches(/^01\d{9}$/)
  customerPhone: string;
}