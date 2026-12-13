export interface EarthquakeStudy {
  id: string;
  judul: string;
  /** HTML */
  deskripsi: string;
  /** HTML */
  rekomendasi: string;
  /** Sama dengan local_datetime (legacy) */
  date: string;
  local_datetime: string;
  time_zone: 'WIB';
  /** Skala Richter (SR) */
  magnitude: number;
  /** Kedalaman hiposenter (km) */
  kedalaman: number;
  latitude: number;
  longitude: number;
  lokasi: string;
  kota_terdekat: string;
  /** Sama dengan time_zone (legacy) */
  zone: string;
  /** Skala MMI; null bila belum dilaporkan */
  intensitas: string | null;
  berpotensi_tsunami: boolean;
  url: string;
  thumbnail: string | null;
  share: { url: string; description: string };
}

export type NotificationLevel = 'rendah' | 'sedang' | 'tinggi';

export interface NearbyEarthquake {
  id: string;
  judul: string;
  magnitude: number;
  kedalaman: number;
  latitude: number;
  longitude: number;
  lokasi: string;
  kota_terdekat: string;
  local_datetime: string;
  time_zone: string;
  intensitas: string | null;
  berpotensi_tsunami: boolean;
  url: string;
  /** Jarak dari posisi pengguna (km, 1 desimal). */
  distance_km: number;
  /** Umur kejadian saat respons dibuat (menit). */
  age_minutes: number;
  /** Teks siap tampil untuk notifikasi; `level` = prioritas di aplikasi, bukan status resmi. */
  notification: { level: NotificationLevel; title: string; body: string };
}

export interface NearbyEarthquakeResponse {
  /** Atribusi wajib (Ketentuan Teknis & Keamanan bag. 8). */
  source: 'MAGMA Indonesia, PVMBG';
  disclaimer: string;
  /** Waktu respons dibuat (ISO UTC). Data MAGMA di-cache maks. ~60 detik. */
  generated_at: string;
  query: { lat: number; lng: number; radius_km: number; max_age_hours: number };
  has_alert: boolean;
  nearest: NearbyEarthquake | null;
  /** Urut dari yang terdekat. */
  events: NearbyEarthquake[];
}
