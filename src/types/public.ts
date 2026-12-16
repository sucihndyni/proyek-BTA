export interface ProfilLapangan {
  id_profil: number;
  nama_tempat: string;
  deskripsi: string | null;
  alamat: string | null;
  lokasi_singkat: string | null;
  jam_operasional: string | null;
  foto: string | null;
  label_foto: string | null;
}

export interface KontakWhatsapp {
  id_kontak: number;
  nama_kontak: string;
  no_whatsapp: string;
  tautan_whatsapp: string;
}

export interface LayananItem {
  id_layanan: number;
  nama_layanan: string;
  deskripsi: string | null;
  urutan: number;
}

export interface FasilitasItem {
  id_fasilitas: number;
  nama_fasilitas: string;
  kategori: string;
  deskripsi: string | null;
  foto: string | null;
  urutan: number;
}

export interface LapanganItem {
  id_lapangan: number;
  kode: string;
  nama_lapangan: string;
  keterangan: string | null;
}

export interface SesiItem {
  id_sesi: number;
  nama_sesi: string;
  jam_mulai: string;
  jam_selesai: string;
  durasi_jam: number;
}

export type HariKey =
  | 'senin'
  | 'selasa'
  | 'rabu'
  | 'kamis'
  | 'jumat'
  | 'sabtu'
  | 'minggu';

export type SlotDisplayStatus =
  | 'tersedia'
  | 'terisi_member'
  | 'terisi_visit'
  | 'menunggu_pembayaran';

export interface JadwalSlotItem {
  id_jadwal: number;
  id_lapangan: number;
  id_sesi: number;
  hari: HariKey;
  tanggal_main: string;
  display_status: SlotDisplayStatus;
  label_nama: string;
  label_keterangan: string;
}

export interface PublicBootstrapData {
  source: 'postgresql' | 'fallback';
  profil: ProfilLapangan;
  kontak: KontakWhatsapp;
  layanan: LayananItem[];
  fasilitas: FasilitasItem[];
  jumlah_lapangan: number;
  pengaturan: Record<string, string>;
}

export interface PublicScheduleResponse {
  source: 'postgresql' | 'fallback';
  weekStart: string;
  weekEnd: string;
  tarif_per_jam: number;
  lapangan: LapanganItem[];
  sesi: SesiItem[];
  datesByHari: Record<HariKey, string>;
  slots: JadwalSlotItem[];
}

export interface SelectedBookingSlot {
  id_jadwal: number;
  nama_lapangan: string;
  nama_sesi: string;
  hari: HariKey;
  tanggal_main: string;
  durasi_jam: number;
  biaya_sewa: number;
}

export interface PembayaranQris {
  id_pembayaran: number;
  id_jadwal: number;
  tanggal_main: string;
  nama_pemesan: string;
  no_whatsapp: string;
  order_id: string;
  nominal: number;
  status: 'pending' | 'paid' | 'expired' | 'failed' | 'dibatalkan';
  qris_data: string;
  kedaluwarsa_pada: string;
  remaining_seconds?: number;
  nama_lapangan: string;
  nama_sesi: string;
  durasi_jam: number;
}

export interface PemesananSuccess {
  kode_pemesanan: string;
  nama_pemesan: string;
  no_whatsapp: string;
  nama_lapangan: string;
  tanggal_main: string;
  nama_sesi: string;
  nominal: number;
  status_pembayaran: string;
}

export interface PaymentStatusResponse {
  status: 'pending' | 'paid' | 'expired' | 'failed' | 'dibatalkan';
  kedaluwarsa_pada?: string;
  remaining_seconds?: number;
  pemesanan?: PemesananSuccess;
}
