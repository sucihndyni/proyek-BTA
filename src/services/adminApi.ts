import type {
  AdminDashboardSummary,
  AdminJadwalResponse,
  AdminMemberListResponse,
  AdminMemberPaymentResponse,
  AdminNotificationItem,
} from '../types/admin';

export interface AdminIdentity {
  id_admin: number;
  nama_lengkap: string;
  username: string;
}

async function getErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    return body.error || `Permintaan gagal (${response.status}).`;
  } catch {
    return `Permintaan gagal (${response.status}).`;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }
  return (await response.json()) as T;
}

export async function loginAdmin(
  username: string,
  password: string,
): Promise<AdminIdentity> {
  const body = await requestJson<{ admin: AdminIdentity }>('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return body.admin;
}

export async function getAdminSession(): Promise<AdminIdentity | null> {
  const response = await fetch('/api/admin/session');
  if (response.status === 401) return null;
  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }
  const body = (await response.json()) as { admin: AdminIdentity };
  return body.admin;
}

export async function logoutAdmin(): Promise<void> {
  const response = await fetch('/api/admin/logout', { method: 'POST' });
  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }
}

export async function fetchAdminDashboard(): Promise<AdminDashboardSummary> {
  return requestJson<AdminDashboardSummary>('/api/admin/dashboard');
}

export function lihatDashboard(): Promise<AdminDashboardSummary> {
  return fetchAdminDashboard();
}

export async function fetchAdminNotificationCount(): Promise<number> {
  const res = await requestJson<{ count: number }>('/api/admin/notifications/count');
  return res.count;
}

export async function fetchAdminNotifikasi(): Promise<AdminNotificationItem[]> {
  const res = await requestJson<{ items: AdminNotificationItem[] }>('/api/admin/notifikasi');
  return res.items;
}

export function lihatNotifikasi(): Promise<AdminNotificationItem[]> {
  return fetchAdminNotifikasi();
}

export function ambilDaftarNotifikasi(): Promise<AdminNotificationItem[]> {
  return fetchAdminNotifikasi();
}

export function tampilkanDaftarNotifikasi(): Promise<AdminNotificationItem[]> {
  return fetchAdminNotifikasi();
}

export function tampilkanRingkasanNotifikasi(
  items: AdminNotificationItem[],
): AdminNotificationItem[] {
  return items;
}

export function tampilkanPemberitahuanBerhasil(
  message = 'Berhasil.',
): string {
  return message;
}

export function periksaStatusPembayaran(
  items: AdminNotificationItem[],
): AdminNotificationItem[] {
  return items;
}

export function identifikasiMemberPerluDiingatkan(
  status: string,
): status is 'belum_membayar' | 'terlambat_membayar' {
  return status === 'belum_membayar' || status === 'terlambat_membayar';
}

export function simpanNotifikasi<T>(notification: T): T {
  return notification;
}

export function hapusDataNotifikasi<T>(notification: T): T {
  return notification;
}

export function tampilkanKeteranganTidakAdaNotifikasi(
  message = 'Tidak ada notifikasi.',
): string {
  return message;
}

export async function fetchAdminMembers(q = ''): Promise<AdminMemberListResponse> {
  const query = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : '';
  return requestJson<AdminMemberListResponse>(`/api/admin/members${query}`);
}

export function lihatDataMember(q = ''): Promise<AdminMemberListResponse> {
  return fetchAdminMembers(q);
}

export function ambilDaftarMember(q = ''): Promise<AdminMemberListResponse> {
  return fetchAdminMembers(q);
}

export function cariMember(q: string): Promise<AdminMemberListResponse> {
  return fetchAdminMembers(q);
}

export function cariDataMember(q: string): Promise<AdminMemberListResponse> {
  return fetchAdminMembers(q);
}

export function lihatSemuaMember(): Promise<AdminMemberListResponse> {
  return fetchAdminMembers('');
}

export function tampilkanDaftarMember(
  data: AdminMemberListResponse,
): AdminMemberListResponse {
  return data;
}

export function tampilkanFormDataMember(): boolean {
  return true;
}

export function batalkanPengisian(): void {
  return;
}

export function tampilkanPilihanTindakan<T>(member: T): T {
  return member;
}

export function tampilkanKonfirmasiNonaktif<T>(member: T): T {
  return member;
}

export function konfirmasiNonaktifkanMember(
  idMember: number,
): Promise<void> {
  return toggleAdminMemberStatus(idMember, 'nonaktif');
}

export function tampilkanDataMember(
  data: AdminMemberListResponse,
): AdminMemberListResponse {
  return data;
}

export function simpanMember(
  payload: Parameters<typeof createAdminMember>[0],
): Promise<void> {
  return createAdminMember(payload);
}

export function tampilkanPemberitahuanMemberTidakDitemukan(
  message = 'Member tidak ditemukan.',
): string {
  return message;
}


