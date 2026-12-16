import React from 'react';
import { Link } from 'react-router-dom';

export const AdminPlaceholderPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[var(--color-page)] flex items-center justify-center p-[24px]">
      <div className="bg-white border border-[var(--color-border)] rounded-[24px] p-[32px] max-w-[480px] w-full flex flex-col gap-[16px] text-center">
        <h1 className="m-0 font-display font-semibold text-[32px] leading-[40px] text-[var(--color-deep)]">
          Area Administrator
        </h1>
        <p className="m-0 text-[16px] leading-[24px] text-[var(--color-muted)]">
          Halaman Login dan Dashboard Administrator siap diimplementasikan pada tahap berikutnya sesuai desain Figma.
        </p>
        <Link
          to="/"
          className="bg-[var(--color-button-primary)] text-white text-[14px] font-semibold leading-[20px] min-h-[48px] px-[24px] rounded-full inline-flex items-center justify-center no-underline"
        >
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
};
