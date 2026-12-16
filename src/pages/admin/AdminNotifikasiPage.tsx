import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BellOff } from 'lucide-react';
import { fetchAdminNotifikasi } from '../../services/adminApi';
import type { AdminNotificationItem } from '../../types/admin';
import { formatFullDateId } from '../../utils/dateFormat';

export const AdminNotifikasiPage: React.FC = () => {
  const [items, setItems] = useState<AdminNotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const loadNotifikasi = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const response = await fetchAdminNotifikasi();
      setItems(response);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Gagal memuat notifikasi pengingat pembayaran.',
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNotifikasi();
  }, [loadNotifikasi]);

  return (
    <div className="mx-auto max-w-[1136px]">
      <div>
        <h1 className="m-0 text-[26px] font-semibold leading-[1.2] tracking-[-0.02em] text-[#14231c] md:text-[28px]">
          Notifikasi Pengingat Pembayaran
        </h1>
        <p className="mt-1.5 mb-0 text-[14px] text-[#566359]">
          Tindak lanjuti iuran member yang belum dibayar dan telah jatuh tempo.
        </p>
        <p className="mt-3 mb-0 text-[13px] text-[#566359]">
          Notifikasi hanya tampil untuk administrator.
        </p>
      </div>

      {errorMessage && (
        <div className="mt-5 rounded-[12px] border border-[#f5c2c0] bg-[#fdecea] px-5 py-4 text-[14px] text-[#b42318]">
          {errorMessage}
        </div>
      )}

      {/* Figma 365:13228: header labels above separated white cards */}
      <div className="mt-6 hidden grid-cols-[1fr_200px_170px] px-5 pb-2 text-[13px] font-medium text-[#566359] sm:grid">
        <span>Member &amp; pengingat</span>
        <span>Status</span>
        <span />
      </div>

      {isLoading ? (
        <div className="mt-2 space-y-3">
          {[1, 2, 3].map((row) => (
            <div key={row} className="h-24 animate-pulse rounded-[14px] bg-white/70" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-2 flex flex-col items-center justify-center rounded-[14px] border border-[#dde1d8] bg-white px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f4f5f1] text-[#566359]">
            <BellOff className="h-5 w-5" />
          </div>
          <p className="mt-4 mb-0 text-[15px] font-semibold text-[#14231c]">
            Tidak ada notifikasi pengingat pembayaran.
          </p>
          <p className="mt-1 mb-0 max-w-[420px] text-[13px] text-[#566359]">
            Semua iuran member sudah dibayar atau belum melewati tanggal jatuh tempo.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id_notifikasi}
              className="flex flex-col gap-4 rounded-[14px] border border-[#dde1d8] bg-white px-6 py-5 sm:grid sm:grid-cols-[1fr_200px_170px] sm:items-center"
            >
              <div className="min-w-0">
                <p className="m-0 text-[15px] font-semibold text-[#14231c]">
                  {item.nama_member} • {item.nama_penanggung_jawab}
                </p>
                <p className="mt-1 mb-0 text-[14px] text-[#566359]">{item.pesan}</p>
                <p className="mt-1.5 mb-0 text-[13px] font-medium text-[#b42318]">
                  Jatuh tempo: {formatFullDateId(item.jatuh_tempo)}
                </p>
              </div>

              <div>
                {item.jenis === 'terlambat_membayar' ? (
                  <span className="inline-flex items-center rounded-[8px] bg-[#fdecea] px-3 py-1 text-[12px] font-medium text-[#b42318]">
                    Terlambat Membayar
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-[8px] bg-[#fff1d1] px-3 py-1 text-[12px] font-medium text-[#8a5a00]">
                    Belum Membayar
                  </span>
                )}
              </div>

              <div className="sm:flex sm:justify-end">
                <Link
                  to={`/admin/pembayaran?q=${encodeURIComponent(item.nama_member)}`}
                  className="inline-flex h-[42px] items-center justify-center rounded-[10px] border border-[#1f4d36] bg-white px-4 text-[13px] font-semibold text-[#1f4d36] no-underline transition hover:bg-[#f4f8f5]"
                >
                  Lihat Pembayaran
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