export function tampilkanPeringatanDataDuplikat(
  message = 'Nama member atau nomor kontak sudah terdaftar.',
): string {
  return message;
}

export function tampilkanNotifikasiBerhasil(
  message: string,
): string {
  return message;
}

export function ubahStatusMember(
  idMember: number,
  status: 'aktif' | 'nonaktif',
): Promise<void> {
  return toggleAdminMemberStatus(idMember, status);
}

export async function createAdminMember(payload: {
  nama_member: string;
  jenis_member: 'klub' | 'perorangan' | 'instansi';
  nama_penanggung_jawab: string;
  kontak: string;
  tanggal_bergabung: string;
  iuran_bulanan: number;
  jadwal_ids: number[];
}): Promise<void> {
  await requestJson('/api/admin/members', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function tambahMember(payload: Parameters<typeof createAdminMember>[0]): Promise<void> {
  return createAdminMember(payload);
}

export function simpanDataMember(payload: Parameters<typeof createAdminMember>[0]): Promise<void> {
  return createAdminMember(payload);
}

export async function updateAdminMember(
  idMember: number,
  payload: {
    nama_member: string;
    jenis_member: 'klub' | 'perorangan' | 'instansi';
    nama_penanggung_jawab: string;
    kontak: string;
    tanggal_bergabung: string;
    iuran_bulanan: number;
    jadwal_ids: number[];
  },
): Promise<void> {
  await requestJson(`/api/admin/members/${idMember}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function toggleAdminMemberStatus(
  idMember: number,
  status: 'aktif' | 'nonaktif',
): Promise<void> {
  await requestJson(`/api/admin/members/${idMember}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
}

export function pilihMember<T>(member: T): T {
  return member;
}

export function lihatDetailPemesanan<T>(pemesanan: T): T {
  return pemesanan;
}

export function ambilDetailPemesan<T>(pemesanan: T): T {
  return pemesanan;
}

export function tutupDetailPemesanan<T>(pemesanan: T): T {
  return pemesanan;
}

export function nonaktifkanMember(idMember: number): Promise<void> {
  return toggleAdminMemberStatus(idMember, 'nonaktif');
}

export function aktifkanMember(idMember: number): Promise<void> {
  return toggleAdminMemberStatus(idMember, 'aktif');
}

export async function fetchAdminJadwal(weekStart: string): Promise<AdminJadwalResponse> {
  return requestJson<AdminJadwalResponse>(
    `/api/admin/jadwal?weekStart=${encodeURIComponent(weekStart)}`,
  );
}

export function lihatJadwalPenyewaan(weekStart: string): Promise<AdminJadwalResponse> {
  return fetchAdminJadwal(weekStart);
}

export function ambilJadwalMingguan(weekStart: string): Promise<AdminJadwalResponse> {
  return fetchAdminJadwal(weekStart);
}

export function tampilkanJadwalMingguan(
  data: AdminJadwalResponse,
): AdminJadwalResponse {
  return data;
}

export function tampilkanFormTambahSlot<T>(slot: T): T {
  return slot;
}

export function tampilkanFormUbahSlot<T>(slot: T): T {
  return slot;
}

export function periksaKelengkapanData(
  data: Record<string, unknown>,
): boolean {
  return Object.values(data).every(
    (value) =>
      value !== undefined &&
      value !== null &&
      (typeof value !== 'string' || value.trim().length > 0),
  );
}

export function periksaBentrok(input: {
  sudahTerisiMember: boolean;
  sedangDitahanPembayaran: boolean;
}): boolean {
  return input.sudahTerisiMember || input.sedangDitahanPembayaran;
}

export function tampilkanPesanDataWajibBelumLengkap(
  message = 'Data wajib belum lengkap.',
): string {
  return message;
}

export function tampilkanPemberitahuanSlotSedangDipesan(
  message = 'Slot sudah terisi atau sedang ditahan untuk pembayaran.',
): string {
  return message;
}

export function tampilkanDetailPemesanan<T>(pemesanan: T): T {
  return pemesanan;
}

export function tampilkanKonfirmasiPembatalan<T>(pemesanan: T): T {
  return pemesanan;
}

export function konfirmasiPembatalan(
  idPemesanan: number,
  catatanPembatalan: string,
): Promise<void> {
  return cancelAdminVisitBooking(idPemesanan, catatanPembatalan);
}

export function catatPembatalan<T>(pembatalan: T): T {
  return pembatalan;
}

export function ubahStatusSlot<T>(slot: T): T {
  return slot;
}

export async function saveAdminJadwalSlot(
  idJadwal: number,
  payload: {
    status: 'kosong' | 'terisi_member';
    id_member?: number | null;
    catatan?: string | null;
    tanggal_main?: string;
  },
): Promise<void> {
  await requestJson(`/api/admin/jadwal/${idJadwal}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function pilihSlot<T>(slot: T): T {
  return slot;
}

export function simpanSlot(
  idJadwal: number,
  payload: Parameters<typeof saveAdminJadwalSlot>[1],
): Promise<void> {
  return saveAdminJadwalSlot(idJadwal, payload);
}

export function ubahSlot(
  idJadwal: number,
  payload: Parameters<typeof saveAdminJadwalSlot>[1],
): Promise<void> {
  return saveAdminJadwalSlot(idJadwal, payload);
}

export function batalkanPerubahan(): void {
  return;
}

export function perbaruiJadwalWebsite(
  data: AdminJadwalResponse,
): AdminJadwalResponse {
  return data;
}

export async function cancelAdminVisitBooking(
  idPemesanan: number,
  catatanPembatalan: string,
): Promise<void> {
  await requestJson(`/api/admin/pemesanan/${idPemesanan}/batalkan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ catatan_pembatalan: catatanPembatalan }),
  });
}

