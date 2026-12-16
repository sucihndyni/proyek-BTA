import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { X } from 'lucide-react';
import { AdminToast, type AdminToastState } from '../../components/admin/AdminToast';
import {
  fetchAdminPembayaranMember,
  updateAdminPembayaranMember,
} from '../../services/adminApi';
import type {
  AdminMemberPaymentItem,
  AdminMemberPaymentResponse,
} from '../../types/admin';
import {
  formatFullDateId,
  formatMonthYearId,
  formatRupiah,
} from '../../utils/dateFormat';

interface AdminPembayaranMemberPageProps {
  onNotificationsUpdated?: () => Promise<void> | void;
}

const PAGE_SIZE = 8;

function formatPeriodeLabel(periode: string): string {
  const match = /^(\d{4})-(\d{2})/.exec(periode.trim());
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    if (month >= 1 && month <= 12) {
      return formatMonthYearId(year, month - 1);
    }
  }
  return periode;
}

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function renderStatusBadge(
  status: AdminMemberPaymentItem['status'],
): React.ReactNode {
  if (status === 'sudah_membayar') {
    return (
      <span className="inline-flex items-center rounded-[8px] bg-[#ddf1e4] px-3 py-1 text-[12px] font-medium text-[#1b6b3a]">
        Sudah Membayar
      </span>
    );
  }
  if (status === 'terlambat_membayar') {
    return (
      <span className="inline-flex items-center rounded-[8px] bg-[#fdecea] px-3 py-1 text-[12px] font-medium text-[#b42318]">
        Terlambat Membayar
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-[8px] bg-[#fff1d1] px-3 py-1 text-[12px] font-medium text-[#8a5a00]">
      Belum Membayar
    </span>
  );
}

export const AdminPembayaranMemberPage: React.FC<
  AdminPembayaranMemberPageProps
> = ({ onNotificationsUpdated }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';

  const [searchInput, setSearchInput] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState('');
  const [periodeFilter, setPeriodeFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [data, setData] = useState<AdminMemberPaymentResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [toast, setToast] = useState<AdminToastState | null>(null);

  // Drawer state
  const [selectedItem, setSelectedItem] =
    useState<AdminMemberPaymentItem | null>(null);
  const [editStatus, setEditStatus] =
    useState<AdminMemberPaymentItem['status']>('belum_membayar');
  const [tanggalBayar, setTanggalBayar] = useState('');
  const [metodeBayar, setMetodeBayar] = useState<'qris' | 'transfer' | 'tunai'>('transfer');
  const [buktiPembayaran, setBuktiPembayaran] = useState('');
  const [catatan, setCatatan] = useState('');
  const [drawerError, setDrawerError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const qParam = searchParams.get('q') ?? '';
    if (qParam !== searchInput) {
      setSearchInput(qParam);
      setDebouncedQuery(qParam);
    }
  }, [searchParams]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput);
      setCurrentPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadPayments = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const response = await fetchAdminPembayaranMember({
        q: debouncedQuery,
        status: statusFilter,
        periode: periodeFilter,
      });
      setData(response);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Gagal memuat data pembayaran member.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [debouncedQuery, statusFilter, periodeFilter]);

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  const items = data?.items ?? [];
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return items.slice(start, start + PAGE_SIZE);
  }, [items, safePage]);

  const openDrawer = (item: AdminMemberPaymentItem) => {
    setSelectedItem(item);
    setEditStatus(item.status);
    setTanggalBayar(item.tanggal_bayar ? item.tanggal_bayar.slice(0, 10) : todayIso());
    setMetodeBayar(item.metode_bayar ?? 'transfer');
    setBuktiPembayaran(item.bukti_pembayaran ?? '');
    setCatatan(item.catatan ?? '');
    setDrawerError('');
  };

  const closeDrawer = () => {
    setSelectedItem(null);
    setDrawerError('');
  };

  const handleSaveStatus = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedItem) return;
    setDrawerError('');

    if (editStatus === 'sudah_membayar') {
      if (!tanggalBayar) {
        setDrawerError('Tanggal bayar wajib diisi untuk status Sudah Membayar.');
        return;
      }
      if (!metodeBayar) {
        setDrawerError('Metode bayar wajib dipilih.');
        return;
      }
    }

    setIsSaving(true);
    try {
      await updateAdminPembayaranMember(selectedItem.id_pembayaran_member, {
        status: editStatus,
        tanggal_bayar: editStatus === 'sudah_membayar' ? tanggalBayar : null,
        metode_bayar: editStatus === 'sudah_membayar' ? metodeBayar : null,
        bukti_pembayaran:
          editStatus === 'sudah_membayar' && buktiPembayaran.trim()
            ? buktiPembayaran.trim()
            : null,
        catatan: catatan.trim() || null,
      });

      setToast({
        type: 'success',
        message: `Status pembayaran ${selectedItem.nama_member} berhasil diperbarui.`,
      });
      closeDrawer();
      await loadPayments();
      await onNotificationsUpdated?.();
    } catch (error) {
      setDrawerError(
        error instanceof Error
          ? error.message
          : 'Gagal memperbarui status pembayaran.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1136px]">
      <AdminToast toast={toast} onClose={() => setToast(null)} />

      <div>
        <h1 className="text-[26px] font-semibold leading-[1.2] tracking-[-0.02em] text-[#14231c] md:text-[28px]">
          Pembayaran Member
        </h1>
        <p className="mt-1 text-[14px] text-[#566359]">
          Kelola iuran dan perbarui status pembayaran member.
        </p>
      </div>

      {/* 3 Summary Cards */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-[16px] border border-[#dde1d8] bg-white p-5">
          <p className="m-0 text-[13px] font-medium text-[#566359]">Sudah Membayar</p>
          <p className="mt-2.5 mb-0 flex items-baseline gap-1.5">
            <span className="text-[28px] font-bold leading-none text-[#1b6b3a]">
              {data?.summary.sudah_membayar ?? 0}
            </span>
            <span className="text-[13px] text-[#566359]">member</span>
          </p>
        </div>

        <div className="rounded-[16px] border border-[#dde1d8] bg-white p-5">
          <p className="m-0 text-[13px] font-medium text-[#566359]">Belum Membayar</p>
          <p className="mt-2.5 mb-0 flex items-baseline gap-1.5">
            <span className="text-[28px] font-bold leading-none text-[#8a5a00]">
              {data?.summary.belum_membayar ?? 0}
            </span>
            <span className="text-[13px] text-[#566359]">member</span>
          </p>
        </div>

        <div className="rounded-[16px] border border-[#dde1d8] bg-white p-5">
          <p className="m-0 text-[13px] font-medium text-[#566359]">Terlambat Membayar</p>
          <p className="mt-2.5 mb-0 flex items-baseline gap-1.5">
            <span className="text-[28px] font-bold leading-none text-[#b42318]">
              {data?.summary.terlambat_membayar ?? 0}
            </span>
            <span className="text-[13px] text-[#566359]">member</span>
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <img
            src="/assets/icon-search.svg"
            alt=""
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 opacity-70"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => {
              const val = e.target.value;
              setSearchInput(val);
              if (!val && searchParams.has('q')) {
                setSearchParams({});
              }
            }}
            placeholder="Cari nama member atau penanggung jawab"
            className="h-[48px] w-full rounded-[10px] border border-[#dde1d8] bg-white pl-11 pr-4 text-[14px] text-[#14231c] placeholder:text-[#868e87] focus:border-[#1f4d36] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex">
          <select
            aria-label="Filter status pembayaran"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="h-[48px] rounded-[10px] border border-[#dde1d8] bg-white px-4 text-[14px] text-[#14231c] focus:border-[#1f4d36] focus:outline-none lg:w-[200px]"
          >
            <option value="">Semua status</option>
            <option value="sudah_membayar">Sudah Membayar</option>
            <option value="belum_membayar">Belum Membayar</option>
            <option value="terlambat_membayar">Terlambat Membayar</option>
          </select>

          <select
            aria-label="Filter periode pembayaran"
            value={periodeFilter}
            onChange={(e) => {
              setPeriodeFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="h-[48px] rounded-[10px] border border-[#dde1d8] bg-white px-4 text-[14px] text-[#14231c] focus:border-[#1f4d36] focus:outline-none lg:w-[190px]"
          >
            <option value="">Semua periode</option>
            {(data?.periodes ?? []).map((periode) => (
              <option key={periode} value={periode}>
                {formatPeriodeLabel(periode)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className="mt-3 text-[13px] text-[#566359]">
        Perbarui status pembayaran dengan mengklik baris member.
      </p>

      {errorMessage && (
        <div className="mt-4 rounded-[12px] border border-[#f5c2c0] bg-[#fdecea] px-5 py-4 text-[14px] text-[#b42318]">
          {errorMessage}
        </div>
      )}

      {/* Table */}
      <div className="mt-3 overflow-hidden rounded-[12px] border border-[#dde1d8] bg-white">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="h-12 animate-pulse rounded-[8px] bg-[#f4f5f1]" />
            ))}
          </div>
        ) : paginatedItems.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-[14px] text-[#566359]">
              Tidak ada tagihan pembayaran member yang sesuai dengan filter.
            </p>
            {(searchInput || statusFilter || periodeFilter) && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setStatusFilter('');
                  setPeriodeFilter('');
                  setSearchParams({});
                }}
                className="mt-4 inline-flex h-[40px] items-center rounded-[10px] border border-[#dde1d8] bg-white px-4 text-[13px] font-medium text-[#14231c] hover:bg-[#f4f5f1]"
              >
                Reset filter
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#dde1d8] bg-[#f4f5f1]">
                    <th className="px-6 py-3.5 text-[12px] font-medium text-[#566359]">
                      Nama Member
                    </th>
                    <th className="px-6 py-3.5 text-[12px] font-medium text-[#566359]">
                      Nomor Kontak
                    </th>
                    <th className="px-6 py-3.5 text-[12px] font-medium text-[#566359]">
                      Periode
                    </th>
                    <th className="px-6 py-3.5 text-[12px] font-medium text-[#566359]">
                      Nominal
                    </th>
                    <th className="px-6 py-3.5 text-[12px] font-medium text-[#566359]">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dde1d8]">
                  {paginatedItems.map((item) => (
                    <tr
                      key={item.id_pembayaran_member}
                      onClick={() => openDrawer(item)}
                      className="cursor-pointer transition hover:bg-[#fafaf8]"
                    >
                      <td className="px-6 py-4">
                        <p className="text-[14px] font-semibold text-[#14231c]">
                          {item.nama_member}
                        </p>
                        <p className="mt-0.5 text-[12px] text-[#566359]">
                          {item.nama_penanggung_jawab}
                        </p>
                      </td>
                      <td className="px-6 py-4 text-[14px] text-[#566359]">
                        {item.kontak}
                      </td>
                      <td className="px-6 py-4 text-[14px] text-[#14231c]">
                        {formatPeriodeLabel(item.periode)}
                      </td>
                      <td className="px-6 py-4 text-[14px] font-semibold text-[#14231c]">
                        {formatRupiah(item.nominal)}
                      </td>
                      <td className="px-6 py-4">{renderStatusBadge(item.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-3 border-t border-[#dde1d8] bg-[#fafaf8] px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[12px] text-[#566359]">
                Menampilkan {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, items.length)} dari {items.length} tagihan
              </p>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="h-[34px] rounded-[8px] border border-[#dde1d8] bg-white px-3 text-[12px] font-medium text-[#14231c] hover:bg-[#f4f5f1] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Sebelumnya
                </button>
                {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    className={`h-[34px] min-w-[34px] rounded-[8px] px-2.5 text-[12px] font-semibold ${
                      page === safePage
                        ? 'bg-[#1f4d36] text-white'
                        : 'border border-[#dde1d8] bg-white text-[#14231c] hover:bg-[#f4f5f1]'
                    }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="h-[34px] rounded-[8px] border border-[#dde1d8] bg-white px-3 text-[12px] font-medium text-[#14231c] hover:bg-[#f4f5f1] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Perbarui Status Drawer */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-[#0d1914]/45"
          onClick={closeDrawer}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-[480px] flex-col bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#dde1d8] px-6 py-5">
              <h2 className="text-[18px] font-semibold text-[#14231c]">
                Perbarui Status
              </h2>
              <button
                type="button"
                aria-label="Tutup panel"
                onClick={closeDrawer}
                className="flex h-8 w-8 items-center justify-center rounded-[8px] text-[#566359] hover:bg-[#f4f5f1]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              id="update-payment-form"
              onSubmit={(e) => void handleSaveStatus(e)}
              className="flex-1 space-y-6 overflow-y-auto px-6 py-5"
            >
              {/* Rincian Tagihan */}
              <div className="rounded-[10px] border border-[#dde1d8] bg-[#f4f5f1] p-4">
                <p className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[#566359]">
                  Rincian tagihan
                </p>
                <p className="mt-1.5 text-[15px] font-semibold text-[#14231c]">
                  {selectedItem.nama_member}
                </p>
                <p className="text-[13px] text-[#566359]">
                  PJ: {selectedItem.nama_penanggung_jawab} • {selectedItem.kontak}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#dde1d8] pt-3 text-[13px]">
                  <span className="text-[#566359]">
                    Periode {formatPeriodeLabel(selectedItem.periode)}
                  </span>
                  <span className="font-bold text-[#14231c]">
                    {formatRupiah(selectedItem.nominal)}
                  </span>
                </div>
                <p className="mt-1 text-[12px] text-[#566359]">
                  Jatuh tempo: {formatFullDateId(selectedItem.jatuh_tempo)}
                </p>
                {selectedItem.nama_admin_pencatat && (
                  <p className="mt-1 text-[12px] text-[#566359]">
                    Dicatat oleh: {selectedItem.nama_admin_pencatat}
                  </p>
                )}
              </div>

              {drawerError && (
                <div
                  role="alert"
                  className="rounded-[10px] border border-[#f5c2c0] bg-[#fdecea] px-4 py-3 text-[13px] text-[#b42318]"
                >
                  {drawerError}
                </div>
              )}

              {/* Status Pembayaran Radio */}
              <div>
                <p className="text-[14px] font-medium text-[#14231c]">
                  Status pembayaran
                </p>
                <div className="mt-2 space-y-2">
                  {(
                    [
                      { value: 'sudah_membayar', label: 'Sudah Membayar' },
                      { value: 'belum_membayar', label: 'Belum Membayar' },
                      { value: 'terlambat_membayar', label: 'Terlambat Membayar' },
                    ] as const
                  ).map((option) => (
                    <label
                      key={option.value}
                      className={`flex cursor-pointer items-center gap-3 rounded-[10px] border px-4 py-3 text-[14px] transition ${
                        editStatus === option.value
                          ? 'border-[#1f4d36] bg-[#f4f8f5] font-semibold text-[#14231c]'
                          : 'border-[#dde1d8] bg-white text-[#566359] hover:bg-[#fafaf8]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="status_pembayaran_member"
                        value={option.value}
                        checked={editStatus === option.value}
                        onChange={() => setEditStatus(option.value)}
                        className="h-4 w-4 accent-[#1f4d36]"
                      />
                      <span>{option.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {editStatus === 'sudah_membayar' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-[14px] font-medium text-[#14231c]">
                      Tanggal bayar
                    </label>
                    <input
                      type="date"
                      value={tanggalBayar}
                      onChange={(e) => setTanggalBayar(e.target.value)}
                      className="mt-1.5 h-[46px] w-full rounded-[10px] border border-[#dde1d8] bg-white px-3.5 text-[14px] text-[#14231c] focus:border-[#1f4d36] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[14px] font-medium text-[#14231c]">
                      Metode bayar
                    </label>
                    <select
                      value={metodeBayar}
                      onChange={(e) =>
                        setMetodeBayar(
                          e.target.value as 'qris' | 'transfer' | 'tunai',
                        )
                      }
                      className="mt-1.5 h-[46px] w-full rounded-[10px] border border-[#dde1d8] bg-white px-3.5 text-[14px] text-[#14231c] focus:border-[#1f4d36] focus:outline-none"
                    >
                      <option value="qris">QRIS</option>
                      <option value="transfer">Transfer Bank</option>
                      <option value="tunai">Tunai</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[14px] font-medium text-[#14231c]">
                      Bukti pembayaran (opsional)
                    </label>
                    <input
                      type="text"
                      value={buktiPembayaran}
                      onChange={(e) => setBuktiPembayaran(e.target.value)}
                      placeholder="Nomor referensi transaksi atau tautan bukti"
                      className="mt-1.5 h-[46px] w-full rounded-[10px] border border-[#dde1d8] bg-white px-3.5 text-[14px] text-[#14231c] placeholder:text-[#868e87] focus:border-[#1f4d36] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[14px] font-medium text-[#14231c]">
                  Catatan pembayaran
                </label>
                <textarea
                  rows={3}
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Catatan verifikasi admin (opsional)"
                  className="mt-1.5 w-full rounded-[10px] border border-[#dde1d8] bg-white p-3.5 text-[14px] text-[#14231c] placeholder:text-[#868e87] focus:border-[#1f4d36] focus:outline-none"
                />
              </div>

              {/* Riwayat Pembayaran */}
              <div>
                <p className="text-[13px] font-semibold uppercase tracking-[0.04em] text-[#566359]">
                  Riwayat pembayaran
                </p>
                {selectedItem.riwayat.length === 0 ? (
                  <p className="mt-2 text-[13px] text-[#566359]">
                    Belum ada riwayat pembayaran sebelumnya.
                  </p>
                ) : (
                  <div className="mt-2 divide-y divide-[#dde1d8] rounded-[10px] border border-[#dde1d8]">
                    {selectedItem.riwayat.slice(0, 5).map((hist) => (
                      <div
                        key={hist.id_pembayaran_member}
                        className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-[12px]"
                      >
                        <div>
                          <p className="font-semibold text-[#14231c]">
                            {formatPeriodeLabel(hist.periode)}
                          </p>
                          <p className="text-[#566359]">
                            {formatRupiah(hist.nominal)}
                            {hist.tanggal_bayar
                              ? ` • Dibayar ${formatFullDateId(hist.tanggal_bayar)}`
                              : ''}
                          </p>
                        </div>
                        {renderStatusBadge(hist.status)}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </form>

            <div className="flex gap-3 border-t border-[#dde1d8] px-6 py-4">
              <button
                type="button"
                disabled={isSaving}
                onClick={closeDrawer}
                className="h-[44px] flex-1 rounded-[10px] border border-[#dde1d8] bg-white px-4 text-[14px] font-medium text-[#14231c] hover:bg-[#f4f5f1]"
              >
                Batal
              </button>
              <button
                type="submit"
                form="update-payment-form"
                disabled={isSaving}
                className="h-[44px] flex-1 rounded-[10px] bg-[#1f4d36] px-4 text-[14px] font-semibold text-white hover:bg-[#173c2a] disabled:opacity-60"
              >
                {isSaving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
