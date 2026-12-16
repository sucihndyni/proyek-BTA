export interface AdminDashboardSummary {
  tanggal_hari_ini: string;
  statistik: {
    member_aktif: number;
    slot_terisi_hari_ini: number;
    total_slot_hari_ini: number;
    belum_membayar: number;
    terlambat_membayar: number;
  };
  jadwal_hari_ini: {
    id_jadwal: number;
    nama_lapangan: string;
    nama_sesi: string;
    status: 'Terisi' | 'Tersedia';
  }[];
  notifikasi_pengingat: {
    id_notifikasi: number;
    id_pembayaran_member: number;
    nama_member: string;
    jatuh_tempo: string;
    jenis: 'belum_membayar' | 'terlambat_membayar';
    pesan: string;
  }[];
  total_notifikasi: number;
}

export interface AdminMemberScheduleSlot {
  id_jadwal: number;
  id_lapangan: number;
  nama_lapangan: string;
  id_sesi: number;
  nama_sesi: string;
  durasi_jam?: number;
  hari: string;
}

export interface AdminMemberItem {
  id_member: number;
  nama_member: string;
  jenis_member: 'klub' | 'perorangan' | 'instansi';
  nama_penanggung_jawab: string;
  kontak: string;
  tanggal_bergabung: string;
  iuran_bulanan: number;
  status: 'aktif' | 'nonaktif';
  jadwal: AdminMemberScheduleSlot[];
}

export interface AdminScheduleOptionSlot {
  id_jadwal: number;
  id_lapangan: number;
  nama_lapangan: string;
  id_sesi: number;
  nama_sesi: string;
  durasi_jam?: number;
  hari: string;
  id_member: number | null;
  status: 'kosong' | 'terisi_member';
}

export interface AdminMemberListResponse {
  members: AdminMemberItem[];
  lapangan: { id_lapangan: number; kode: string; nama_lapangan: string }[];
  sesi: { id_sesi: number; nama_sesi: string; durasi_jam: number }[];
  jadwal_options: AdminScheduleOptionSlot[];
}

export interface AdminJadwalSlot {
  id_jadwal: number;
  id_lapangan: number;
  nama_lapangan: string;
  id_sesi: number;
  nama_sesi: string;
  durasi_jam?: number;
  hari: string;
  tanggal_main: string;
  id_member: number | null;
  nama_member: string | null;
  catatan: string | null;
  display_status: 'tersedia' | 'terisi_member' | 'terisi_visit' | 'menunggu_pembayaran';
  label_nama: string;
  label_keterangan: string;
  member_detail?: {
    nama_penanggung_jawab: string;
    kontak: string;
    status_pembayaran: 'belum_membayar' | 'sudah_membayar' | 'terlambat_membayar';
    metode_bayar: 'qris' | 'transfer' | 'tunai' | null;
  } | null;
  pemesanan: {
    id_pemesanan: number;
    kode_pemesanan: string;
    nama_pemesan: string;
    no_whatsapp: string;
    tanggal_main: string;
    durasi_jam?: number;
    nominal: number;
    status_pembayaran: string;
    status_pesanan: string;
    metode: string;
  } | null;
  pembayaran_pending: {
    id_pembayaran: number;
    order_id: string;
    nama_pemesan: string;
    no_whatsapp: string;
    kedaluwarsa_pada: string;
  } | null;
}

export interface AdminJadwalResponse {
  weekStart: string;
  weekEnd: string;
  lapangan: { id_lapangan: number; kode: string; nama_lapangan: string }[];
  sesi: { id_sesi: number; nama_sesi: string; durasi_jam: number }[];
  members: { id_member: number; nama_member: string; status: string }[];
  slots: AdminJadwalSlot[];
}

export interface AdminMemberPaymentHistoryItem {
  id_pembayaran_member: number;
  periode: string;
  nominal: number;
  tanggal_bayar: string | null;
  status: 'belum_membayar' | 'sudah_membayar' | 'terlambat_membayar';
}

export interface AdminMemberPaymentItem {
  id_pembayaran_member: number;
  id_member: number;
  nama_member: string;
  nama_penanggung_jawab: string;
  kontak: string;
  periode: string;
  nominal: number;
  jatuh_tempo: string;
  status: 'belum_membayar' | 'sudah_membayar' | 'terlambat_membayar';
  tanggal_bayar: string | null;
  metode_bayar: 'qris' | 'transfer' | 'tunai' | null;
  bukti_pembayaran: string | null;
  catatan: string | null;
  nama_admin_pencatat: string | null;
  riwayat: AdminMemberPaymentHistoryItem[];
}

export interface AdminMemberPaymentResponse {
  summary: {
    sudah_membayar: number;
    belum_membayar: number;
    terlambat_membayar: number;
  };
  periodes: string[];
  items: AdminMemberPaymentItem[];
}

export interface AdminNotificationItem {
  id_notifikasi: number;
  id_pembayaran_member: number;
  id_member: number;
  nama_member: string;
  nama_penanggung_jawab: string;
  periode: string;
  jatuh_tempo: string;
  nominal: number;
  jenis: 'belum_membayar' | 'terlambat_membayar';
  pesan: string;
}
