import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Clock } from 'lucide-react';
import { BookingStepper } from '../../components/common/BookingStepper';
import { SlotSummaryCard } from '../../components/public/SlotSummaryCard';
import {
  batalkanPemesanan,
  perbaruiStatusPembayaran,
} from '../../services/publicApi';
import type {
  PembayaranQris,
  PemesananSuccess,
  SelectedBookingSlot,
} from '../../types/public';
import { formatRupiah } from '../../utils/dateFormat';

interface PembayaranQrisPageProps {
  selectedSlot: SelectedBookingSlot | null;
  payment: PembayaranQris | null;
  onPaymentSuccess: (booking: PemesananSuccess) => void;
  onPaymentCleared: () => void;
}

export function tampilkanKonfirmasiPembatalan(
  open: boolean,
): boolean {
  return open;
}

export function konfirmasiPembatalan(
  orderId: string,
): Promise<void> {
  return batalkanPemesanan(orderId);
}

export function tampilkanPemberitahuanWaktuHabis(
  message = 'Waktu pembayaran telah habis.',
): string {
  return message;
}

const PAYMENT_STEPS = [
  'Buka e-wallet atau m-banking yang mendukung QRIS.',
  'Pilih menu scan QR, lalu pindai kode QRIS di samping.',
  'Periksa nominal pembayaran dan selesaikan transaksi sebelum batas waktu habis.',
];

const POLL_INTERVAL_MS = 2500;

function computeInitialSecondsLeft(payment: PembayaranQris | null): number {
  if (!payment) return 600;
  if (typeof payment.remaining_seconds === 'number') {
    return Math.max(0, payment.remaining_seconds);
  }
  const diff = Math.ceil(
    (new Date(payment.kedaluwarsa_pada).getTime() - Date.now()) / 1000,
  );
  return Math.max(0, diff);
}

