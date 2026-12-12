import type { PanduanGuide, PanduanJenis } from './dto/panduan-guide.dto.js';

const GEMPA: PanduanGuide = {
  jenis: 'gempa',
  judul: 'Panduan Saat Gempa Bumi',
  deskripsi:
    'Gempa bisa terjadi kapan saja tanpa peringatan. Ketahui langkah Drop-Cover-Hold untuk melindungi diri Anda.',
  icon: '🌋',
  warna: '#EF4444',
  langkah: [
    {
      urut: 1,
      judul: 'Drop (Tundukkan)',
      isi: 'Turun ke lantai segera sebelum gempa membuat Anda terjatuh.',
      icon: '⬇️',
    },
    {
      urut: 2,
      judul: 'Cover (Sembulir)',
      isi:
        'Sembulir di bawah meja steukor atau furnitur kokoh yang mampu melindungi kepala dan leher Anda.',
      icon: '🛡️',
    },
    {
      urut: 3,
      judul: 'Hold On (Tegangkuat)',
      isi:
        'Tegangkuat meja atau furnitur sampai gejolak berhenti. Jauhi kaca, lemari, dan benda yang boleh runtuh.',
      icon: '🤲',
    },
    {
      urut: 4,
      judul: 'Pasca Gempa',
      isi:
        'Jika di dalam bangunan, keluar perlahan setelah goyah berhenti. Jangan gunakan lift. Cek anggota keluarga melalui aplikasi GEOSENSE.',
      icon: '🚪',
    },
  ],
  darurat: [
    { nomor: '112', nama: 'Ambulansi & Pencarian Penyelamatan' },
    { nomor: '113', nama: 'Kebakaran & Penyelamatan' },
    { nomor: '118', nama: 'Pencarian & Penyelamatan Laut' },
  ],
  antiHoaks: [
    {
      judul: 'Gempa bisa diprediksi dengan pasti tanggalnya',
      benar: 'Belum ada teknologi yang dapat memprediksi tanggal dan jam gempa pasti.',
      salah: 'Ada ramalan gempa tanggal tertentu dari media sosial.',
    },
    {
      judul: 'Berlari keluar selama gempa adalah pilihan terbaik',
      benar: 'Aman di bawah furnitur kokoh hingga goyah berhenti, baru keluar.',
      salah: 'Langsung lari keluar bangunan saat gempa sedang berlangsung.',
    },
  ],
};

const GUNUNG_API: PanduanGuide = {
  jenis: 'gunung-api',
  judul: 'Panduan Saat Erupsi Gunung Api',
  deskripsi:
    'Erupsi bisa mengeluarkan abu, panas panas, dan lava. Jaga jarak dari zon rawan bencana.',
  icon: '🌋',
  warna: '#F59E0B',
  langkah: [
    {
      urut: 1,
      judul: 'Perhatikan Peringatan',
      isi: 'Mengawasi status aktif gunung api melalui Radar GEOSENSE dan resmi PVMBG.',
      icon: '📡',
    },
    {
      urut: 2,
      judul: 'Siapkan APD',
      isi: 'Gunakan masker N95, kacamata pelindung, dan pakaian berkulit lengan panjang.',
      icon: '😷',
    },
    {
      urut: 3,
      judul: 'Evakuasi ke Zona Aman',
      isi: 'Jauhi lereng gunung dan sungai. Ikuti jalur evakuasi yang ditetapkan petugas.',
      icon: '🏃',
    },
    {
      urut: 4,
      judul: 'Lindungi Saluran Pernapasan',
      isi: 'Hindari asap dan abu vulkanik. Tutup hidung dan mulut dengan masker atau kain basah.',
      icon: '😮‍💨',
    },
  ],
  darurat: [
    { nomor: '112', nama: 'Ambulansi & Pencarian Penyelamatan' },
    { nomor: '113', nama: 'Kebakaran & Penyelamatan' },
  ],
  antiHoaks: [
    {
      judul: 'Gunung api akan erupsi besok pagi',
      benar: 'Peringatan resmi hanya datang dari PVMBG, bukan rumor media sosial.',
      salah: 'Pesan rantai WhatsApp tentang jadwal erupsi pasti.',
    },
    {
      judul: 'Abu vulkanik tidak berbahaya',
      benar: 'Abu vulkanik dapat menyebabkan gangguan pernapasan dan kerusakan mata.',
      salah: 'Abu hanya debu biasa yang aman ditelan.',
    },
  ],
};

