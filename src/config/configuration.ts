export const MIN_POLL_INTERVAL_MS = 3000;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateEnv(env: Record<string, unknown>) {
  const missing = ['MAGMA_BASE_URL', 'MAGMA_APP_ID', 'MAGMA_SECRET_KEY'].filter(
    (k) => !env[k],
  );
  if (missing.length) {
    throw new Error(`Environment variable wajib belum diisi: ${missing.join(', ')}`);
  }
  if (!UUID_RE.test(String(env.MAGMA_APP_ID))) {
    // Login dengan app_id non-UUID pasti 401 dan menghabiskan jatah gagal (10/jam).
    throw new Error('MAGMA_APP_ID harus berformat UUID');
  }
  return env;
}

export const configuration = () => ({
  port: parseInt(process.env.PORT ?? '3000', 10),
  magma: {
    baseUrl: (process.env.MAGMA_BASE_URL ?? '').replace(/\/+$/, ''),
    appId: process.env.MAGMA_APP_ID as string,
    secretKey: process.env.MAGMA_SECRET_KEY as string,
    tokenFile: process.env.MAGMA_TOKEN_FILE ?? '.magma/token.json',
    // TTL tidak pernah boleh di bawah 3 detik
    cacheTtlMs: Math.max(
      parseInt(process.env.MAGMA_CACHE_TTL_MS ?? '5000', 10) || 5000,
      MIN_POLL_INTERVAL_MS,
    ),
    timeoutMs: parseInt(process.env.MAGMA_HTTP_TIMEOUT_MS ?? '15000', 10) || 15000,
  },
  keluarga: {
    dataFile: process.env.KELUARGA_DATA_FILE ?? '.data/keluarga.json',
    publicBaseUrl: (process.env.PUBLIC_BASE_URL ?? '').replace(/\/+$/, ''),
  },
});
