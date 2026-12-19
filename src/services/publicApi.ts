import type {
  PaymentStatusResponse,
  PembayaranQris,
  PublicBootstrapData,
  PublicScheduleResponse,
  ProfilLapangan,
  JadwalSlotItem,
  SelectedBookingSlot,
  PemesananSuccess,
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

export function ambilFasilitas(
  bootstrap: PublicBootstrapData,
) {
  return bootstrap.fasilitas;
}

export function lihatFasilitasLapangan(
  bootstrap: PublicBootstrapData,
) {
  return ambilFasilitas(bootstrap);
}

export function periksaTautan(kontak: { tautan_whatsapp: string | null }): boolean {
  return Boolean(kontak?.tautan_whatsapp?.trim());
}

export function ambilTautan(kontak: { tautan_whatsapp: string | null }): string {
  return periksaTautan(kontak)
    ? String(kontak.tautan_whatsapp)
    : 'https://wa.me/62895800790200';
}

export function arahkanKeWhatsApp(kontak: { tautan_whatsapp: string | null }): void {
  window.open(ambilTautan(kontak), '_blank', 'noopener,noreferrer');
}

export function hubungiAdministrator(kontak: { tautan_whatsapp: string | null }): void {
  arahkanKeWhatsApp(kontak);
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

export function tampilkanJadwal(
  schedule: PublicScheduleResponse,
): PublicScheduleResponse {
  return schedule;
}

export function tampilkanRingkasanSlot(
  slot: SelectedBookingSlot,
): SelectedBookingSlot {
  return slot;
}

export function tutupRingkasanSlot(): null {
  return null;
}

export function batalkanPilihanSesi(): null {
  return null;
}

export function pesanSekarang(
  slot: SelectedBookingSlot,
): SelectedBookingSlot {
  return slot;
}

export function tampilkanFormDataPemesan(
  slot: SelectedBookingSlot,
): SelectedBookingSlot {
  return slot;
}

export function tahanSesi(
  payment: PembayaranQris,
): PembayaranQris {
  return payment;
}

export function buatQRIS(
  payment: PembayaranQris,
): PembayaranQris {
  return payment;
}

export function tampilkanQRIS(
  payment: PembayaranQris,
): PembayaranQris {
  return payment;
}

export function kirimKonfirmasiPembayaran(
  orderId: string,
): Promise<PaymentStatusResponse> {
  return fetchPaymentStatus(orderId);
}

export function simpanPesanan(
  pemesanan: PemesananSuccess,
): PemesananSuccess {
  return pemesanan;
}

export function ubahStatusSesi<T>(slot: T): T {
  return slot;
}

export function tampilkanPembayaranBerhasil(
  pemesanan: PemesananSuccess,
): PemesananSuccess {
  return pemesanan;
}

  export function lihatJadwalLapangan(
    weekStart: string,
  ): Promise<PublicScheduleResponse> {
    return fetchPublicSchedule(weekStart);
  }

  export function ambilJadwalMingguan(
    weekStart: string,
  ): Promise<PublicScheduleResponse> {
    return fetchPublicSchedule(weekStart);
  }

  export function ambilJadwalTanggal(
    schedule: PublicScheduleResponse,
    tanggalMain: string,
  ): JadwalSlotItem[] {
    return schedule.slots.filter((slot) => slot.tanggal_main === tanggalMain);
  }

  export function pilihTanggal(
    schedule: PublicScheduleResponse,
    tanggalMain: string,
  ): JadwalSlotItem[] {
    return ambilJadwalTanggal(schedule, tanggalMain);
  }

  export function pilihSesi(
    slot: JadwalSlotItem,
    namaLapangan: string,
    namaSesi: string,
    durasiJam: number,
    tarifPerJam: number,
  ): SelectedBookingSlot | null {
    if (slot.display_status !== 'tersedia') return null;
    return tandaiSesiDipilih(slot, namaLapangan, namaSesi, durasiJam, tarifPerJam);
  }

  export function tandaiSesiDipilih(
    slot: JadwalSlotItem,
    namaLapangan: string,
    namaSesi: string,
    durasiJam: number,
    tarifPerJam: number,
  ): SelectedBookingSlot {
    return {
      id_jadwal: slot.id_jadwal,
      nama_lapangan: namaLapangan,
      nama_sesi: namaSesi,
      hari: slot.hari,
      tanggal_main: slot.tanggal_main,
      durasi_jam: durasiJam,
      biaya_sewa: Math.round(durasiJam * tarifPerJam),
    };
  }

  export async function periksaKetersediaanSesi(
    schedule: PublicScheduleResponse,
    idJadwal: number,
    tanggalMain: string,
  ): Promise<JadwalSlotItem | null> {
    const slot = schedule.slots.find(
      (item) => item.id_jadwal === idJadwal && item.tanggal_main === tanggalMain,
    );
    return slot?.display_status === 'tersedia' ? slot : null;
  }

  export function validasiDataPemesan(namaLengkap: string, noWhatsapp: string): {
    nama?: string;
    whatsapp?: string;
  } {
    const errors: { nama?: string; whatsapp?: string } = {};
    if (!namaLengkap.trim()) {
      errors.nama = 'Nama lengkap wajib diisi.';
    } else if (namaLengkap.trim().length < 2) {
      errors.nama = 'Nama lengkap minimal 2 karakter.';
    }
    const cleanedPhone = noWhatsapp.replace(/[\s-]/g, '');
    if (!cleanedPhone) {
      errors.whatsapp = 'Nomor WhatsApp wajib diisi.';
    } else if (!/^(\+62|62|0)8[0-9]{7,12}$/.test(cleanedPhone)) {
      errors.whatsapp = 'Masukkan nomor WhatsApp aktif (contoh: 081234567890).';
    }
    return errors;
  }

  export function kirimDataPemesan(payload: Parameters<typeof createQrisPayment>[0]) {
    return createQrisPayment(payload);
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

export function periksaBatasWaktuPembayaran(
  payment: PembayaranQris,
): number {
  return computeRemainingSeconds(payment);
}

function computeRemainingSeconds(payment: PembayaranQris): number {
  if (typeof payment.remaining_seconds === 'number') {
    return Math.max(0, payment.remaining_seconds);
  }
  return Math.max(
    0,
    Math.ceil((new Date(payment.kedaluwarsa_pada).getTime() - Date.now()) / 1000),
  );
}

export function perbaruiStatusPembayaran(
  orderId: string,
): Promise<PaymentStatusResponse> {
  return fetchPaymentStatus(orderId);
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

export function batalkanPemesanan(orderId: string): Promise<void> {
  return cancelQrisPayment(orderId);
}
