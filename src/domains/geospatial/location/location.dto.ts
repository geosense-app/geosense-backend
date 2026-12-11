import { Type } from 'class-transformer';
import { IsNumber, Max, Min } from 'class-validator';
import { GEO_RANGE } from '../geospatial.endpoints.js';

export class MyLocationQueryDto {
  @Type(() => Number)
  @IsNumber()
  @Min(GEO_RANGE.lat.min)
  @Max(GEO_RANGE.lat.max)
  lat!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(GEO_RANGE.lng.min)
  @Max(GEO_RANGE.lng.max)
  lng!: number;
}
