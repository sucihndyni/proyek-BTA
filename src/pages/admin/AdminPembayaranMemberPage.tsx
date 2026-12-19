import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { X } from 'lucide-react';
import { AdminToast, type AdminToastState } from '../../components/admin/AdminToast';
import {
  getAdminPembayaranMemberProofUrl,
  isUploadedAdminPembayaranMemberProof,
  lihatPembayaranMember,
  simpanStatusPembayaran,
  uploadAdminPembayaranMemberProof,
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
const MAX_PROOF_SIZE_BYTES = 5 * 1024 * 1024;

const PAYMENT_STATUS_CARD_CLASSES: Record<
  AdminMemberPaymentItem['status'],
  string
> = {
  sudah_membayar: 'bg-[var(--color-green-bg)] text-[var(--color-green)] accent-[#1b6b3a]',
  belum_membayar: 'bg-[var(--color-amber-bg)] text-[var(--color-amber)] accent-[#8a5a00]',
  terlambat_membayar: 'bg-[var(--color-red-bg)] text-[var(--color-red)] accent-[#b42318]',
};

const PAYMENT_STATUS_SELECTED_BORDER: Record<
  AdminMemberPaymentItem['status'],
  string
> = {
  sudah_membayar: 'border-[#1b6b3a]',
  belum_membayar: 'border-[#8a5a00]',
  terlambat_membayar: 'border-[#b42318]',
};

const PAYMENT_STATUS_RADIO_CLASSES: Record<
  AdminMemberPaymentItem['status'],
  string
> = {
  sudah_membayar: 'accent-[#1b6b3a]',
  belum_membayar: 'accent-[#8a5a00]',
  terlambat_membayar: 'accent-[#b42318]',
};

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

function formatPaymentHistoryDate(dateValue: string): string {
  const date = new Date(`${dateValue.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return dateValue;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function renderStatusBadge(
  status: AdminMemberPaymentItem['status'],
): React.ReactNode {
  if (status === 'sudah_membayar') {
    return (
      <span className="inline-flex h-[36px] w-[147px] items-center justify-center rounded-[10px] bg-[#ddf1e4] px-[10px] text-[12px] font-normal text-[#1b6b3a]">
        Sudah Membayar
      </span>
    );
  }
  if (status === 'terlambat_membayar') {
    return (
      <span className="inline-flex h-[36px] w-[147px] items-center justify-center rounded-[10px] bg-[#fdecea] px-[10px] text-[12px] font-normal text-[#b42318]">
        Terlambat Membayar
      </span>
    );
  }
  return (
    <span className="inline-flex h-[36px] w-[147px] items-center justify-center rounded-[10px] bg-[#fff1d1] px-[10px] text-[12px] font-normal text-[#8a5a00]">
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
  const [metodeBayar, setMetodeBayar] = useState<
    'qris' | 'transfer' | 'tunai' | ''
  >('');
  const [buktiPembayaran, setBuktiPembayaran] = useState('');
  const [selectedProofFile, setSelectedProofFile] = useState<File | null>(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(null);
  const [isUploadingProof, setIsUploadingProof] = useState(false);
  const [catatan, setCatatan] = useState('');
  const [drawerError, setDrawerError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const proofInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!selectedProofFile) {
      setProofPreviewUrl(null);
      return;
    }

    const previewUrl = URL.createObjectURL(selectedProofFile);
    setProofPreviewUrl(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [selectedProofFile]);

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
      const response = await lihatPembayaranMember({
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
    setTanggalBayar(item.tanggal_bayar ? item.tanggal_bayar.slice(0, 10) : '');
    setMetodeBayar(item.metode_bayar ?? '');
    setBuktiPembayaran(item.bukti_pembayaran ?? '');
    setSelectedProofFile(null);
    setCatatan(item.catatan ?? '');
    setDrawerError('');
  };

  const closeDrawer = () => {
    setSelectedItem(null);
    setSelectedProofFile(null);
    setDrawerError('');
  };

  const handleProofFileChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;

    const extension = file.name.split('.').pop()?.toLowerCase();
    const expectedMime =
      extension === 'png'
        ? 'image/png'
        : extension === 'jpg' || extension === 'jpeg'
          ? 'image/jpeg'
          : null;
    if (!expectedMime || (file.type && file.type !== expectedMime)) {
      setSelectedProofFile(null);
      setDrawerError('Format bukti harus JPG, JPEG, atau PNG.');
      return;
    }
    if (file.size > MAX_PROOF_SIZE_BYTES) {
      setSelectedProofFile(null);
      setDrawerError('Ukuran bukti pembayaran maksimal 5 MiB.');
      return;
    }

    setDrawerError('');
    setSelectedProofFile(file);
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
      let savedProofReference = buktiPembayaran.trim() || null;
      if (selectedProofFile) {
        setIsUploadingProof(true);
        savedProofReference = await uploadAdminPembayaranMemberProof(
          selectedItem.id_pembayaran_member,
          selectedProofFile,
        );
        setBuktiPembayaran(savedProofReference);
        setSelectedItem((current) =>
          current ? { ...current, bukti_pembayaran: savedProofReference } : current,
        );
        setSelectedProofFile(null);
        setIsUploadingProof(false);
      }

      await simpanStatusPembayaran(selectedItem.id_pembayaran_member, {
        status: editStatus,
        tanggal_bayar: editStatus === 'sudah_membayar' ? tanggalBayar : null,
        metode_bayar:
          editStatus === 'sudah_membayar' && metodeBayar ? metodeBayar : null,
        bukti_pembayaran: savedProofReference,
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
      setIsUploadingProof(false);
      setIsSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1136px]">
      <AdminToast toast={toast} onClose={() => setToast(null)} />

      <div>
        <h1 className="m-0 text-[28px] font-semibold leading-[36px] text-[#1c2b24]">
          Pembayaran Member
        </h1>
        <p className="mb-0 mt-0 text-[14px] leading-[20px] text-[#566359]">
          Kelola iuran dan perbarui status pembayaran member.
        </p>
      </div>

      {/* 3 Summary Cards */}
      <div className="mt-6 flex flex-col gap-4 sm:flex-row">
        <div className="relative h-[80px] w-full rounded-[12px] border border-[#dde1d8] bg-white sm:w-[368px]">
          <p className="absolute left-[15px] top-[11px] m-0 text-[14px] font-semibold leading-[20px] text-[#566359]">Sudah Membayar</p>
          <p className="absolute left-[15px] top-[39px] m-0 text-[20px] font-semibold leading-[28px] text-[#1b6b3a]">
            {data?.summary.sudah_membayar ?? 0}
          </p>
          <p className="absolute left-[37px] top-[47px] m-0 text-[12px] leading-[16px] text-[#566359]">member</p>
        </div>

        <div className="relative h-[80px] w-full rounded-[12px] border border-[#dde1d8] bg-white sm:w-[368px]">
          <p className="absolute left-[15px] top-[11px] m-0 text-[14px] font-semibold leading-[20px] text-[#566359]">Belum Membayar</p>
          <p className="absolute left-[15px] top-[39px] m-0 text-[20px] font-semibold leading-[28px] text-[#8a5a00]">
            {data?.summary.belum_membayar ?? 0}
          </p>
          <p className="absolute left-[36px] top-[47px] m-0 text-[12px] leading-[16px] text-[#566359]">member</p>
        </div>

        <div className="relative h-[80px] w-full rounded-[12px] border border-[#dde1d8] bg-white sm:w-[368px]">
          <p className="absolute left-[15px] top-[11px] m-0 text-[14px] font-semibold leading-[20px] text-[#566359]">Terlambat Membayar</p>
          <p className="absolute left-[15px] top-[39px] m-0 text-[20px] font-semibold leading-[28px] text-[#b42318]">
            {data?.summary.terlambat_membayar ?? 0}
          </p>
          <p className="absolute left-[36px] top-[47px] m-0 text-[12px] leading-[16px] text-[#566359]">member</p>
        </div>
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative w-full lg:w-[348px]">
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
            placeholder="Cari nama member atau nomor kontak"
            className="h-[48px] w-full rounded-[10px] border border-[#dde1d8] bg-white pl-11 pr-4 text-[14px] text-[#566359] placeholder:text-[#566359] focus:border-[#1f4d36] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:ml-auto lg:flex">
          <select
            aria-label="Filter status pembayaran"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="h-[48px] rounded-[10px] border border-[#dde1d8] bg-white px-4 text-[14px] text-[#566359] focus:border-[#1f4d36] focus:outline-none lg:w-[232px]"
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
            className="h-[48px] rounded-[10px] border border-[#dde1d8] bg-white px-4 text-[14px] text-[#566359] focus:border-[#1f4d36] focus:outline-none lg:w-[232px]"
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

      <p className="mb-0 mt-4 text-[13px] leading-[20px] text-[#566359]">
        Perbarui status pembayaran dengan mengklik baris member.
      </p>

      {errorMessage && (
        <div className="mt-4 rounded-[12px] border border-[#f5c2c0] bg-[#fdecea] px-5 py-4 text-[14px] text-[#b42318]">
          {errorMessage}
        </div>
      )}

      {/* Table */}
      <div className="mt-4 h-[552px] overflow-hidden rounded-[12px] border border-[#dde1d8] bg-white">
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
              <table className="w-full table-fixed border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#dde1d8] bg-[#f4f5f1]">
                    <th className="h-[47px] w-[276px] px-6 py-0 text-[14px] font-semibold text-[#566359]">
                      Nama Member
                    </th>
                    <th className="h-[47px] w-[224px] px-6 py-0 text-[14px] font-semibold text-[#566359]">
                      Nomor Kontak
                    </th>
                    <th className="h-[47px] w-[180px] px-6 py-0 text-[14px] font-semibold text-[#566359]">
                      Periode
                    </th>
                    <th className="h-[47px] w-[180px] px-6 py-0 text-[14px] font-semibold text-[#566359]">
                      Nominal
                    </th>
                    <th className="h-[47px] w-[276px] px-0 py-0 text-[14px] font-semibold text-[#566359]">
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
                      <td className="h-[56px] px-6 py-0">
                        <p className="m-0 text-[14px] font-semibold leading-[20px] text-[#14231c]">
                          {item.nama_member}
                        </p>
                        <p className="mt-0.5 mb-0 text-[12px] leading-[16px] text-[#566359]">
                          {item.nama_penanggung_jawab}
                        </p>
                      </td>
                      <td className="h-[56px] px-6 py-0 text-[14px] text-[#566359]">
                        {item.kontak}
                      </td>
                      <td className="h-[56px] px-6 py-0 text-[14px] text-[#14231c]">
                        {formatPeriodeLabel(item.periode)}
                      </td>
                      <td className="h-[56px] px-6 py-0 text-[14px] font-normal text-[#14231c]">
                        {formatRupiah(item.nominal)}
                      </td>
                      <td className="h-[56px] px-0 py-0">
                        {renderStatusBadge(item.status)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex h-[48px] flex-col gap-3 border-t border-[#dde1d8] bg-[#fafaf8] px-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="m-0 text-[12px] text-[#566359]">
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
            className="flex h-full w-full max-w-[400px] flex-col bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#dde1d8] px-6 py-5">
              <h2 className="text-[18px] font-semibold text-[#14231c]">
                Perbarui Status Pembayaran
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
                  Nama member
                </p>
                <p className="mt-1.5 text-[15px] font-semibold text-[#14231c]">
                  {selectedItem.nama_member} • {selectedItem.nama_penanggung_jawab}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[#dde1d8] pt-3">
                  <div>
                    <p className="text-[11px] text-[#566359]">Periode iuran</p>
                    <p className="mt-1 text-[13px] text-[#14231c]">
                      {formatPeriodeLabel(selectedItem.periode)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#566359]">Nominal</p>
                    <p className="mt-1 text-[13px] font-semibold text-[#14231c]">
                      {formatRupiah(selectedItem.nominal)}
                    </p>
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between gap-3 text-[12px]">
                  <span className="text-[#566359]">Jatuh tempo</span>
                  <span className="text-right text-[#14231c]">
                    {formatFullDateId(selectedItem.jatuh_tempo)}
                  </span>
                </div>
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
                        PAYMENT_STATUS_CARD_CLASSES[option.value]
                      } ${
                        editStatus === option.value
                          ? `font-semibold ring-1 ring-current ${PAYMENT_STATUS_SELECTED_BORDER[option.value]}`
                          : 'border-transparent'
                      }`}
                    >
                      <input
                            type="radio"
                            name="status_pembayaran_member"
                            value={option.value}
                            checked={editStatus === option.value}
                            onChange={() => setEditStatus(option.value)}
                            className={`h-4 w-4 ${PAYMENT_STATUS_RADIO_CLASSES[option.value]}`}
                      />
                      <span>{option.label}</span>
                    </label>
                  ))}
                </div>
              </div>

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
                <p className="mt-1 text-[12px] text-[#566359]">
                  Wajib diisi jika status Sudah Membayar.
                </p>
              </div>

              <div>
                <label className="block text-[14px] font-medium text-[#14231c]">
                  Metode bayar
                </label>
                <select
                  value={metodeBayar}
                  onChange={(e) =>
                    setMetodeBayar(e.target.value as typeof metodeBayar)
                  }
                  className="mt-1.5 h-[46px] w-full rounded-[10px] border border-[#dde1d8] bg-white px-3.5 text-[14px] text-[#14231c] focus:border-[#1f4d36] focus:outline-none"
                >
                  <option value="">Pilih metode: QRIS, Transfer, atau Tunai</option>
                  <option value="qris">QRIS</option>
                  <option value="transfer">Transfer Bank</option>
                  <option value="tunai">Tunai</option>
                </select>
              </div>

              <div>
                <label className="block text-[14px] font-medium text-[#14231c]">
                  Bukti pembayaran
                </label>
                <input
                  ref={proofInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                  onChange={handleProofFileChange}
                  className="hidden"
                />
                <div className="mt-1.5">
                      {proofPreviewUrl ||
                      isUploadedAdminPembayaranMemberProof(
                        selectedItem.bukti_pembayaran,
                      ) ? (
                        <div className="flex items-center gap-3 rounded-[10px] border border-[#dde1d8] p-3">
                          <img
                            src={
                              proofPreviewUrl ??
                              getAdminPembayaranMemberProofUrl(
                                selectedItem.id_pembayaran_member,
                              )
                            }
                            alt="Preview bukti pembayaran"
                            className="h-16 w-16 rounded-[8px] border border-[#dde1d8] object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13px] font-medium text-[#14231c]">
                              {selectedProofFile?.name ?? 'Bukti tersimpan'}
                            </p>
                            <p className="text-[12px] text-[#566359]">
                              {selectedProofFile
                                ? `${(selectedProofFile.size / 1024).toFixed(0)} KB · belum diunggah`
                                : 'Bukti pembayaran tersimpan'}
                            </p>
                            <div className="mt-2 flex gap-3">
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => proofInputRef.current?.click()}
                                className="text-[12px] font-semibold text-[#1f4d36] hover:underline disabled:opacity-60"
                              >
                                Ganti gambar
                              </button>
                              {selectedProofFile && (
                                <button
                                  type="button"
                                  disabled={isSaving}
                                  onClick={() => setSelectedProofFile(null)}
                                  className="text-[12px] font-semibold text-[#b42318] hover:underline disabled:opacity-60"
                                >
                                  Hapus pilihan
                                </button>
                              )}
                          </div>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => proofInputRef.current?.click()}
                          className="flex min-h-[48px] w-full items-center justify-between rounded-[10px] border border-[#dde1d8] bg-white px-3.5 text-left text-[13px] text-[#566359] hover:bg-[#f4f5f1] disabled:opacity-60"
                        >
                          <span>Unggah file bukti (JPG, JPEG, atau PNG)</span>
                          <span className="font-semibold text-[#1f4d36]">Pilih gambar</span>
                        </button>
                      )}
                      <p className="mt-1.5 text-[12px] text-[#868e87]">
                        Format JPG, JPEG, atau PNG. Maksimal 5 MiB.
                      </p>
                      {!isUploadedAdminPembayaranMemberProof(
                        selectedItem.bukti_pembayaran,
                      ) &&
                        buktiPembayaran && (
                          <p className="mt-1 break-all text-[12px] text-[#566359]">
                            Referensi sebelumnya: {buktiPembayaran}
                          </p>
                        )}
                    </div>
                  </div>
              </div>

              <div>
                <label className="block text-[14px] font-medium text-[#14231c]">
                  Catatan (opsional)
                </label>
                <textarea
                  rows={3}
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Contoh: dibayar tunai di kasir"
                  className="mt-1.5 w-full rounded-[10px] border border-[#dde1d8] bg-white p-3.5 text-[14px] text-[#14231c] placeholder:text-[#868e87] focus:border-[#1f4d36] focus:outline-none"
                />
                <p className="mt-3 text-center text-[11px] text-[#868e87]">
                  Dicatat oleh:{' '}
                  {selectedItem.nama_admin_pencatat ?? 'Administrator (otomatis)'}
                </p>
                <p className="mt-2 text-center text-[11px] text-[#868e87]">
                  Pastikan pembayaran sudah diverifikasi sebelum menyimpan.
                </p>
              </div>

              {/* Riwayat Pembayaran */}
              <div>
                <p className="text-[13px] font-semibold text-[#14231c]">
                  Riwayat 3 pembayaran terakhir
                </p>
                {selectedItem.riwayat.length === 0 ? (
                  <div className="mt-2 rounded-[10px] bg-[#f4f5f1] px-3.5 py-4 text-[13px] text-[#566359]">
                    Belum ada riwayat pembayaran dalam 3 bulan terakhir.
                  </div>
                ) : (
                  <div className="mt-2">
                    {selectedItem.riwayat.slice(0, 3).map((hist) => (
                      <div
                        key={hist.id_pembayaran_member}
                        className="border-b border-[#dde1d8] py-2.5 last:border-0"
                      >
                        <div className="flex items-center justify-between gap-3 text-[12px]">
                          <p className="font-medium text-[#14231c]">
                            {formatPeriodeLabel(hist.periode)}
                          </p>
                          <span className="font-medium text-[#14231c]">
                            {formatRupiah(hist.nominal)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="text-[#566359]">
                            {hist.tanggal_bayar
                              ? `Dibayar ${formatPaymentHistoryDate(hist.tanggal_bayar)}`
                              : 'Belum ada tanggal bayar'}
                          </span>
                          {renderStatusBadge(hist.status)}
                        </div>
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
                {isUploadingProof
                  ? 'Mengunggah bukti...'
                  : isSaving
                    ? 'Menyimpan...'
                    : 'Simpan'}
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
