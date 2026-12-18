import type {
  HariKey,
  JadwalSlotItem,
  PublicBootstrapData,
  PublicScheduleResponse,
} from '../types/public';
import { addDaysIso, HARI_LIST } from '../utils/dateFormat';

export const FALLBACK_BOOTSTRAP: PublicBootstrapData = {
  source: 'fallback',
  profil: {
    id_profil: 1,
    nama_tempat: 'Belalang Tennis Academy',
    deskripsi:
      'Belalang Tennis Academy memiliki 3 lapangan tenis indoor di Pekanbaru untuk member club, visit, dan coaching.',
    alamat: 'Jalan Pala 1, Sidomulyo Timur, Marpoyan Damai, Kota Pekanbaru',
    lokasi_singkat: 'Marpoyan Damai, Kota Pekanbaru',
    jam_operasional: 'Setiap hari, 06.00 - 23.00 WIB',
    foto: '/assets/lapangan-indoor.png',
    label_foto: 'LAPANGAN TENIS INDOOR',
  },
  kontak: {
    id_kontak: 1,
    nama_kontak: 'Cici',
    no_whatsapp: '0895-8007-90200',
    tautan_whatsapp: 'https://wa.me/62895800790200',
  },
  layanan: [
    {
      id_layanan: 1,
      nama_layanan: 'Member Club',
      deskripsi: 'Latihan rutin bersama komunitas member BTA.',
      urutan: 1,
    },
    {
      id_layanan: 2,
      nama_layanan: 'Visit',
      deskripsi: 'Main tenis dengan memilih sesi kunjungan.',
      urutan: 2,
    },
    {
      id_layanan: 3,
      nama_layanan: 'Coaching',
      deskripsi: 'Kembangkan permainan melalui sesi coaching.',
      urutan: 3,
    },
  ],
  fasilitas: [
    {
      id_fasilitas: 1,
      nama_fasilitas: 'Lapangan Tenis Indoor',
      kategori: 'LAPANGAN',
      deskripsi:
        'Tiga lapangan indoor berstandar latihan dan pertandingan dengan pencahayaan optimal.',
      foto: '/assets/lapangan-indoor.png',
      urutan: 1,
    },
    {
      id_fasilitas: 2,
      nama_fasilitas: 'Cafe',
      kategori: 'CAFE',
      deskripsi:
        'Cafe yang menyediakan aneka makanan ringan, kopi, dan minuman segar di sela sesi bermain.',
      foto: '/assets/fasilitas-cafe.png',
      urutan: 2,
    },
    {
      id_fasilitas: 3,
      nama_fasilitas: 'Homestay',
      kategori: 'HOMESTAY',
      deskripsi:
        'Fasilitas penginapan nyaman di area akademi bagi pemain, tamu, maupun peserta turnamen.',
      foto: '/assets/fasilitas-homestay.png',
      urutan: 3,
    },
  ],
  jumlah_lapangan: 3,
  pengaturan: {
    tarif_visit_per_jam: '60000',
    batas_pembayaran_menit: '10',
    iuran_member_default: '300000',
  },
};

