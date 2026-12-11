export interface Wrapped<T> {
  success: boolean;
  data: T;
  message?: string;
}

/** Kawasan Rawan Bencana gunung api. `indga` = level KRB 1-3. */
export interface VolcanoZone {
  id: number;
  object_id1?: number;
  namobj: string;
  fcode?: string;
  lcode?: string;
  remark: string;
  indga: number;
}

/** Overlay pemodelan (bukan KRB); `indga` = 0. Provisional, tampilkan `remark`. */
export type VolcanoAdvisoryZone = VolcanoZone;

export interface GroundMovementZone {
  id?: number;
  objectid?: number;
  unsur: string;
  keterangan: string;
  wilayah: string;
  zona: string;
  lcode?: string;
}

export interface EarthquakeZone {
  objectid?: number;
  krbid: string;
  kelas: string;
  namobj: string;
  lcode?: string;
  fcode?: string;
}

export interface TsunamiZone {
  unsur: string;
  wilayah: string;
  tahun: string | number;
  [k: string]: unknown;
}

/** Tiap field hazard bernilai null jika titik di luar zona terpetakan. */
export interface GeohazardLocation {
  provinsi: string | null;
  kab_kota: string | null;
  volcano: VolcanoZone | null;
  volcano_advisory: VolcanoAdvisoryZone | null;
  ground_movement: GroundMovementZone | null;
  earthquake: EarthquakeZone | null;
  tsunami: TsunamiZone | null;
}

export interface MapLayerList {
  workspaces: string[];
  layers: string[];
}
