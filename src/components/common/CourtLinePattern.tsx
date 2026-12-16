import React from 'react';

interface CourtLinePatternProps {
  variant?: 'hero' | 'card';
  className?: string;
}

export const CourtLinePattern: React.FC<CourtLinePatternProps> = ({
  variant = 'hero',
  className = '',
}) => {
  if (variant === 'card') {
    return (
      <div
        aria-hidden="true"
        className={`relative w-[140px] h-[72px] pointer-events-none opacity-80 ${className}`}
      >
        <div className="absolute inset-0 border border-[var(--color-cream)]" />
        <div className="absolute left-[25.2px] top-0 w-px h-[72px] bg-[var(--color-cream)]" />
        <div className="absolute left-[114.8px] top-0 w-px h-[72px] bg-[var(--color-cream)]" />
        <div className="absolute left-0 top-[36px] w-[140px] h-px bg-[var(--color-cream)]" />
        <div className="absolute left-[25.2px] top-[18px] w-[89.6px] h-px bg-[var(--color-cream)]" />
        <div className="absolute left-[25.2px] top-[54px] w-[89.6px] h-px bg-[var(--color-cream)]" />
        <div className="absolute left-[70px] top-[18px] w-px h-[36px] bg-[var(--color-cream)]" />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`relative w-[112px] h-[180px] pointer-events-none opacity-80 ${className}`}
    >
      <div className="absolute inset-0 border border-[var(--color-cream)]" />
      <div className="absolute left-[20.16px] top-0 w-px h-[180px] bg-[var(--color-cream)]" />
      <div className="absolute left-[91.84px] top-0 w-px h-[180px] bg-[var(--color-cream)]" />
      <div className="absolute left-0 top-[90px] w-[112px] h-px bg-[var(--color-cream)]" />
      <div className="absolute left-[20.16px] top-[45px] w-[71.68px] h-px bg-[var(--color-cream)]" />
      <div className="absolute left-[20.16px] top-[135px] w-[71.68px] h-px bg-[var(--color-cream)]" />
      <div className="absolute left-[56px] top-[45px] w-px h-[90px] bg-[var(--color-cream)]" />
    </div>
  );
};
