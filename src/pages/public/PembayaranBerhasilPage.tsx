import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { BookingStepper } from '../../components/common/BookingStepper';
import type { PemesananSuccess } from '../../types/public';
import { formatFullDateId, formatRupiah } from '../../utils/dateFormat';

interface PembayaranBerhasilPageProps {
  booking: PemesananSuccess | null;
  onFinish: () => void;
}

interface ReceiptRow {
  label: string;
  value: string;
}

interface ReceiptSvg {
  markup: string;
  width: number;
  height: number;
}

function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&apos;',
    };
    return entities[character];
  });
}

function wrapReceiptValue(value: string, maxLength: number): string[] {
  const words = value.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';

  for (const word of words) {
    if (word.length > maxLength) {
      if (line) {
        lines.push(line);
        line = '';
      }
      for (let index = 0; index < word.length; index += maxLength) {
        lines.push(word.slice(index, index + maxLength));
      }
      continue;
    }

    const nextLine = line ? `${line} ${word}` : word;
    if (nextLine.length > maxLength && line) {
      lines.push(line);
      line = word;
    } else {
      line = nextLine;
    }
  }

  if (line) lines.push(line);
  return lines.length ? lines : ['-'];
}

function createReceiptSvg(booking: PemesananSuccess, rows: ReceiptRow[]): ReceiptSvg {
  const width = 1200;
  const rowMarkup: string[] = [];
  let y = 492;

  for (const row of rows) {
    const lines = wrapReceiptValue(row.value, 42);
    const rowHeight = Math.max(74, lines.length * 38 + 32);
    rowMarkup.push(
      `<text x="88" y="${y + 34}" fill="#66736c" font-size="25">${escapeXml(row.label)}</text>`,
      ...lines.map(
        (line, index) =>
          `<text x="480" y="${y + 34 + index * 38}" fill="#19352a" font-size="26" font-weight="600">${escapeXml(line)}</text>`,
      ),
      `<line x1="88" y1="${y + rowHeight}" x2="1112" y2="${y + rowHeight}" stroke="#e5ebe7" stroke-width="2"/>`,
    );
    y += rowHeight;
  }

  const footerTop = y + 24;
  const height = footerTop + 112;
  const codeLines = wrapReceiptValue(booking.kode_pemesanan, 36);
  const codeMarkup = codeLines
    .map(
      (line, index) =>
        `<text x="88" y="${302 + index * 38}" fill="#19352a" font-size="31" font-weight="700">${escapeXml(line)}</text>`,
    )
    .join('');

  return {
    width,
    height,
    markup: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="Arial, sans-serif">
      <rect width="${width}" height="${height}" fill="#f5f7f5"/>
      <rect x="24" y="24" width="${width - 48}" height="${height - 48}" rx="28" fill="#ffffff"/>
      <path d="M52 24h${width - 104}a28 28 0 0 1 28 28v8H24v-8a28 28 0 0 1 28-28z" fill="#1d6948"/>
      <text x="88" y="142" fill="#1d6948" font-size="56" font-weight="700" font-family="Arial, sans-serif">BTA</text>
      <text x="218" y="112" fill="#19352a" font-size="32" font-weight="700" font-family="Arial, sans-serif">Belalang Tennis Academy</text>
      <text x="218" y="154" fill="#66736c" font-size="23" font-family="Arial, sans-serif">BUKTI PEMBAYARAN</text>
      <rect x="905" y="82" width="207" height="58" rx="18" fill="#e8f4ec"/>
      <text x="1008" y="119" fill="#1d6948" font-size="23" font-weight="700" text-anchor="middle" font-family="Arial, sans-serif">${escapeXml(booking.status_pembayaran)}</text>
      <rect x="64" y="190" width="${width - 128}" height="164" rx="22" fill="#e8f4ec"/>
      <text x="88" y="244" fill="#1d6948" font-size="21" font-weight="700" letter-spacing="2" font-family="Arial, sans-serif">KODE PEMESANAN / TRANSAKSI</text>
      ${codeMarkup}
      <text x="88" y="432" fill="#19352a" font-size="24" font-weight="700" font-family="Arial, sans-serif">RINCIAN PEMBAYARAN</text>
      ${rowMarkup.join('')}
      <line x1="88" y1="${footerTop}" x2="1112" y2="${footerTop}" stroke="#d7e0da" stroke-width="2"/>
      <text x="88" y="${footerTop + 42}" fill="#66736c" font-size="20" font-family="Arial, sans-serif">Jadwal Anda sudah tercatat sebagai Terisi.</text>
      <text x="88" y="${footerTop + 76}" fill="#66736c" font-size="18" font-family="Arial, sans-serif">Jalan Pala 1, Sidomulyo Timur, Marpoyan Damai, Pekanbaru</text>
    </svg>`,
  };
}

async function renderReceiptCanvas(receipt: ReceiptSvg): Promise<HTMLCanvasElement> {
  const imageUrl = URL.createObjectURL(
    new Blob([receipt.markup], { type: 'image/svg+xml;charset=utf-8' }),
  );
  const image = new Image();

  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('Gambar bukti pembayaran gagal dibuat.'));
      image.src = imageUrl;
    });
  } finally {
    URL.revokeObjectURL(imageUrl);
  }

  const canvas = document.createElement('canvas');
  canvas.width = receipt.width;
  canvas.height = receipt.height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Browser tidak dapat menyiapkan gambar bukti pembayaran.');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0);
  return canvas;
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Browser gagal menyiapkan berkas unduhan.'));
        } else if (blob.type !== 'image/png') {
          reject(new Error('Browser tidak mendukung pembuatan berkas PNG.'));
        } else {
          resolve(blob);
        }
      },
      'image/png',
    );
  });
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function unduhBuktiPemesanan(
  booking: PemesananSuccess,
): Promise<void> {
  const detailRows: ReceiptRow[] = [
    { label: 'Nama Pemesan', value: booking.nama_pemesan },
    { label: 'Nomor WhatsApp', value: booking.no_whatsapp },
    { label: 'Lapangan', value: booking.nama_lapangan },
    { label: 'Tanggal Main', value: formatFullDateId(booking.tanggal_main) },
    { label: 'Sesi', value: booking.nama_sesi },
    { label: 'Nominal', value: formatRupiah(booking.nominal) },
  ];
  const receipt = createReceiptSvg(booking, detailRows);
  const canvas = await renderReceiptCanvas(receipt);
  const filePart =
    booking.nama_pemesan
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'pemesan';
  const filename = `bukti-pemesanan-bta-${filePart}-${booking.kode_pemesanan}.png`;
  const blob = await canvasToPngBlob(canvas);
  downloadBlob(blob, filename);
}

export function siapkanBuktiPemesanan(
  booking: PemesananSuccess,
): PemesananSuccess {
  return booking;
}

export function kirimBerkasBukti(
  booking: PemesananSuccess,
): PemesananSuccess {
  return booking;
}

export function tampilkanNotifikasiUnduhBerhasil(
  message = 'Bukti pemesanan berhasil diunduh.',
): string {
  return message;
}

export function pilihOke(): void {
  return;
}

export const PembayaranBerhasilPage: React.FC<PembayaranBerhasilPageProps> = ({
  booking,
  onFinish,
}) => {
  const navigate = useNavigate();
  const [downloadToast, setDownloadToast] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [downloading, setDownloading] = useState(false);

  if (!booking) {
    return <Navigate to="/jadwal" replace />;
  }

  const handleDownloadProof = async () => {
    setDownloading(true);
    setDownloadToast(null);

    try {
      await unduhBuktiPemesanan(booking);

      setDownloadToast({
        type: 'success',
        message: 'Bukti pemesanan berhasil diunduh.',
      });
    } catch (error) {
      setDownloadToast({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Gagal membuat bukti pembayaran. Silakan coba lagi.',
      });
    } finally {
      setDownloading(false);
      window.setTimeout(() => setDownloadToast(null), 3500);
    }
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
            onClick={() => void handleDownloadProof()}
            disabled={downloading}
            className="bg-white border border-[var(--color-button-primary)] hover:bg-[var(--color-page)] transition-colors text-[var(--color-button-primary)] text-[14px] font-semibold leading-[20px] min-h-[48px] px-[16px] rounded-full w-full flex items-center justify-center gap-[8px] cursor-pointer disabled:opacity-60 disabled:cursor-wait"
          >
            <img src="/assets/icon-download.svg" alt="" width={24} height={24} />
            <span>{downloading ? 'Menyiapkan...' : 'Unduh Bukti Pemesanan'}</span>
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

      {downloadToast && (
        <div
          role="status"
          className={`fixed bottom-[24px] right-[24px] z-50 bg-white border border-[var(--color-border)] rounded-[12px] px-[16px] py-[12px] shadow-lg flex items-center gap-[12px] ${
            downloadToast.type === 'error' ? 'text-[var(--color-red)]' : 'text-[var(--color-ink)]'
          }`}
        >
          {downloadToast.type === 'success' && (
            <img src="/assets/icon-check.svg" alt="" width={20} height={20} />
          )}
          <span className="text-[14px] font-medium">{downloadToast.message}</span>
        </div>
      )}
    </div>
  );
};
