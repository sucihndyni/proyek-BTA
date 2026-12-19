import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { PublicFooter } from './components/common/PublicFooter';
import { PublicNavbar } from './components/common/PublicNavbar';
import { FALLBACK_BOOTSTRAP } from './data/fallbackPublicData';
import { AdminApp } from './pages/admin/AdminApp';
import { BerandaPage } from './pages/public/BerandaPage';
import { DataPemesanPage } from './pages/public/DataPemesanPage';
import { FasilitasLapanganPage } from './pages/public/FasilitasLapanganPage';
import { JadwalLapanganPage } from './pages/public/JadwalLapanganPage';
import { PembayaranBerhasilPage } from './pages/public/PembayaranBerhasilPage';
import { PembayaranQrisPage } from './pages/public/PembayaranQrisPage';
import { ProfilLapanganPage } from './pages/public/ProfilLapanganPage';
import {
  ambilFasilitas,
  ambilProfil,
  fetchPublicBootstrap,
} from './services/publicApi';
import type {
  PembayaranQris,
  PemesananSuccess,
  PublicBootstrapData,
  SelectedBookingSlot,
} from './types/public';

const STORAGE_KEYS = {
  slot: 'bta_selected_slot',
  payment: 'bta_active_payment',
  success: 'bta_booking_success',
} as const;

function readSessionJson<T>(key: string): T | null {
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeSessionJson<T>(key: string, value: T | null): void {
  try {
    if (value === null) {
      window.sessionStorage.removeItem(key);
    } else {
      window.sessionStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Abaikan error penyimpanan sesi browser
  }
}

const PublicLayout: React.FC<{
  bootstrap: PublicBootstrapData;
  children: React.ReactNode;
}> = ({ bootstrap, children }) => (
  <div className="min-h-screen flex flex-col bg-[var(--color-page)]">
    <PublicNavbar />
    <main className="flex-1 w-full">{children}</main>
    <PublicFooter profil={bootstrap.profil} kontak={bootstrap.kontak} />
  </div>
);

export function tampilkanHalamanUtama(
  bootstrap: PublicBootstrapData,
): React.ReactElement {
  return (
    <PublicLayout bootstrap={bootstrap}>
      <BerandaPage
        profil={bootstrap.profil}
        kontak={bootstrap.kontak}
        layanan={bootstrap.layanan}
        jumlahLapangan={bootstrap.jumlah_lapangan}
      />
    </PublicLayout>
  );
}

export function bukaHalamanUtama(
  bootstrap: PublicBootstrapData,
): React.ReactElement {
  return tampilkanHalamanUtama(bootstrap);
}

export function lihatProfilLapangan(
  bootstrap: PublicBootstrapData,
): React.ReactElement {
  return (
    <PublicLayout bootstrap={bootstrap}>
      <ProfilLapanganPage
        profil={ambilProfil(bootstrap)}
        layanan={bootstrap.layanan}
      />
    </PublicLayout>
  );
}

export function lihatFasilitasLapangan(
  bootstrap: PublicBootstrapData,
): React.ReactElement {
  return (
    <PublicLayout bootstrap={bootstrap}>
      <FasilitasLapanganPage fasilitas={ambilFasilitas(bootstrap)} />
    </PublicLayout>
  );
}

export function tampilkanFasilitasLapangan(
  bootstrap: PublicBootstrapData,
): React.ReactElement {
  return lihatFasilitasLapangan(bootstrap);
}

const AppRoutes: React.FC<{ bootstrap: PublicBootstrapData }> = ({ bootstrap }) => {
  const location = useLocation();
  const [selectedSlot, setSelectedSlot] = useState<SelectedBookingSlot | null>(() =>
    readSessionJson<SelectedBookingSlot>(STORAGE_KEYS.slot),
  );
  const [activePayment, setActivePayment] = useState<PembayaranQris | null>(() =>
    readSessionJson<PembayaranQris>(STORAGE_KEYS.payment),
  );
  const [bookingSuccess, setBookingSuccess] = useState<PemesananSuccess | null>(() =>
    readSessionJson<PemesananSuccess>(STORAGE_KEYS.success),
  );

  const updateSelectedSlot = (slot: SelectedBookingSlot | null) => {
    setSelectedSlot(slot);
    writeSessionJson(STORAGE_KEYS.slot, slot);
  };

  const updateActivePayment = (payment: PembayaranQris | null) => {
    setActivePayment(payment);
    writeSessionJson(STORAGE_KEYS.payment, payment);
  };

  const updateBookingSuccess = (booking: PemesananSuccess | null) => {
    setBookingSuccess(booking);
    writeSessionJson(STORAGE_KEYS.success, booking);
  };

  // Bersihkan state slot & transaksi pending hanya setelah rute sudah berpindah ke halaman berhasil
  useEffect(() => {
    if (location.pathname === '/pembayaran/berhasil' && (activePayment || selectedSlot)) {
      updateActivePayment(null);
      updateSelectedSlot(null);
    }
  }, [activePayment, location.pathname, selectedSlot]);

  return (
    <Routes>
      <Route path="/" element={bukaHalamanUtama(bootstrap)} />
      <Route path="/profil" element={lihatProfilLapangan(bootstrap)} />
      <Route
        path="/fasilitas"
        element={tampilkanFasilitasLapangan(bootstrap)}
      />
      <Route
        path="/jadwal"
        element={
          <PublicLayout bootstrap={bootstrap}>
            <JadwalLapanganPage
              kontak={bootstrap.kontak}
              selectedSlot={selectedSlot}
              onSelectSlot={updateSelectedSlot}
            />
          </PublicLayout>
        }
      />
      <Route
        path="/data-pemesan"
        element={
          <PublicLayout bootstrap={bootstrap}>
            <DataPemesanPage
              selectedSlot={selectedSlot}
              onPaymentCreated={(payment) => {
                updateBookingSuccess(null);
                updateActivePayment(payment);
              }}
            />
          </PublicLayout>
        }
      />
      <Route
        path="/pembayaran"
        element={
          <PublicLayout bootstrap={bootstrap}>
            <PembayaranQrisPage
              selectedSlot={selectedSlot}
              payment={activePayment}
              onPaymentSuccess={(booking) => {
                updateBookingSuccess(booking);
              }}
              onPaymentCleared={() => {
                updateActivePayment(null);
                updateSelectedSlot(null);
              }}
            />
          </PublicLayout>
        }
      />
      <Route
        path="/pembayaran/berhasil"
        element={
          <PublicLayout bootstrap={bootstrap}>
            <PembayaranBerhasilPage
              booking={bookingSuccess}
              onFinish={() => updateBookingSuccess(null)}
            />
          </PublicLayout>
        }
      />
      <Route path="/admin/*" element={<AdminApp />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export function App() {
  const [bootstrap, setBootstrap] = useState<PublicBootstrapData>(FALLBACK_BOOTSTRAP);

  useEffect(() => {
    fetchPublicBootstrap().then((data) => setBootstrap(data));
  }, []);

  return (
    <BrowserRouter>
      <AppRoutes bootstrap={bootstrap} />
    </BrowserRouter>
  );
}

export default App;
