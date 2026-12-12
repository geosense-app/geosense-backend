import { Type } from 'class-transformer';
import { IsDefined, IsInt, IsNumber, Max, Min } from 'class-validator';

/** Validates the user's bounded search area before contacting Overpass. */
export class TitikKumpulQueryDto {
  @IsDefined()
  @Type(() => Number)
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(-90)
  @Max(90)
  lat!: number;

  @IsDefined()
  @Type(() => Number)
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(-180)
  @Max(180)
  lng!: number;

  @IsDefined()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5000)
  radius!: number;
}
