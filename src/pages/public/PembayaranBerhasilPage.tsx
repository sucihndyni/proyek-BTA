import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { BookingStepper } from '../../components/common/BookingStepper';
import type { PemesananSuccess } from '../../types/public';
import { formatFullDateId, formatRupiah } from '../../utils/dateFormat';

interface PembayaranBerhasilPageProps {
  booking: PemesananSuccess | null;
  onFinish: () => void;
}

export const PembayaranBerhasilPage: React.FC<PembayaranBerhasilPageProps> = ({
  booking,
  onFinish,
}) => {
  const navigate = useNavigate();
  const [downloadedToast, setDownloadedToast] = useState(false);

  if (!booking) {
    return <Navigate to="/jadwal" replace />;
  }

  const handleDownloadProof = () => {
    const receiptText = [
      'BUKTI PEMESANAN LAPANGAN - BELALANG TENNIS ACADEMY',
      '====================================================',
      `Kode Pemesanan   : ${booking.kode_pemesanan}`,
      `Nama Pemesan     : ${booking.nama_pemesan}`,
      `Nomor WhatsApp   : ${booking.no_whatsapp}`,
      `Lapangan         : ${booking.nama_lapangan}`,
      `Tanggal          : ${formatFullDateId(booking.tanggal_main)}`,
      `Sesi             : ${booking.nama_sesi}`,
      `Biaya            : ${formatRupiah(booking.nominal)}`,
      `Status Pembayaran: ${booking.status_pembayaran}`,
      '====================================================',
      'Jalan Pala 1, Sidomulyo Timur, Marpoyan Damai, Pekanbaru',
    ].join('\n');

    const blob = new Blob([receiptText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${booking.kode_pemesanan}.txt`;
    link.click();
    URL.revokeObjectURL(url);

    setDownloadedToast(true);
    setTimeout(() => setDownloadedToast(false), 3500);
  };

  const handleDone = () => {
    onFinish();
    navigate('/jadwal');
  };

  const detailRows = [
    { label: 'Nama pemesan', value: booking.nama_pemesan },
    { label: 'Nomor WhatsApp', value: booking.no_whatsapp },
    { label: 'Lapangan', value: booking.nama_lapangan },
    { label: 'Tanggal', value: formatFullDateId(booking.tanggal_main) },
    { label: 'Sesi', value: booking.nama_sesi },
    { label: 'Biaya', value: formatRupiah(booking.nominal) },
    { label: 'Status Pembayaran', value: booking.status_pembayaran, isGreen: true },
  ];

  return (
    <div className="w-full max-w-[1440px] mx-auto px-[16px] md:px-[80px] pt-[8px] md:pt-[40px] pb-[48px] md:pb-[80px] flex flex-col gap-[24px]">
      <h1 className="m-0 font-display font-semibold text-[36px] leading-[44px] md:text-[56px] md:leading-[64px] text-[var(--color-deep)]">
        Pembayaran Berhasil
      </h1>

      <BookingStepper currentStep={3} allDone />

      <div className="mx-auto w-full max-w-[824px] bg-white rounded-[24px] p-[24px] md:p-[32px] flex flex-col gap-[24px] mt-[8px]">
        {/* Header */}
        <div className="flex items-center justify-between gap-[16px]">
          <div className="flex items-center gap-[16px] md:gap-[24px]">
            <div className="bg-[var(--color-green-bg)] size-[56px] rounded-[24px] flex items-center justify-center shrink-0">
              <img src="/assets/icon-check.svg" alt="" width={24} height={24} />
            </div>
            <h2 className="m-0 text-[24px] font-semibold leading-[32px] text-[var(--color-deep)]">
              Pembayaran Berhasil
            </h2>
          </div>

          <span className="bg-[var(--color-green-bg)] text-[var(--color-green)] text-[12px] leading-[16px] px-[16px] py-[8px] rounded-[12px] shrink-0">
            Lunas
          </span>
        </div>

        {/* Kode Pemesanan Box */}
        <div className="bg-[var(--color-green-bg)] rounded-[24px] p-[16px] flex flex-col gap-[4px]">
          <span className="text-[12px] font-semibold leading-[16px] tracking-[1.44px] text-[var(--color-green)] uppercase">
            KODE PEMESANAN
          </span>
          <span className="text-[24px] font-semibold leading-[32px] text-[var(--color-deep)]">
            {booking.kode_pemesanan}
          </span>
        </div>

        {/* Detail Rows */}
        <div className="flex flex-col gap-[16px]">
          {detailRows.map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-[16px]">
              <span className="text-[16px] leading-[24px] text-[var(--color-muted)]">
                {row.label}
              </span>
              <span
                className={`text-[14px] font-semibold leading-[20px] text-right ${
                  row.isGreen ? 'text-[var(--color-green)]' : 'text-[var(--color-ink)]'
                }`}
              >
                {row.value}
              </span>
            </div>
          ))}
        </div>

        <div className="h-px w-full bg-[var(--color-border)]" />

        <p className="m-0 text-[16px] leading-[24px] text-[var(--color-muted)]">
          Jadwal Anda sudah tercatat sebagai Terisi.
        </p>

        <div className="flex flex-col gap-[8px]">
          <button
            type="button"
            onClick={handleDownloadProof}
            className="bg-white border border-[var(--color-button-primary)] hover:bg-[var(--color-page)] transition-colors text-[var(--color-button-primary)] text-[14px] font-semibold leading-[20px] min-h-[48px] px-[16px] rounded-full w-full flex items-center justify-center gap-[8px] cursor-pointer"
          >
            <img src="/assets/icon-download.svg" alt="" width={24} height={24} />
            <span>Unduh Bukti Pemesanan</span>
          </button>

          <button
            type="button"
            onClick={handleDone}
            className="bg-[var(--color-button-primary)] hover:bg-[var(--color-navy-hover)] transition-colors text-white text-[14px] font-semibold leading-[20px] min-h-[48px] px-[16px] rounded-full w-full cursor-pointer"
          >
            Oke
          </button>
        </div>
      </div>

      {downloadedToast && (
        <div className="fixed bottom-[24px] right-[24px] z-50 bg-white border border-[var(--color-border)] rounded-[12px] px-[16px] py-[12px] shadow-lg flex items-center gap-[12px]">
          <img src="/assets/icon-check.svg" alt="" width={20} height={20} />
          <span className="text-[14px] font-medium text-[var(--color-ink)]">
            Bukti pemesanan berhasil diunduh.
          </span>
        </div>
      )}
    </div>
  );
};
