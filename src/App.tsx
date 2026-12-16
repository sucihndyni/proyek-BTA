import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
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
import { ambilProfil, fetchPublicBootstrap } from './services/publicApi';
import type {
  PembayaranQris,
  PemesananSuccess,
  PublicBootstrapData,
  SelectedBookingSlot,
} from './types/public';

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

export function App() {
  const [bootstrap, setBootstrap] = useState<PublicBootstrapData>(FALLBACK_BOOTSTRAP);
  const [selectedSlot, setSelectedSlot] = useState<SelectedBookingSlot | null>(null);
  const [activePayment, setActivePayment] = useState<PembayaranQris | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState<PemesananSuccess | null>(null);

  useEffect(() => {
    fetchPublicBootstrap().then((data) => setBootstrap(data));
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={bukaHalamanUtama(bootstrap)}
        />
        <Route
          path="/profil"
          element={lihatProfilLapangan(bootstrap)}
        />
        <Route
          path="/fasilitas"
          element={
            <PublicLayout bootstrap={bootstrap}>
              <FasilitasLapanganPage fasilitas={bootstrap.fasilitas} />
            </PublicLayout>
          }
        />
        <Route
          path="/jadwal"
          element={
            <PublicLayout bootstrap={bootstrap}>
              <JadwalLapanganPage
                kontak={bootstrap.kontak}
                selectedSlot={selectedSlot}
                onSelectSlot={setSelectedSlot}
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
                onPaymentCreated={(payment) => setActivePayment(payment)}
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
                  setBookingSuccess(booking);
                  setActivePayment(null);
                  setSelectedSlot(null);
                }}
                onPaymentCleared={() => {
                  setActivePayment(null);
                  setSelectedSlot(null);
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
                onFinish={() => setBookingSuccess(null)}
              />
            </PublicLayout>
          }
        />
        <Route path="/admin/*" element={<AdminApp />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
