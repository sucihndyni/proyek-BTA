import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BtaLogo } from './BtaLogo';

const NAV_ITEMS = [
  { to: '/', label: 'Beranda' },
  { to: '/profil', label: 'Profil Lapangan' },
  { to: '/fasilitas', label: 'Fasilitas Lapangan' },
  { to: '/jadwal', label: 'Jadwal Lapangan' },
];

export const PublicNavbar: React.FC = () => {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    if (path === '/jadwal') {
      return (
        location.pathname.startsWith('/jadwal') ||
        location.pathname.startsWith('/data-pemesan') ||
        location.pathname.startsWith('/pembayaran')
      );
    }
    return location.pathname.startsWith(path);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[var(--color-page)]">
      {/* Desktop Navbar (>= md) */}
      <div className="hidden md:flex items-center justify-between max-w-[1440px] mx-auto h-[96px] px-[80px]">
        <BtaLogo variant="light" />
        <nav className="flex items-center gap-[8px]" aria-label="Navigasi publik">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className="relative inline-flex items-center h-[48px] px-[12px] text-[14px] font-semibold leading-[20px] text-[var(--color-ink)] hover:text-[var(--color-green)] transition-colors no-underline whitespace-nowrap"
              >
                {item.label}
                {active && (
                  <span className="absolute left-[12px] right-[12px] bottom-[1px] h-[3px] rounded-[1.5px] bg-[var(--color-green)]" />
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Mobile Navbar (< md) */}
      <div className="md:hidden px-0">
        <div className="bg-[var(--color-page)] border-b border-[var(--color-border)] rounded-b-[12px] px-[16px] py-[16px] flex items-center justify-between">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="font-display font-semibold text-[40px] leading-[48px] text-[var(--color-navy)] no-underline"
          >
            BTA
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Buka menu navigasi"
            className="bg-white size-[48px] rounded-full flex items-center justify-center cursor-pointer border border-[var(--color-border)]/40"
          >
            <img src="/assets/icon-menu.svg" alt="" width={24} height={24} />
          </button>
        </div>

        {/* Open mobile menu overlay */}
        {mobileMenuOpen && (
          <div className="fixed inset-x-0 top-0 z-50 bg-[var(--color-page)] border border-[var(--color-border)] rounded-[12px] p-[16px] flex flex-col gap-[16px] shadow-lg">
            <div className="flex items-center justify-between">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="font-display font-semibold text-[40px] leading-[48px] text-[var(--color-navy)] no-underline"
              >
                BTA
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu navigasi"
                className="bg-white size-[48px] rounded-full flex items-center justify-center cursor-pointer border border-[var(--color-border)]/40"
              >
                <img src="/assets/icon-x.svg" alt="" width={24} height={24} />
              </button>
            </div>
            <nav className="flex flex-col gap-[16px]" aria-label="Navigasi mobile">
              {NAV_ITEMS.map((item) => {
                const active = isActive(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center min-h-[48px] p-[8px] text-[16px] font-normal leading-[24px] text-[var(--color-navy)] no-underline ${
                      active ? 'border-b-2 border-[var(--color-lime)]' : ''
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};
