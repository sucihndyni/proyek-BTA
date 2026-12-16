import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { BookingStepper } from '../../components/common/BookingStepper';
import { SlotSummaryCard } from '../../components/public/SlotSummaryCard';
import { createQrisPayment } from '../../services/publicApi';
import type { PembayaranQris, SelectedBookingSlot } from '../../types/public';

interface DataPemesanPageProps {
  selectedSlot: SelectedBookingSlot | null;
  onPaymentCreated: (payment: PembayaranQris) => void;
}

export const DataPemesanPage: React.FC<DataPemesanPageProps> = ({
  selectedSlot,
  onPaymentCreated,
}) => {
  const navigate = useNavigate();
  const [namaLengkap, setNamaLengkap] = useState('');
  const [noWhatsapp, setNoWhatsapp] = useState('');
  const [errors, setErrors] = useState<{ nama?: string; whatsapp?: string; submit?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  if (!selectedSlot) {
    return <Navigate to="/jadwal" replace />;
  }

  const validate = () => {
    const next: { nama?: string; whatsapp?: string } = {};
    if (!namaLengkap.trim()) {
      next.nama = 'Nama lengkap wajib diisi.';
    } else if (namaLengkap.trim().length < 2) {
      next.nama = 'Nama lengkap minimal 2 karakter.';
    }

    const cleanedPhone = noWhatsapp.replace(/[\s-]/g, '');
    if (!cleanedPhone) {
      next.whatsapp = 'Nomor WhatsApp wajib diisi.';
    } else if (!/^(\+62|62|0)8[0-9]{7,12}$/.test(cleanedPhone)) {
      next.whatsapp = 'Masukkan nomor WhatsApp aktif (contoh: 081234567890).';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payment = await createQrisPayment({
        id_jadwal: selectedSlot.id_jadwal,
        tanggal_main: selectedSlot.tanggal_main,
        nama_pemesan: namaLengkap.trim(),
        no_whatsapp: noWhatsapp.trim(),
        nama_lapangan: selectedSlot.nama_lapangan,
        nama_sesi: selectedSlot.nama_sesi,
        durasi_jam: selectedSlot.durasi_jam,
        biaya_sewa: selectedSlot.biaya_sewa,
      });
      onPaymentCreated(payment);
      navigate('/pembayaran');
    } catch (err) {
      setErrors({
        submit:
          err instanceof Error
            ? err.message
            : 'Tidak dapat memproses pembayaran. Silakan pilih sesi lain.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-[1440px] mx-auto px-[16px] md:px-[80px] pt-[8px] md:pt-[40px] pb-[48px] md:pb-[80px] flex flex-col gap-[24px]">
      <h1 className="m-0 font-display font-semibold text-[36px] leading-[44px] md:text-[56px] md:leading-[64px] text-[var(--color-deep)]">
        Data Pemesan
      </h1>

      <BookingStepper currentStep={2} />

      <div className="grid grid-cols-1 md:grid-cols-12 gap-[24px] items-start pt-[8px]">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="md:col-span-8 bg-white rounded-[24px] p-[24px] flex flex-col gap-[24px]"
        >
          <h2 className="m-0 text-[24px] font-semibold leading-[32px] text-[var(--color-deep)]">
            Identitas Pemesan
          </h2>

          {errors.submit && (
            <div className="bg-[var(--color-red-bg)] border border-[var(--color-red)]/30 rounded-[12px] p-[16px] text-[14px] leading-[20px] text-[var(--color-red)]">
              {errors.submit}
            </div>
          )}

          <div className="flex flex-col gap-[8px]">
            <label
              htmlFor="nama_lengkap"
              className="text-[14px] font-semibold leading-[20px] text-[var(--color-ink)]"
            >
              Nama Lengkap
            </label>
            <input
              id="nama_lengkap"
              type="text"
              value={namaLengkap}
              onChange={(e) => {
                setNamaLengkap(e.target.value);
                if (errors.nama) setErrors((prev) => ({ ...prev, nama: undefined }));
              }}
              placeholder="Masukkan nama lengkap"
              className={`bg-white border rounded-[12px] min-h-[48px] px-[16px] text-[16px] leading-[24px] text-[var(--color-ink)] placeholder:text-[var(--color-muted)] outline-none focus:ring-2 ${
                errors.nama
                  ? 'border-[var(--color-red)] focus:ring-[var(--color-red)]/20'
                  : 'border-[var(--color-border)] focus:border-[var(--color-navy)] focus:ring-[var(--color-navy)]/15'
              }`}
            />
            {errors.nama && (
              <p className="m-0 text-[12px] leading-[16px] text-[var(--color-red)]">
                {errors.nama}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-[8px]">
            <label
              htmlFor="no_whatsapp"
              className="text-[14px] font-semibold leading-[20px] text-[var(--color-ink)]"
            >
              Nomor WhatsApp
            </label>
            <input
              id="no_whatsapp"
              type="tel"
              value={noWhatsapp}
              onChange={(e) => {
                setNoWhatsapp(e.target.value);
                if (errors.whatsapp) setErrors((prev) => ({ ...prev, whatsapp: undefined }));
              }}
              placeholder="Masukkan nomor WhatsApp"
              className={`bg-white border rounded-[12px] min-h-[48px] px-[16px] text-[16px] leading-[24px] text-[var(--color-ink)] placeholder:text-[var(--color-muted)] outline-none focus:ring-2 ${
                errors.whatsapp
                  ? 'border-[var(--color-red)] focus:ring-[var(--color-red)]/20'
                  : 'border-[var(--color-border)] focus:border-[var(--color-navy)] focus:ring-[var(--color-navy)]/15'
              }`}
            />
            {errors.whatsapp && (
              <p className="m-0 text-[12px] leading-[16px] text-[var(--color-red)]">
                {errors.whatsapp}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-[8px] pt-[8px]">
            <button
              type="submit"
              disabled={submitting}
              className="bg-[var(--color-button-primary)] hover:bg-[var(--color-navy-hover)] disabled:opacity-60 transition-colors text-white text-[14px] font-semibold leading-[20px] min-h-[48px] px-[16px] rounded-full w-full cursor-pointer"
            >
              {submitting ? 'Membuat QRIS...' : 'Lanjut ke Pembayaran'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/jadwal')}
              className="bg-white hover:bg-[var(--color-page)] transition-colors text-[var(--color-navy)] text-[14px] font-semibold leading-[20px] min-h-[48px] px-[16px] rounded-full w-full cursor-pointer"
            >
              Kembali ke Jadwal
            </button>
          </div>
        </form>

        <div className="md:col-span-4">
          <SlotSummaryCard slot={selectedSlot} />
        </div>
      </div>
    </div>
  );
};
