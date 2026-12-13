/** Item pada list & filter. deskripsi/kerentanan/rekomendasi hanya kutipan (maks 300 karakter + …). */
export interface GroundMovementSummary {
  id: string;
  judul: string;
  pelapor: string;
  local_datetime: string;
  updated_at: string;
  time_zone: 'WIB' | 'WITA' | 'WIT';
  iso_datetime: string;
  latitude: number;
  longitude: number;
  provinsi: string;
  kabupaten_kota: string;
  kecamatan: string;
  kelurahan: string;
  deskripsi: string;
  /** null bila tidak diisi */
  kerentanan: string | null;
  /** null = masih dievaluasi tim lapangan */
  rekomendasi: string | null;
  url: string;
  thumbnail: string | null;
  share: { url: string; description: string };
}

/** Detail (by ID & latest). */
export interface GroundMovementDetail {
  laporan: {
    id: string;
    /** Peta ZKGT; belum diimplementasikan, selalu null */
    peta: string | null;
    pelapor: string;
    judul: string;
    local_date: string;
    /** Dipisah tanda hubung: H-i-s, mis. 12-21-00 */
    local_time: string;
    local_datetime: string;
    time_zone: 'WIB';
    iso_datetime: string;
    /** Teks naratif berbahasa Indonesia */
    updated_at: string;
    /** Belum diimplementasikan, selalu [] */
    tingkat_kerentanan: unknown[];
    /** HTML */
    deskripsi: string;
    foto_sosialisasi: string | null;
    foto_kejadian: string[] | null;
  };
  /** Potongan HTML per baris; gabungkan berurutan untuk dirender */
  rekomendasi: string[] | null;
  share: { url: string; description: string };
}

export interface NearbyGroundMovement {
  id: string;
  dedupe_key: string;
  judul: string;
  pelapor: string;
  latitude: number;
  longitude: number;
  provinsi: string;
  kabupaten_kota: string;
  kecamatan: string;
  kelurahan: string;
  local_datetime: string;
  time_zone: string;
  iso_datetime: string;
  /** Kutipan dari MAGMA (maks 300 karakter). */
  deskripsi: string;
  kerentanan: string | null;
  /** null = masih dievaluasi tim lapangan */
  rekomendasi: string | null;
  url: string;
  distance_km: number;
  age_minutes: number;
  notification: import('../common/geohazard.types.js').NearbyNotification;
}
