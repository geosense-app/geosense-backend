import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

const upper = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toUpperCase() : value;

export const CODE_RE = /^[A-Za-z0-9_-]{1,20}$/;
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Paginasi mulai dari 1 (VAR by code, VEN, VONA, semua filter). */
export class Page1QueryDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page?: number;
}

/** Paginasi mulai dari 0 (Visual, Helicorder). */
export class ZeroBasedListQueryDto {
  @IsOptional() @Transform(upper) @Matches(CODE_RE)
  volcano_code?: string;

  @IsOptional() @Type(() => Number) @IsInt() @Min(0)
  page?: number;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)
  size?: number;

  @IsOptional() @IsString() @MaxLength(100)
  search?: string;
}

/** Query filter tanggal: VAR/VEN/VONA `filter`. */
export class VolcanoFilterQueryDto extends Page1QueryDto {
  @Transform(upper) @Matches(CODE_RE)
  code!: string;

  @IsOptional() @Matches(DATE_RE, { message: 'start_date harus berformat YYYY-MM-DD' })
  start_date?: string;

  @IsOptional() @Matches(DATE_RE, { message: 'end_date harus berformat YYYY-MM-DD' })
  end_date?: string;
}

export class CodeParamDto {
  @Transform(upper) @Matches(CODE_RE)
  code!: string;
}

export class VarNoticeParamDto extends CodeParamDto {
  @Matches(/^[A-Za-z0-9]{1,40}$/)
  noticenumber!: string;
}

export class UuidParamDto {
  @IsUUID()
  id!: string;
}

export class VonaUuidParamDto {
  @IsUUID()
  uuid!: string;
}

export class VisualIdParamDto {
  /** {volcano_code}:{station}:{sensor}:{index}, mis. KRA:LV93:CCTV:0 */
  @Matches(/^[A-Za-z0-9_.-]+:[A-Za-z0-9_.-]+:[A-Za-z0-9_.-]+:\d+$/, {
    message: 'id harus berformat {volcano_code}:{station}:{sensor}:{index}',
  })
  id!: string;
}

export class ScnlParamDto {
  /** Station_Channel_Network_Location, mis. GTOH_EHZ_VG_00 */
  @Matches(/^[A-Za-z0-9]+_[A-Za-z0-9]+_[A-Za-z0-9]+_[A-Za-z0-9]+$/, {
    message: 'scnl harus berformat Station_Channel_Network_Location',
  })
  scnl!: string;
}
