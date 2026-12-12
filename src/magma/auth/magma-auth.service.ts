import {
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';
import { promises as fs } from 'fs';
import * as path from 'path';

const HOUR_MS = 3_600_000;
const EXPIRY_SKEW_MS = 60_000;
/** Batas upstream 10 gagal/jam; kita berhenti sendiri di 5 agar aman. */
const MAX_LOCAL_FAILED_ATTEMPTS = 5;

interface LoginResponse {
  token: string;
  type: 'Bearer';
  days_remaining: number;
  expired_at: string;
}

interface StoredToken {
  token: string;
  /** epoch ms kapan token kedaluwarsa */
  expiresAt: number;
  expiredAtRaw: string;
  daysRemaining: number;
  loggedInAt: number;
}

@Injectable()
export class MagmaAuthService implements OnModuleInit {
  private readonly logger = new Logger(MagmaAuthService.name);
  private current?: StoredToken;
  private loginPromise?: Promise<StoredToken>;
  /** Login tidak boleh dilakukan sebelum waktu ini (limit 1/jam atau Retry-After). */
  private loginBlockedUntil = 0;
  private failedAttempts: number[] = [];

  constructor(
    private readonly config: ConfigService,
    private readonly http: HttpService,
  ) {}

  async onModuleInit() {
    await this.loadFromDisk();
  }

  /** Token valid; login hanya jika belum ada / sudah kedaluwarsa. Single-flight. */
  async getToken(): Promise<string> {
    if (this.isValid(this.current)) return this.current!.token;
    if (!this.loginPromise) {
      this.loginPromise = this.login().finally(() => (this.loginPromise = undefined));
    }
    return (await this.loginPromise).token;
  }

  /** Apakah login ulang boleh dicoba sekarang (tanpa melanggar limit)? */
  canRelogin(): boolean {
    return Date.now() >= this.loginBlockedUntil && this.recentFailures() < MAX_LOCAL_FAILED_ATTEMPTS;
  }

  /** Dipanggil saat API hulu menjawab 401 (token dicabut/disabled). */
  invalidate() {
    this.current = undefined;
  }

  /** Info aman (tanpa token) untuk monitoring. */
  status() {
    const c = this.current;
    return {
      authenticated: this.isValid(c),
      expiredAt: c?.expiredAtRaw ?? null,
      tokenExpiresAt: c ? new Date(c.expiresAt).toISOString() : null,
      lastLoginAt: c ? new Date(c.loggedInAt).toISOString() : null,
      loginAllowedInSeconds: Math.max(0, Math.ceil((this.loginBlockedUntil - Date.now()) / 1000)),
    };
  }

  // ------------------------------------------------------------------

  private async login(): Promise<StoredToken> {
    const wait = this.loginBlockedUntil - Date.now();
    if (wait > 0) {
      throw new HttpException(
        {
          message: 'Login MAGMA dibatasi 1x per jam; token belum tersedia/valid.',
          retryAfterSeconds: Math.ceil(wait / 1000),
        },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
    if (this.recentFailures() >= MAX_LOCAL_FAILED_ATTEMPTS) {
      throw new HttpException(
        'Terlalu banyak login gagal; periksa MAGMA_APP_ID / MAGMA_SECRET_KEY lalu tunggu 1 jam.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    // Anggap login dimulai => blokir 1 jam di sisi lokal (cermin limit upstream).
    const startedAt = Date.now();
    this.loginBlockedUntil = startedAt + HOUR_MS;

    try {
      const res = await firstValueFrom(
        this.http.post<LoginResponse>('/api/login/stakeholder', null, {
          params: {
            app_id: this.config.getOrThrow<string>('magma.appId'),
            secret_key: this.config.getOrThrow<string>('magma.secretKey'),
          },
        }),
      );
      const stored: StoredToken = {
        token: res.data.token,
        expiresAt: this.computeExpiry(res.data.expired_at),
        expiredAtRaw: res.data.expired_at,
        daysRemaining: res.data.days_remaining,
        loggedInAt: startedAt,
      };
      this.current = stored;
      this.failedAttempts = [];
      await this.saveToDisk(stored);
      this.logger.log(`Login MAGMA berhasil (sisa ${stored.daysRemaining} hari).`);
      return stored;
    } catch (err) {
      throw this.handleLoginError(err);
    }
  }

  private handleLoginError(err: unknown): HttpException {
    const ax = err as AxiosError<{ message?: string }>;
    const status = ax.response?.status;
    const code = ax.code ?? 'UNKNOWN';
    const path = '/api/login/stakeholder';

    if (status === 401) {
      this.failedAttempts.push(Date.now());
      this.loginBlockedUntil = Date.now(); // gagal tidak menghabiskan jatah sukses
      this.logger.error(
        `Login MAGMA gagal: status=${status} code=${code} path=${path}`,
      );
      return new HttpException('Kredensial MAGMA tidak valid (401).', HttpStatus.BAD_GATEWAY);
    }
    if (status === 403) {
      this.failedAttempts.push(Date.now());
      this.loginBlockedUntil = Date.now();
      this.logger.error(
        `Login MAGMA gagal: status=${status} code=${code} path=${path}`,
      );
      return new HttpException('app_id MAGMA dinonaktifkan/kedaluwarsa (403).', HttpStatus.BAD_GATEWAY);
    }
    if (status === 429) {
      const retry = parseInt(String(ax.response?.headers?.['retry-after'] ?? '3600'), 10) || 3600;
      this.loginBlockedUntil = Date.now() + retry * 1000;
      this.logger.warn(
        `Login MAGMA gagal: status=${status} code=${code} path=${path}`,
      );
      return new HttpException(
        { message: 'Limit login MAGMA tercapai.', retryAfterSeconds: retry },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
    // Error jaringan/5xx: jangan blokir 1 jam penuh, cukup 3 detik.
    this.loginBlockedUntil = Date.now() + 3000;
    this.logger.error(
      `Login MAGMA gagal: status=${status ?? 'none'} code=${code} path=${path}`,
    );
    return new HttpException('Gagal menghubungi layanan login MAGMA.', HttpStatus.BAD_GATEWAY);
  }

  private isValid(t?: StoredToken): boolean {
    return !!t && Date.now() < t.expiresAt - EXPIRY_SKEW_MS;
  }

  /** Token berlaku sampai akhir hari expired_at: 00:00 UTC hari berikutnya. */
  private computeExpiry(expiredAt: string): number {
    const [y, m, d] = expiredAt.slice(0, 10).split('-').map(Number);
    if (!y || !m || !d) return Date.now() + 23 * HOUR_MS; // fallback konservatif
    return Date.UTC(y, m - 1, d + 1, 0, 0, 0);
  }

  private recentFailures(): number {
    const cutoff = Date.now() - HOUR_MS;
    this.failedAttempts = this.failedAttempts.filter((t) => t > cutoff);
    return this.failedAttempts.length;
  }

  // --- persistensi token agar restart tidak memakai jatah login 1/jam ---

  private tokenFile() {
    return path.resolve(this.config.getOrThrow<string>('magma.tokenFile'));
  }

  private async loadFromDisk() {
    try {
      const raw = await fs.readFile(this.tokenFile(), 'utf8');
      const stored = JSON.parse(raw) as StoredToken;
      if (this.isValid(stored)) {
        this.current = stored;
        this.logger.log('Token MAGMA dimuat dari penyimpanan lokal.');
      }
      // Pulihkan blokir login: login terakhir + 1 jam
      if (stored?.loggedInAt) {
        this.loginBlockedUntil = Math.max(this.loginBlockedUntil, stored.loggedInAt + HOUR_MS);
      }
    } catch {
      /* belum ada file: normal */
    }
  }

  private async saveToDisk(stored: StoredToken) {
    try {
      const file = this.tokenFile();
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, JSON.stringify(stored), { mode: 0o600 });
    } catch (e) {
      this.logger.warn(`Gagal menyimpan token ke disk: ${(e as Error).message}`);
    }
  }
}
