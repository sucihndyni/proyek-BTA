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

export async function fetchAdminNotificationCount(): Promise<number> {
  const res = await requestJson<{ count: number }>('/api/admin/notifications/count');
  return res.count;
}

export async function fetchAdminNotifikasi(): Promise<AdminNotificationItem[]> {
  const res = await requestJson<{ items: AdminNotificationItem[] }>('/api/admin/notifikasi');
  return res.items;
}

export async function fetchAdminMembers(q = ''): Promise<AdminMemberListResponse> {
  const query = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : '';
  return requestJson<AdminMemberListResponse>(`/api/admin/members${query}`);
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

export async function fetchAdminJadwal(weekStart: string): Promise<AdminJadwalResponse> {
  return requestJson<AdminJadwalResponse>(
    `/api/admin/jadwal?weekStart=${encodeURIComponent(weekStart)}`,
  );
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
