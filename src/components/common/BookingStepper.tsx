import React from 'react';

export type BookingStep = 1 | 2 | 3;

interface BookingStepperProps {
  currentStep: BookingStep;
  allDone?: boolean;
}

const STEPS: { nomor: BookingStep; label: string }[] = [
  { nomor: 1, label: 'Pilih Sesi' },
  { nomor: 2, label: 'Data Pemesan' },
  { nomor: 3, label: 'Pembayaran' },
];

export const BookingStepper: React.FC<BookingStepperProps> = ({
  currentStep,
  allDone = false,
}) => {
  const getState = (stepNum: BookingStep): 'Done' | 'Active' | 'Upcoming' => {
    if (allDone || stepNum < currentStep) return 'Done';
    if (stepNum === currentStep) return 'Active';
    return 'Upcoming';
  };

  return (
    <div className="w-full">
      {/* Desktop Stepper */}
      <div className="hidden md:flex items-center w-full">
        {STEPS.map((step, idx) => {
          const state = getState(step.nomor);
          const connectorDone =
            idx < STEPS.length - 1 && (allDone || step.nomor < currentStep);

          return (
            <React.Fragment key={step.nomor}>
              <div className="flex items-center gap-[16px] h-[48px] shrink-0">
                <div
                  className={`size-[40px] rounded-[20px] flex items-center justify-center shrink-0 ${
                    state === 'Done'
                      ? 'bg-[var(--color-green-bg)]'
                      : state === 'Active'
                        ? 'bg-[var(--color-deep)]'
                        : 'bg-white border border-[var(--color-border)]'
                  }`}
                >
                  {state === 'Done' ? (
                    <img src="/assets/icon-check.svg" alt="" width={24} height={24} />
                  ) : (
                    <span
                      className={`text-[14px] font-semibold leading-[20px] ${
                        state === 'Active'
                          ? 'text-[var(--color-cream)]'
                          : 'text-[var(--color-muted)]'
                      }`}
                    >
                      {step.nomor}
                    </span>
                  )}
                </div>
                <span
                  className={`text-[14px] font-semibold leading-[20px] whitespace-nowrap ${
                    state === 'Upcoming'
                      ? 'text-[var(--color-muted)]'
                      : 'text-[var(--color-deep)]'
                  }`}
                >
                  {step.label}
                </span>
              </div>

              {idx < STEPS.length - 1 && (
                <div
                  className={`flex-1 h-px mx-[24px] ${
                    connectorDone ? 'bg-[var(--color-green)]' : 'bg-[var(--color-border)]'
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Mobile Stepper */}
      <div className="grid grid-cols-3 gap-[8px] md:hidden w-full">
        {STEPS.map((step) => {
          const state = getState(step.nomor);
          return (
            <div key={step.nomor} className="flex items-center gap-[8px] min-h-[40px]">
              <div
                className={`size-[24px] rounded-full flex items-center justify-center shrink-0 text-[12px] leading-[16px] ${
                  state === 'Done'
                    ? 'bg-[var(--color-green-bg)] text-[var(--color-green)]'
                    : state === 'Active'
                      ? 'bg-[var(--color-deep)] text-white'
                      : 'bg-white border border-[var(--color-border)] text-[var(--color-muted)]'
                }`}
              >
                {state === 'Done' ? '✓' : step.nomor}
              </div>
              <span
                className={`text-[12px] leading-[16px] ${
                  state === 'Active'
                    ? 'text-[var(--color-deep)] font-medium'
                    : 'text-[var(--color-muted)]'
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
