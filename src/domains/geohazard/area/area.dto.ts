import { Matches } from 'class-validator';

export class ProvinceIdParamDto {
  @Matches(/^\d{1,10}$/, { message: 'provinceId harus berupa angka' })
  provinceId!: string;
}

export class CityIdParamDto {
  @Matches(/^\d{1,10}$/, { message: 'cityId harus berupa angka' })
  cityId!: string;
}
