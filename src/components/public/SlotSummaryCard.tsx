import React from 'react';
import type { SelectedBookingSlot } from '../../types/public';
import { formatFullDateId, formatRupiah } from '../../utils/dateFormat';

interface SlotSummaryCardProps {
  slot: SelectedBookingSlot;
}

export const SlotSummaryCard: React.FC<SlotSummaryCardProps> = ({ slot }) => {
  const rows = [
    { label: 'Lapangan', value: slot.nama_lapangan },
    { label: 'Jam', value: slot.nama_sesi },
    { label: 'Tanggal', value: formatFullDateId(slot.tanggal_main) },
    { label: 'Durasi', value: `${slot.durasi_jam} jam` },
    { label: 'Biaya Sewa', value: formatRupiah(slot.biaya_sewa) },
  ];

  return (
    <aside className="bg-white border border-[var(--color-border)] rounded-[24px] p-[24px] flex flex-col gap-[24px] w-full">
      <h2 className="m-0 text-[24px] font-semibold leading-[32px] text-[var(--color-ink)]">
        Ringkasan Slot
      </h2>
      <div className="flex flex-col gap-[24px]">
        {rows.map((row) => (
          <div key={row.label} className="flex flex-col gap-[8px]">
            <span className="text-[14px] leading-[20px] text-[var(--color-muted)]">
              {row.label}
            </span>
            <span className="text-[16px] leading-[24px] text-[var(--color-ink)]">
              {row.value}
            </span>
          </div>
        ))}
      </div>
    </aside>
  );
};
