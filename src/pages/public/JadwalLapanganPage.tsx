import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookingStepper } from '../../components/common/BookingStepper';
import { CalendarPickerModal } from '../../components/public/CalendarPickerModal';
import { SlotSummaryBar } from '../../components/public/SlotSummaryBar';
import {
  ambilTautan,
  hubungiAdministrator,
  lihatJadwalLapangan as ambilJadwalPublik,
  pilihSesi,
  tampilkanJadwal,
} from '../../services/publicApi';
import type {
  HariKey,
  JadwalSlotItem,
  KontakWhatsapp,
  PublicScheduleResponse,
  SelectedBookingSlot,
} from '../../types/public';
import {
  addDaysIso,
  formatWeekRangeLabel,
  getCurrentMondayIso,
  getMondayOfWeek,
  HARI_LIST,
} from '../../utils/dateFormat';

interface JadwalLapanganPageProps {
  kontak: KontakWhatsapp;
  selectedSlot: SelectedBookingSlot | null;
  onSelectSlot: (slot: SelectedBookingSlot | null) => void;
}

export function lihatJadwalLapangan(
  schedule: PublicScheduleResponse,
): PublicScheduleResponse {
  return tampilkanJadwal(schedule);
}

export function perbaruiJadwal(
  schedule: PublicScheduleResponse,
): PublicScheduleResponse {
  return tampilkanJadwal(schedule);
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

export function tampilkanPemberitahuanSesiTerisi(
  message = 'Sesi sudah tidak tersedia',
): string {
  return message;
}

export const JadwalLapanganPage: React.FC<JadwalLapanganPageProps> = ({
  kontak,
  selectedSlot,
  onSelectSlot,
}) => {
  const navigate = useNavigate();
  const [weekStart, setWeekStart] = useState<string>(() => getCurrentMondayIso());
  const [schedule, setSchedule] = useState<PublicScheduleResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [calendarOpen, setCalendarOpen] = useState<boolean>(false);
  const [unavailableModal, setUnavailableModal] = useState<{
    title: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    ambilJadwalPublik(weekStart).then((data) => {
      if (active) {
        setSchedule(data);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [weekStart]);

  const handleCellClick = (
    slot: JadwalSlotItem,
    namaLapangan: string,
    namaSesi: string,
    durasiJam: number,
  ) => {
    if (slot.display_status === 'tersedia') {
      const isSame =
        selectedSlot?.id_jadwal === slot.id_jadwal &&
        selectedSlot?.tanggal_main === slot.tanggal_main;
      if (isSame) {
        onSelectSlot(null);
      } else {
        onSelectSlot(
          pilihSesi(
            slot,
            namaLapangan,
            namaSesi,
            durasiJam,
            schedule?.tarif_per_jam ?? 60000,
          ),
        );
      }
      return;
    }

    if (slot.display_status === 'terisi_member') {
      setUnavailableModal({
        title: 'Sesi sudah tidak tersedia',
        message: 'Jadwal ini digunakan member tetap. Pilih sel bertanda SLOT.',
      });
    } else if (slot.display_status === 'menunggu_pembayaran') {
      setUnavailableModal({
        title: 'Sesi sudah tidak tersedia',
        message:
          'Sesi ini sedang ditahan selama 10 menit karena menunggu pembayaran pengunjung lain. Pilih sel bertanda SLOT.',
      });
    } else {
      setUnavailableModal({
        title: 'Sesi sudah tidak tersedia',
        message: 'Sesi ini sudah terisi oleh pemesanan kunjungan. Pilih sel bertanda SLOT.',
      });
    }
  };

  const handleSelectCalendarDate = (isoDate: string) => {
    setWeekStart(getMondayOfWeek(isoDate));
    onSelectSlot(null);
  };

  return (
    <div className="w-full max-w-[1440px] mx-auto px-[16px] md:px-[80px] pt-[8px] md:pt-[40px] pb-[48px] md:pb-[64px] flex flex-col gap-[24px]">
      <h1 className="m-0 font-display font-semibold text-[36px] leading-[44px] md:text-[56px] md:leading-[64px] text-[var(--color-deep)]">
        Jadwal Lapangan
      </h1>

      <BookingStepper currentStep={1} />

      {/* Week Navigation Bar */}
      <div className="flex items-center gap-[12px] md:gap-[16px]">
        <button
          type="button"
          onClick={() => {
            setWeekStart((w) => addDaysIso(w, -7));
            onSelectSlot(null);
          }}
          aria-label="Minggu sebelumnya"
          className="bg-white border border-[var(--color-border)] size-[48px] rounded-[24px] flex items-center justify-center cursor-pointer hover:bg-[var(--color-green-bg)]/40 transition-colors shrink-0"
        >
          <img
            src="/assets/icon-chevron.svg"
            alt=""
            width={24}
            height={24}
            className="rotate-90"
          />
        </button>

        <button
          type="button"
          onClick={() => setCalendarOpen(true)}
          className="bg-white border border-[var(--color-border)] h-[48px] px-[16px] rounded-[24px] w-full md:w-[328px] text-left text-[14px] font-semibold leading-[20px] text-[var(--color-deep)] cursor-pointer hover:border-[var(--color-navy)] transition-colors truncate"
        >
          {formatWeekRangeLabel(weekStart)}
        </button>

        <button
          type="button"
          onClick={() => {
            setWeekStart((w) => addDaysIso(w, 7));
            onSelectSlot(null);
          }}
          aria-label="Minggu berikutnya"
          className="bg-white border border-[var(--color-border)] size-[48px] rounded-[24px] flex items-center justify-center cursor-pointer hover:bg-[var(--color-green-bg)]/40 transition-colors shrink-0"
        >
          <img
            src="/assets/icon-chevron.svg"
            alt=""
            width={24}
            height={24}
            className="-rotate-90"
          />
        </button>
      </div>

      {/* Legend */}
      <p className="m-0 text-[12px] leading-[16px] text-[var(--color-muted)]">
        SLOT · Tersedia untuk dipesan &nbsp;&nbsp;|&nbsp;&nbsp; Nama klub/member · Terisi
        &nbsp;&nbsp;|&nbsp;&nbsp; Gulir untuk melihat seluruh lapangan
      </p>

      {/* Courts Matrix */}
      {loading || !schedule ? (
        <div className="bg-white rounded-[24px] p-[32px] text-[14px] text-[var(--color-muted)]">
          Memuat jadwal lapangan...
        </div>
      ) : (
        <div className="flex flex-col gap-[24px]">
          {schedule.lapangan.map((lap) => {
            const courtSlots = schedule.slots.filter(
              (s) => s.id_lapangan === lap.id_lapangan,
            );

            return (
              <section
                key={lap.id_lapangan}
                className="bg-white rounded-[24px] p-[8px] md:p-[16px] flex flex-col gap-[8px]"
              >
                <h2 className="m-0 px-[4px] pt-[4px] text-[14px] font-semibold leading-[20px] text-[var(--color-ink)]">
                  {lap.nama_lapangan}
                </h2>

                <div className="overflow-x-auto">
                  <div className="min-w-[820px] flex flex-col gap-[4px]">
                    {/* Column Headers */}
                    <div className="flex items-center h-[32px] text-[12px] leading-[16px] text-[var(--color-ink)]">
                      <div className="w-[112px] shrink-0 px-[4px]">Waktu</div>
                      {HARI_LIST.map((h) => (
                        <div key={h.key} className="flex-1 text-center font-normal">
                          {h.label}
                        </div>
                      ))}
                    </div>

                    {/* Session Rows */}
                    {schedule.sesi.map((sesi) => (
                      <div key={sesi.id_sesi} className="flex items-center gap-[4px] h-[80px]">
                        <div className="w-[112px] shrink-0 px-[4px] text-[12px] leading-[16px] text-[var(--color-ink)]">
                          <p className="m-0">{sesi.nama_sesi}</p>
                          <p className="m-0 text-[var(--color-muted)]">
                            {Number(sesi.durasi_jam)} jam
                          </p>
                        </div>

                        {HARI_LIST.map((h) => {
                          const slot = courtSlots.find(
                            (item) =>
                              item.id_sesi === sesi.id_sesi &&
                              item.hari === (h.key as HariKey),
                          );
                          if (!slot) {
                            return <div key={h.key} className="flex-1 h-[80px]" />;
                          }

                          const isSelected =
                            selectedSlot?.id_jadwal === slot.id_jadwal &&
                            selectedSlot?.tanggal_main === slot.tanggal_main;

                          let cellClasses =
                            'bg-[var(--color-available-bg)] text-[var(--color-available)] hover:brightness-95';
                          let topLabel = slot.label_nama;
                          let bottomLabel = slot.label_keterangan;

                          if (isSelected) {
                            cellClasses =
                              'bg-[var(--color-deep)] text-[var(--color-cream)] ring-2 ring-[var(--color-lime)]';
                            topLabel = 'DIPILIH';
                            bottomLabel = 'Slot dipilih';
                          } else if (slot.display_status === 'terisi_member') {
                            cellClasses =
                              'bg-[var(--color-occupied-bg)] text-[var(--color-occupied)]';
                          } else if (slot.display_status === 'terisi_visit') {
                            cellClasses =
                              'bg-[var(--color-occupied-bg)] text-[var(--color-occupied)]';
                          } else if (slot.display_status === 'menunggu_pembayaran') {
                            cellClasses =
                              'bg-[var(--color-amber-bg)] text-[var(--color-amber)]';
                          }

                          return (
                            <button
                              key={h.key}
                              type="button"
                              onClick={() =>
                                handleCellClick(
                                  slot,
                                  lap.nama_lapangan,
                                  sesi.nama_sesi,
                                  Number(sesi.durasi_jam),
                                )
                              }
                              className={`flex-1 h-[80px] rounded-[12px] p-[8px] flex flex-col items-center justify-center gap-[8px] text-[12px] leading-[16px] text-center cursor-pointer transition-all ${cellClasses}`}
                            >
                              <span className="w-full truncate font-medium">{topLabel}</span>
                              <span className="w-full truncate">{bottomLabel}</span>
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Selected Slot Summary */}
      {selectedSlot && (
        <div className="sticky bottom-[16px] z-30">
          <SlotSummaryBar
            slot={selectedSlot}
            onCancelSelection={() => onSelectSlot(null)}
            onProceed={() => navigate('/data-pemesan')}
          />
        </div>
      )}

      {/* WhatsApp Help Banner */}
      <section className="bg-[var(--color-green-bg)] rounded-[24px] p-[24px] flex flex-col md:flex-row items-start md:items-center justify-between gap-[16px] md:h-[96px]">
        <p className="m-0 text-[16px] leading-[24px] text-[var(--color-deep)]">
          Untuk informasi lebih lanjut, hubungi admin
        </p>
        <a
          href={ambilTautan(kontak)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(event) => {
            event.preventDefault();
            hubungiAdministrator(kontak);
          }}
          className="bg-white border-[1.5px] border-[var(--color-navy)] text-[var(--color-navy)] text-[14px] font-semibold leading-[20px] min-h-[48px] px-[16px] rounded-full inline-flex items-center justify-center w-full md:w-[216px] no-underline hover:bg-[var(--color-navy)] hover:text-white transition-colors shrink-0"
        >
          WhatsApp
        </a>
      </section>

      {/* Calendar Picker Overlay */}
      {calendarOpen && (
        <CalendarPickerModal
          selectedDate={weekStart}
          onSelectDate={handleSelectCalendarDate}
          onClose={() => setCalendarOpen(false)}
        />
      )}

      {/* Sesi Tidak Tersedia Modal */}
      {unavailableModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-[16px]"
          onClick={() => setUnavailableModal(null)}
        >
          <div
            className="bg-white border border-[var(--color-border)] rounded-[24px] p-[24px] drop-shadow-[0px_8px_12px_rgba(0,0,0,0.06)] w-full max-w-[688px] flex flex-col gap-[24px]"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="m-0 text-[24px] font-semibold leading-[32px] text-[var(--color-ink)]">
              {unavailableModal.title}
            </h2>
            <p className="m-0 text-[16px] leading-[24px] text-[var(--color-muted)]">
              {unavailableModal.message}
            </p>
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setUnavailableModal(null)}
                className="bg-[var(--color-button-primary)] hover:bg-[var(--color-navy-hover)] transition-colors text-white text-[14px] font-semibold leading-[20px] min-h-[48px] px-[24px] rounded-full w-full md:w-[336px] cursor-pointer"
              >
                Pilih Sesi Lain
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
