import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { DATE_RE, emptyToUndefined } from '../common/geohazard.dto.js';

export class StatisticsQueryDto {
  /** Jumlah hari ke belakang (hari ini dihitung hari ke-1). Default 1. */
  @IsOptional() @Transform(emptyToUndefined) @Type(() => Number) @IsInt() @Min(1) @Max(3650)
  period?: number;
}

/** Maks 100; nilai lebih besar dipotong menjadi 100 (sesuai perilaku MAGMA). */
const clampLimit = ({ value }: { value: unknown }) => {
  if (value === undefined || value === null || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(n, 100) : value;
};

export class PressReleaseQueryDto {
  @IsOptional() @Transform(emptyToUndefined) @IsString() @MaxLength(200)
  search?: string;

  @IsOptional() @Transform(emptyToUndefined) @Type(() => Number) @IsInt() @Min(1)
  page?: number;

  @IsOptional() @Transform(clampLimit) @IsInt() @Min(1)
  limit?: number;

  /** Kode gunung api (sama dengan ga_code di /status/volcano-list) */
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() !== '' ? value.trim().toUpperCase() : undefined,
  )
  @Matches(/^[A-Za-z0-9_-]{1,20}$/)
  volcode?: string;

  @IsOptional() @Transform(emptyToUndefined)
  @Matches(DATE_RE, { message: 'start_date harus berformat YYYY-MM-DD' })
  start_date?: string;

  @IsOptional() @Transform(emptyToUndefined)
  @Matches(DATE_RE, { message: 'end_date harus berformat YYYY-MM-DD' })
  end_date?: string;
}

export class PressReleaseRouteParamDto {
  /** Slug, field `route` dari daftar laporan khusus */
  @Matches(/^[A-Za-z0-9][A-Za-z0-9._~-]{0,299}$/, { message: 'route tidak valid' })
  route!: string;
}
