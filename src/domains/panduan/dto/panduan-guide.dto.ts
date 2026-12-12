import { IsEnum, IsOptional, IsString } from 'class-validator';

export const PANDAUAN_JENIS = [
  'gempa',
  'gunung-api',
  'longsor',
  'tsunami',
] as const;

export type PanduanJenis = (typeof PANDAUAN_JENIS)[number];

export interface PanduanLangkah {
  urut: number;
  judul: string;
  isi: string;
  icon?: string;
}

export interface PanduanGuide {
  jenis: PanduanJenis;
  judul: string;
  deskripsi: string;
  icon: string;
  warna: string;
  langkah: PanduanLangkah[];
  darurat: {
    nomor: string;
    nama: string;
  }[];
  antiHoaks: {
    judul: string;
    benar: string;
    salah: string;
  }[];
}

export class PanduanGuideQueryDto {
  @IsOptional()
  @IsString()
  @IsEnum(PANDAUAN_JENIS, {
    message: 'jenis harus salah satu: gempa, gunung-api, longsor, tsunami',
  })
  jenis?: PanduanJenis;
}