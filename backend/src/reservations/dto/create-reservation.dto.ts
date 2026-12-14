import { Transform } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

export class CreateReservationDto {
  @Transform(({ value }) => transformIntegerInput(value))
  @IsInt()
  @Min(1)
  @Max(2_147_483_647)
  stockItemId: number;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  customerName: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Matches(/^01\d{9}$/)
  customerPhone: string;

  @Transform(({ value }) => transformIntegerInput(value))
  @IsInt()
  @Min(1)
  @Max(2_147_483_647)
  quantity: number;
}

function transformIntegerInput(value: unknown): unknown {
  if (typeof value === 'number') return value;
  if (typeof value !== 'string') return value;

  const trimmed = value.trim();
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(trimmed)) return value;
  return Number(trimmed);
}