export const PembayaranQrisPage: React.FC<PembayaranQrisPageProps> = ({
  selectedSlot,
  payment,
  onPaymentSuccess,
  onPaymentCleared,
}) => {
  const navigate = useNavigate();
  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    computeInitialSecondsLeft(payment),
  );
  const [paymentStatus, setPaymentStatus] = useState<
    'pending' | 'paid' | 'expired' | 'failed' | 'dibatalkan'
  >(payment?.status ?? 'pending');
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const [accordionOpen, setAccordionOpen] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  const hasCompletedRef = useRef(false);
  const deadlineMsRef = useRef<number>(
    Date.now() + computeInitialSecondsLeft(payment) * 1000,
  );

  // Sinkronkan ulang state saat transaksi baru dibuat
  useEffect(() => {
    if (!payment) return;
    hasCompletedRef.current = false;
    setLoadFailed(false);
    setPaymentStatus(payment.status ?? 'pending');
    const initialSecs = computeInitialSecondsLeft(payment);
    deadlineMsRef.current = Date.now() + initialSecs * 1000;
    setSecondsLeft(initialSecs);
  }, [payment?.order_id]);

  const checkStatusFromBackend = useCallback(async () => {
    if (!payment || hasCompletedRef.current) return;
    try {
      const result = await perbaruiStatusPembayaran(payment.order_id);
      if (hasCompletedRef.current) return;

      if (result.status === 'paid' && result.pemesanan) {
        hasCompletedRef.current = true;
        setPaymentStatus('paid');
        onPaymentSuccess(result.pemesanan);
        navigate('/pembayaran/berhasil', { replace: true });
        return;
      }

      if (
        result.status === 'expired' ||
        result.status === 'failed' ||
        result.status === 'dibatalkan'
      ) {
        setSecondsLeft(0);
        setPaymentStatus(result.status);
        return;
      }

      if (typeof result.remaining_seconds === 'number') {
        const clamped = Math.max(0, result.remaining_seconds);
        deadlineMsRef.current = Date.now() + clamped * 1000;
        setSecondsLeft(clamped);
      } else if (result.kedaluwarsa_pada) {
        const diff = Math.max(
          0,
          Math.ceil((new Date(result.kedaluwarsa_pada).getTime() - Date.now()) / 1000),
        );
        deadlineMsRef.current = Date.now() + diff * 1000;
        setSecondsLeft(diff);
      }
    } catch {
      // Abaikan error jaringan sesaat agar polling berikutnya tetap berjalan
    }
  }, [navigate, onPaymentSuccess, payment]);

  // Timer hitung mundur UI 1 detik & pengecekan ulang otomatis saat mencapai 00:00
  useEffect(() => {
    if (!payment || paymentStatus !== 'pending') return;
    const interval = window.setInterval(() => {
      const next = Math.max(0, Math.ceil((deadlineMsRef.current - Date.now()) / 1000));
      setSecondsLeft(next);
      if (next === 0) {
        // Timer frontend bukan satu-satunya penentu kedaluwarsa: validasikan ke backend sampai status akhir dikonfirmasi
        void checkStatusFromBackend();
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [checkStatusFromBackend, payment, paymentStatus]);

  // Polling berkala ke backend setiap 2.5 detik selama pembayaran pending
  useEffect(() => {
    if (!payment || paymentStatus !== 'pending') return;
    void checkStatusFromBackend();
    const poll = window.setInterval(() => {
      void checkStatusFromBackend();
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(poll);
  }, [checkStatusFromBackend, payment, paymentStatus]);

  if (!selectedSlot || !payment) {
    if (hasCompletedRef.current) {
      return null;
    }
    return <Navigate to="/jadwal" replace />;
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const isExpired =
    paymentStatus === 'expired' ||
    paymentStatus === 'failed' ||
    paymentStatus === 'dibatalkan';
  const isQrImageUrl = /^https?:\/\//i.test(payment.qris_data);

  const handleConfirmCancel = async () => {
    setCancelling(true);
    setCancelError('');
    try {
      await batalkanPemesanan(payment.order_id);
      setCancelModalOpen(false);
      onPaymentCleared();
      navigate('/jadwal');
    } catch (err) {
      setCancelError(
        err instanceof Error ? err.message : 'Gagal membatalkan pembayaran.',
      );
      await checkStatusFromBackend();
    } finally {
      setCancelling(false);
    }
  };

  const handleReturnSchedule = () => {
    onPaymentCleared();
    navigate('/jadwal');
  };

  return (
    <div className="w-full max-w-[1440px] mx-auto px-[16px] md:px-[80px] pt-[8px] md:pt-[40px] pb-[48px] md:pb-[80px] flex flex-col gap-[24px]">
      <h1 className="m-0 font-display font-semibold text-[36px] leading-[44px] md:text-[56px] md:leading-[64px] text-[var(--color-deep)]">
        Pembayaran
      </h1>

      <BookingStepper currentStep={3} />

      <div className="grid grid-cols-1 md:grid-cols-12 gap-[24px] items-start pt-[8px]">
        <div className="md:col-span-8">
          {loadFailed ? (
            <div className="bg-white rounded-[24px] p-[24px] md:p-[32px] flex flex-col gap-[24px]">
              <div className="flex items-center gap-[24px]">
                <div className="bg-[var(--color-red-bg)] size-[64px] rounded-[24px] flex items-center justify-center shrink-0">
                  <img src="/assets/icon-x.svg" alt="" width={24} height={24} />
                </div>
                <span className="text-[14px] font-semibold leading-[20px] text-[var(--color-red)]">
                  Gagal dimuat
                </span>
              </div>
              <div className="flex flex-col gap-[12px]">
                <h2 className="m-0 text-[24px] font-semibold leading-[32px] text-[var(--color-deep)]">
                  QRIS gagal dimuat
                </h2>
                <p className="m-0 text-[16px] leading-[24px] text-[var(--color-muted)]">
                  Tidak dapat terhubung ke layanan pembayaran. Sesi Anda sudah dilepas.
                </p>
              </div>
              <button
                type="button"
                onClick={handleReturnSchedule}
                className="bg-[var(--color-button-primary)] hover:bg-[var(--color-navy-hover)] transition-colors text-white text-[14px] font-semibold leading-[20px] min-h-[48px] px-[16px] rounded-full w-full cursor-pointer mt-[16px]"
              >
                Pilih Sesi Lagi
              </button>
            </div>
          ) : isExpired ? (
            <div className="bg-white rounded-[24px] p-[24px] md:p-[32px] flex flex-col gap-[24px]">
              <div className="flex items-center gap-[24px]">
                <div className="bg-[var(--color-past-light)] size-[64px] rounded-[24px] flex items-center justify-center shrink-0 text-[var(--color-muted)]">
                  <Clock size={24} />
                </div>
                <span className="text-[14px] font-semibold leading-[20px] text-[var(--color-muted)]">
                  Waktu habis
                </span>
              </div>
              <div className="flex flex-col gap-[12px]">
                <h2 className="m-0 text-[24px] font-semibold leading-[32px] text-[var(--color-deep)]">
                  Waktu pembayaran habis
                </h2>
                <p className="m-0 text-[16px] leading-[24px] text-[var(--color-muted)]">
                  Waktu pembayaran telah habis. Silakan lakukan pemesanan kembali.
                </p>
              </div>
              <p className="m-0 font-display font-semibold text-[40px] leading-[48px] text-[var(--color-deep)]">
                00:00
              </p>
              <button
                type="button"
                onClick={handleReturnSchedule}
                className="bg-[var(--color-button-primary)] hover:bg-[var(--color-navy-hover)] transition-colors text-white text-[14px] font-semibold leading-[20px] min-h-[48px] px-[16px] rounded-full w-full cursor-pointer"
              >
                Kembali ke Jadwal
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-[24px] p-[16px] md:p-[32px] flex flex-col gap-[24px]">
              {/* Card Header */}
              <div className="flex flex-col md:flex-row items-center justify-between gap-[12px]">
                <h2 className="m-0 text-[24px] font-semibold leading-[32px] text-[var(--color-deep)] text-center md:text-left">
                  Scan untuk Membayar
                </h2>
                <span className="bg-[var(--color-amber-bg)] text-[var(--color-amber)] text-[12px] leading-[16px] px-[16px] py-[8px] rounded-[12px] whitespace-nowrap">
                  Menunggu Pembayaran
                </span>
              </div>

              {/* QRIS + Countdown + Total */}
              <div className="flex flex-col md:flex-row gap-[24px] md:gap-[32px] items-center md:items-start">
                {/* Countdown & Total on mobile top */}
                <div className="w-full md:hidden bg-[var(--color-green-bg)] rounded-[12px] p-[12px] text-center flex flex-col gap-[4px]">
                  <span className="text-[12px] leading-[16px] text-[var(--color-ink)]">
                    Selesaikan pembayaran dalam
                  </span>
                  <span className="text-[24px] font-semibold leading-[32px] text-[var(--color-deep)]">
                    {mm}:{ss}
                  </span>
                  <span className="text-[12px] leading-[16px] text-[var(--color-muted)]">
                    Sesi ditahan selama 10 menit
                  </span>
                </div>

                {/* QR Code Box (URL generate-qr-code dari Midtrans Core API Sandbox) */}
                <div className="flex flex-col items-center gap-[8px] shrink-0">
                  <div className="bg-white border border-[var(--color-border)] rounded-[12px] md:rounded-[16px] p-[16px] size-[256px] md:size-[288px] flex items-center justify-center overflow-hidden">
                    {isQrImageUrl ? (
                      <img
                        src={payment.qris_data}
                        alt={`QRIS Pembayaran ${payment.order_id}`}
                        onError={() => setLoadFailed(true)}
                        className="w-[224px] h-[224px] md:w-[256px] md:h-[256px] object-contain"
                      />
                    ) : (
                      <QRCodeSVG
                        value={payment.qris_data}
                        size={224}
                        fgColor="#123024"
                        bgColor="#ffffff"
                        level="M"
                      />
                    )}
                  </div>
                  <span className="text-[12px] leading-[16px] text-[var(--color-muted)]">
                    Order ID: {payment.order_id}
                  </span>
                </div>

                {/* Desktop Countdown + Total */}
                <div className="flex-1 w-full flex flex-col gap-[24px]">
                  <div className="hidden md:flex bg-[var(--color-green-bg)] rounded-[24px] p-[24px] flex-col gap-[8px]">
                    <span className="text-[16px] leading-[24px] text-[var(--color-ink)]">
                      Selesaikan pembayaran dalam
                    </span>
                    <span className="font-display font-semibold text-[40px] leading-[48px] text-[var(--color-deep)]">
                      {mm}:{ss}
                    </span>
                    <span className="text-[12px] leading-[16px] text-[var(--color-muted)]">
                      Sesi ditahan selama 10 menit
                    </span>
                  </div>

                  <div className="flex flex-col gap-[8px] text-center md:text-left">
                    <span className="hidden md:block text-[12px] font-semibold leading-[16px] tracking-[1.44px] text-[var(--color-green)] uppercase">
                      TOTAL PEMBAYARAN
                    </span>
                    <span className="font-semibold md:font-display text-[24px] md:text-[40px] leading-[32px] md:leading-[48px] text-[var(--color-deep)]">
                      {formatRupiah(payment.nominal)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Cara Membayar — Desktop */}
              <div className="hidden md:flex flex-col gap-[16px]">
                <h3 className="m-0 text-[24px] font-semibold leading-[32px] text-[var(--color-deep)]">
                  Cara membayar
                </h3>
                <div className="flex flex-col gap-[16px]">
                  {PAYMENT_STEPS.map((step, i) => (
                    <div key={i} className="flex items-start gap-[16px]">
                      <div className="bg-[var(--color-green-bg)] size-[32px] rounded-[24px] flex items-center justify-center shrink-0 text-[14px] font-semibold text-[var(--color-deep)]">
                        {i + 1}
                      </div>
                      <p className="m-0 pt-[4px] text-[16px] leading-[24px] text-[var(--color-ink)]">
                        {step}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Cara Membayar Accordion — Mobile */}
              <div className="md:hidden border border-[var(--color-border)] rounded-[12px]">
                <button
                  type="button"
                  onClick={() => setAccordionOpen((v) => !v)}
                  className="w-full h-[56px] px-[16px] flex items-center justify-between text-[14px] font-semibold leading-[20px] text-[var(--color-ink)] cursor-pointer"
                >
                  <span>Cara membayar</span>
                  <img
                    src="/assets/icon-chevron.svg"
                    alt=""
                    width={24}
                    height={24}
                    className={`transition-transform ${accordionOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {accordionOpen && (
                  <div className="px-[16px] pb-[16px] flex flex-col gap-[12px]">
                    {PAYMENT_STEPS.map((step, i) => (
                      <div key={i} className="flex items-start gap-[12px]">
                        <span className="bg-[var(--color-green-bg)] size-[24px] rounded-full flex items-center justify-center shrink-0 text-[12px] font-semibold text-[var(--color-deep)]">
                          {i + 1}
                        </span>
                        <span className="text-[14px] leading-[20px] text-[var(--color-ink)]">
                          {step}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-[12px] bg-[var(--color-page)] px-[16px] py-[12px] text-[13px] leading-[18px] text-[var(--color-muted)] text-center">
                Status pembayaran diperiksa secara otomatis. Halaman ini akan berpindah otomatis setelah pembayaran QRIS terkonfirmasi.
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col gap-[8px]">
                <button
                  type="button"
                  onClick={() => {
                    setCancelError('');
                    setCancelModalOpen(true);
                  }}
                  className="bg-white border-[1.5px] border-[var(--color-navy)] hover:bg-[var(--color-page)] transition-colors text-[var(--color-navy)] text-[14px] font-semibold leading-[20px] min-h-[48px] px-[16px] rounded-full w-full cursor-pointer"
                >
                  Batalkan Pemesanan
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="md:col-span-4">
          <SlotSummaryCard slot={selectedSlot} />
        </div>
      </div>

      {/* Cancel Confirmation Overlay */}
      {cancelModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-[16px]"
          onClick={() => !cancelling && setCancelModalOpen(false)}
        >
          <div
            className="bg-white border border-[var(--color-border)] rounded-[24px] p-[24px] drop-shadow-[0px_8px_12px_rgba(0,0,0,0.06)] w-full max-w-[688px] flex flex-col gap-[24px]"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="m-0 text-[24px] font-semibold leading-[32px] text-[var(--color-ink)]">
              Batalkan pemesanan?
            </h2>
            <p className="m-0 text-[16px] leading-[24px] text-[var(--color-muted)]">
              Sesi akan dilepas.
            </p>
            {cancelError && (
              <div className="rounded-[12px] bg-[var(--color-red-bg)] px-[16px] py-[12px] text-[13px] text-[var(--color-red)]">
                {cancelError}
              </div>
            )}
            <div className="flex flex-col md:flex-row gap-[12px] md:gap-[16px]">
              <button
                type="button"
                disabled={cancelling}
                onClick={() => setCancelModalOpen(false)}
                className="bg-white border-[1.5px] border-[var(--color-navy)] text-[var(--color-navy)] text-[14px] font-semibold leading-[20px] min-h-[48px] px-[16px] rounded-full w-full md:w-[256px] cursor-pointer disabled:opacity-60"
              >
                Tidak
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={() => void handleConfirmCancel()}
                className="bg-[var(--color-red)] hover:brightness-95 text-white text-[14px] font-semibold leading-[20px] min-h-[48px] px-[16px] rounded-full w-full md:flex-1 cursor-pointer disabled:opacity-60"
              >
                {cancelling ? 'Membatalkan...' : 'Ya, Batalkan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
