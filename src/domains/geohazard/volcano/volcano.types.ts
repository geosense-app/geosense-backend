export interface Wrapped<T> {
  success: boolean;
  data: T;
}

/** Format paginasi `data` + `links` + `meta` (VAR by code, VEN, VONA). */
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

/** Format paginasi datar milik `var/filter` (legacy). */
export interface FlatPage<T> {
  data: T[];
  current_page: number;
  from: number;
  to: number;
  last_page: number;
  per_page: number;
  total: number;
  path: string;
  first_page_url: string;
  last_page_url: string;
  prev_page_url: string | null;
  next_page_url: string | null;
}

/** Format paginasi Visual & Helicorder (page mulai 0). */
export interface OffsetPage<T> {
  total: number;
  offset: number;
  limit: number;
  data: T[];
}

export interface VarReport {
  gunung_api: {
    code: string;
    nama: string;
    deskripsi: string;
    status: 1 | 2 | 3 | 4;
    koordinat: { latitude: number; longitude: number };
    elevation: number;
  };
  laporan_terakhir: {
    noticenumber: string;
    tanggal: string;
    dibuat_oleh: string;
    visual: { deskripsi: string; lainnya: string; foto: string | null };
    klimatologi: { deskripsi: string };
    gempa: { deskripsi: string[]; grafik: string };
    rekomendasi: string;
  };
  url: string;
  share: { url: string; description: string; photo: string | null };
}

export interface VenEvent {
  id: string;
  code_ga: string;
  nama_gunung_api: string;
  latitude: number;
  longitude: number;
  elevation: number;
  local_date: string;
  local_time: string;
  local_datetime: string;
  time_zone: 'WIB' | 'WITA' | 'WIT';
  iso_datetime: string;
  foto: string | null;
  tingkat_aktivitas: string;
  rekomendasi: string;
  deskripsi: { visual: string; instrumental: string };
  pelapor: string;
  share: { url: string; description: string; photo: string | null };
}

export interface Vona {
  uuid: string;
  noticenumber: string;
  issued: string;
  issued_utc: string;
  code_id: string;
  smithsonian_id: number;
  volcano: string;
  cu_code: string;
  prev_code: string;
  location: string;
  vas: string;
  vch_summit: number;
  vch_asl: number;
  vch_other: string;
  remarks: string | null;
  type: string;
  sent: boolean;
  volcano_information: {
    code: string;
    name: string;
    latitude: number;
    longitude: number;
    elevation: number;
  };
  description: string;
  share: { url: string; description: string };
}

export interface VisualCamera {
  id: string;
  volcano_code: string;
  volcano_name: string;
  station: string;
  sensor: 'CCTV' | 'IRCAM' | 'THERMAL';
  hit: number;
  captured_at: string | null;
  urls: string[];
}

export interface Helicorder {
  id: number;
  volcano_code: string;
  volcano_name: string;
  scnl: string;
  station: string;
  channel: string;
  network: string;
  location: string;
  hit: number;
  preview: {
    url: string;
    original_file_name: string;
    token: null;
    caption: null;
  };
}

export interface NearbyVolcano {
  /** Kode gunung api MAGMA */
  id: string;
  /** `${kode}:${status}` agar perubahan status memicu notifikasi baru. */
  dedupe_key: string;
  nama: string;
  /** Status resmi MAGMA (1 Normal, 2 Waspada, 3 Siaga, 4 Awas), diteruskan apa adanya. */
  status: 1 | 2 | 3 | 4;
  status_label: string;
  latitude: number;
  longitude: number;
  elevation: number;
  /** Waktu laporan VAR terakhir, apa adanya dari MAGMA. */
  tanggal_laporan: string;
  noticenumber: string;
  rekomendasi: string;
  url: string;
  distance_km: number;
  notification: import('../common/geohazard.types.js').NearbyNotification;
}
