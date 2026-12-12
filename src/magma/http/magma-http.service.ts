import {
  BadGatewayException,
  GatewayTimeoutException,
  HttpException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { AxiosError, AxiosResponse } from 'axios';
import { MagmaAuthService } from '../auth/magma-auth.service.js';
import { MagmaCacheService } from './magma-cache.service.js';

export interface MagmaGetOptions {
  query?: Record<string, string | number | boolean | undefined>;
  /** TTL cache (ms). Default dari env, minimum 3000. Untuk getRaw: tanpa ttlMs = tidak di-cache. */
  ttlMs?: number;
  /** false untuk endpoint tanpa token (Geospatial, CAP). Default true. */
  auth?: boolean;
  /** 'text' untuk XML (CAP). Untuk biner (gambar WMS) gunakan getRaw(). */
  responseType?: 'json' | 'text';
  /** Header Accept ke upstream (opsional). */
  accept?: string;
}

/** Respons mentah (biner) beserta metadata yang perlu diteruskan ke klien. */
export interface MagmaRawResponse {
  data: Buffer;
  contentType: string;
  status: number;
}

/** Bentuk yang disimpan di cache untuk getRaw (base64 agar aman di cache apa pun). */
interface CachedRaw {
  body: string;
  contentType: string;
  status: number;
}

/** Satu-satunya pintu keluar ke MAGMA: token otomatis + cache + error mapping. */
@Injectable()
export class MagmaHttpService {
  constructor(
    private readonly http: HttpService,
    private readonly auth: MagmaAuthService,
    private readonly cache: MagmaCacheService,
    private readonly config: ConfigService,
  ) {}

  /** JSON (default) atau teks/XML (`responseType: 'text'`). */
  get<T = unknown>(path: string, opts: MagmaGetOptions = {}): Promise<T> {
    const ttl = opts.ttlMs ?? this.config.getOrThrow<number>('magma.cacheTtlMs');
    return this.cache.wrap<T>(this.cacheKey(path, opts), ttl, async () => {
      const res = await this.send<T>(path, opts, 'json', true);
      return res.data;
    });
  }

  /**
   * Respons biner (mis. tile WMS). Content-Type & status upstream diteruskan.
   * Di-cache hanya bila `ttlMs` diisi; tanpa itu langsung ke upstream
   * (GeoWebCache di sisi MAGMA sudah meng-cache GetMap).
   */
  async getRaw(path: string, opts: MagmaGetOptions = {}): Promise<MagmaRawResponse> {
    const fetchRaw = async (): Promise<MagmaRawResponse> => {
      const res = await this.send<ArrayBuffer>(path, opts, 'arraybuffer', true);
      return {
        data: Buffer.from(res.data),
        contentType: String(res.headers['content-type'] ?? 'application/octet-stream'),
        status: res.status,
      };
    };

    if (!opts.ttlMs) return fetchRaw();

    const cached = await this.cache.wrap<CachedRaw>(
      `raw:${this.cacheKey(path, opts)}`,
      opts.ttlMs,
      async () => {
        const r = await fetchRaw();
        return { body: r.data.toString('base64'), contentType: r.contentType, status: r.status };
      },
    );
    return {
      data: Buffer.from(cached.body, 'base64'),
      contentType: cached.contentType,
      status: cached.status,
    };
  }

  private async send<T>(
    path: string,
    opts: MagmaGetOptions,
    kind: 'json' | 'arraybuffer',
    allowRetry: boolean,
  ): Promise<AxiosResponse<T>> {
    const useAuth = opts.auth !== false;
    const headers: Record<string, string> = {};
    if (useAuth) headers.Authorization = `Bearer ${await this.auth.getToken()}`;
    if (opts.accept) headers.Accept = opts.accept;

    try {
      return await firstValueFrom(
        this.http.get<T>(path, {
          params: opts.query,
          headers,
          responseType: kind === 'arraybuffer' ? 'arraybuffer' : (opts.responseType ?? 'json'),
        }),
      );
    } catch (err) {
      const ax = err as AxiosError;
      // Token dicabut -> coba login ulang sekali, hanya bila limit login mengizinkan.
      if (useAuth && ax.response?.status === 401 && allowRetry && this.auth.canRelogin()) {
        this.auth.invalidate();
        return this.send<T>(path, opts, kind, false);
      }
      throw this.toHttpException(err);
    }
  }

  private toHttpException(err: unknown): HttpException {
    if (err instanceof HttpException) return err;
    const ax = err as AxiosError;
    if (ax.response) {
      return new HttpException(this.errorBody(ax.response.data) ?? ax.message, ax.response.status);
    }
    if (ax.code === 'ECONNABORTED' || ax.code === 'ETIMEDOUT') {
      return new GatewayTimeoutException('MAGMA tidak merespons (timeout).');
    }
    return new BadGatewayException('Gagal menghubungi MAGMA.');
  }

  /** Body error bisa Buffer (arraybuffer), string (XML/teks), atau objek JSON. */
  private errorBody(data: unknown): string | object | undefined {
    if (data === undefined || data === null || data === '') return undefined;
    if (Buffer.isBuffer(data) || data instanceof ArrayBuffer) {
      const text = Buffer.from(data as ArrayBuffer).toString('utf-8');
      try {
        return JSON.parse(text) as object;
      } catch {
        return text;
      }
    }
    return data as string | object;
  }

  private cacheKey(path: string, opts: MagmaGetOptions): string {
    const q = Object.entries(opts.query ?? {})
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join('&');
    return `${opts.auth === false ? 'pub' : 'auth'}:${path}?${q}`;
  }
}
