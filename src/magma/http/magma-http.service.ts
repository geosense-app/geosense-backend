import {
  BadGatewayException,
  GatewayTimeoutException,
  HttpException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';
import { MagmaAuthService } from '../auth/magma-auth.service.js';
import { MagmaCacheService } from './magma-cache.service.js';

export interface MagmaGetOptions {
  query?: Record<string, string | number | boolean | undefined>;
  /** TTL cache (ms). Default dari env, minimum 3000. */
  ttlMs?: number;
  /** false untuk endpoint tanpa token (Geospatial, CAP). Default true. */
  auth?: boolean;
  responseType?: 'json' | 'text';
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

  get<T = unknown>(path: string, opts: MagmaGetOptions = {}): Promise<T> {
    const ttl = opts.ttlMs ?? this.config.getOrThrow<number>('magma.cacheTtlMs');
    return this.cache.wrap<T>(this.cacheKey(path, opts), ttl, () => this.request<T>(path, opts, true));
  }

  private async request<T>(path: string, opts: MagmaGetOptions, allowRetry: boolean): Promise<T> {
    const useAuth = opts.auth !== false;
    const headers: Record<string, string> = {};
    if (useAuth) headers.Authorization = `Bearer ${await this.auth.getToken()}`;

    try {
      const res = await firstValueFrom(
        this.http.get<T>(path, {
          params: opts.query,
          headers,
          responseType: opts.responseType ?? 'json',
        }),
      );
      return res.data;
    } catch (err) {
      const ax = err as AxiosError;
      // Token dicabut -> coba login ulang sekali, hanya bila limit login mengizinkan.
      if (useAuth && ax.response?.status === 401 && allowRetry && this.auth.canRelogin()) {
        this.auth.invalidate();
        return this.request<T>(path, opts, false);
      }
      throw this.toHttpException(err);
    }
  }

  private toHttpException(err: unknown): HttpException {
    if (err instanceof HttpException) return err;
    const ax = err as AxiosError;
    if (ax.response) {
      return new HttpException(ax.response.data ?? ax.message, ax.response.status);
    }
    if (ax.code === 'ECONNABORTED' || ax.code === 'ETIMEDOUT') {
      return new GatewayTimeoutException('MAGMA tidak merespons (timeout).');
    }
    return new BadGatewayException('Gagal menghubungi MAGMA.');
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
