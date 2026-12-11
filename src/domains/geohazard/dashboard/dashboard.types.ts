export interface ActivityLevelEntry<TVolcano> {
  /** 1 (Normal) s.d. 4 (Awas) */
  level: 1 | 2 | 3 | 4;
  /** mis. "Level III (Siaga)" */
  status: string;
  jumlah: number;
  daftar_gunungapi: TVolcano[];
}

/** /dashboard/gunung-api dan /status/volcano-list/status (url kosong pada dashboard). */
export interface ActivityLevelSummary {
  url: string;
  latest: ActivityLevelEntry<string>[];
}

/** /status/volcano-list/status-date, selalu 4 entri. */
export interface ActivityLevelSummaryWithDate {
  url: string;
  latest: ActivityLevelEntry<{ name: string; date: string }>[];
}

export interface RekomendasiItem {
  date: string | null;
  context: string | null;
  url: string | null;
}

/** Objek polos, tanpa pembungkus success/data; kunci memakai tanda hubung. */
export interface RekomendasiTeknis {
  lapsus: RekomendasiItem | null;
  'gerakan-tanah': RekomendasiItem | null;
  'analisis-geologi': RekomendasiItem | null;
}

export interface DashboardStatistics {
  var: number;
  ven: number;
  vona: number;
}

export interface PressReleaseSummary {
  id: string;
  title: string;
  route: string;
  letter_number: string;
  date: string;
  author: string;
  volcano: { code: string | null; name: string | null };
  thumbnail: string;
  detail_url: string;
}

export interface PressReleaseAttachment {
  name: string;
  url: string;
  caption: string | null;
}

export interface PressReleaseDetail extends PressReleaseSummary {
  /** HTML */
  content: string;
  /** 1 = terbit, 0 = belum */
  status: number;
  hit: number;
  categories: string[];
  tags: string[];
  documents: PressReleaseAttachment[];
  maps: PressReleaseAttachment[];
  images: PressReleaseAttachment[];
}

export interface VolcanoRef {
  ga_code: string;
  smithsonian_id: number;
  ga_nama_gapi: string;
  ga_kab_gapi: string;
  ga_prov_gapi: string;
  ga_koter_gapi: string;
  ga_elev_gapi: number;
  ga_lat_gapi: number;
  ga_lon_gapi: number;
  /** 1 s.d. 4 */
  ga_status: number;
  has_vona: boolean;
  url: string;
  since: { date: string; timezone_type: 7 | 8 | 9; timezone: string };
}

export interface Highlights {
  gunung_api: {
    headers: Record<string, never>;
    exception: null;
    /** tanggal berlaku format d-m-Y (hari dulu) */
    original: ActivityLevelEntry<{ name: string; date: string }>[];
  };
  gerakan_tanah: { lokasi: string; date: string; url: string; zone: 'WIB' } | null;
  gempa_bumi: { lokasi: string; date: string; url: string; zone: 'WIB' } | null;
}
