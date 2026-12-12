import { BadRequestException } from '@nestjs/common';

function isRealDate(s: string): boolean {
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/**
 * Dokumentasi MAGMA untuk filter tidak menyebut batas min/maks tanggal, jadi
 * hanya divalidasi: tanggal nyata dan end_date >= start_date.
 */
export function assertValidDateRange(start?: string, end?: string): void {
  for (const [name, v] of [['start_date', start], ['end_date', end]] as const) {
    if (v && !isRealDate(v)) throw new BadRequestException(`${name} bukan tanggal yang valid`);
  }
  if (start && end && end < start) {
    throw new BadRequestException('end_date harus >= start_date');
  }
}
