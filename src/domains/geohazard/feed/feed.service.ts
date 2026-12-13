import { BadRequestException, Injectable } from '@nestjs/common';
import { EarthquakeService } from '../earthquake/earthquake.service.js';
import { GroundMovementService } from '../ground-movement/ground-movement.service.js';
import { VarService } from '../volcano/var/var.service.js';
import { VenService } from '../volcano/ven/ven.service.js';
import { assertValidDateRange } from '../common/date-range.util.js';
import { LinksMetaPage } from '../common/geohazard.types.js';
import { FeedQueryDto } from './feed.dto.js';
import {
  Sortable,
  groundMovementToFeed,
  quakeToFeed,
  varToFeed,
  venToFeed,
  wibDate,
} from './feed.mapper.js';
import { FeedItem, FeedItemCategory, FeedResponse } from './feed.types.js';

const PER_PAGE = 15; // sama dengan paginasi MAGMA
const MAX_UPSTREAM_PAGES = 10; // pengaman: maks 10 halaman per sumber per permintaan
const MIN_DATE = '2015-05-01';

const todayWib = () => wibDate(Date.now());
const byNewest = (a: Sortable, b: Sortable) => b.ms - a.ms;

@Injectable()
export class FeedService {
  constructor(
    private readonly quakes: EarthquakeService,
    private readonly groundMovements: GroundMovementService,
    private readonly ven: VenService,
    private readonly var_: VarService,
  ) {}

  async feed(q: FeedQueryDto): Promise<FeedResponse> {
    const today = todayWib();
    const date = q.date ?? today;
    const category = q.category ?? 'semua';
    const page = q.page ?? 1;

    assertValidDateRange(date, date);
    if (date > today) throw new BadRequestException('date tidak boleh setelah hari ini');
    if (date < MIN_DATE) throw new BadRequestException(`date minimum ${MIN_DATE}`);

    const base = { date, category, page, per_page: PER_PAGE };

    // Gempa & longsor: MAGMA sudah punya filter tanggal + paginasi, jadi diteruskan apa adanya.
    if (category === 'gempa') {
      const r = await this.quakes.filter({ start_date: date, end_date: date, page });
      return { ...base, ...this.fromUpstream(r, quakeToFeed), unavailable: [] };
    }
    if (category === 'longsor') {
      const r = await this.groundMovements.filter({ start_date: date, end_date: date, page });
      return { ...base, ...this.fromUpstream(r, groundMovementToFeed), unavailable: [] };
    }

    // Gunung api: tidak ada filter tanggal tanpa `code`, jadi himpun kejadian hari itu lalu paginasi lokal.
    if (category === 'gunung') {
      const all = (await this.volcanoDay(date, today)).sort(byNewest);
      return { ...base, ...this.slice(all, page), unavailable: [] };
    }

    // Semua: gabungkan ketiganya, urut terbaru -> lama, paginasi lokal.
    const sources: [FeedItemCategory, Promise<Sortable[]>][] = [
      ['gempa', this.quakeDay(date)],
      ['gunung', this.volcanoDay(date, today)],
      ['longsor', this.groundDay(date)],
    ];
    const settled = await Promise.allSettled(sources.map(([, p]) => p));
    if (settled.every((s) => s.status === 'rejected')) throw (settled[0] as PromiseRejectedResult).reason;

    const unavailable: FeedItemCategory[] = [];
    const merged: Sortable[] = [];
    settled.forEach((s, i) => {
      if (s.status === 'fulfilled') merged.push(...s.value);
      else unavailable.push(sources[i][0]);
    });
    merged.sort(byNewest);
    return { ...base, ...this.slice(merged, page), unavailable };
  }

  // ---- helpers ----

  private fromUpstream<T>(r: LinksMetaPage<T>, map: (x: T) => Sortable) {
    const meta = r.meta;
    return {
      data: (r.data ?? []).map((x) => map(x).item),
      has_more: !!meta && meta.current_page < meta.last_page,
    };
  }

  private slice(all: Sortable[], page: number): { data: FeedItem[]; has_more: boolean } {
    const start = (page - 1) * PER_PAGE;
    return {
      data: all.slice(start, start + PER_PAGE).map((s) => s.item),
      has_more: start + PER_PAGE < all.length,
    };
  }

  /** Ambil semua halaman suatu sumber ber-halaman (dibatasi MAX_UPSTREAM_PAGES). */
  private async allPages<T>(
    fetchPage: (page: number) => Promise<LinksMetaPage<T>>,
    stopAfter?: (items: T[]) => boolean,
  ): Promise<T[]> {
    const out: T[] = [];
    for (let p = 1; p <= MAX_UPSTREAM_PAGES; p++) {
      const r = await fetchPage(p);
      const items = r.data ?? [];
      out.push(...items);
      if (!r.meta || p >= r.meta.last_page || items.length === 0) break;
      if (stopAfter?.(items)) break;
    }
    return out;
  }

  private async quakeDay(date: string): Promise<Sortable[]> {
    const rows = await this.allPages((page) =>
      this.quakes.filter({ start_date: date, end_date: date, page }),
    );
    return rows.map(quakeToFeed);
  }

  private async groundDay(date: string): Promise<Sortable[]> {
    const rows = await this.allPages((page) =>
      this.groundMovements.filter({ start_date: date, end_date: date, page }),
    );
    return rows.map(groundMovementToFeed);
  }

  /**
   * Gunung api untuk satu tanggal:
   *  - VEN (notifikasi erupsi): daftar global terbaru-dulu tanpa filter tanggal -> dipindai
   *    sampai halaman yang seluruhnya lebih lama dari `date`.
   *  - VAR (status resmi saat ini): hanya disertakan bila `date` = hari ini, status >= Waspada.
   */
  private async volcanoDay(date: string, today: string): Promise<Sortable[]> {
    const out: Sortable[] = [];

    const venRows = await this.allPages(
      (page) => this.ven.list({ page }),
      (items) => {
        // Daftar VEN terurut terbaru -> lama; berhenti jika kejadian terakhir halaman ini sudah < date.
        const oldest = venToFeed(items[items.length - 1]).ms;
        return oldest > 0 && wibDate(oldest) < date;
      },
    );
    for (const v of venRows) {
      const s = venToFeed(v);
      if (s.ms > 0 && wibDate(s.ms) === date) out.push(s);
    }

    if (date === today) {
      try {
        const all = await this.var_.latestAll();
        for (const r of Array.isArray(all) ? all : []) {
          if (r?.gunung_api && r.gunung_api.status >= 2) out.push(varToFeed(r));
        }
      } catch {
        // VAR gagal tidak boleh menggagalkan VEN.
      }
    }
    return out;
  }
}
