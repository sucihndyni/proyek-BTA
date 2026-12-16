import type {
  PembayaranQris,
  PemesananSuccess,
  PublicBootstrapData,
  PublicScheduleResponse,
  ProfilLapangan,
} from '../types/public';
import {
  buildFallbackSchedule,
  FALLBACK_BOOTSTRAP,
} from '../data/fallbackPublicData';

// Local in-memory demo store when PostgreSQL API is offline
const localPendingHolds = new Map<
  string,
  PembayaranQris & { id_jadwal: number; tanggal_main: string }
>();
const localConfirmedBookings = new Map<string, PemesananSuccess & { id_jadwal: number; tanggal_main: string }>();

export function ambilProfil(
  bootstrap: PublicBootstrapData,
): ProfilLapangan {
  return bootstrap.profil;
}

export async function fetchPublicBootstrap(): Promise<PublicBootstrapData> {
  try {
    const res = await fetch('/api/public/bootstrap');
    if (!res.ok) throw new Error('API unavailable');
    return (await res.json()) as PublicBootstrapData;
  } catch {
    return FALLBACK_BOOTSTRAP;
  }
}

export async function fetchPublicSchedule(
  weekStart: string,
): Promise<PublicScheduleResponse> {
  try {
    const res = await fetch(`/api/public/jadwal?weekStart=${encodeURIComponent(weekStart)}`);
    if (!res.ok) throw new Error('API unavailable');
    return (await res.json()) as PublicScheduleResponse;
  } catch {
    const base = buildFallbackSchedule(weekStart);
    const now = Date.now();
    // Apply local demo holds/bookings
    base.slots = base.slots.map((slot) => {
      const slotKey = `${slot.id_jadwal}:${slot.tanggal_main}`;
      const confirmed = localConfirmedBookings.get(slotKey);
      if (confirmed) {
        return {
          ...slot,
          display_status: 'terisi_visit',
          label_nama: confirmed.nama_pemesan.trim().toUpperCase(),
          label_keterangan: 'Visit',
        };
      }
      const pending = localPendingHolds.get(slotKey);
      if (pending && new Date(pending.kedaluwarsa_pada).getTime() > now) {
        return {
          ...slot,
          display_status: 'menunggu_pembayaran',
          label_nama: 'MENUNGGU',
          label_keterangan: 'Pembayaran',
        };
      }
      return slot;
    });
    return base;
  }
}

export async function createQrisPayment(payload: {
  id_jadwal: number;
  tanggal_main: string;
  nama_pemesan: string;
  no_whatsapp: string;
  nama_lapangan: string;
  nama_sesi: string;
  durasi_jam: number;
  biaya_sewa: number;
}): Promise<PembayaranQris> {
  try {
    const res = await fetch('/api/public/pembayaran', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id_jadwal: payload.id_jadwal,
        tanggal_main: payload.tanggal_main,
        nama_pemesan: payload.nama_pemesan,
        no_whatsapp: payload.no_whatsapp,
      }),
    });
    if (res.status === 409 || res.status === 400) {
      const errData = await res.json();
      throw new Error(errData.error || 'Slot tidak tersedia.');
    }
    if (!res.ok) throw new Error('API unavailable');
    const data = await res.json();
    return data.pembayaran as PembayaranQris;
  } catch (err) {
    if (err instanceof Error && err.message !== 'API unavailable' && !err.message.includes('fetch')) {
      throw err;
    }
    const orderId = `ORD-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    const payment: PembayaranQris = {
      id_pembayaran: Date.now(),
      id_jadwal: payload.id_jadwal,
      tanggal_main: payload.tanggal_main,
      nama_pemesan: payload.nama_pemesan,
      no_whatsapp: payload.no_whatsapp,
      order_id: orderId,
      nominal: payload.biaya_sewa,
      status: 'pending',
      qris_data: `00020101021226580016ID.CO.BTA.QRIS520479975303360540${payload.biaya_sewa}5802ID5923Belalang Tennis Academy6009Pekanbaru62240120${orderId}6304BTA1`,
      kedaluwarsa_pada: expiresAt,
      nama_lapangan: payload.nama_lapangan,
      nama_sesi: payload.nama_sesi,
      durasi_jam: payload.durasi_jam,
    };
    localPendingHolds.set(`${payload.id_jadwal}:${payload.tanggal_main}`, payment);
    return payment;
  }
}

export async function confirmQrisPayment(
  orderId: string,
  fallbackContext?: PembayaranQris,
): Promise<PemesananSuccess> {
  try {
    const res = await fetch(`/api/public/pembayaran/${encodeURIComponent(orderId)}/konfirmasi`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('API unavailable');
    const data = await res.json();
    return data.pemesanan as PemesananSuccess;
  } catch {
    if (!fallbackContext) {
      throw new Error('Transaksi tidak ditemukan.');
    }
    const slotKey = `${fallbackContext.id_jadwal}:${fallbackContext.tanggal_main}`;
    localPendingHolds.delete(slotKey);
    const tanggalCompact = fallbackContext.tanggal_main.slice(2).replace(/-/g, '');
    const seq = String(localConfirmedBookings.size + 1).padStart(3, '0');
    const success: PemesananSuccess & { id_jadwal: number; tanggal_main: string } = {
      id_jadwal: fallbackContext.id_jadwal,
      tanggal_main: fallbackContext.tanggal_main,
      kode_pemesanan: `BTA-${tanggalCompact}-${seq}`,
      nama_pemesan: fallbackContext.nama_pemesan,
      no_whatsapp: fallbackContext.no_whatsapp,
      nama_lapangan: fallbackContext.nama_lapangan,
      nama_sesi: fallbackContext.nama_sesi,
      nominal: fallbackContext.nominal,
      status_pembayaran: 'Lunas',
    };
    localConfirmedBookings.set(slotKey, success);
    return success;
  }
}

export async function cancelQrisPayment(
  orderId: string,
  fallbackContext?: PembayaranQris,
): Promise<void> {
  try {
    const res = await fetch(`/api/public/pembayaran/${encodeURIComponent(orderId)}/batalkan`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('API unavailable');
  } catch {
    if (fallbackContext) {
      localPendingHolds.delete(`${fallbackContext.id_jadwal}:${fallbackContext.tanggal_main}`);
    }
  }
}
