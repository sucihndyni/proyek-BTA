import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchAdminDashboard } from '../../services/adminApi';
import type { AdminDashboardSummary } from '../../types/admin';
import { formatFullDateId } from '../../utils/dateFormat';

export const AdminDashboardPage: React.FC = () => {
  const [data, setData] = useState<AdminDashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const summary = await fetchAdminDashboard();
      setData(summary);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Gagal memuat ringkasan dashboard.',
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1136px] space-y-6">
        <div className="h-14 animate-pulse rounded-[16px] bg-white/70" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="h-32 animate-pulse rounded-[16px] bg-white/70" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-96 animate-pulse rounded-[16px] bg-white/70 lg:col-span-7" />
          <div className="h-96 animate-pulse rounded-[16px] bg-white/70 lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (errorMessage || !data) {
    return (
      <div className="mx-auto max-w-[1136px] rounded-[16px] border border-[#f5c2c0] bg-[#fdecea] p-6 text-[#b42318]">
        <p className="text-[15px] font-semibold">Gagal memuat Dashboard</p>
        <p className="mt-1 text-[13px]">{errorMessage || 'Data dashboard tidak tersedia.'}</p>
        <button
          type="button"
          onClick={() => void loadDashboard()}
          className="mt-4 inline-flex h-[40px] items-center rounded-[10px] bg-[#1f4d36] px-4 text-[13px] font-semibold text-white transition hover:bg-[#173c2a]"
        >
          Muat Ulang
        </button>
      </div>
    );
  }

  const displayedSchedules = data.jadwal_hari_ini.slice(0, 6);
  const displayedNotifs = data.notifikasi_pengingat.slice(0, 5);

  return (
    <div className="mx-auto max-w-[1136px]">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="m-0 text-[26px] font-semibold leading-[1.2] tracking-[-0.02em] text-[#14231c] md:text-[28px]">
            Dashboard
          </h1>
          <p className="mt-1.5 mb-0 text-[14px] text-[#566359]">
            Ringkasan member, jadwal, dan pembayaran hari ini.
          </p>
        </div>
        <p className="m-0 text-[12px] font-medium text-[#566359]">
          {formatFullDateId(data.tanggal_hari_ini)}
        </p>
      </div>

      {/* 4 Stat Cards (Figma 365:12430) */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[16px] border border-[#dde1d8] bg-white p-5">
          <p className="m-0 text-[13px] font-medium text-[#566359]">Member Aktif</p>
          <p className="mt-3 mb-0 text-[30px] font-bold leading-none text-[#1f4d36]">
            {data.statistik.member_aktif}
          </p>
          <p className="mt-3 mb-0 text-[12px] text-[#566359]">Member terdaftar aktif</p>
        </div>

        <div className="rounded-[16px] border border-[#dde1d8] bg-white p-5">
          <p className="m-0 text-[13px] font-medium text-[#566359]">Slot Terisi Hari Ini</p>
          <p className="mt-3 mb-0 text-[30px] font-bold leading-none text-[#1f4d36]">
            {data.statistik.slot_terisi_hari_ini}
          </p>
          <p className="mt-3 mb-0 text-[12px] text-[#566359]">
            dari {data.statistik.total_slot_hari_ini} slot tersedia
          </p>
        </div>

        <div className="rounded-[16px] border border-[#dde1d8] bg-white p-5">
          <p className="m-0 text-[13px] font-medium text-[#8a5a00]">Belum Membayar</p>
          <p className="mt-3 mb-0 text-[30px] font-bold leading-none text-[#8a5a00]">
            {data.statistik.belum_membayar}
          </p>
          <p className="mt-3 mb-0 text-[12px] text-[#566359]">Menunggu pembayaran</p>
        </div>

        <div className="rounded-[16px] border border-[#dde1d8] bg-white p-5">
          <p className="m-0 text-[13px] font-medium text-[#b42318]">Terlambat Membayar</p>
          <p className="mt-3 mb-0 text-[30px] font-bold leading-none text-[#b42318]">
            {data.statistik.terlambat_membayar}
          </p>
          <p className="mt-3 mb-0 text-[12px] text-[#566359]">Melewati jatuh tempo</p>
        </div>
      </div>

      {/* Main Grid */}
      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Jadwal Hari Ini */}
        <section className="rounded-[16px] border border-[#dde1d8] bg-white p-6 lg:col-span-7">
          <div>
            <h2 className="m-0 text-[18px] font-semibold text-[#14231c]">Jadwal Hari Ini</h2>
            <p className="mt-1 mb-0 text-[13px] text-[#566359]">
              Ringkasan sesi lapangan hari ini
            </p>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="rounded-[10px] bg-[#f4f5f1]">
                  <th className="rounded-l-[10px] px-4 py-3 text-[12px] font-medium text-[#566359]">
                    Lapangan
                  </th>
                  <th className="px-4 py-3 text-[12px] font-medium text-[#566359]">
                    Sesi
                  </th>
                  <th className="rounded-r-[10px] px-4 py-3 text-[12px] font-medium text-[#566359]">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef0eb]">
                {displayedSchedules.length === 0 ? (
                  <tr>
                    <td
                      colSpan={3}
                      className="px-4 py-8 text-center text-[14px] text-[#566359]"
                    >
                      Belum ada sesi jadwal untuk hari ini.
                    </td>
                  </tr>
                ) : (
                  displayedSchedules.map((row) => (
                    <tr key={row.id_jadwal}>
                      <td className="px-4 py-3.5 text-[14px] font-semibold text-[#14231c]">
                        {row.nama_lapangan}
                      </td>
                      <td className="px-4 py-3.5 text-[14px] text-[#566359]">
                        {row.nama_sesi}
                      </td>
                      <td className="px-4 py-3.5">
                        {row.status === 'Terisi' ? (
                          <span className="inline-flex items-center rounded-[8px] bg-[#e7e4db] px-3 py-1 text-[12px] font-medium text-[#4a5249]">
                            Terisi
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-[8px] bg-[#eaf5c4] px-3 py-1 text-[12px] font-medium text-[#3f5b0a]">
                            Tersedia
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <p className="mt-4 mb-0 text-[12px] text-[#566359]">
            Menampilkan {displayedSchedules.length} dari {data.jadwal_hari_ini.length} sesi hari ini
          </p>
        </section>

        {/* Notifikasi Pengingat Pembayaran */}
        <div className="lg:col-span-5">
          <section className="rounded-[16px] border border-[#dde1d8] bg-white p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="m-0 text-[18px] font-semibold text-[#14231c]">
                  Notifikasi Pengingat Pembayaran
                </h2>
                <p className="mt-1 mb-0 text-[13px] text-[#566359]">
                  Member yang perlu ditindaklanjuti
                </p>
              </div>
              <Link
                to="/admin/notifikasi"
                className="shrink-0 text-[13px] font-semibold text-[#1f4d36] no-underline hover:underline"
              >
                Lihat Semua
              </Link>
            </div>

            {displayedNotifs.length === 0 ? (
              <div className="py-10 text-center text-[14px] text-[#566359]">
                Semua iuran member sudah dibayar.
              </div>
            ) : (
              <div className="mt-4 divide-y divide-[#eef0eb]">
                {displayedNotifs.map((item) => (
                  <div
                    key={item.id_notifikasi}
                    className="flex items-center justify-between gap-3 py-4 first:pt-2 last:pb-1"
                  >
                    <div className="min-w-0">
                      <p className="m-0 truncate text-[14px] font-semibold text-[#14231c]">
                        {item.nama_member}
                      </p>
                      <p className="mt-1 mb-0 text-[12px] text-[#566359]">
                        Jatuh tempo: {formatFullDateId(item.jatuh_tempo)}
                      </p>
                    </div>
                    {item.jenis === 'terlambat_membayar' ? (
                      <span className="shrink-0 rounded-[8px] bg-[#fdecea] px-3 py-1 text-[12px] font-medium text-[#b42318]">
                        Terlambat Membayar
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-[8px] bg-[#fff1d1] px-3 py-1 text-[12px] font-medium text-[#8a5a00]">
                        Belum Membayar
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <p className="mt-3 mb-0 text-[12px] text-[#566359]">
            Notifikasi hanya untuk administrator dan tidak dikirim ke member.
          </p>
        </div>
      </div>
    </div>
  );
};
