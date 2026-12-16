import React from 'react';

interface AdminSectionPageProps {
  title: string;
  description: string;
}

export const AdminSectionPage: React.FC<AdminSectionPageProps> = ({
  title,
  description,
}) => (
  <section>
    <h1 className="m-0 font-display text-[36px] leading-[44px] font-semibold text-[var(--color-ink)] md:text-[44px] md:leading-[52px]">
      {title}
    </h1>
    <p className="mt-[12px] mb-0 text-[16px] leading-[26px] text-[var(--color-muted)] md:text-[18px]">
      {description}
    </p>
    <div className="mt-[32px] min-h-[220px] rounded-[20px] border border-[var(--color-border)] bg-white p-[24px] md:p-[32px]">
      <p className="m-0 text-[15px] leading-[24px] text-[var(--color-muted)]">
        Kerangka halaman ini disiapkan. Fitur pengelolaan untuk menu ini belum
        termasuk tahap implementasi ini.
      </p>
    </div>
  </section>
);