export function batalkanPesanan(
  idPemesanan: number,
  catatanPembatalan: string,
): Promise<void> {
  return cancelAdminVisitBooking(idPemesanan, catatanPembatalan);
}

export async function fetchAdminPembayaranMember(filters: {
  q?: string;
  status?: string;
  periode?: string;
}): Promise<AdminMemberPaymentResponse> {
  const params = new URLSearchParams();
  if (filters.q?.trim()) params.set('q', filters.q.trim());
  if (filters.status) params.set('status', filters.status);
  if (filters.periode) params.set('periode', filters.periode);
  const qs = params.toString() ? `?${params.toString()}` : '';
  return requestJson<AdminMemberPaymentResponse>(`/api/admin/pembayaran-member${qs}`);
}

export function lihatPembayaranMember(
  filters: { q?: string; status?: string; periode?: string },
): Promise<AdminMemberPaymentResponse> {
  return fetchAdminPembayaranMember(filters);
}

export function ambilDaftarPembayaran(
  filters: { q?: string; status?: string; periode?: string },
): Promise<AdminMemberPaymentResponse> {
  return fetchAdminPembayaranMember(filters);
}

export async function updateAdminPembayaranMember(
  idPembayaranMember: number,
  payload: {
    status: 'sudah_membayar' | 'belum_membayar' | 'terlambat_membayar';
    tanggal_bayar?: string | null;
    metode_bayar?: 'qris' | 'transfer' | 'tunai' | null;
    bukti_pembayaran?: string | null;
    catatan?: string | null;
  },
): Promise<void> {
  await requestJson(`/api/admin/pembayaran-member/${idPembayaranMember}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function ambilDataPembayaran<T>(payment: T): T {
  return payment;
}

export function simpanStatusPembayaran(
  idPembayaranMember: number,
  payload: Parameters<typeof updateAdminPembayaranMember>[1],
): Promise<void> {
  return updateAdminPembayaranMember(idPembayaranMember, payload);
}

export function batalkanPembaruan<T>(payment: T): T {
  return payment;
}

export function ubahStatusPembayaran(
  idPembayaranMember: number,
  payload: Parameters<typeof updateAdminPembayaranMember>[1],
): Promise<void> {
  return updateAdminPembayaranMember(idPembayaranMember, payload);
}

export function tampilkanInformasiPembayaran<T>(payment: T): T {
  return payment;
}

export function tampilkanDaftarPembayaran(
  filters: { q?: string; status?: string; periode?: string },
): Promise<AdminMemberPaymentResponse> {
  return fetchAdminPembayaranMember(filters);
}

export function tampilkanStatusPembayaran<T>(status: T): T {
  return status;
}

export function ambilStatusPembayaran(
  payment: { status: string },
): string {
  return payment.status;
}

export async function uploadAdminPembayaranMemberProof(
  idPembayaranMember: number,
  file: File,
): Promise<string> {
  const extension = file.name.split('.').pop()?.toLowerCase();
  const contentType =
    extension === 'png'
      ? 'image/png'
      : extension === 'jpg' || extension === 'jpeg'
        ? 'image/jpeg'
        : '';
  if (!contentType) {
    throw new Error('Format bukti harus JPG, JPEG, atau PNG.');
  }

  const response = await fetch(
    `/api/admin/pembayaran-member/${idPembayaranMember}/bukti`,
    {
      method: 'PUT',
      headers: { 'Content-Type': contentType },
      body: file,
    },
  );
  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }
  const data = (await response.json()) as { bukti_pembayaran: string };
  return data.bukti_pembayaran;
}

export function isUploadedAdminPembayaranMemberProof(
  reference: string | null,
): boolean {
  return /^bta-upload:proof-[a-f0-9-]{36}\.(?:png|jpg)$/i.test(reference ?? '');
}

export function getAdminPembayaranMemberProofUrl(idPembayaranMember: number): string {
  return `/api/admin/pembayaran-member/${idPembayaranMember}/bukti`;
}
