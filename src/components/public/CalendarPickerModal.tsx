import React, { useState } from 'react';
import { formatMonthYearId, parseIsoDate, toIsoDate } from '../../utils/dateFormat';

interface CalendarPickerModalProps {
  selectedDate: string;
  onSelectDate: (isoDate: string) => void;
  onClose: () => void;
}

const WEEKDAY_LABELS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const MONTH_LABELS = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'];
type PickerMode = 'date' | 'month' | 'year';

export const CalendarPickerModal: React.FC<CalendarPickerModalProps> = ({
  selectedDate,
  onSelectDate,
  onClose,
}) => {
  const initial = parseIsoDate(selectedDate);
  const [viewYear, setViewYear] = useState(initial.getUTCFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getUTCMonth());
  const [pickerMode, setPickerMode] = useState<PickerMode>('date');
  const [yearPageStart, setYearPageStart] = useState(
    Math.floor(initial.getUTCFullYear() / 6) * 6,
  );

  const firstOfMonth = new Date(Date.UTC(viewYear, viewMonth, 1));
  const startDay = firstOfMonth.getUTCDay(); // 0=Sun..6=Sat
  const offsetToMonday = startDay === 0 ? 6 : startDay - 1;

  const gridStart = new Date(Date.UTC(viewYear, viewMonth, 1 - offsetToMonday));
  const cells: { iso: string; day: number; inMonth: boolean }[] = [];
  for (let i = 0; i < 42; i++) {
    const dt = new Date(gridStart.getTime());
    dt.setUTCDate(gridStart.getUTCDate() + i);
    cells.push({
      iso: toIsoDate(dt),
      day: dt.getUTCDate(),
      inMonth: dt.getUTCMonth() === viewMonth,
    });
  }

  const handlePrevMonth = () => {
    if (pickerMode === 'year') {
      setYearPageStart((year) => year - 6);
    } else if (pickerMode === 'month') {
      setViewYear((year) => year - 1);
      setYearPageStart((start) => start - 6);
    } else if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((year) => year - 1);
    } else {
      setViewMonth((month) => month - 1);
    }
  };

  const handleNextMonth = () => {
    if (pickerMode === 'year') {
      setYearPageStart((year) => year + 6);
    } else if (pickerMode === 'month') {
      setViewYear((year) => year + 1);
      setYearPageStart((start) => start + 6);
    } else if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((year) => year + 1);
    } else {
      setViewMonth((month) => month + 1);
    }
  };

  const getHeaderTitle = () => {
    if (pickerMode === 'year') return `${yearPageStart} - ${yearPageStart + 5}`;
    if (pickerMode === 'month') return String(viewYear);
    return formatMonthYearId(viewYear, viewMonth);
  };

  const yearOptions = Array.from({ length: 6 }, (_, index) => yearPageStart + index);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-[16px]"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[var(--color-border)] rounded-[24px] p-[16px] shadow-[0px_8px_24px_0px_rgba(0,0,0,0.12)] w-[358px] md:w-[392px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-[16px]">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Sebelumnya"
            className="bg-white border border-[var(--color-border)] rounded-full size-[40px] flex items-center justify-center cursor-pointer hover:bg-[var(--color-page)]"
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
            onClick={() => {
              if (pickerMode === 'date') {
                setPickerMode('month');
              } else if (pickerMode === 'month') {
                setYearPageStart(Math.floor(viewYear / 6) * 6);
                setPickerMode('year');
              }
            }}
            className="min-h-[40px] rounded-[12px] px-[12px] text-[14px] font-semibold leading-[20px] text-[var(--color-deep)] cursor-pointer hover:bg-[var(--color-page)]"
          >
            {getHeaderTitle()}
          </button>

          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Bulan berikutnya"
            className="bg-white border border-[var(--color-border)] rounded-full size-[40px] flex items-center justify-center cursor-pointer hover:bg-[var(--color-page)]"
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

        {pickerMode === 'date' && (
          <>
            <div className="grid grid-cols-7 gap-[4px] mb-[8px]">
              {WEEKDAY_LABELS.map((lbl) => (
                <div
                  key={lbl}
                  className="text-center text-[12px] leading-[16px] text-[var(--color-muted)] py-[4px]"
                >
                  {lbl}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-[4px]">
              {cells.map((cell) => {
                const isSelected = cell.iso === selectedDate;
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => {
                      onSelectDate(cell.iso);
                      onClose();
                    }}
                    className={`h-[36px] rounded-[24px] text-[14px] font-semibold leading-[20px] flex items-center justify-center cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[var(--color-available)] text-white'
                        : cell.inMonth
                          ? 'text-[var(--color-ink)] hover:bg-[var(--color-available-bg)]'
                          : 'text-[var(--color-muted)] hover:bg-[var(--color-page)]'
                    }`}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {pickerMode === 'month' && (
          <div className="grid grid-cols-3 gap-[6px]">
            {MONTH_LABELS.map((monthLabel, monthIndex) => (
              <button
                key={monthLabel}
                type="button"
                onClick={() => {
                  setViewMonth(monthIndex);
                  setPickerMode('date');
                }}
                className={`h-[52px] rounded-[12px] text-[13px] font-semibold cursor-pointer transition-colors ${
                  monthIndex === viewMonth
                    ? 'bg-[var(--color-available)] text-white'
                    : 'text-[var(--color-ink)] hover:bg-[var(--color-available-bg)]'
                }`}
              >
                {monthLabel}
              </button>
            ))}
          </div>
        )}

        {pickerMode === 'year' && (
          <div className="grid grid-cols-3 gap-[6px]">
            {yearOptions.map((year) => (
              <button
                key={year}
                type="button"
                onClick={() => {
                  setViewYear(year);
                  setPickerMode('month');
                }}
                className={`h-[52px] rounded-[12px] text-[13px] font-semibold cursor-pointer transition-colors ${
                  year === viewYear
                    ? 'bg-[var(--color-available)] text-white'
                    : 'text-[var(--color-ink)] hover:bg-[var(--color-available-bg)]'
                }`}
              >
                {year}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
