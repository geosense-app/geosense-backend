import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, Matches, MaxLength, Min } from 'class-validator';

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Postman mengirim `?search=&city_id=` kosong; anggap tidak diisi. */
export const emptyToUndefined = ({ value }: { value: unknown }) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

export class Page1QueryDto {
  @IsOptional() @Transform(emptyToUndefined) @Type(() => Number) @IsInt() @Min(1)
  page?: number;
}

/** start_date / end_date (YYYY-MM-DD) + search + page. */
export class DateRangeSearchQueryDto extends Page1QueryDto {
  @IsOptional() @Transform(emptyToUndefined)
  @Matches(DATE_RE, { message: 'start_date harus berformat YYYY-MM-DD' })
  start_date?: string;

  @IsOptional() @Transform(emptyToUndefined)
  @Matches(DATE_RE, { message: 'end_date harus berformat YYYY-MM-DD' })
  end_date?: string;

  @IsOptional() @Transform(emptyToUndefined) @IsString() @MaxLength(200)
  search?: string;
}

export class UuidParamDto {
  @IsUUID()
  id!: string;
}
