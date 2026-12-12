import { Transform, Type } from 'class-transformer';
import {
  IsDefined,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import {
  KELUARGA_SAFETY_STATUSES,
  type KeluargaSafetyStatus,
} from './keluarga.types.js';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const trimOptionalString = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
};

const upperTrimmed = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toUpperCase() : value;

export class GroupCodeParamDto {
  @Transform(upperTrimmed)
  @Matches(/^[A-Z0-9-]{4,16}$/, {
    message: 'Kode grup harus 4-16 karakter alfanumerik.',
  })
  code!: string;
}

export class CheckinTokenParamDto {
  @Matches(/^[A-Za-z0-9_-]{12,64}$/, {
    message: 'Token check-in tidak valid.',
  })
  token!: string;
}

export class CreateKeluargaGroupDto {
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  groupName!: string;

  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  creatorName!: string;

  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  @MaxLength(40)
  role?: string;
}

export class JoinKeluargaGroupDto {
  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  name!: string;

  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  @MaxLength(40)
  role?: string;
}

export class KeluargaCheckinDto {
  @Transform(upperTrimmed)
  @IsIn(KELUARGA_SAFETY_STATUSES, {
    message: 'status harus AMAN, EVAKUASI, BUTUH_BANTUAN, atau BELUM_LAPOR',
  })
  status!: KeluargaSafetyStatus;

  @ValidateIf(
    (o: KeluargaCheckinDto) =>
      o.latitude !== undefined || o.longitude !== undefined,
  )
  @IsDefined({ message: 'latitude wajib diisi jika longitude dikirim' })
  @Type(() => Number)
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(-90)
  @Max(90)
  latitude?: number;

  @ValidateIf(
    (o: KeluargaCheckinDto) =>
      o.latitude !== undefined || o.longitude !== undefined,
  )
  @IsDefined({ message: 'longitude wajib diisi jika latitude dikirim' })
  @Type(() => Number)
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(-180)
  @Max(180)
  longitude?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(0)
  @Max(100_000)
  accuracyMeters?: number;

  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  @MaxLength(280)
  note?: string;
}

export class GroupCheckinDto extends KeluargaCheckinDto {
  @IsOptional()
  @IsUUID()
  memberId?: string;

  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  name?: string;

  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  @MaxLength(40)
  role?: string;
}
