import { Type, Transform } from 'class-transformer';
import { IsNumber, IsOptional, Max, Min } from 'class-validator';
import { emptyToUndefined } from '../common/geohazard.dto.js';

/**
 * Query untuk gempa terdekat. Aplikasi mobile hanya mengirim lat & lng
 * (radius dan rentang waktu opsional, ada default dan batas atas).
 */
export class NearbyQueryDto {
  @Type(() => Number) @IsNumber({ allowNaN: false, allowInfinity: false }) @Min(-90) @Max(90)
  lat!: number;

  @Type(() => Number) @IsNumber({ allowNaN: false, allowInfinity: false }) @Min(-180) @Max(180)
  lng!: number;

  /** Radius pencarian (km). Default 300, maks 1000. */
  @IsOptional() @Transform(emptyToUndefined) @Type(() => Number)
  @IsNumber({ allowNaN: false, allowInfinity: false }) @Min(1) @Max(1000)
  radius_km?: number;

  /** Hanya kejadian dalam N jam terakhir. Default 6, maks 48. */
  @IsOptional() @Transform(emptyToUndefined) @Type(() => Number)
  @IsNumber({ allowNaN: false, allowInfinity: false }) @Min(1) @Max(48)
  max_age_hours?: number;
}