const LONGSOR: PanduanGuide = {
  jenis: 'longsor',
  judul: 'Panduan Saat Curah Hujan & Longsor',
  deskripsi:
    'Curah hujan intens dapat memicu longsor di lereng curam. Jauhi area berisiko.',
  icon: '🌧️',
  warna: '#3B82F6',
  langkah: [
    {
      urut: 1,
      judul: 'Pantau Curah Hujan',
      isi: 'Cek status curah hujan melalui Radar GEOSENSE dan BMKG.',
      icon: '🌦️',
    },
    {
      urut: 2,
      judul: 'Jauhi Lereng Curam',
      isi: 'Jangan beraktivitas di bawah lereng lerang atau di dekat tebing curam saat hujan deras.',
      icon: '⛰️',
    },
    {
      urut: 3,
      judul: 'Gerak Lateral',
      isi: 'Jika longsor terjadi, lari melintang (samping) dari arah gerakan tanah, bukan mendaki atau menuruni lereng.',
      icon: '↔️',
    },
    {
      urut: 4,
      judul: 'Cari Tempat Tinggi',
      isi: 'Mencari tempat yang lebih tinggi dan stabil, jauh dari aliran sungai dan rawa.',
      icon: '🏔️',
    },
  ],
  darurat: [
    { nomor: '112', nama: 'Ambulansi & Pencarian Penyelamatan' },
    { nomor: '113', nama: 'Kebakaran & Penyelamatan' },
    { nomor: '115', nama: 'Pemadam Kebakaran' },
  ],
  antiHoaks: [
    {
      judul: 'Longsor hanya terjadi di pegunungan tinggi',
      benar: 'Longsor dapat terjadi di lereng curam mana pun, termasuk dataran rendah dengan tanah longgar.',
      salah: 'Longsor hanya terjadi di tempat-tempat gunung.',
    },
    {
      judul: 'Pohon di lereng mencegah longsor sepenuhnya',
      benar: 'Pohon membantu tetapi tidak mencegah longsor saat curah hujan ekstrem.',
      salah: 'Selama ada pohon, lereng pasti aman dari longsor.',
    },
  ],
};

const TSUNAMI: PanduanGuide = {
  jenis: 'tsunami',
  judul: 'Panduan Saat Gempa di Pesisir & Tsunami',
  deskripsi:
    'Gempa di laut dapat memicu tsunami. Sekarang air laut menyurut tiba-tiba, cari tempat tinggi segera.',
  icon: '🌊',
  warna: '#0EA5E9',
  langkah: [
    {
      urut: 1,
      judul: 'Seringkan Tepi Pantai',
      isi: 'Jika berada di pesisir dan merasakan gempa kuat, jalankan ke tempat tinggi segera.',
      icon: '🏃',
    },
    {
      urut: 2,
      judul: 'Cari Tempat Tinggi',
      isi: 'Naik ke ketinggian minimal 30 meter di atas permukaan laut atau jauh dari pantai minimal 3 kilometer.',
      icon: '🏔️',
    },
    {
      urut: 3,
      judul: 'Jangan Kembali Terlalu Awal',
      isi: 'Tsunami datang dalam gelombang berulang. Tunggu pengumuman resmi dari BPPTKG/BMKG.',
      icon: '⏳',
    },
    {
      urut: 4,
      judul: 'Pantau Peringatan',
      isi: 'Ikuti informasi tsunami terbaru melalui aplikasi GEOSENSE dan BMKG.',
      icon: '📡',
    },
  ],
  darurat: [
    { nomor: '112', nama: 'Ambulansi & Pencarian Penyelamatan' },
    { nomor: '118', nama: 'Pencarian & Penyelamatan Laut' },
  ],
  antiHoaks: [
    {
      judul: 'Air laut menyurut artinya tsunami pasti datang',
      benar: 'Penyurutan air dapat menjadi indikasi, tapi perlu konfirmasi resmi dari BMKG.',
      salah: 'Menyebarkan panik tanpa verifikasi dari otoritas.',
    },
    {
      judul: 'Tsunami hanya satu gelombang besar',
      benar: 'Tsunami datang dalam deretan gelombang, gelombang pertama tidak selalu terbesar.',
      salah: 'Setelah gelombang pertama, pantai segera aman.',
    },
  ],
};

const PANDAUAN_DATA: Record<PanduanJenis, PanduanGuide> = {
  gempa: GEMPA,
  'gunung-api': GUNUNG_API,
  longsor: LONGSOR,
  tsunami: TSUNAMI,
};

export function getPanduanGuide(jenis?: PanduanJenis): PanduanGuide[] {
  if (jenis) {
    return [PANDAUAN_DATA[jenis]];
  }
  return Object.values(PANDAUAN_DATA);
}

export function getPanduanGuideByJenis(
  jenis: PanduanJenis,
): PanduanGuide | undefined {
  return PANDAUAN_DATA[jenis];
}