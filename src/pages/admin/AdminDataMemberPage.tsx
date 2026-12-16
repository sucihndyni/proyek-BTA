import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { MoreHorizontal, Plus, Trash2 } from 'lucide-react';
import { AdminToast, type AdminToastState } from '../../components/admin/AdminToast';
import {
  createAdminMember,
  fetchAdminMembers,
  toggleAdminMemberStatus,
  updateAdminMember,
} from '../../services/adminApi';
import type { AdminMemberItem, AdminMemberListResponse } from '../../types/admin';

interface AdminDataMemberPageProps {
  onNotificationsUpdated?: () => Promise<void> | void;
}

interface ScheduleDraftRow {
  key: string;
  id_lapangan: number;
  id_jadwal: number | '';
}

interface MemberFormState {
  nama_member: string;
  jenis_member: 'klub' | 'perorangan' | 'instansi';
  nama_penanggung_jawab: string;
  kontak: string;
  tanggal_bergabung: string;
  iuran_bulanan: string;
  jadwalRows: ScheduleDraftRow[];
}

const PAGE_SIZE = 8;

const JENIS_LABEL: Record<AdminMemberItem['jenis_member'], string> = {
  klub: 'Klub',
  perorangan: 'Perorangan',
  instansi: 'Instansi',
};

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const AdminDataMemberPage: React.FC<AdminDataMemberPageProps> = ({
  onNotificationsUpdated,
}) => {
  const [data, setData] = useState<AdminMemberListResponse | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [toast, setToast] = useState<AdminToastState | null>(null);

  // Action menu & confirmation modal
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [statusTarget, setStatusTarget] = useState<AdminMemberItem | null>(null);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);

  // Form mode: null = list view, 'create' = add, AdminMemberItem = edit
  const [formMode, setFormMode] = useState<'create' | AdminMemberItem | null>(null);
  const [form, setForm] = useState<MemberFormState>({
    nama_member: '',
    jenis_member: 'klub',
    nama_penanggung_jawab: '',
    kontak: '',
    tanggal_bergabung: todayIso(),
    iuran_bulanan: '',
    jadwalRows: [],
  });
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput);
      setCurrentPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadMembers = useCallback(async (query = debouncedQuery) => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const response = await fetchAdminMembers(query);
      setData(response);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Gagal memuat daftar member.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [debouncedQuery]);

  useEffect(() => {
    void loadMembers(debouncedQuery);
  }, [debouncedQuery, loadMembers]);

  useEffect(() => {
    const closeMenu = () => setOpenMenuId(null);
    if (openMenuId !== null) {
      window.addEventListener('click', closeMenu);
      return () => window.removeEventListener('click', closeMenu);
    }
    return undefined;
  }, [openMenuId]);

  const members = data?.members ?? [];
  const totalPages = Math.max(1, Math.ceil(members.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedMembers = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return members.slice(start, start + PAGE_SIZE);
  }, [members, safePage]);

  const openCreateForm = () => {
    const defaultLapanganId = data?.lapangan[0]?.id_lapangan ?? 1;
    setForm({
      nama_member: '',
      jenis_member: 'klub',
      nama_penanggung_jawab: '',
      kontak: '',
      tanggal_bergabung: todayIso(),
      iuran_bulanan: '',
      jadwalRows: [
        {
          key: `row-${Date.now()}`,
          id_lapangan: defaultLapanganId,
          id_jadwal: '',
        },
      ],
    });
    setFormError('');
    setFormMode('create');
  };

  const openEditForm = (member: AdminMemberItem) => {
    const defaultLapanganId = data?.lapangan[0]?.id_lapangan ?? 1;
    setForm({
      nama_member: member.nama_member,
      jenis_member: member.jenis_member,
      nama_penanggung_jawab: member.nama_penanggung_jawab,
      kontak: member.kontak,
      tanggal_bergabung: member.tanggal_bergabung.slice(0, 10),
      iuran_bulanan: String(member.iuran_bulanan),
      jadwalRows:
        member.jadwal.length > 0
          ? member.jadwal.map((slot, index) => ({
              key: `edit-${slot.id_jadwal}-${index}`,
              id_lapangan: slot.id_lapangan,
              id_jadwal: slot.id_jadwal,
            }))
          : [
              {
                key: `edit-empty-${Date.now()}`,
                id_lapangan: defaultLapanganId,
                id_jadwal: '',
              },
            ],
    });
    setFormError('');
    setFormMode(member);
    setOpenMenuId(null);
  };

  const addScheduleRow = () => {
    const defaultLapanganId = data?.lapangan[0]?.id_lapangan ?? 1;
    setForm((prev) => ({
      ...prev,
      jadwalRows: [
        ...prev.jadwalRows,
        {
          key: `row-${Date.now()}-${prev.jadwalRows.length}`,
          id_lapangan: defaultLapanganId,
          id_jadwal: '',
        },
      ],
    }));
  };

  const removeScheduleRow = (key: string) => {
    setForm((prev) => ({
      ...prev,
      jadwalRows: prev.jadwalRows.filter((row) => row.key !== key),
    }));
  };

  const handleSubmitForm = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError('');

    if (!form.nama_member.trim()) {
      setFormError('Nama member wajib diisi.');
      return;
    }
    if (!form.nama_penanggung_jawab.trim()) {
      setFormError('Nama penanggung jawab wajib diisi.');
      return;
    }
    const cleanPhone = form.kontak.replace(/\s+/g, '');
    if (!cleanPhone || cleanPhone.length < 8) {
      setFormError('Nomor kontak (WhatsApp) minimal 8 digit.');
      return;
    }
    if (!form.tanggal_bergabung) {
      setFormError('Tanggal bergabung wajib diisi.');
      return;
    }
    const iuran = Number(form.iuran_bulanan);
    if (!Number.isFinite(iuran) || iuran <= 0) {
      setFormError('Iuran bulanan harus lebih dari Rp 0.');
      return;
    }

    const chosenJadwalIds = form.jadwalRows
      .map((row) => row.id_jadwal)
      .filter((val): val is number => typeof val === 'number');

    const hasIncompleteRow = form.jadwalRows.some(
      (row) => row.id_jadwal === '' && form.jadwalRows.length > 1,
    );
    if (hasIncompleteRow) {
      setFormError('Pilih slot jadwal pada setiap baris atau hapus baris yang kosong.');
      return;
    }

    if (new Set(chosenJadwalIds).size !== chosenJadwalIds.length) {
      setFormError('Terdapat pilihan slot jadwal yang duplikat.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        nama_member: form.nama_member.trim(),
        jenis_member: form.jenis_member,
        nama_penanggung_jawab: form.nama_penanggung_jawab.trim(),
        kontak: cleanPhone,
        tanggal_bergabung: form.tanggal_bergabung,
        iuran_bulanan: iuran,
        jadwal_ids: chosenJadwalIds,
      };

      if (formMode === 'create') {
        await createAdminMember(payload);
        setToast({ type: 'success', message: 'Member baru berhasil ditambahkan.' });
      } else if (formMode) {
        await updateAdminMember(formMode.id_member, payload);
        setToast({ type: 'success', message: 'Data member berhasil diperbarui.' });
      }

      setFormMode(null);
      await loadMembers(debouncedQuery);
      await onNotificationsUpdated?.();
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Gagal menyimpan data member.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmToggleStatus = async () => {
    if (!statusTarget) return;
    setIsTogglingStatus(true);
    const nextStatus = statusTarget.status === 'aktif' ? 'nonaktif' : 'aktif';
    try {
      await toggleAdminMemberStatus(statusTarget.id_member, nextStatus);
      setToast({
        type: 'success',
        message:
          nextStatus === 'nonaktif'
            ? `${statusTarget.nama_member} berhasil dinonaktifkan.`
            : `${statusTarget.nama_member} berhasil diaktifkan kembali.`,
      });
      setStatusTarget(null);
      await loadMembers(debouncedQuery);
      await onNotificationsUpdated?.();
    } catch (error) {
      setToast({
        type: 'error',
        message:
          error instanceof Error ? error.message : 'Gagal memperbarui status member.',
      });
    } finally {
      setIsTogglingStatus(false);
    }
  };

  if (formMode !== null) {
    const editingId = formMode === 'create' ? null : formMode.id_member;
    const selectedOtherIds = (currentKey: string) =>
      new Set(
        form.jadwalRows
          .filter((row) => row.key !== currentKey && typeof row.id_jadwal === 'number')
          .map((row) => row.id_jadwal as number),
      );

    return (
      <div className="mx-auto max-w-[1136px]">
        <AdminToast toast={toast} onClose={() => setToast(null)} />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-[26px] font-semibold leading-[1.2] tracking-[-0.02em] text-[#14231c] md:text-[28px]">
              {formMode === 'create' ? 'Tambah Member' : 'Ubah Data Member'}
            </h1>
            <p className="mt-1 text-[14px] text-[#566359]">
              Lengkapi informasi keanggotaan dan jadwal penyewaan rutin lapangan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFormMode(null)}
            className="inline-flex h-[42px] items-center rounded-[10px] border border-[#dde1d8] bg-white px-4 text-[13px] font-medium text-[#14231c] hover:bg-[#f4f5f1]"
          >
            Kembali ke Daftar
          </button>
        </div>

        <form
          onSubmit={(e) => void handleSubmitForm(e)}
          className="mt-6 rounded-[12px] border border-[#dde1d8] bg-white p-6 md:p-8"
        >
          <h2 className="text-[16px] font-semibold text-[#14231c]">Formulir member</h2>

          {formError && (
            <div
              role="alert"
              className="mt-4 rounded-[10px] border border-[#f5c2c0] bg-[#fdecea] px-4 py-3 text-[13px] text-[#b42318]"
            >
              {formError}
            </div>
          )}

          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label className="block text-[14px] font-medium text-[#14231c]">
                Nama Member
              </label>
              <input
                type="text"
                value={form.nama_member}
                onChange={(e) => setForm((p) => ({ ...p, nama_member: e.target.value }))}
                placeholder="Contoh: Klub Tenis Nusantara"
                className="mt-1.5 h-[48px] w-full rounded-[10px] border border-[#dde1d8] bg-white px-4 text-[14px] text-[#14231c] placeholder:text-[#868e87] focus:border-[#1f4d36] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[14px] font-medium text-[#14231c]">
                Jenis Member
              </label>
              <select
                value={form.jenis_member}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    jenis_member: e.target.value as MemberFormState['jenis_member'],
                  }))
                }
                className="mt-1.5 h-[48px] w-full rounded-[10px] border border-[#dde1d8] bg-white px-4 text-[14px] text-[#14231c] focus:border-[#1f4d36] focus:outline-none"
              >
                <option value="klub">Klub</option>
                <option value="perorangan">Perorangan</option>
                <option value="instansi">Instansi</option>
              </select>
            </div>

            <div>
              <label className="block text-[14px] font-medium text-[#14231c]">
                Nama Penanggung Jawab
              </label>
              <input
                type="text"
                value={form.nama_penanggung_jawab}
                onChange={(e) =>
                  setForm((p) => ({ ...p, nama_penanggung_jawab: e.target.value }))
                }
                placeholder="Nama lengkap penanggung jawab"
                className="mt-1.5 h-[48px] w-full rounded-[10px] border border-[#dde1d8] bg-white px-4 text-[14px] text-[#14231c] placeholder:text-[#868e87] focus:border-[#1f4d36] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[14px] font-medium text-[#14231c]">
                Nomor Kontak (WhatsApp)
              </label>
              <input
                type="text"
                value={form.kontak}
                onChange={(e) => setForm((p) => ({ ...p, kontak: e.target.value }))}
                placeholder="08xxxxxxxxxx"
                className="mt-1.5 h-[48px] w-full rounded-[10px] border border-[#dde1d8] bg-white px-4 text-[14px] text-[#14231c] placeholder:text-[#868e87] focus:border-[#1f4d36] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[14px] font-medium text-[#14231c]">
                Tanggal Bergabung
              </label>
              <input
                type="date"
                value={form.tanggal_bergabung}
                onChange={(e) =>
                  setForm((p) => ({ ...p, tanggal_bergabung: e.target.value }))
                }
                className="mt-1.5 h-[48px] w-full rounded-[10px] border border-[#dde1d8] bg-white px-4 text-[14px] text-[#14231c] focus:border-[#1f4d36] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[14px] font-medium text-[#14231c]">
                Iuran Bulanan (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                value={form.iuran_bulanan}
                onChange={(e) => setForm((p) => ({ ...p, iuran_bulanan: e.target.value }))}
                placeholder="Contoh: 1500000"
                className="mt-1.5 h-[48px] w-full rounded-[10px] border border-[#dde1d8] bg-white px-4 text-[14px] text-[#14231c] placeholder:text-[#868e87] focus:border-[#1f4d36] focus:outline-none"
              />
            </div>
          </div>

          {/* Jadwal Penyewaan */}
          <div className="mt-8 border-t border-[#dde1d8] pt-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-[15px] font-semibold text-[#14231c]">
                  Jadwal Penyewaan
                </h3>
                <p className="mt-0.5 text-[13px] text-[#566359]">
                  Tambahkan jadwal slot rutin mingguan untuk member ini.
                </p>
              </div>
              <button
                type="button"
                onClick={addScheduleRow}
                className="inline-flex h-[40px] items-center gap-1.5 rounded-[10px] border border-[#dde1d8] bg-[#f4f5f1] px-4 text-[13px] font-semibold text-[#14231c] hover:bg-[#e9ece4]"
              >
                <Plus className="h-4 w-4" />
                Tambah Jadwal
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {form.jadwalRows.length === 0 && (
                <p className="rounded-[10px] border border-dashed border-[#dde1d8] px-4 py-4 text-[13px] text-[#566359]">
                  Belum ada jadwal penyewaan dipilih. Klik &ldquo;Tambah Jadwal&rdquo; jika ingin menambahkan slot rutin.
                </p>
              )}

              {form.jadwalRows.map((row) => {
                const chosenElsewhere = selectedOtherIds(row.key);
                const courtOptions = (data?.jadwal_options ?? []).filter(
                  (opt) => opt.id_lapangan === row.id_lapangan,
                );

                return (
                  <div
                    key={row.key}
                    className="grid grid-cols-1 gap-3 rounded-[10px] border border-[#dde1d8] bg-[#fafaf8] p-3 md:grid-cols-[1fr_1.4fr_auto] md:items-center"
                  >
                    <select
                      aria-label="Lapangan"
                      value={row.id_lapangan}
                      onChange={(e) => {
                        const nextLap = Number(e.target.value);
                        setForm((prev) => ({
                          ...prev,
                          jadwalRows: prev.jadwalRows.map((item) =>
                            item.key === row.key
                              ? { ...item, id_lapangan: nextLap, id_jadwal: '' }
                              : item,
                          ),
                        }));
                      }}
                      className="h-[44px] w-full rounded-[10px] border border-[#dde1d8] bg-white px-3.5 text-[14px] text-[#14231c] focus:border-[#1f4d36] focus:outline-none"
                    >
                      {(data?.lapangan ?? []).map((lap) => (
                        <option key={lap.id_lapangan} value={lap.id_lapangan}>
                          {lap.nama_lapangan}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Jadwal"
                      value={row.id_jadwal}
                      onChange={(e) => {
                        const nextId = e.target.value ? Number(e.target.value) : '';
                        setForm((prev) => ({
                          ...prev,
                          jadwalRows: prev.jadwalRows.map((item) =>
                            item.key === row.key
                              ? { ...item, id_jadwal: nextId }
                              : item,
                          ),
                        }));
                      }}
                      className="h-[44px] w-full rounded-[10px] border border-[#dde1d8] bg-white px-3.5 text-[14px] text-[#14231c] focus:border-[#1f4d36] focus:outline-none"
                    >
                      <option value="">Pilih hari &amp; sesi</option>
                      {courtOptions.map((opt) => {
                        const usedByAnotherMember =
                          opt.status === 'terisi_member' &&
                          opt.id_member !== null &&
                          opt.id_member !== editingId;
                        const disabled =
                          usedByAnotherMember || chosenElsewhere.has(opt.id_jadwal);
                        return (
                          <option
                            key={opt.id_jadwal}
                            value={opt.id_jadwal}
                            disabled={disabled}
                          >
                            {opt.hari} • {opt.nama_sesi}
                            {usedByAnotherMember ? ' (Sudah terisi member)' : ''}
                          </option>
                        );
                      })}
                    </select>

                    <button
                      type="button"
                      onClick={() => removeScheduleRow(row.key)}
                      className="inline-flex h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-[#f5c2c0] bg-white px-3.5 text-[13px] font-medium text-[#b42318] hover:bg-[#fdecea]"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>Hapus jadwal</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-8 flex flex-col-reverse gap-3 border-t border-[#dde1d8] pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setFormMode(null)}
              disabled={isSubmitting}
              className="inline-flex h-[46px] items-center justify-center rounded-[10px] border border-[#dde1d8] bg-white px-5 text-[14px] font-medium text-[#14231c] hover:bg-[#f4f5f1]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-[46px] items-center justify-center rounded-[10px] bg-[#1f4d36] px-6 text-[14px] font-semibold text-white hover:bg-[#173c2a] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1136px]">
      <AdminToast toast={toast} onClose={() => setToast(null)} />

      <div>
        <h1 className="text-[26px] font-semibold leading-[1.2] tracking-[-0.02em] text-[#14231c] md:text-[28px]">
          Data Member
        </h1>
        <p className="mt-1 text-[14px] text-[#566359]">
          Kelola informasi dan status keanggotaan member.
        </p>
      </div>

      {/* Toolbar */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-[380px]">
          <img
            src="/assets/icon-search.svg"
            alt=""
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 opacity-70"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari nama member atau nomor kontak"
            className="h-[48px] w-full rounded-[10px] border border-[#dde1d8] bg-white pl-11 pr-4 text-[14px] text-[#14231c] placeholder:text-[#868e87] focus:border-[#1f4d36] focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex h-[48px] shrink-0 items-center justify-center gap-2 rounded-[10px] bg-[#1f4d36] px-5 text-[14px] font-semibold text-white transition hover:bg-[#173c2a]"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Member</span>
        </button>
      </div>

      {errorMessage && (
        <div className="mt-5 rounded-[12px] border border-[#f5c2c0] bg-[#fdecea] px-5 py-4 text-[14px] text-[#b42318]">
          {errorMessage}
        </div>
      )}

      {/* Table Card */}
      <div className="mt-5 overflow-hidden rounded-[12px] border border-[#dde1d8] bg-white">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="h-12 animate-pulse rounded-[8px] bg-[#f4f5f1]" />
            ))}
          </div>
        ) : paginatedMembers.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-[14px] text-[#566359]">
              {searchInput.trim()
                ? `Tidak ada member yang cocok dengan "${searchInput.trim()}".`
                : 'Belum ada data member terdaftar.'}
            </p>
            {searchInput.trim() && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="mt-4 inline-flex h-[40px] items-center rounded-[10px] border border-[#dde1d8] bg-white px-4 text-[13px] font-medium text-[#14231c] hover:bg-[#f4f5f1]"
              >
                Tampilkan semua member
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
                      Jenis
                    </th>
                    <th className="px-6 py-3.5 text-[12px] font-medium text-[#566359]">
                      Penanggung Jawab
                    </th>
                    <th className="px-6 py-3.5 text-[12px] font-medium text-[#566359]">
                      Nomor Kontak
                    </th>
                    <th className="px-6 py-3.5 text-[12px] font-medium text-[#566359]">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dde1d8]">
                  {paginatedMembers.map((member) => (
                    <tr
                      key={member.id_member}
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenMenuId((prev) =>
                          prev === member.id_member ? null : member.id_member,
                        );
                      }}
                      className="cursor-pointer transition hover:bg-[#fafaf8]"
                    >
                      <td className="px-6 py-4 text-[14px] font-semibold text-[#14231c]">
                        {member.nama_member}
                      </td>
                      <td className="px-6 py-4 text-[14px] text-[#566359]">
                        {JENIS_LABEL[member.jenis_member]}
                      </td>
                      <td className="px-6 py-4 text-[14px] text-[#14231c]">
                        {member.nama_penanggung_jawab}
                      </td>
                      <td className="px-6 py-4 text-[14px] text-[#566359]">
                        {member.kontak}
                      </td>
                      <td className="relative px-6 py-4">
                        <div className="flex items-center justify-between gap-2">
                          {member.status === 'aktif' ? (
                            <span className="inline-flex items-center rounded-[8px] bg-[#ddf1e4] px-3 py-1 text-[12px] font-medium text-[#1b6b3a]">
                              Aktif
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-[8px] bg-[#e7e4db] px-3 py-1 text-[12px] font-medium text-[#4a5249]">
                              Nonaktif
                            </span>
                          )}
                          <button
                            type="button"
                            aria-label={`Aksi untuk ${member.nama_member}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuId((prev) =>
                                prev === member.id_member ? null : member.id_member,
                              );
                            }}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] text-[#566359] opacity-60 transition hover:bg-[#eef1ea] hover:opacity-100"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                        </div>

                        {openMenuId === member.id_member && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="absolute right-6 top-12 z-20 w-44 rounded-[12px] border border-[#dde1d8] bg-white py-1.5 text-left shadow-lg"
                          >
                            <button
                              type="button"
                              onClick={() => openEditForm(member)}
                              className="block w-full px-4 py-2.5 text-left text-[13px] font-medium text-[#14231c] hover:bg-[#f4f5f1]"
                            >
                              Ubah
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setStatusTarget(member);
                              }}
                              className={`block w-full px-4 py-2.5 text-left text-[13px] font-medium hover:bg-[#f4f5f1] ${
                                member.status === 'aktif'
                                  ? 'text-[#b42318]'
                                  : 'text-[#1b6b3a]'
                              }`}
                            >
                              {member.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-3 border-t border-[#dde1d8] bg-[#fafaf8] px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[12px] text-[#566359]">
                Menampilkan {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, members.length)} dari {members.length} member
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

      {/* Modal Konfirmasi Nonaktifkan / Aktifkan */}
      {statusTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d1914]/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-[440px] rounded-[12px] border border-[#dde1d8] bg-white p-6 shadow-xl">
            <h2 className="text-[18px] font-semibold text-[#14231c]">
              {statusTarget.status === 'aktif'
                ? 'Nonaktifkan member?'
                : 'Aktifkan member?'}
            </h2>
            <p className="mt-2 text-[14px] leading-[1.55] text-[#566359]">
              {statusTarget.status === 'aktif'
                ? `Menonaktifkan ${statusTarget.nama_member} akan melepaskan seluruh slot jadwal rutin yang ditempati member ini, sementara riwayat pembayaran tetap tersimpan.`
                : `${statusTarget.nama_member} akan diaktifkan kembali sebagai member resmi.`}
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={isTogglingStatus}
                onClick={() => setStatusTarget(null)}
                className="h-[42px] rounded-[10px] border border-[#dde1d8] bg-white px-4 text-[13px] font-medium text-[#14231c] hover:bg-[#f4f5f1]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isTogglingStatus}
                onClick={() => void handleConfirmToggleStatus()}
                className={`h-[42px] rounded-[10px] px-5 text-[13px] font-semibold text-white disabled:opacity-60 ${
                  statusTarget.status === 'aktif'
                    ? 'bg-[#b42318] hover:bg-[#931c13]'
                    : 'bg-[#1f4d36] hover:bg-[#173c2a]'
                }`}
              >
                {isTogglingStatus
                  ? 'Memproses...'
                  : statusTarget.status === 'aktif'
                    ? 'Nonaktifkan'
                    : 'Aktifkan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
