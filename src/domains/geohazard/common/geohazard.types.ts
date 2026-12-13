export interface Wrapped<T> {
  success: boolean;
  data: T;
}

/** Paginasi `data` + `links` + `meta` (15 item/halaman, page mulai 1). */
export interface LinksMetaPage<T> {
  data: T[];
  links: { first: string; last: string; prev: string | null; next: string | null };
  meta: {
    current_page: number;
    from: number;
    last_page: number;
    path: string;
    per_page: number;
    to: number;
    total: number;
  };
}

/** Prioritas notifikasi di aplikasi ini; BUKAN status/tingkat resmi PVMBG. */
export type NotificationLevel = 'rendah' | 'sedang' | 'tinggi';

export interface NearbyNotification {
  level: NotificationLevel;
  title: string;
  body: string;
}

/** Parameter pencarian yang sudah diberi default oleh NearbyService. */
export interface NearbyCriteria {
  lat: number;
  lng: number;
  now: number;
  quake: { radiusKm: number; maxAgeHours: number };
  groundMovement: { radiusKm: number; maxAgeHours: number };
  volcano: { radiusKm: number; minStatus: 1 | 2 | 3 | 4 };
}

export const NEARBY_SOURCE = 'MAGMA Indonesia, PVMBG' as const;
export const NEARBY_DISCLAIMER = 'Aplikasi ini bukan merupakan kanal peringatan resmi PVMBG.';
export const NEARBY_FOOTER = `Sumber: ${NEARBY_SOURCE}. Bukan kanal peringatan resmi PVMBG.`;