const MEMBER_MATRIX: Record<string, string> = {
  // Lapangan 1
  '1:1:rabu': 'CINDY',
  '1:1:kamis': 'CINDY',
  '1:1:minggu': 'CTR',
  '1:2:senin': 'LAUGH & RALLY',
  '1:2:selasa': 'TENNIS FAMILY',
  '1:2:rabu': 'IVORY TC',
  '1:2:kamis': 'HOT',
  '1:2:jumat': 'IVORY TC',
  '1:2:sabtu': 'GAS TENNIS',
  '1:2:minggu': 'TC CHRIST EVERT',
  '1:3:senin': 'CLUB FAMILY',
  '1:3:rabu': 'ANGGUN',
  '1:3:kamis': 'The Court Ladies TC',
  '1:3:jumat': 'TENNIS DOC',
  '1:3:sabtu': 'ATC',
  '1:3:minggu': 'NYAMUK',
  '1:4:senin': 'RTC',
  '1:4:selasa': 'PLN UIP',
  '1:4:rabu': 'JTC',
  '1:4:kamis': 'SERVE TENNIS',
  '1:4:jumat': 'MTC',
  '1:4:sabtu': 'LAWO TENNIS CLASS',
  '1:4:minggu': 'FTA',
  // Lapangan 2
  '2:1:sabtu': 'LAWO TENNIS CLASS',
  '2:2:senin': 'ANIS',
  '2:2:selasa': 'EXCLUSIVE',
  '2:2:rabu': 'EXCLUSIVE',
  '2:2:kamis': 'NISA',
  '2:2:jumat': 'VIRGINIA TC',
  '2:2:sabtu': 'PELTI',
  '2:2:minggu': 'PELTI',
  '2:3:senin': 'VIRGINIA TC',
  '2:3:rabu': 'RTC',
  '2:3:kamis': 'LALU LIMPAT TC',
  '2:3:jumat': 'CTR',
  '2:3:sabtu': 'HURU HARA',
  '2:3:minggu': 'RAMERO FAMILY',
  '2:4:senin': 'NOVIHENDRI',
  '2:4:selasa': 'DAVID',
  '2:4:rabu': 'LKTC',
  '2:4:kamis': 'PTC',
  '2:4:jumat': 'NOVIHENDRI',
  '2:4:sabtu': 'JTC',
  '2:4:minggu': 'RONALDO PLN',
  // Lapangan 3
  '3:2:selasa': 'DISPORA',
  '3:2:sabtu': 'PELTI',
  '3:3:jumat': 'GTA TENIS',
  '3:4:rabu': 'RTC',
  '3:4:sabtu': 'MTC',
};

export function buildFallbackSchedule(weekStart = new Date().toISOString().slice(0, 10)): PublicScheduleResponse {
  const lapangan = [
    { id_lapangan: 1, kode: '1', nama_lapangan: 'LAPANGAN 1', keterangan: 'Lapangan Tenis Indoor 1' },
    { id_lapangan: 2, kode: '2', nama_lapangan: 'LAPANGAN 2', keterangan: 'Lapangan Tenis Indoor 2' },
    { id_lapangan: 3, kode: '3', nama_lapangan: 'LAPANGAN 3', keterangan: 'Lapangan Tenis Indoor 3' },
  ];

  const sesi = [
    { id_sesi: 1, nama_sesi: '06.00 – 08.00', jam_mulai: '06:00:00', jam_selesai: '08:00:00', durasi_jam: 2 },
    { id_sesi: 2, nama_sesi: '08.00 – 13.00', jam_mulai: '08:00:00', jam_selesai: '13:00:00', durasi_jam: 5 },
    { id_sesi: 3, nama_sesi: '13.00 – 18.00', jam_mulai: '13:00:00', jam_selesai: '18:00:00', durasi_jam: 5 },
    { id_sesi: 4, nama_sesi: '18.00 – 23.00', jam_mulai: '18:00:00', jam_selesai: '23:00:00', durasi_jam: 5 },
  ];

  const datesByHari = {} as Record<HariKey, string>;
  HARI_LIST.forEach((h, i) => {
    datesByHari[h.key] = addDaysIso(weekStart, i);
  });

  const slots: JadwalSlotItem[] = [];
  let nextId = 1;
  for (const lap of lapangan) {
    for (const s of sesi) {
      for (const h of HARI_LIST) {
        const key = `${lap.id_lapangan}:${s.id_sesi}:${h.key}`;
        const memberName = MEMBER_MATRIX[key];
        slots.push({
          id_jadwal: nextId++,
          id_lapangan: lap.id_lapangan,
          id_sesi: s.id_sesi,
          hari: h.key,
          tanggal_main: datesByHari[h.key],
          display_status: memberName ? 'terisi_member' : 'tersedia',
          label_nama: memberName || 'SLOT',
          label_keterangan: memberName ? 'Member' : 'Tersedia',
        });
      }
    }
  }

  return {
    source: 'fallback',
    weekStart,
    weekEnd: addDaysIso(weekStart, 6),
    tarif_per_jam: 60000,
    lapangan,
    sesi,
    datesByHari,
    slots,
  };
}
