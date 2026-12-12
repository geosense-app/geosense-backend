/** Respons CAP berupa XML mentah (CAP v1.2 / Atom); tidak di-parse di backend. */
export type CapXml = string;

export const CAP_CONTENT_TYPE = 'application/xml; charset=utf-8';
export const CAP_ATOM_CONTENT_TYPE = 'application/atom+xml; charset=utf-8';

/** Cache-Control ke klien, selaras dengan upstream. */
export const CAP_CACHE_CONTROL = {
  short: 'public, max-age=30',
  immutable: 'public, max-age=21600',
} as const;
