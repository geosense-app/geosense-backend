export const KELUARGA_SAFETY_STATUSES = [
  'AMAN',
  'EVAKUASI',
  'BUTUH_BANTUAN',
  'BELUM_LAPOR',
] as const;

export type KeluargaSafetyStatus = (typeof KELUARGA_SAFETY_STATUSES)[number];

export interface KeluargaHazardSummary {
  provinsi: string | null;
  kab_kota: string | null;
  inHazardZone: boolean;
  zones: string[];
}

export interface KeluargaGroup {
  id: string;
  code: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface KeluargaMember {
  id: string;
  groupId: string;
  name: string;
  role: string | null;
  status: KeluargaSafetyStatus;
  latitude: number | null;
  longitude: number | null;
  accuracyMeters: number | null;
  note: string | null;
  hazardSummary: KeluargaHazardSummary | null;
  checkinToken: string;
  lastUpdatedAt: string | null;
  createdAt: string;
}

export interface KeluargaStoreData {
  groups: KeluargaGroup[];
  members: KeluargaMember[];
}

export interface KeluargaMemberView {
  id: string;
  name: string;
  role: string | null;
  status: KeluargaSafetyStatus;
  latitude: number | null;
  longitude: number | null;
  accuracyMeters: number | null;
  note: string | null;
  hazardSummary: KeluargaHazardSummary | null;
  checkinToken: string;
  checkinPath: string;
  checkinUrl: string;
  lastUpdatedAt: string | null;
  createdAt: string;
}

export interface KeluargaGroupSummary {
  total: number;
  aman: number;
  evakuasi: number;
  butuhBantuan: number;
  belumLapor: number;
}

export interface KeluargaGroupView {
  group: {
    id: string;
    code: string;
    name: string;
    groupCheckinPath: string;
    groupCheckinUrl: string;
    createdAt: string;
    updatedAt: string;
  };
  summary: KeluargaGroupSummary;
  members: KeluargaMemberView[];
}

export interface KeluargaStreamPayload {
  type: 'snapshot' | 'member_joined' | 'member_updated';
  timestamp: string;
  data: KeluargaGroupView;
}
