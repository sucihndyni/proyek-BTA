import React from 'react';
import type { SelectedBookingSlot } from '../../types/public';
import { formatFullDateId, formatRupiah } from '../../utils/dateFormat';

interface SlotSummaryBarProps {
  slot: SelectedBookingSlot;
  onCancelSelection: () => void;
  onProceed: () => void;
}

export const SlotSummaryBar: React.FC<SlotSummaryBarProps> = ({
  slot,
  onCancelSelection,
  onProceed,
}) => {
  return (
    <div className="bg-white border border-[var(--color-border)] rounded-[24px] p-[24px] flex flex-col gap-[24px] shadow-[0px_8px_20px_rgba(18,48,36,0.06)]">
      <div className="flex items-center justify-between">
        <h2 className="m-0 text-[24px] font-semibold leading-[32px] text-[var(--color-deep)]">
          Ringkasan Slot
        </h2>
        <button
          type="button"
          onClick={onCancelSelection}
          aria-label="Tutup panel ringkasan"
          className="size-[48px] flex items-center justify-center rounded-full hover:bg-[var(--color-page)] cursor-pointer"
        >
          <img src="/assets/icon-x.svg" alt="" width={24} height={24} />
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-6 gap-[16px] items-center">
        <div className="flex flex-col gap-[4px]">
          <span className="text-[12px] leading-[16px] text-[var(--color-muted)]">Lapangan</span>
          <span className="text-[14px] font-semibold leading-[20px] text-[var(--color-deep)]">
            {slot.nama_lapangan}
          </span>
        </div>

        <div className="flex flex-col gap-[4px]">
          <span className="text-[12px] leading-[16px] text-[var(--color-muted)]">Jam</span>
          <span className="text-[14px] font-semibold leading-[20px] text-[var(--color-deep)]">
            {slot.nama_sesi}
          </span>
        </div>

        <div className="flex flex-col gap-[4px]">
          <span className="text-[12px] leading-[16px] text-[var(--color-muted)]">Tanggal</span>
          <span className="text-[14px] font-semibold leading-[20px] text-[var(--color-deep)]">
            {formatFullDateId(slot.tanggal_main)}
          </span>
        </div>

        <div className="flex flex-col gap-[4px]">
          <span className="text-[12px] leading-[16px] text-[var(--color-muted)]">Durasi</span>
          <span className="text-[14px] font-semibold leading-[20px] text-[var(--color-deep)]">
            {slot.durasi_jam} jam
          </span>
        </div>

        <div className="flex flex-col gap-[4px]">
          <span className="text-[12px] leading-[16px] text-[var(--color-muted)]">Biaya Sewa</span>
          <span className="text-[14px] font-semibold leading-[20px] text-[var(--color-deep)]">
            {formatRupiah(slot.biaya_sewa)}
          </span>
        </div>

        <button
          type="button"
          onClick={onProceed}
          className="col-span-2 md:col-span-1 bg-[var(--color-button-primary)] hover:bg-[var(--color-navy-hover)] transition-colors text-white text-[14px] font-semibold leading-[20px] min-h-[48px] px-[16px] rounded-full cursor-pointer flex items-center justify-center"
        >
          Pesan Sekarang
        </button>
      </div>
    </div>
  );
};
