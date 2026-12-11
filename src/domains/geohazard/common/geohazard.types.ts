export interface Wrapped<T> {
  success: boolean;
  data: T;
}

/** Paginasi `data` + `links` + `meta` (15 item/halaman, page mulai 1). */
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
