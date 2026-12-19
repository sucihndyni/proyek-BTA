import React, { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import type { AdminIdentity } from '../../services/adminApi';

const navigationItems = [
  { to: '/admin/dashboard', label: 'Dashboard', breadcrumb: 'Dashboard', mobileTitle: 'Dashboard' },
  { to: '/admin/member', label: 'Data Member', breadcrumb: 'Data Member', mobileTitle: 'Data Member' },
  {
    to: '/admin/jadwal',
    label: 'Jadwal Penyewaan\nLapangan',
    breadcrumb: 'Jadwal Penyewaan Lapangan',
    mobileTitle: 'Jadwal Penyewaan',
  },
  {
    to: '/admin/pembayaran',
    label: 'Pembayaran Member',
    breadcrumb: 'Pembayaran Member',
    mobileTitle: 'Pembayaran Member',
  },
  { to: '/admin/notifikasi', label: 'Notifikasi', breadcrumb: 'Notifikasi', mobileTitle: 'Notifikasi' },
];

interface AdminLayoutProps {
  admin: AdminIdentity;
  notificationCount: number;
  children: React.ReactNode;
  onLogout: () => Promise<void>;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  admin,
  notificationCount,
  children,
  onLogout,
}) => {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  const activeNav =
    navigationItems.find((item) => location.pathname.startsWith(item.to)) ||
    navigationItems[0];
  const memberMode = new URLSearchParams(location.search).get('mode');
  const mobileTitle =
    location.pathname.startsWith('/admin/member') && memberMode === 'tambah'
      ? 'Tambah Member'
      : location.pathname.startsWith('/admin/member') && memberMode === 'ubah'
        ? 'Ubah Member'
        : activeNav.mobileTitle;

  const handleLogout = async () => {
    setLoggingOut(true);
    setLogoutError(null);
    try {
      await onLogout();
    } catch (error) {
      setLogoutError(
        error instanceof Error ? error.message : 'Gagal keluar dari akun.',
      );
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[var(--color-page)] text-[var(--color-ink)]">
      {/* Sidebar Desktop (240px) */}
      <aside className="hidden md:flex md:w-[240px] md:min-h-screen md:sticky md:top-0 md:h-screen shrink-0 bg-[var(--color-deep)] text-[var(--color-cream)] px-[16px] py-[26px] flex-col justify-between">
        <div className="flex flex-col gap-[82px] items-center w-full">
          <div className="w-[145px] flex flex-col gap-[14px] text-left">
            <div className="text-[28px] leading-[36px] font-semibold text-[var(--color-cream)]">
              BTA
            </div>
            <div className="text-[12px] leading-[16px] font-normal text-[var(--color-cream)]">
              Belalang Tennis Academy
            </div>
          </div>

          <nav aria-label="Navigasi administrator" className="flex flex-col gap-[16px] w-full">
            {navigationItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `no-underline rounded-[10px] min-h-[48px] px-[16px] py-[4px] flex items-center text-[14px] leading-[20px] font-semibold whitespace-pre-line transition-colors ${
                    isActive
                      ? 'bg-[var(--color-lime)] text-[var(--color-deep)]'
                      : 'text-[var(--color-cream)] hover:bg-white/10'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="w-full text-left px-[16px] py-[10px] rounded-[10px] text-[14px] leading-[20px] font-semibold text-[var(--color-cream)] hover:bg-white/10 disabled:opacity-60 cursor-pointer transition-colors"
        >
          {loggingOut ? 'Keluar...' : 'Keluar'}
        </button>
      </aside>

      {/* Main Column */}
      <div className="min-w-0 flex-1 flex flex-col">
        {/* Desktop Top Bar (88px) */}
        <header className="hidden md:flex h-[88px] bg-white border-b border-[var(--color-admin-border)] px-[32px] items-center justify-between gap-[16px] sticky top-0 z-30">
          <div className="text-[14px] leading-[20px] text-[var(--color-ink)]">
            <Link
              to="/admin/dashboard"
              className="font-normal text-[var(--color-ink)] no-underline hover:text-[var(--color-navy)]"
            >
              Admin
            </Link>
            {location.pathname.startsWith('/admin/member') && (memberMode === 'tambah' || memberMode === 'ubah') ? (
              <>
                <span className="mx-[8px]">/</span>
                <Link
                  to="/admin/member"
                  className="font-normal text-[var(--color-ink)] no-underline hover:text-[var(--color-navy)]"
                >
                  Data Member
                </Link>
                <span className="mx-[8px]">/</span>
                <span className="font-semibold">
                  {memberMode === 'tambah' ? 'Tambah Member' : 'Ubah Member'}
                </span>
              </>
            ) : (
              <>
                <span className="mx-[8px]">/</span>
                <span>{activeNav.breadcrumb}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-[16px]">
            <Link
              to="/admin/notifikasi"
              aria-label="Lihat notifikasi"
              className="relative size-[48px] flex items-center justify-center rounded-[10px] hover:bg-[var(--color-admin-page)] transition-colors"
            >
              <img src="/assets/icon-bell.svg" alt="" width={24} height={24} />
              <span className="absolute right-0 top-0 size-[22px] rounded-[11px] bg-[var(--color-deep)] text-[var(--color-cream)] text-[12px] leading-[16px] flex items-center justify-center">
                {notificationCount}
              </span>
            </Link>
            <span className="text-[14px] leading-[20px] font-semibold text-[var(--color-ink)]">
              {admin.nama_lengkap || 'Administrator'}
            </span>
          </div>
        </header>

        {/* Mobile Top Bar (65px) */}
        <header className="md:hidden h-[65px] bg-white border-b border-[var(--color-admin-border)] px-[16px] flex items-center justify-between sticky top-0 z-30">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Buka menu admin"
            className="size-[44px] flex items-center justify-center rounded-[10px] hover:bg-[var(--color-admin-page)] cursor-pointer"
          >
            <img src="/assets/icon-menu.svg" alt="" width={24} height={24} />
          </button>

          <span className="text-[20px] leading-[28px] font-semibold text-[var(--color-ink)] truncate px-[8px]">
            {mobileTitle}
          </span>

          <Link
            to="/admin/notifikasi"
            aria-label="Lihat notifikasi"
            className="relative size-[44px] flex items-center justify-center rounded-[10px]"
          >
            <img src="/assets/icon-bell.svg" alt="" width={24} height={24} />
            <span className="absolute right-[1px] top-[1px] size-[20px] rounded-full bg-[var(--color-deep)] text-[var(--color-cream)] text-[12px] leading-[16px] flex items-center justify-center">
              {notificationCount}
            </span>
          </Link>
        </header>

        {/* Mobile Menu Overlay */}
        {mobileMenuOpen && (
          <div className="md:hidden fixed inset-0 z-50 bg-black/30" onClick={() => setMobileMenuOpen(false)}>
            <div
              className="bg-[var(--color-deep)] text-[var(--color-cream)] p-[16px] flex flex-col gap-[16px] shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[24px] leading-[32px] font-semibold">BTA</div>
                  <div className="text-[12px] leading-[16px] text-[var(--color-cream)]/80">
                    Belalang Tennis Academy
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Tutup menu admin"
                  className="bg-white size-[40px] rounded-full flex items-center justify-center cursor-pointer"
                >
                  <img src="/assets/icon-x.svg" alt="" width={20} height={20} />
                </button>
              </div>

              <nav className="flex flex-col gap-[8px]" aria-label="Menu admin mobile">
                {navigationItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `no-underline rounded-[10px] min-h-[48px] px-[16px] py-[8px] flex items-center text-[14px] leading-[20px] font-semibold ${
                        isActive
                          ? 'bg-[var(--color-lime)] text-[var(--color-deep)]'
                          : 'text-[var(--color-cream)] hover:bg-white/10'
                      }`
                    }
                  >
                    {item.breadcrumb}
                  </NavLink>
                ))}
              </nav>

              <div className="h-px bg-white/15" />

              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="w-full text-left px-[16px] py-[10px] rounded-[10px] text-[14px] leading-[20px] font-semibold text-[var(--color-cream)] hover:bg-white/10 cursor-pointer"
              >
                {loggingOut ? 'Keluar...' : 'Keluar'}
              </button>
            </div>
          </div>
        )}

        {logoutError && (
          <div
            role="alert"
            className="mx-[16px] mt-[16px] md:mx-[32px] rounded-[10px] bg-[var(--color-red-bg)] px-[16px] py-[12px] text-[14px] text-[var(--color-red)]"
          >
            {logoutError}
          </div>
        )}

        <main className="flex-1 min-w-0 px-[16px] py-[20px] md:px-[32px] md:py-[32px]">
          <div className="max-w-[1136px] mx-auto w-full">{children}</div>
        </main>
      </div>
    </div>
  );
};
