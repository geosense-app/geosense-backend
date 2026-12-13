import { NearbyEarthquake } from '../earthquake/earthquake.types.js';
import { NearbyGroundMovement } from '../ground-movement/ground-movement.types.js';
import { NearbyVolcano } from '../volcano/volcano.types.js';
import { NearbyCriteria } from '../common/geohazard.types.js';

export type HazardKey = 'gempa_bumi' | 'gerakan_tanah' | 'gunung_api';

export interface NearbyResponse {
  /** Atribusi wajib (Ketentuan Teknis & Keamanan bag. 8). */
  source: 'MAGMA Indonesia, PVMBG';
  disclaimer: string;
  /** Waktu respons dibuat (ISO UTC). Data MAGMA di-cache maks. 5 menit (gunung api) / ~1 menit lainnya. */
  generated_at: string;
  query: Omit<NearbyCriteria, 'now'>;
  /** true bila salah satu dari tiga daftar tidak kosong. */
  has_alert: boolean;
  /** Sumber yang gagal dimuat (daftarnya kosong di respons, bukan berarti aman). */
  unavailable: HazardKey[];
  /** Tiga daftar terpisah. Gempa & gerakan tanah: terdekat dulu. Gunung api: status tertinggi dulu. */
  gempa_bumi: NearbyEarthquake[];
  gerakan_tanah: NearbyGroundMovement[];
  gunung_api: NearbyVolcano[];
}
