import type {
  PaymentStatusResponse,
  PembayaranQris,
  PublicBootstrapData,
  PublicScheduleResponse,
  ProfilLapangan,
} from '../types/public';
import {
  buildFallbackSchedule,
  FALLBACK_BOOTSTRAP,
} from '../data/fallbackPublicData';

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
    return buildFallbackSchedule(weekStart);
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

  if (!res.ok) {
    let message = 'Gagal membuat transaksi QRIS. Silakan coba lagi.';
    try {
      const errData = (await res.json()) as { error?: string };
      if (errData?.error) message = errData.error;
    } catch {
      // Gunakan pesan default bila respons bukan JSON
    }
    throw new Error(message);
  }

  const data = (await res.json()) as { pembayaran: PembayaranQris };
  return data.pembayaran;
}

export async function fetchPaymentStatus(
  orderId: string,
): Promise<PaymentStatusResponse> {
  const res = await fetch(
    `/api/public/pembayaran/${encodeURIComponent(orderId)}/status?_t=${Date.now()}`,
    {
      cache: 'no-store',
    },
  );
  if (!res.ok) {
    let message = 'Gagal memeriksa status pembayaran.';
    try {
      const errData = (await res.json()) as { error?: string };
      if (errData?.error) message = errData.error;
    } catch {
      // Gunakan pesan default
    }
    throw new Error(message);
  }
  return (await res.json()) as PaymentStatusResponse;
}

export async function cancelQrisPayment(orderId: string): Promise<void> {
  const res = await fetch(
    `/api/public/pembayaran/${encodeURIComponent(orderId)}/batalkan`,
    {
      method: 'POST',
    },
  );
  if (!res.ok) {
    let message = 'Gagal membatalkan pembayaran.';
    try {
      const errData = (await res.json()) as { error?: string };
      if (errData?.error) message = errData.error;
    } catch {
      // Gunakan pesan default
    }
    throw new Error(message);
  }
}
