import { applyDecorators } from '@nestjs/common';
import { Transform, Type } from 'class-transformer';
import { IsIn, IsNumber, IsOptional, Max, Min } from 'class-validator';
import { emptyToUndefined } from '../common/geohazard.dto.js';

const NUM = { allowNaN: false, allowInfinity: false };

/** Angka opsional dengan batas atas/bawah; string kosong dianggap tidak diisi. */
const OptNum = (min: number, max: number) =>
  applyDecorators(IsOptional(), Transform(emptyToUndefined), Type(() => Number), IsNumber(NUM), Min(min), Max(max));

/**
 * Aplikasi mobile cukup mengirim `lat` dan `lng`; semua parameter lain opsional
 * dan punya default serta batas atas (melindungi MAGMA dari query berlebihan).
 */
export class NearbyQueryDto {
  @Type(() => Number) @IsNumber(NUM) @Min(-90) @Max(90)
  lat!: number;

  @Type(() => Number) @IsNumber(NUM) @Min(-180) @Max(180)
  lng!: number;

  /** Gempa: radius km (default 300, maks 1000). */
  @OptNum(1, 1000) radius_km?: number;
  /** Gempa: umur maks. kejadian, jam (default 6, maks 48). */
  @OptNum(1, 48) max_age_hours?: number;

  /** Gerakan tanah: radius km (default 50, maks 300). */
  @OptNum(1, 300) gm_radius_km?: number;
  /** Gerakan tanah: umur maks. laporan, jam (default 72, maks 168). */
  @OptNum(1, 168) gm_max_age_hours?: number;

  /** Gunung api: radius km (default 100, maks 500). */
  @OptNum(1, 500) volcano_radius_km?: number;
  /** Gunung api: status minimum 1-4 (default 2 = Waspada). */
  @IsOptional() @Transform(emptyToUndefined) @Type(() => Number) @IsIn([1, 2, 3, 4])
  volcano_min_status?: 1 | 2 | 3 | 4;
}
