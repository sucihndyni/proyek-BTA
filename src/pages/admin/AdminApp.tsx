import React, { useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import {
  fetchAdminNotificationCount,
  getAdminSession,
  logoutAdmin,
} from '../../services/adminApi';
import type { AdminIdentity } from '../../services/adminApi';
import { AdminDashboardPage } from './AdminDashboardPage';
import { AdminDataMemberPage } from './AdminDataMemberPage';
import { AdminJadwalPage } from './AdminJadwalPage';
import { AdminLoginPage } from './AdminLoginPage';
import { AdminNotifikasiPage } from './AdminNotifikasiPage';
import { AdminPembayaranMemberPage } from './AdminPembayaranMemberPage';

const ProtectedAdmin: React.FC = () => {
  const navigate = useNavigate();
  const [admin, setAdmin] = useState<AdminIdentity | null>(null);
  const [notificationCount, setNotificationCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const refreshNotificationCount = useCallback(async () => {
    try {
      const count = await fetchAdminNotificationCount();
      setNotificationCount(count);
    } catch {
      // Keep existing badge count if background refresh fails.
    }
  }, []);

  useEffect(() => {
    let active = true;
    getAdminSession()
      .then((session) => {
        if (active) {
          setAdmin(session);
          if (session) {
            void refreshNotificationCount();
          }
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(
            error instanceof Error
              ? error.message
              : 'Tidak dapat memverifikasi sesi administrator.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshNotificationCount]);

  const handleLogout = async () => {
    await logoutAdmin();
    setAdmin(null);
    navigate('/admin/login', { replace: true });
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f4f5f1] text-[14px] text-[#566359]">
        Memeriksa sesi administrator...
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f4f5f1] p-[24px]">
        <div
          role="alert"
          className="max-w-[560px] rounded-[12px] border border-[#dde1d8] bg-white p-[32px]"
        >
          <h1 className="m-0 text-[22px] font-semibold text-[#14231c]">
            Administrator tidak dapat dimuat
          </h1>
          <p className="mb-0 mt-[12px] text-[14px] text-[#566359]">{loadError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-[24px] rounded-[10px] bg-[#1f4d36] px-[20px] py-[12px] text-[14px] font-semibold text-white hover:bg-[#173c2a]"
          >
            Coba lagi
          </button>
        </div>
      </main>
    );
  }

  if (!admin) return <Navigate to="/admin/login" replace />;

  return (
    <AdminLayout
      admin={admin}
      notificationCount={notificationCount}
      onLogout={handleLogout}
    >
      <Routes>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboardPage />} />
        <Route
          path="member"
          element={
            <AdminDataMemberPage
              onNotificationsUpdated={refreshNotificationCount}
            />
          }
        />
        <Route path="jadwal" element={<AdminJadwalPage />} />
        <Route
          path="pembayaran"
          element={
            <AdminPembayaranMemberPage
              onNotificationsUpdated={refreshNotificationCount}
            />
          }
        />
        <Route path="notifikasi" element={<AdminNotifikasiPage />} />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Routes>
    </AdminLayout>
  );
};

export const AdminApp: React.FC = () => {
  const location = useLocation();

  if (location.pathname === '/admin/login') {
    return <AdminLoginPage />;
  }

  return <ProtectedAdmin />;
};
