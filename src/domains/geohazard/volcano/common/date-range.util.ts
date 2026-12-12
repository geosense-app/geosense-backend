import { BadRequestException } from '@nestjs/common';

const MIN_DATE = '2015-05-01';

function todayWib(): string {
  return new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
}

function isRealDate(s: string): boolean {
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/**
 * Aturan MAGMA untuk filter tanggal: minimum 2015-05-01, tidak boleh melewati
 * hari ini, dan end_date >= start_date. Divalidasi lokal agar request yang
 * pasti ditolak tidak membebani kuota/API hulu.
 */
export function assertDateRange(start?: string, end?: string): void {
  const today = todayWib();
  for (const [name, v] of [['start_date', start], ['end_date', end]] as const) {
    if (!v) continue;
    if (!isRealDate(v)) throw new BadRequestException(`${name} bukan tanggal yang valid`);
    if (v < MIN_DATE) throw new BadRequestException(`${name} minimum ${MIN_DATE}`);
    if (v > today) throw new BadRequestException(`${name} tidak boleh setelah hari ini`);
  }
  if (start && end && end < start) {
    throw new BadRequestException('end_date harus >= start_date');
  }
}
