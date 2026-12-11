import { Transform } from 'class-transformer';
import { IsOptional, Matches } from 'class-validator';
import { DateRangeSearchQueryDto, emptyToUndefined } from '../common/geohazard.dto.js';

export class GroundMovementFilterQueryDto extends DateRangeSearchQueryDto {
  /** ID provinsi persis dari /geohazard/area/provinces */
  @IsOptional() @Transform(emptyToUndefined) @Matches(/^\d{1,10}$/, { message: 'province_id harus berupa angka' })
  province_id?: string;

  /** ID kabupaten/kota persis dari /geohazard/area/provinces/:id/cities */
  @IsOptional() @Transform(emptyToUndefined) @Matches(/^\d{1,10}$/, { message: 'city_id harus berupa angka' })
  city_id?: string;
}
