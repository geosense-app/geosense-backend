const V2 = '/api/v2';

export const DASHBOARD_ENDPOINTS = {
  gunungApi: `${V2}/geohazard-dashboard/gunung-api`,
  rektek: `${V2}/geohazard-dashboard/rektek`,
  statistics: `${V2}/geohazard-dashboard/statistics`,
} as const;

/** "Status dan Informasi": ringkasan lintas-domain & referensi. */
export const STATUS_ENDPOINTS = {
  pressRelease: {
    list: `${V2}/press-release`,
    byRoute: (route: string) => `${V2}/press-release/${encodeURIComponent(route)}`,
  },
  volcanoList: `${V2}/volcano/list`,
  volcanoStatus: `${V2}/volcano/list/status`,
  volcanoStatusDate: `${V2}/volcano/list/status-date`,
  highlights: `${V2}/home/esdm`,
} as const;

export const DASHBOARD_TTL = {
  summary: 60_000,
  statistics: 60_000,
  pressRelease: 60_000,
  pressReleaseDetail: 10 * 60_000, // tiap panggilan upstream menambah view count
  volcanoList: 10 * 60_000,
  volcanoStatus: 60_000,
  highlights: 30_000,
} as const;
