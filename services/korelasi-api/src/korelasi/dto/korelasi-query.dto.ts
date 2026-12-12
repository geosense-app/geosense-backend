import { Transform } from 'class-transformer';
import {
  IsDefined,
  IsNumber,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';

function transformCoordinate(value: unknown): number | undefined {
  if (value === undefined) return undefined;
  if (
    typeof value !== 'string' &&
    typeof value !== 'number'
  ) {
    return Number.NaN;
  }
  if (typeof value === 'string' && value.trim() === '') {
    return Number.NaN;
  }
  return Number(value);
}

export class KorelasiQueryDto {
  @Transform(({ value }) => transformCoordinate(value))
  @ValidateIf(
    (query: KorelasiQueryDto) =>
      query.lat !== undefined || query.lon !== undefined,
  )
  @IsDefined()
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat?: number;

  @Transform(({ value }) => transformCoordinate(value))
  @ValidateIf(
    (query: KorelasiQueryDto) =>
      query.lat !== undefined || query.lon !== undefined,
  )
  @IsDefined()
  @IsNumber()
  @Min(-180)
  @Max(180)
  lon?: number;
}
