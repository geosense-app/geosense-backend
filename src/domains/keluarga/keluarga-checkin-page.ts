import type { KeluargaGroup, KeluargaMember } from './keluarga.types.js';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

interface CheckinPageConfig {
  mode: 'member' | 'group';
  group: KeluargaGroup;
  member?: KeluargaMember;
  members?: KeluargaMember[];
  submitUrl: string;
}

export function renderCheckinPage(cfg: CheckinPageConfig): string {
  const title =
    cfg.mode === 'member' && cfg.member
      ? `Check-in ${cfg.member.name} — ${cfg.group.name}`
      : `Check-in Keluarga — ${cfg.group.name}`;

  const memberOptions =
    cfg.mode === 'group'
      ? (cfg.members ?? [])
          .map(
            (m) =>
              `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)} (${escapeHtml(m.status)})</option>`,
          )
          .join('')
      : '';

  const identitySection =
    cfg.mode === 'member' && cfg.member
      ? `
        <div class="card identity">
          <div class="label">Anggota Keluarga</div>
          <div class="member-name">${escapeHtml(cfg.member.name)}</div>
          <div class="meta">Status saat ini: <strong id="current-status">${escapeHtml(cfg.member.status)}</strong></div>
          ${
            cfg.member.lastUpdatedAt
              ? `<div class="meta">Terakhir lapor: ${escapeHtml(new Date(cfg.member.lastUpdatedAt).toLocaleString('id-ID'))}</div>`
              : '<div class="meta">Belum pernah melapor</div>'
          }
        </div>
      `
      : `
        <div class="card identity">
          <div class="label">Pilih atau Tulis Nama Anda</div>
          ${
            cfg.members && cfg.members.length > 0
              ? `
            <select id="member-select">
              <option value="">-- Saya anggota baru (tulis nama di bawah) --</option>
              ${memberOptions}
            </select>
          `
              : ''
          }
          <input id="member-name" type="text" maxlength="60" placeholder="Nama lengkap / panggilan (mis. Ibu, Budi)" />
        </div>
      `;

  const clientConfig = safeJson({
    mode: cfg.mode,
    submitUrl: cfg.submitUrl,
  });

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <style>
    :root {
      color-scheme: light;
      --bg: #f4f7fb;
      --card: #ffffff;
      --text: #0f172a;
      --muted: #475569;
      --border: #dbe3ef;
      --aman: #15803d;
      --evakuasi: #d97706;
      --bantuan: #dc2626;
      --primary: #0369a1;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      padding: 16px;
    }
    .wrap { max-width: 480px; margin: 0 auto; }
    .header { margin-bottom: 14px; }
    .badge {
      display: inline-block;
      background: #e0f2fe;
      color: var(--primary);
      font-weight: 700;
      font-size: 12px;
      padding: 4px 10px;
      border-radius: 999px;
    }
    h1 { font-size: 20px; margin: 8px 0 4px; }
    .sub { color: var(--muted); font-size: 13px; margin: 0; }
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 14px;
      margin-bottom: 12px;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
    }
    .label { font-size: 12px; font-weight: 700; color: var(--muted); text-transform: uppercase; letter-spacing: .04em; margin-bottom: 6px; }
    .member-name { font-size: 20px; font-weight: 700; margin-bottom: 4px; }
    .meta { font-size: 13px; color: var(--muted); margin-top: 2px; }
    select, input, textarea {
      width: 100%;
      padding: 11px 12px;
      border: 1px solid var(--border);
      border-radius: 10px;
      font-size: 15px;
      margin-top: 8px;
      background: #fff;
    }
    textarea { resize: vertical; min-height: 68px; }
    .gps-row { display: flex; gap: 8px; align-items: center; justify-content: space-between; }
    .btn-gps {
      border: 1px solid var(--primary);
      background: #f0f9ff;
      color: var(--primary);
      font-weight: 600;
      padding: 9px 12px;
      border-radius: 10px;
      cursor: pointer;
      font-size: 13px;
      white-space: nowrap;
    }
    .actions { display: grid; gap: 10px; }
    .btn-status {
      border: none;
      border-radius: 12px;
      padding: 15px 16px;
      color: #fff;
      font-size: 16px;
      font-weight: 700;
      cursor: pointer;
      text-align: left;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .btn-status:disabled { opacity: 0.6; cursor: wait; }
    .btn-aman { background: var(--aman); }
    .btn-evakuasi { background: var(--evakuasi); }
    .btn-bantuan { background: var(--bantuan); }
    .btn-sub { font-size: 12px; font-weight: 500; opacity: 0.92; display: block; margin-top: 2px; }
    .alert {
      padding: 12px;
      border-radius: 10px;
      font-size: 14px;
      margin-top: 10px;
      display: none;
    }
    .alert.ok { display: block; background: #dcfce7; color: #166534; border: 1px solid #86efac; }
    .alert.err { display: block; background: #fee2e2; color: #991b1b; border: 1px solid #fca5a5; }
    .footer { text-align: center; font-size: 12px; color: var(--muted); margin-top: 14px; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="header">
      <span class="badge">GeoSense • Darurat Keluarga (${escapeHtml(cfg.group.code)})</span>
      <h1>${escapeHtml(cfg.group.name)}</h1>
      <p class="sub">Kirim status keselamatan & lokasi Anda tanpa perlu menginstal aplikasi.</p>
    </div>

    ${identitySection}

    <div class="card">
      <div class="gps-row">
        <div>
          <div class="label">Lokasi GPS Anda</div>
          <div class="meta" id="gps-text">Mengambil koordinat GPS...</div>
        </div>
        <button type="button" class="btn-gps" id="btn-refresh-gps">Perbarui GPS</button>
      </div>
    </div>

    <div class="card">
      <div class="label">Catatan Singkat (Opsional)</div>
      <textarea id="note" maxlength="280" placeholder="Contoh: Sudah berkumpul di lapangan desa / butuh bantuan evakuasi"></textarea>
    </div>

    <div class="actions">
      <button type="button" class="btn-status btn-aman" data-status="AMAN">
        <span>AMAN<span class="btn-sub">Saya dalam kondisi aman</span></span>
        <span>&#10003;</span>
      </button>
      <button type="button" class="btn-status btn-evakuasi" data-status="EVAKUASI">
        <span>EVAKUASI<span class="btn-sub">Sedang menuju tempat aman / titik kumpul</span></span>
        <span>&#10140;</span>
      </button>
      <button type="button" class="btn-status btn-bantuan" data-status="BUTUH_BANTUAN">
        <span>BUTUH BANTUAN<span class="btn-sub">Darurat, butuh pertolongan segera</span></span>
        <span>!</span>
      </button>
    </div>

    <div id="feedback" class="alert" role="status"></div>

    <div class="footer">
      Data hanya dibagikan ke anggota grup darurat ${escapeHtml(cfg.group.name)}.
    </div>
  </div>

  <script>
    const CFG = ${clientConfig};
    let coords = null;
    const gpsText = document.getElementById('gps-text');
    const feedback = document.getElementById('feedback');

    function requestGps() {
      if (!navigator.geolocation) {
        gpsText.textContent = 'Browser tidak mendukung GPS. Status tetap bisa dikirim.';
        return;
      }
      gpsText.textContent = 'Mencari sinyal GPS...';
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          coords = {
            latitude: Number(pos.coords.latitude.toFixed(6)),
            longitude: Number(pos.coords.longitude.toFixed(6)),
            accuracyMeters: Math.round(pos.coords.accuracy || 0),
          };
          gpsText.textContent = coords.latitude + ', ' + coords.longitude + ' (±' + coords.accuracyMeters + ' m)';
        },
        () => {
          gpsText.textContent = 'Izin GPS ditolak/tidak tersedia. Status tetap bisa dikirim.';
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
      );
    }

    document.getElementById('btn-refresh-gps').addEventListener('click', requestGps);
    requestGps();

    const memberSelect = document.getElementById('member-select');
    const memberNameInput = document.getElementById('member-name');
    if (memberSelect && memberNameInput) {
      memberSelect.addEventListener('change', () => {
        memberNameInput.style.display = memberSelect.value ? 'none' : 'block';
      });
    }

    async function submitStatus(status) {
      feedback.className = 'alert';
      feedback.textContent = '';

      const payload = { status };
      const note = document.getElementById('note').value.trim();
      if (note) payload.note = note;
      if (coords) {
        payload.latitude = coords.latitude;
        payload.longitude = coords.longitude;
        payload.accuracyMeters = coords.accuracyMeters;
      }

      if (CFG.mode === 'group') {
        const selectedId = memberSelect ? memberSelect.value : '';
        const typedName = memberNameInput ? memberNameInput.value.trim() : '';
        if (selectedId) {
          payload.memberId = selectedId;
        } else if (typedName) {
          payload.name = typedName;
        } else {
          feedback.className = 'alert err';
          feedback.textContent = 'Silakan pilih nama Anda atau ketik nama baru terlebih dahulu.';
          return;
        }
      }

      const buttons = document.querySelectorAll('.btn-status');
      buttons.forEach((b) => (b.disabled = true));

      try {
        const res = await fetch(CFG.submitUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.message || 'Gagal mengirim pembaruan status.');
        }
        const statusEl = document.getElementById('current-status');
        if (statusEl) statusEl.textContent = status;
        feedback.className = 'alert ok';
        feedback.textContent = 'Status "' + status + '" berhasil dikirim ke grup keluarga!';
      } catch (err) {
        feedback.className = 'alert err';
        feedback.textContent = err.message || 'Terjadi kesalahan saat mengirim status.';
      } finally {
        buttons.forEach((b) => (b.disabled = false));
      }
    }

    document.querySelectorAll('.btn-status').forEach((btn) => {
      btn.addEventListener('click', () => submitStatus(btn.dataset.status));
    });
  </script>
</body>
</html>`;
}
