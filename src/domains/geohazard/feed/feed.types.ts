export const FEED_CATEGORIES = ['semua', 'gempa', 'gunung', 'longsor'] as const;
export type FeedCategoryKey = (typeof FEED_CATEGORIES)[number];
export type FeedItemCategory = Exclude<FeedCategoryKey, 'semua'>;

/** Satu kartu di halaman Feed aplikasi (sudah dinormalisasi dari 3 sumber MAGMA). */
export interface FeedItem {
  /** Unik lintas kategori, mis. `gempa:<uuid>`. */
  id: string;
  category: FeedItemCategory;
  /** Teks pada lencana kartu, mis. "III-IV MMI", "LEVEL III (SIAGA)". */
  badge: string;
  /** Jam kejadian sesuai zona waktu sumber, mis. "09:14 WIB". */
  time: string;
  /** ISO 8601 (UTC), dipakai untuk pengurutan. null bila waktu tidak bisa di-parse. */
  occurred_at: string | null;
  title: string;
  description: string;
  latitude: number | null;
  longitude: number | null;
  url: string | null;
}

export interface FeedResponse {
  /** Tanggal (WIB) yang diminta, YYYY-MM-DD. */
  date: string;
  category: FeedCategoryKey;
  page: number;
  per_page: number;
  has_more: boolean;
  /** Sumber yang gagal dimuat (hanya untuk category=semua). Kosong BUKAN berarti tidak ada kejadian. */
  unavailable: FeedItemCategory[];
  data: FeedItem[];
}
