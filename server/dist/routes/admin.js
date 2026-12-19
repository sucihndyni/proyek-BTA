import { raw, Router, } from 'express';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../db.js';
import { verifyAdminPassword } from '../admin/password.js';
import { syncExpiredPendingPaymentsWithGateway } from './public.js';
import { ADMIN_COOKIE_NAME, ADMIN_COOKIE_PATH, ADMIN_SESSION_TTL_SECONDS, createAdminSessionToken, isAdminSessionConfigured, readAdminCookie, verifyAdminSessionToken, } from '../admin/session.js';
const databaseQuery = (text, values) => pool.query(text, values);
const DAYS_ORDER = [
    'senin',
    'selasa',
    'rabu',
    'kamis',
    'jumat',
    'sabtu',
    'minggu',
];
const MEMBER_PAYMENT_PROOF_MAX_BYTES = 5 * 1024 * 1024;
const MEMBER_PAYMENT_PROOF_DIRECTORY = fileURLToPath(new URL('../../uploads/member-payment-proofs/', import.meta.url));
const MEMBER_PAYMENT_PROOF_REFERENCE_PREFIX = 'bta-upload:';
export function validateMemberPaymentProof(contentType, file) {
    if (file.byteLength === 0 || file.byteLength > MEMBER_PAYMENT_PROOF_MAX_BYTES) {
        return null;
    }
    const normalizedType = contentType.split(';', 1)[0].trim().toLowerCase();
    const isPng = normalizedType === 'image/png' &&
        file.byteLength >= 8 &&
        Buffer.from(file.subarray(0, 8)).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    if (isPng)
        return { extension: 'png', mimeType: 'image/png' };
    const isJpeg = normalizedType === 'image/jpeg' &&
        file.byteLength >= 3 &&
        file[0] === 0xff &&
        file[1] === 0xd8 &&
        file[2] === 0xff;
    if (isJpeg)
        return { extension: 'jpg', mimeType: 'image/jpeg' };
    return null;
}
function getStoredMemberPaymentProofFilename(reference) {
    const match = /^bta-upload:(proof-[a-f0-9-]{36}\.(?:png|jpg))$/i.exec(reference ?? '');
    return match?.[1] ?? null;
}
async function removeStoredMemberPaymentProof(reference) {
    const filename = getStoredMemberPaymentProofFilename(reference);
    if (!filename)
        return;
    try {
        await unlink(join(MEMBER_PAYMENT_PROOF_DIRECTORY, filename));
    }
    catch (error) {
        if (error.code !== 'ENOENT') {
            console.warn('Gagal menghapus bukti pembayaran member lama:', error);
        }
    }
}
const memberPaymentProofBodyErrorHandler = (error, _request, response, next) => {
    if (error?.type === 'entity.too.large') {
        response.status(413).json({
            error: 'Ukuran bukti pembayaran maksimal 5 MiB.',
        });
        return;
    }
    next(error);
};
const BULAN_ID = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
];
function addDaysIso(dateStr, days) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + days));
    return dt.toISOString().slice(0, 10);
}
function getTodayIso() {
    // Gunakan zona waktu WIB (UTC+7)
    const now = new Date(Date.now() + 7 * 60 * 60 * 1000);
    return now.toISOString().slice(0, 10);
}
function getCurrentMondayIso() {
    const todayIso = getTodayIso();
    const [year, month, day] = todayIso.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    const jsDay = date.getUTCDay();
    date.setUTCDate(date.getUTCDate() - (jsDay === 0 ? 6 : jsDay - 1));
    return date.toISOString().slice(0, 10);
}
function getHariFromDateStr(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    const map = ['minggu', 'senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];
    return map[dt.getUTCDay()];
}
function formatMonthYearFromIso(periodeIso) {
    const [y, m] = periodeIso.split('-').map(Number);
    return `${BULAN_ID[(m || 1) - 1]} ${y}`;
}
export function periksaKelengkapanData(input) {
    return Object.entries(input).every(([key, value]) => {
        if (key === 'iuran_bulanan') {
            const numberValue = Number(value);
            return Number.isFinite(numberValue) && numberValue >= 0;
        }
        return typeof value === 'string' ? value.trim().length > 0 : value !== undefined && value !== null;
    });
}
export function periksaKeunikanData(namaMember, kontak, existingMembers) {
    const normalizedName = namaMember.trim().toLowerCase();
    const normalizedContact = kontak.trim();
    return !existingMembers.some((member) => member.nama_member?.trim().toLowerCase() === normalizedName ||
        member.kontak?.trim() === normalizedContact);
}
export function periksaBentrok(input) {
    return input.sudahTerisiMember || input.sedangDitahanPembayaran;
}
export function identifikasiMemberPerluDiingatkan(status) {
    return status === 'belum_membayar' || status === 'terlambat_membayar';
}
export function lihatDataMember(members) {
    return members;
}
export function ambilDaftarMember(members) {
    return members;
}
export function cariMember(members) {
    return members;
}
export function cariDataMember(members) {
    return members;
}
export function tampilkanDataMember(members) {
    return members;
}
export function lihatSemuaMember(members) {
    return members;
}
export function tampilkanPemberitahuanMemberTidakDitemukan(pesan) {
    return pesan;
}
export function tampilkanPesanDataWajibBelumLengkap(pesan) {
    return pesan;
}
export function tampilkanPeringatanDataDuplikat(pesan) {
    return pesan;
}
export function tampilkanKonfirmasiNonaktif(member) {
    return member;
}
export function konfirmasiNonaktifkanMember(member) {
    return member;
}
export function tampilkanNotifikasiBerhasil(hasil) {
    return hasil;
}
export function tambahMember(member) {
    return member;
}
export function simpanMember(member) {
    return member;
}
export function batalkanPengisian(member) {
    return member;
}
export function tampilkanPilihanTindakan(member) {
    return member;
}
export function nonaktifkanMember(member) {
    return member;
}
export function aktifkanMember(member) {
    return member;
}
export function ubahStatusMember(member) {
    return member;
}
export function ubahStatusSlot(slot) {
    return slot;
}
export function lihatJadwalPenyewaan(jadwal) {
    return jadwal;
}
export function ambilJadwalMingguan(jadwal) {
    return jadwal;
}
export function tampilkanJadwalMingguan(jadwal) {
    return jadwal;
}
export function pilihSlot(slot) {
    return slot;
}
export function tampilkanFormTambahSlot(slot) {
    return slot;
}
export function simpanSlot(slot) {
    return slot;
}
export function simpanJadwal(jadwal) {
    return jadwal;
}
export function lihatDetailPemesanan(pemesanan) {
    return pemesanan;
}
export function ambilDetailPemesan(pemesanan) {
    return pemesanan;
}
export function tampilkanDetailPemesanan(pemesanan) {
    return pemesanan;
}
export function tutupDetailPemesanan(pemesanan) {
    return pemesanan;
}
export function batalkanPesanan(pemesanan) {
    return pemesanan;
}
export function konfirmasiPembatalan(pembatalan) {
    return pembatalan;
}
export function catatPembatalan(pembatalan) {
    return pembatalan;
}
export function lihatPembayaranMember(pembayaran) {
    return pembayaran;
}
export function ambilDaftarPembayaran(pembayaran) {
    return pembayaran;
}
export function ambilDataPembayaran(pembayaran) {
    return pembayaran;
}
export function simpanStatusPembayaran(pembayaran) {
    return pembayaran;
}
export function batalkanPembaruan(pembayaran) {
    return pembayaran;
}
export function periksaStatusPembayaran(pembayaran) {
    return pembayaran;
}
export function simpanNotifikasi(notifikasi) {
    return notifikasi;
}
export function hapusDataNotifikasi(notifikasi) {
    return notifikasi;
}
export function tampilkanDaftarNotifikasi(notifikasi) {
    return notifikasi;
}
export function tampilkanRingkasanNotifikasi(notifikasi) {
    return notifikasi;
}
export function tampilkanPemberitahuanBerhasil(hasil) {
    return hasil;
}
export function ubahStatusPembayaran(pembayaran) {
    return pembayaran;
}
export function tampilkanInformasiPembayaran(pembayaran) {
    return pembayaran;
}
export function tampilkanDaftarPembayaran(pembayaran) {
    return pembayaran;
}
export function tampilkanStatusPembayaran(status) {
    return status;
}
export function ambilStatusPembayaran(payment) {
    return payment.status;
}
export function batalkanPerubahan(perubahan) {
    return perubahan;
}
export function perbaruiJadwalWebsite(jadwal) {
    return jadwal;
}
function getThreeMonthsBeforePeriod(periodeIso) {
    const [year, month] = periodeIso.split('-').map(Number);
    const start = new Date(Date.UTC(year, month - 1 - 3, 1));
    return start.toISOString().slice(0, 10);
}
export function selectRecentMemberPaymentHistory(history, current) {
    const earliestPeriod = getThreeMonthsBeforePeriod(current.periode);
    return history
        .filter((item) => item.id_pembayaran_member !== current.id_pembayaran_member &&
        item.periode < current.periode &&
        item.periode >= earliestPeriod)
        .slice(0, 3);
}
async function syncMissingNotifications() {
    // Pastikan setiap tagihan belum/terlambat membayar memiliki entri notifikasi
    const pendingRows = await pool.query(`SELECT pm.id_pembayaran_member, TO_CHAR(pm.periode, 'YYYY-MM-DD') AS periode, pm.status
     FROM pembayaran_member pm
     LEFT JOIN notifikasi n ON n.id_pembayaran_member = pm.id_pembayaran_member
     WHERE pm.status IN ('belum_membayar', 'terlambat_membayar') AND n.id_notifikasi IS NULL`);
    for (const row of pendingRows.rows) {
        const labelPeriode = formatMonthYearFromIso(row.periode);
        const pesan = row.status === 'terlambat_membayar'
            ? `Iuran ${labelPeriode} melewati jatuh tempo`
            : `Iuran ${labelPeriode} belum dibayar`;
        await pool.query(`INSERT INTO notifikasi (id_pembayaran_member, jenis, pesan)
       VALUES ($1, $2, $3)`, [row.id_pembayaran_member, row.status, pesan]);
    }
}
function setSessionCookie(response, token) {
    response.cookie(ADMIN_COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: ADMIN_COOKIE_PATH,
        maxAge: ADMIN_SESSION_TTL_SECONDS * 1000,
    });
}
function clearSessionCookie(response) {
    response.clearCookie(ADMIN_COOKIE_NAME, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: ADMIN_COOKIE_PATH,
    });
}
function createRequireAdmin(query) {
    return async (request, response, next) => {
        if (!isAdminSessionConfigured()) {
            response.status(503).json({
                error: 'Autentikasi administrator belum dikonfigurasi.',
            });
            return;
        }
        const token = readAdminCookie(request.headers.cookie);
        const session = token ? verifyAdminSessionToken(token) : null;
        if (!session) {
            response.status(401).json({ error: 'Sesi administrator tidak valid.' });
            return;
        }
        try {
            const result = await query(`SELECT id_admin, nama_lengkap, username
         FROM administrator
         WHERE id_admin = $1 AND aktif = 1`, [session.id_admin]);
            const admin = result.rows[0];
            if (!admin) {
                clearSessionCookie(response);
                response.status(401).json({ error: 'Sesi administrator tidak valid.' });
                return;
            }
            request.admin = {
                id_admin: admin.id_admin,
                nama_lengkap: admin.nama_lengkap,
                username: admin.username,
            };
            next();
        }
        catch (error) {
            console.error('Error memverifikasi sesi administrator:', error);
            response.status(503).json({
                error: 'Tidak dapat memverifikasi sesi administrator.',
            });
        }
    };
}
export function createAdminRouter(query = databaseQuery) {
    const router = Router();
    const requireAdmin = createRequireAdmin(query);
    router.post('/login', async (request, response) => {
        if (!isAdminSessionConfigured()) {
            response.status(503).json({
                error: 'Autentikasi administrator belum dikonfigurasi.',
            });
            return;
        }
        const username = typeof request.body?.username === 'string'
            ? request.body.username.trim()
            : '';
        const password = typeof request.body?.password === 'string'
            ? request.body.password
            : '';
        if (!username || !password) {
            response.status(401).json({ error: 'Username atau kata sandi tidak valid.' });
            return;
        }
        try {
            const result = await query(`SELECT id_admin, nama_lengkap, username, password_hash
         FROM administrator
         WHERE username = $1 AND aktif = 1
         LIMIT 1`, [username]);
            const admin = result.rows[0];
            const passwordMatches = admin?.password_hash !== undefined &&
                (await verifyAdminPassword(password, admin.password_hash));
            if (!admin || !passwordMatches) {
                response.status(401).json({
                    error: 'Username atau kata sandi tidak valid.',
                });
                return;
            }
            const identity = {
                id_admin: admin.id_admin,
                nama_lengkap: admin.nama_lengkap,
                username: admin.username,
            };
            setSessionCookie(response, createAdminSessionToken(identity));
            response.json({ admin: identity });
        }
        catch (error) {
            console.error('Error login administrator:', error);
            response.status(503).json({
                error: 'Login tidak dapat diproses karena layanan database tidak tersedia.',
            });
        }
    });
    router.get('/session', requireAdmin, (request, response) => {
        response.json({ admin: request.admin });
    });
    router.post('/logout', (_request, response) => {
        clearSessionCookie(response);
        response.status(204).end();
    });
    router.use(requireAdmin);
    // GET /api/admin/dashboard
    router.get('/dashboard', async (_request, response) => {
        try {
            await syncMissingNotifications();
            const todayIso = getTodayIso();
            const todayHari = getHariFromDateStr(todayIso);
            const [memberAktifRes, jadwalTodayRes, bookedTodayRes, paymentStatsRes, notifRes, notifCountRes,] = await Promise.all([
                pool.query("SELECT COUNT(*)::int AS total FROM member WHERE status = 'aktif'"),
                pool.query(`SELECT j.id_jadwal, j.status, l.nama_lapangan, s.nama_sesi, m.status AS member_status
           FROM jadwal_lapangan j
           JOIN lapangan l ON l.id_lapangan = j.id_lapangan AND l.aktif = 1
           JOIN sesi s ON s.id_sesi = j.id_sesi
           LEFT JOIN member m ON m.id_member = j.id_member
           WHERE j.hari = $1
           ORDER BY s.jam_mulai ASC, l.id_lapangan ASC`, [todayHari]),
                pool.query(`SELECT id_jadwal FROM pesanan WHERE tanggal_main = $1 AND status_pesanan = 'aktif'`, [todayIso]),
                pool.query(`SELECT
             COUNT(*) FILTER (WHERE status = 'belum_membayar')::int AS belum_membayar,
             COUNT(*) FILTER (WHERE status = 'terlambat_membayar')::int AS terlambat_membayar
           FROM pembayaran_member`),
                pool.query(`SELECT n.id_notifikasi, n.id_pembayaran_member, n.jenis, n.pesan,
                  TO_CHAR(pm.jatuh_tempo, 'YYYY-MM-DD') AS jatuh_tempo,
                  m.nama_member
           FROM notifikasi n
           JOIN pembayaran_member pm ON pm.id_pembayaran_member = n.id_pembayaran_member
           JOIN member m ON m.id_member = pm.id_member
           ORDER BY CASE WHEN n.jenis = 'terlambat_membayar' THEN 0 ELSE 1 END,
                    pm.jatuh_tempo ASC, n.id_notifikasi DESC
           LIMIT 5`),
                pool.query('SELECT COUNT(*)::int AS total FROM notifikasi'),
            ]);
            const bookedSet = new Set(bookedTodayRes.rows.map((r) => r.id_jadwal));
            const jadwalHariIni = jadwalTodayRes.rows.map((row) => {
                const occupied = (row.status === 'terisi_member' && row.member_status === 'aktif') ||
                    bookedSet.has(row.id_jadwal);
                return {
                    id_jadwal: row.id_jadwal,
                    nama_lapangan: row.nama_lapangan,
                    nama_sesi: row.nama_sesi,
                    status: occupied ? 'Terisi' : 'Tersedia',
                };
            });
            const slotTerisiHariIni = jadwalHariIni.filter((j) => j.status === 'Terisi').length;
            response.json({
                tanggal_hari_ini: todayIso,
                statistik: {
                    member_aktif: memberAktifRes.rows[0]?.total ?? 0,
                    slot_terisi_hari_ini: slotTerisiHariIni,
                    total_slot_hari_ini: jadwalHariIni.length,
                    belum_membayar: paymentStatsRes.rows[0]?.belum_membayar ?? 0,
                    terlambat_membayar: paymentStatsRes.rows[0]?.terlambat_membayar ?? 0,
                },
                jadwal_hari_ini: jadwalHariIni,
                notifikasi_pengingat: notifRes.rows,
                total_notifikasi: notifCountRes.rows[0]?.total ?? 0,
            });
        }
        catch (error) {
            console.error('Error GET /api/admin/dashboard:', error);
            response.status(500).json({ error: 'Gagal memuat ringkasan dashboard.' });
        }
    });
    // GET /api/admin/notifications/count
    router.get('/notifications/count', async (_request, response) => {
        try {
            await syncMissingNotifications();
            const countRes = await pool.query('SELECT COUNT(*)::int AS total FROM notifikasi');
            response.json({ count: countRes.rows[0]?.total ?? 0 });
        }
        catch (error) {
            console.error('Error GET /api/admin/notifications/count:', error);
            response.status(500).json({ error: 'Gagal memuat jumlah notifikasi.' });
        }
    });
    // GET /api/admin/notifikasi
    router.get('/notifikasi', async (_request, response) => {
        try {
            await syncMissingNotifications();
            const res = await pool.query(`SELECT n.id_notifikasi, n.id_pembayaran_member, n.jenis, n.pesan,
                pm.id_member, TO_CHAR(pm.periode, 'YYYY-MM-DD') AS periode,
                TO_CHAR(pm.jatuh_tempo, 'YYYY-MM-DD') AS jatuh_tempo,
                pm.nominal::float8 AS nominal,
                m.nama_member, m.nama_penanggung_jawab
         FROM notifikasi n
         JOIN pembayaran_member pm ON pm.id_pembayaran_member = n.id_pembayaran_member
         JOIN member m ON m.id_member = pm.id_member
         ORDER BY CASE WHEN n.jenis = 'terlambat_membayar' THEN 0 ELSE 1 END,
                  pm.jatuh_tempo ASC, n.id_notifikasi DESC`);
            response.json({ items: res.rows });
        }
        catch (error) {
            console.error('Error GET /api/admin/notifikasi:', error);
            response.status(500).json({ error: 'Gagal memuat daftar notifikasi.' });
        }
    });
    // GET /api/admin/members
    router.get('/members', async (request, response) => {
        const q = typeof request.query.q === 'string' ? request.query.q.trim() : '';
        try {
            const params = [];
            let whereClause = '';
            if (q) {
                params.push(`%${q}%`);
                whereClause = `WHERE m.nama_member ILIKE $1 OR m.kontak ILIKE $1 OR m.nama_penanggung_jawab ILIKE $1`;
            }
            const [membersRes, memberSchedulesRes, lapanganRes, sesiRes, allJadwalRes] = await Promise.all([
                pool.query(`SELECT m.id_member, m.nama_member, m.jenis_member, m.nama_penanggung_jawab,
                    m.kontak, TO_CHAR(m.tanggal_bergabung, 'YYYY-MM-DD') AS tanggal_bergabung,
                    m.iuran_bulanan::float8 AS iuran_bulanan, m.status
             FROM member m
             ${whereClause}
             ORDER BY CASE WHEN m.status = 'aktif' THEN 0 ELSE 1 END, m.id_member DESC`, params),
                pool.query(`SELECT j.id_jadwal, j.id_member, j.id_lapangan, l.nama_lapangan,
                    j.id_sesi, s.nama_sesi, j.hari
             FROM jadwal_lapangan j
             JOIN lapangan l ON l.id_lapangan = j.id_lapangan
             JOIN sesi s ON s.id_sesi = j.id_sesi
             WHERE j.id_member IS NOT NULL AND j.status = 'terisi_member'
             ORDER BY l.id_lapangan ASC, s.jam_mulai ASC`),
                pool.query('SELECT id_lapangan, kode, nama_lapangan FROM lapangan WHERE aktif = 1 ORDER BY id_lapangan ASC'),
                pool.query('SELECT id_sesi, nama_sesi, durasi_jam::float8 AS durasi_jam FROM sesi ORDER BY jam_mulai ASC'),
                pool.query(`SELECT j.id_jadwal, j.id_lapangan, l.nama_lapangan, j.id_sesi, s.nama_sesi,
                    j.hari, j.id_member, j.status
             FROM jadwal_lapangan j
             JOIN lapangan l ON l.id_lapangan = j.id_lapangan AND l.aktif = 1
             JOIN sesi s ON s.id_sesi = j.id_sesi
             ORDER BY l.id_lapangan ASC,
                      CASE j.hari
                        WHEN 'senin' THEN 1 WHEN 'selasa' THEN 2 WHEN 'rabu' THEN 3
                        WHEN 'kamis' THEN 4 WHEN 'jumat' THEN 5 WHEN 'sabtu' THEN 6 ELSE 7
                      END,
                      s.jam_mulai ASC`),
            ]);
            const scheduleMap = new Map();
            for (const s of memberSchedulesRes.rows) {
                const list = scheduleMap.get(s.id_member) || [];
                list.push(s);
                scheduleMap.set(s.id_member, list);
            }
            const members = membersRes.rows.map((m) => ({
                ...m,
                jadwal: scheduleMap.get(m.id_member) || [],
            }));
            response.json({
                members,
                lapangan: lapanganRes.rows,
                sesi: sesiRes.rows,
                jadwal_options: allJadwalRes.rows,
            });
        }
        catch (error) {
            console.error('Error GET /api/admin/members:', error);
            response.status(500).json({ error: 'Gagal memuat daftar member.' });
        }
    });
    // POST /api/admin/members
    router.post('/members', async (request, response) => {
        const { nama_member, jenis_member, nama_penanggung_jawab, kontak, tanggal_bergabung, iuran_bulanan, jadwal_ids, } = request.body ?? {};
        if (!periksaKelengkapanData({
            nama_member,
            jenis_member,
            nama_penanggung_jawab,
            kontak,
            tanggal_bergabung,
            iuran_bulanan,
        })) {
            response.status(400).json({ error: 'Lengkapi seluruh data wajib member dengan benar.' });
            return;
        }
        const slotIds = Array.isArray(jadwal_ids)
            ? Array.from(new Set(jadwal_ids.map(Number).filter((n) => Number.isInteger(n) && n > 0)))
            : [];
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            const dupRes = await client.query(`SELECT id_member, nama_member, kontak FROM member
         WHERE LOWER(nama_member) = LOWER($1) OR kontak = $2
         LIMIT 1`, [nama_member.trim(), kontak.trim()]);
            if (dupRes.rows.length > 0) {
                await client.query('ROLLBACK');
                response.status(409).json({
                    error: 'Nama member atau nomor kontak sudah terdaftar.',
                });
                return;
            }
            if (slotIds.length > 0) {
                const conflictJadwal = await client.query(`SELECT j.id_jadwal, l.nama_lapangan, j.hari, s.nama_sesi
           FROM jadwal_lapangan j
           JOIN lapangan l ON l.id_lapangan = j.id_lapangan
           JOIN sesi s ON s.id_sesi = j.id_sesi
           WHERE j.id_jadwal = ANY($1::int[]) AND j.status = 'terisi_member'`, [slotIds]);
                if (conflictJadwal.rows.length > 0) {
                    await client.query('ROLLBACK');
                    response.status(409).json({
                        error: 'Salah satu jadwal yang dipilih sudah ditempati member lain.',
                    });
                    return;
                }
            }
            const insertRes = await client.query(`INSERT INTO member (
           nama_member, jenis_member, nama_penanggung_jawab, kontak,
           tanggal_bergabung, iuran_bulanan, status
         )
         VALUES ($1, $2, $3, $4, $5, $6, 'aktif')
         RETURNING id_member, nama_member, jenis_member, nama_penanggung_jawab, kontak,
                   TO_CHAR(tanggal_bergabung, 'YYYY-MM-DD') AS tanggal_bergabung,
                   iuran_bulanan::float8 AS iuran_bulanan, status`, [
                nama_member.trim(),
                jenis_member,
                nama_penanggung_jawab.trim(),
                kontak.trim(),
                tanggal_bergabung,
                Number(iuran_bulanan),
            ]);
            const newMember = insertRes.rows[0];
            if (slotIds.length > 0) {
                await client.query(`UPDATE jadwal_lapangan
           SET id_member = $1, status = 'terisi_member'
           WHERE id_jadwal = ANY($2::int[])`, [newMember.id_member, slotIds]);
            }
            // Buat tagihan iuran periode bulan berjalan
            const periodeDate = `${String(tanggal_bergabung).slice(0, 7)}-01`;
            const jatuhTempoDate = `${String(tanggal_bergabung).slice(0, 7)}-10`;
            const payInsert = await client.query(`INSERT INTO pembayaran_member (id_member, periode, nominal, jatuh_tempo, status)
         VALUES ($1, $2, $3, $4, 'belum_membayar')
         RETURNING id_pembayaran_member`, [newMember.id_member, periodeDate, Number(iuran_bulanan), jatuhTempoDate]);
            await client.query(`INSERT INTO notifikasi (id_pembayaran_member, jenis, pesan)
         VALUES ($1, 'belum_membayar', $2)`, [
                payInsert.rows[0].id_pembayaran_member,
                `Iuran ${formatMonthYearFromIso(periodeDate)} belum dibayar`,
            ]);
            await client.query('COMMIT');
            response.status(201).json({ member: newMember });
        }
        catch (error) {
            await client.query('ROLLBACK');
            console.error('Error POST /api/admin/members:', error);
            response.status(500).json({ error: 'Gagal menambahkan member baru.' });
        }
        finally {
            client.release();
        }
    });
    // PUT /api/admin/members/:id
    router.put('/members/:id', async (request, response) => {
        const idMember = Number(request.params.id);
        if (!Number.isInteger(idMember) || idMember <= 0) {
            response.status(400).json({ error: 'ID member tidak valid.' });
            return;
        }
        const { nama_member, jenis_member, nama_penanggung_jawab, kontak, tanggal_bergabung, iuran_bulanan, jadwal_ids, } = request.body ?? {};
        if (!nama_member?.trim() ||
            !jenis_member ||
            !nama_penanggung_jawab?.trim() ||
            !kontak?.trim() ||
            !tanggal_bergabung ||
            iuran_bulanan === undefined ||
            Number(iuran_bulanan) < 0) {
            response.status(400).json({ error: 'Lengkapi seluruh data wajib member dengan benar.' });
            return;
        }
        const slotIds = Array.isArray(jadwal_ids)
            ? Array.from(new Set(jadwal_ids.map(Number).filter((n) => Number.isInteger(n) && n > 0)))
            : [];
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            const existingRes = await client.query('SELECT id_member FROM member WHERE id_member = $1', [
                idMember,
            ]);
            if (existingRes.rows.length === 0) {
                await client.query('ROLLBACK');
                response.status(404).json({ error: 'Member tidak ditemukan.' });
                return;
            }
            const dupRes = await client.query(`SELECT id_member FROM member
         WHERE (LOWER(nama_member) = LOWER($1) OR kontak = $2) AND id_member <> $3
         LIMIT 1`, [nama_member.trim(), kontak.trim(), idMember]);
            if (dupRes.rows.length > 0) {
                await client.query('ROLLBACK');
                response.status(409).json({
                    error: 'Nama member atau nomor kontak sudah digunakan oleh member lain.',
                });
                return;
            }
            if (slotIds.length > 0) {
                const conflictJadwal = await client.query(`SELECT id_jadwal FROM jadwal_lapangan
           WHERE id_jadwal = ANY($1::int[])
             AND status = 'terisi_member'
             AND (id_member IS NULL OR id_member <> $2)`, [slotIds, idMember]);
                if (conflictJadwal.rows.length > 0) {
                    await client.query('ROLLBACK');
                    response.status(409).json({
                        error: 'Salah satu jadwal yang dipilih sudah ditempati member lain.',
                    });
                    return;
                }
            }
            const updateRes = await client.query(`UPDATE member
         SET nama_member = $1,
             jenis_member = $2,
             nama_penanggung_jawab = $3,
             kontak = $4,
             tanggal_bergabung = $5,
             iuran_bulanan = $6
         WHERE id_member = $7
         RETURNING id_member, nama_member, jenis_member, nama_penanggung_jawab, kontak,
                   TO_CHAR(tanggal_bergabung, 'YYYY-MM-DD') AS tanggal_bergabung,
                   iuran_bulanan::float8 AS iuran_bulanan, status`, [
                nama_member.trim(),
                jenis_member,
                nama_penanggung_jawab.trim(),
                kontak.trim(),
                tanggal_bergabung,
                Number(iuran_bulanan),
                idMember,
            ]);
            // Lepas jadwal lama member lalu pasang jadwal baru
            await client.query(`UPDATE jadwal_lapangan SET id_member = NULL, status = 'kosong' WHERE id_member = $1`, [idMember]);
            if (slotIds.length > 0) {
                await client.query(`UPDATE jadwal_lapangan SET id_member = $1, status = 'terisi_member' WHERE id_jadwal = ANY($2::int[])`, [idMember, slotIds]);
            }
            await client.query('COMMIT');
            response.json({ member: updateRes.rows[0] });
        }
        catch (error) {
            await client.query('ROLLBACK');
            console.error('Error PUT /api/admin/members/:id:', error);
            response.status(500).json({ error: 'Gagal memperbarui data member.' });
        }
        finally {
            client.release();
        }
    });
    // PATCH /api/admin/members/:id/status
    router.patch('/members/:id/status', async (request, response) => {
        const idMember = Number(request.params.id);
        const status = request.body?.status;
        if (!Number.isInteger(idMember) || idMember <= 0 || !['aktif', 'nonaktif'].includes(status)) {
            response.status(400).json({ error: 'Parameter status member tidak valid.' });
            return;
        }
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            const updateRes = await client.query(`UPDATE member SET status = $1 WHERE id_member = $2
         RETURNING id_member, nama_member, status`, [status, idMember]);
            if (updateRes.rows.length === 0) {
                await client.query('ROLLBACK');
                response.status(404).json({ error: 'Member tidak ditemukan.' });
                return;
            }
            if (status === 'nonaktif') {
                // Lepas slot jadwal tetap saat member dinonaktifkan, riwayat pembayaran tetap dipertahankan
                await client.query(`UPDATE jadwal_lapangan SET id_member = NULL, status = 'kosong' WHERE id_member = $1`, [idMember]);
            }
            await client.query('COMMIT');
            response.json({ member: updateRes.rows[0] });
        }
        catch (error) {
            await client.query('ROLLBACK');
            console.error('Error PATCH /api/admin/members/:id/status:', error);
            response.status(500).json({ error: 'Gagal mengubah status member.' });
        }
        finally {
            client.release();
        }
    });
    // GET /api/admin/jadwal?weekStart=YYYY-MM-DD
    router.get('/jadwal', async (request, response) => {
        const weekStart = typeof request.query.weekStart === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(request.query.weekStart)
            ? request.query.weekStart
            : getCurrentMondayIso();
        const weekEnd = addDaysIso(weekStart, 6);
        try {
            await syncExpiredPendingPaymentsWithGateway();
            const [lapanganRes, sesiRes, jadwalRes, pendingRes, bookedRes, membersRes, memberPayRes] = await Promise.all([
                pool.query('SELECT id_lapangan, kode, nama_lapangan FROM lapangan WHERE aktif = 1 ORDER BY id_lapangan ASC'),
                pool.query('SELECT id_sesi, nama_sesi, durasi_jam::float8 AS durasi_jam FROM sesi ORDER BY jam_mulai ASC'),
                pool.query(`SELECT j.id_jadwal, j.id_lapangan, l.nama_lapangan, j.id_sesi, s.nama_sesi,
                    s.durasi_jam::float8 AS durasi_jam,
                    j.hari, j.id_member, j.status, j.catatan,
                    m.nama_member, m.nama_penanggung_jawab, m.kontak AS member_kontak, m.status AS member_status
             FROM jadwal_lapangan j
             JOIN lapangan l ON l.id_lapangan = j.id_lapangan AND l.aktif = 1
             JOIN sesi s ON s.id_sesi = j.id_sesi
             LEFT JOIN member m ON m.id_member = j.id_member`),
                pool.query(`SELECT id_pembayaran, id_jadwal, TO_CHAR(tanggal_main, 'YYYY-MM-DD') AS tanggal_main,
                    nama_pemesan, no_whatsapp, order_id, kedaluwarsa_pada
             FROM pembayaran
             WHERE status = 'pending' AND tanggal_main BETWEEN $1 AND $2`, [weekStart, weekEnd]),
                pool.query(`SELECT pm.id_pemesanan, pm.kode_pemesanan, pm.id_jadwal,
                    TO_CHAR(pm.tanggal_main, 'YYYY-MM-DD') AS tanggal_main,
                    pm.nama_pemesan, pm.no_whatsapp, pm.status_pesanan, pm.status_pembayaran,
                    pb.nominal::float8 AS nominal
             FROM pesanan pm
             JOIN pembayaran pb ON pb.id_pembayaran = pm.id_pembayaran
             WHERE pm.status_pesanan = 'aktif' AND pm.tanggal_main BETWEEN $1 AND $2`, [weekStart, weekEnd]),
                pool.query(`SELECT id_member, nama_member, status FROM member WHERE status = 'aktif' ORDER BY nama_member ASC`),
                pool.query(`SELECT DISTINCT ON (id_member) id_member, status, metode_bayar
             FROM pembayaran_member
             ORDER BY id_member, periode DESC, id_pembayaran_member DESC`),
            ]);
            const datesByHari = {};
            DAYS_ORDER.forEach((hari, idx) => {
                datesByHari[hari] = addDaysIso(weekStart, idx);
            });
            const pendingMap = new Map();
            for (const p of pendingRes.rows) {
                pendingMap.set(`${p.id_jadwal}:${p.tanggal_main}`, p);
            }
            const bookedMap = new Map();
            for (const b of bookedRes.rows) {
                bookedMap.set(`${b.id_jadwal}:${b.tanggal_main}`, b);
            }
            const memberPayMap = new Map();
            for (const mp of memberPayRes.rows) {
                memberPayMap.set(mp.id_member, mp);
            }
            const slots = jadwalRes.rows.map((row) => {
                const tanggalMain = datesByHari[row.hari];
                const key = `${row.id_jadwal}:${tanggalMain}`;
                const booked = bookedMap.get(key);
                const pending = pendingMap.get(key);
                let displayStatus = 'tersedia';
                let labelNama = 'SLOT';
                let labelKeterangan = 'Tersedia';
                if (row.status === 'terisi_member' && row.nama_member && row.member_status === 'aktif') {
                    displayStatus = 'terisi_member';
                    labelNama = row.nama_member;
                    labelKeterangan = 'Member';
                }
                else if (booked) {
                    displayStatus = 'terisi_visit';
                    labelNama = String(booked.nama_pemesan || 'VISIT').trim().toUpperCase();
                    labelKeterangan = 'Visit';
                }
                else if (pending) {
                    displayStatus = 'menunggu_pembayaran';
                    labelNama = 'MENUNGGU';
                    labelKeterangan = 'Pembayaran';
                }
                return {
                    id_jadwal: row.id_jadwal,
                    id_lapangan: row.id_lapangan,
                    nama_lapangan: row.nama_lapangan,
                    id_sesi: row.id_sesi,
                    nama_sesi: row.nama_sesi,
                    durasi_jam: row.durasi_jam,
                    hari: row.hari,
                    tanggal_main: tanggalMain,
                    id_member: row.id_member,
                    nama_member: row.nama_member,
                    catatan: row.catatan,
                    display_status: displayStatus,
                    label_nama: labelNama,
                    label_keterangan: labelKeterangan,
                    member_detail: displayStatus === 'terisi_member' && row.id_member
                        ? {
                            nama_penanggung_jawab: row.nama_penanggung_jawab ?? row.nama_member,
                            kontak: row.member_kontak ?? '-',
                            status_pembayaran: memberPayMap.get(row.id_member)?.status ?? 'belum_membayar',
                            metode_bayar: memberPayMap.get(row.id_member)?.metode_bayar ?? null,
                        }
                        : null,
                    pemesanan: booked
                        ? {
                            id_pemesanan: booked.id_pemesanan,
                            kode_pemesanan: booked.kode_pemesanan,
                            nama_pemesan: booked.nama_pemesan,
                            no_whatsapp: booked.no_whatsapp,
                            tanggal_main: booked.tanggal_main,
                            durasi_jam: row.durasi_jam,
                            nominal: booked.nominal,
                            status_pembayaran: 'Lunas',
                            status_pesanan: 'Aktif',
                            metode: 'QRIS',
                        }
                        : null,
                    pembayaran_pending: pending
                        ? {
                            id_pembayaran: pending.id_pembayaran,
                            order_id: pending.order_id,
                            nama_pemesan: pending.nama_pemesan,
                            no_whatsapp: pending.no_whatsapp,
                            kedaluwarsa_pada: pending.kedaluwarsa_pada,
                        }
                        : null,
                };
            });
            response.json({
                weekStart,
                weekEnd,
                lapangan: lapanganRes.rows,
                sesi: sesiRes.rows,
                members: membersRes.rows,
                slots,
            });
        }
        catch (error) {
            console.error('Error GET /api/admin/jadwal:', error);
            response.status(500).json({ error: 'Gagal memuat jadwal penyewaan lapangan.' });
        }
    });
    // PUT /api/admin/jadwal/:idJadwal — tambah/ubah/kosongkan slot jadwal member
    router.put('/jadwal/:idJadwal', async (request, response) => {
        const idJadwal = Number(request.params.idJadwal);
        const { status, id_member, catatan, tanggal_main } = request.body ?? {};
        if (!Number.isInteger(idJadwal) || idJadwal <= 0 || !['kosong', 'terisi_member'].includes(status)) {
            response.status(400).json({ error: 'Data slot jadwal tidak valid.' });
            return;
        }
        if (status === 'terisi_member' && (!id_member || !Number.isInteger(Number(id_member)))) {
            response.status(400).json({ error: 'Pilih member pengguna slot terlebih dahulu.' });
            return;
        }
        const client = await pool.connect();
        try {
            await syncExpiredPendingPaymentsWithGateway();
            await client.query('BEGIN');
            const slotRes = await client.query('SELECT id_jadwal FROM jadwal_lapangan WHERE id_jadwal = $1 FOR UPDATE', [
                idJadwal,
            ]);
            if (slotRes.rows.length === 0) {
                await client.query('ROLLBACK');
                response.status(404).json({ error: 'Slot jadwal tidak ditemukan.' });
                return;
            }
            if (status === 'terisi_member') {
                const targetDateFilter = tanggal_main ? 'AND tanggal_main = $2' : 'AND tanggal_main >= CURRENT_DATE';
                const filterParams = tanggal_main ? [idJadwal, tanggal_main] : [idJadwal];
                const [bookedCheck, pendingCheck] = await Promise.all([
                    client.query(`SELECT id_pemesanan FROM pesanan WHERE id_jadwal = $1 AND status_pesanan = 'aktif' ${targetDateFilter} LIMIT 1`, filterParams),
                    client.query(`SELECT id_pembayaran FROM pembayaran WHERE id_jadwal = $1 AND status = 'pending' ${targetDateFilter} LIMIT 1`, filterParams),
                ]);
                if (bookedCheck.rows.length > 0 || pendingCheck.rows.length > 0) {
                    await client.query('ROLLBACK');
                    response.status(409).json({
                        error: 'Slot sudah terisi atau sedang ditahan untuk pembayaran pengunjung.',
                    });
                    return;
                }
            }
            const updated = await client.query(`UPDATE jadwal_lapangan
         SET status = $1,
             id_member = $2,
             catatan = $3
         WHERE id_jadwal = $4
         RETURNING id_jadwal, status, id_member, catatan`, [
                status,
                status === 'terisi_member' ? Number(id_member) : null,
                typeof catatan === 'string' && catatan.trim() ? catatan.trim() : null,
                idJadwal,
            ]);
            await client.query('COMMIT');
            response.json({ jadwal: updated.rows[0] });
        }
        catch (error) {
            await client.query('ROLLBACK');
            console.error('Error PUT /api/admin/jadwal/:idJadwal:', error);
            response.status(500).json({ error: 'Gagal menyimpan perubahan slot jadwal.' });
        }
        finally {
            client.release();
        }
    });
    // POST /api/admin/pesanan/:idpesanan/batalkan
    router.post('/pemesanan/:idpesanan/batalkan', async (request, response) => {
        const idpesanan = Number(request.params.idpesanan);
        const catatanPembatalan = typeof request.body?.catatan_pembatalan === 'string'
            ? request.body.catatan_pembatalan.trim()
            : '';
        if (!Number.isInteger(idpesanan) || idpesanan <= 0) {
            response.status(400).json({ error: 'ID pesanan tidak valid.' });
            return;
        }
        try {
            const result = await pool.query(`UPDATE pesanan
         SET status_pesanan = 'dibatalkan',
             dibatalkan_pada = CURRENT_TIMESTAMP,
             catatan_pembatalan = $1
         WHERE id_pemesanan = $2 AND status_pesanan = 'aktif'
         RETURNING id_pemesanan, kode_pemesanan, status_pesanan`, [catatanPembatalan || 'Dibatalkan oleh Administrator', idpesanan]);
            if (result.rows.length === 0) {
                response.status(404).json({ error: 'pesanan aktif tidak ditemukan.' });
                return;
            }
            response.json({ pemesanan: result.rows[0] });
        }
        catch (error) {
            console.error('Error POST /api/admin/pemesanan/:idpesanan/batalkan:', error);
            response.status(500).json({ error: 'Gagal membatalkan pemesanan.' });
        }
    });
    // GET /api/admin/pembayaran-member/:id/bukti — bukti privat untuk transaksi member
    router.get('/pembayaran-member/:id/bukti', async (request, response) => {
        const idPembayaranMember = Number(request.params.id);
        if (!Number.isInteger(idPembayaranMember) || idPembayaranMember <= 0) {
            response.status(400).json({ error: 'ID pembayaran member tidak valid.' });
            return;
        }
        try {
            const result = await pool.query(`SELECT bukti_pembayaran
         FROM pembayaran_member
         WHERE id_pembayaran_member = $1`, [idPembayaranMember]);
            const filename = getStoredMemberPaymentProofFilename(result.rows[0]?.bukti_pembayaran ?? null);
            if (!filename) {
                response.status(404).json({ error: 'Bukti gambar pembayaran tidak ditemukan.' });
                return;
            }
            const image = await readFile(join(MEMBER_PAYMENT_PROOF_DIRECTORY, filename));
            const mimeType = filename.endsWith('.png') ? 'image/png' : 'image/jpeg';
            response.setHeader('Cache-Control', 'private, no-store');
            response.setHeader('X-Content-Type-Options', 'nosniff');
            response.setHeader('Content-Disposition', `inline; filename="${filename}"`);
            response.type(mimeType).send(image);
        }
        catch (error) {
            if (error.code === 'ENOENT') {
                response.status(404).json({ error: 'File bukti pembayaran tidak tersedia.' });
                return;
            }
            console.error('Error GET /api/admin/pembayaran-member/:id/bukti:', error);
            response.status(500).json({ error: 'Gagal membuka bukti pembayaran member.' });
        }
    });
    // PUT /api/admin/pembayaran-member/:id/bukti — validasi dan simpan gambar bukti
    router.put('/pembayaran-member/:id/bukti', raw({ type: '*/*', limit: MEMBER_PAYMENT_PROOF_MAX_BYTES }), async (request, response) => {
        const idPembayaranMember = Number(request.params.id);
        if (!Number.isInteger(idPembayaranMember) || idPembayaranMember <= 0) {
            response.status(400).json({ error: 'ID pembayaran member tidak valid.' });
            return;
        }
        if (!Buffer.isBuffer(request.body)) {
            response.status(400).json({ error: 'File bukti pembayaran harus disertakan.' });
            return;
        }
        const format = validateMemberPaymentProof(request.get('content-type') ?? '', request.body);
        if (!format) {
            response.status(415).json({
                error: 'File harus berupa gambar JPG, JPEG, atau PNG berukuran maksimal 5 MiB.',
            });
            return;
        }
        let filename = null;
        try {
            const existing = await pool.query(`SELECT bukti_pembayaran
           FROM pembayaran_member
           WHERE id_pembayaran_member = $1`, [idPembayaranMember]);
            if (existing.rows.length === 0) {
                response.status(404).json({ error: 'Data pembayaran member tidak ditemukan.' });
                return;
            }
            filename = `proof-${randomUUID()}.${format.extension}`;
            const reference = `${MEMBER_PAYMENT_PROOF_REFERENCE_PREFIX}${filename}`;
            await mkdir(MEMBER_PAYMENT_PROOF_DIRECTORY, { recursive: true });
            await writeFile(join(MEMBER_PAYMENT_PROOF_DIRECTORY, filename), request.body, { flag: 'wx', mode: 0o600 });
            const updated = await pool.query(`UPDATE pembayaran_member
           SET bukti_pembayaran = $1
           WHERE id_pembayaran_member = $2
           RETURNING id_pembayaran_member, bukti_pembayaran`, [reference, idPembayaranMember]);
            if (updated.rows.length === 0) {
                await unlink(join(MEMBER_PAYMENT_PROOF_DIRECTORY, filename));
                response.status(404).json({ error: 'Data pembayaran member tidak ditemukan.' });
                return;
            }
            await removeStoredMemberPaymentProof(existing.rows[0].bukti_pembayaran ?? null);
            response.json({ bukti_pembayaran: reference });
        }
        catch (error) {
            if (filename) {
                await removeStoredMemberPaymentProof(`${MEMBER_PAYMENT_PROOF_REFERENCE_PREFIX}${filename}`);
            }
            console.error('Error PUT /api/admin/pembayaran-member/:id/bukti:', error);
            response.status(500).json({ error: 'Gagal menyimpan bukti pembayaran member.' });
        }
    }, memberPaymentProofBodyErrorHandler);
    // GET /api/admin/pembayaran-member
    router.get('/pembayaran-member', async (request, response) => {
        const q = typeof request.query.q === 'string' ? request.query.q.trim() : '';
        const statusFilter = typeof request.query.status === 'string' ? request.query.status.trim() : '';
        const periodeFilter = typeof request.query.periode === 'string' ? request.query.periode.trim() : '';
        try {
            const periodesRes = await pool.query(`SELECT DISTINCT TO_CHAR(periode, 'YYYY-MM-DD') AS periode
         FROM pembayaran_member
         ORDER BY periode DESC`);
            const allHistoryRes = await pool.query(`SELECT id_pembayaran_member, id_member, TO_CHAR(periode, 'YYYY-MM-DD') AS periode,
                nominal::float8 AS nominal,
                TO_CHAR(tanggal_bayar, 'YYYY-MM-DD') AS tanggal_bayar,
                status
         FROM pembayaran_member
         ORDER BY tanggal_bayar DESC NULLS LAST, periode DESC, id_pembayaran_member DESC`);
            const historyByMember = new Map();
            for (const h of allHistoryRes.rows) {
                const list = historyByMember.get(h.id_member) || [];
                list.push(h);
                historyByMember.set(h.id_member, list);
            }
            const conditions = [];
            const params = [];
            let idx = 1;
            if (q) {
                conditions.push(`(m.nama_member ILIKE $${idx} OR m.kontak ILIKE $${idx} OR m.nama_penanggung_jawab ILIKE $${idx})`);
                params.push(`%${q}%`);
                idx++;
            }
            if (statusFilter && ['sudah_membayar', 'belum_membayar', 'terlambat_membayar'].includes(statusFilter)) {
                conditions.push(`pm.status = $${idx}`);
                params.push(statusFilter);
                idx++;
            }
            if (periodeFilter && /^\d{4}-\d{2}-\d{2}$/.test(periodeFilter)) {
                conditions.push(`pm.periode = $${idx}`);
                params.push(periodeFilter);
                idx++;
            }
            const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
            const summaryWhereSql = periodeFilter && /^\d{4}-\d{2}-\d{2}$/.test(periodeFilter) ? 'WHERE periode = $1' : '';
            const summaryParams = periodeFilter && /^\d{4}-\d{2}-\d{2}$/.test(periodeFilter) ? [periodeFilter] : [];
            const [itemsRes, summaryRes] = await Promise.all([
                pool.query(`SELECT pm.id_pembayaran_member, pm.id_member,
                  m.nama_member, m.nama_penanggung_jawab, m.kontak,
                  TO_CHAR(pm.periode, 'YYYY-MM-DD') AS periode,
                  pm.nominal::float8 AS nominal,
                  TO_CHAR(pm.jatuh_tempo, 'YYYY-MM-DD') AS jatuh_tempo,
                  pm.status,
                  TO_CHAR(pm.tanggal_bayar, 'YYYY-MM-DD') AS tanggal_bayar,
                  pm.metode_bayar, pm.bukti_pembayaran, pm.catatan,
                  a.nama_lengkap AS nama_admin_pencatat
           FROM pembayaran_member pm
           JOIN member m ON m.id_member = pm.id_member
           LEFT JOIN administrator a ON a.id_admin = pm.id_admin_pencatat
           ${whereSql}
           ORDER BY CASE pm.status
                      WHEN 'terlambat_membayar' THEN 0
                      WHEN 'belum_membayar' THEN 1
                      ELSE 2
                    END,
                    pm.jatuh_tempo ASC, pm.id_pembayaran_member DESC`, params),
                pool.query(`SELECT
             COUNT(*) FILTER (WHERE status = 'sudah_membayar')::int AS sudah_membayar,
             COUNT(*) FILTER (WHERE status = 'belum_membayar')::int AS belum_membayar,
             COUNT(*) FILTER (WHERE status = 'terlambat_membayar')::int AS terlambat_membayar
           FROM pembayaran_member
           ${summaryWhereSql}`, summaryParams),
            ]);
            const items = itemsRes.rows.map((item) => ({
                ...item,
                riwayat: selectRecentMemberPaymentHistory(historyByMember.get(item.id_member) || [], item),
            }));
            response.json({
                summary: summaryRes.rows[0] || {
                    sudah_membayar: 0,
                    belum_membayar: 0,
                    terlambat_membayar: 0,
                },
                periodes: periodesRes.rows.map((r) => r.periode),
                items,
            });
        }
        catch (error) {
            console.error('Error GET /api/admin/pembayaran-member:', error);
            response.status(500).json({ error: 'Gagal memuat data pembayaran member.' });
        }
    });
    // PUT /api/admin/pembayaran-member/:id
    router.put('/pembayaran-member/:id', async (request, response) => {
        const idPembayaranMember = Number(request.params.id);
        const { status, tanggal_bayar, metode_bayar, bukti_pembayaran, catatan } = request.body ?? {};
        if (!Number.isInteger(idPembayaranMember) ||
            idPembayaranMember <= 0 ||
            !['sudah_membayar', 'belum_membayar', 'terlambat_membayar'].includes(status)) {
            response.status(400).json({ error: 'Status pembayaran member tidak valid.' });
            return;
        }
        if (status === 'sudah_membayar' && !tanggal_bayar) {
            response.status(400).json({ error: 'Tanggal bayar wajib diisi jika status Sudah Membayar.' });
            return;
        }
        if (metode_bayar && !['qris', 'transfer', 'tunai'].includes(metode_bayar)) {
            response.status(400).json({ error: 'Metode bayar tidak valid.' });
            return;
        }
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            const updateRes = await client.query(`UPDATE pembayaran_member
         SET status = $1,
             tanggal_bayar = $2,
             metode_bayar = $3,
             bukti_pembayaran = $4,
             catatan = $5,
             id_admin_pencatat = $6
         WHERE id_pembayaran_member = $7
         RETURNING id_pembayaran_member, TO_CHAR(periode, 'YYYY-MM-DD') AS periode, status`, [
                status,
                status === 'sudah_membayar' ? tanggal_bayar : null,
                metode_bayar || null,
                typeof bukti_pembayaran === 'string' && bukti_pembayaran.trim()
                    ? bukti_pembayaran.trim()
                    : null,
                typeof catatan === 'string' && catatan.trim() ? catatan.trim() : null,
                request.admin?.id_admin ?? null,
                idPembayaranMember,
            ]);
            if (updateRes.rows.length === 0) {
                await client.query('ROLLBACK');
                response.status(404).json({ error: 'Data pembayaran member tidak ditemukan.' });
                return;
            }
            const row = updateRes.rows[0];
            if (status === 'sudah_membayar') {
                // Notifikasi otomatis hilang saat status berubah menjadi sudah membayar
                await client.query('DELETE FROM notifikasi WHERE id_pembayaran_member = $1', [
                    idPembayaranMember,
                ]);
            }
            else {
                const labelPeriode = formatMonthYearFromIso(row.periode);
                const pesan = status === 'terlambat_membayar'
                    ? `Iuran ${labelPeriode} melewati jatuh tempo`
                    : `Iuran ${labelPeriode} belum dibayar`;
                const existingNotif = await client.query('SELECT id_notifikasi FROM notifikasi WHERE id_pembayaran_member = $1', [idPembayaranMember]);
                if (existingNotif.rows.length > 0) {
                    await client.query('UPDATE notifikasi SET jenis = $1, pesan = $2 WHERE id_pembayaran_member = $3', [status, pesan, idPembayaranMember]);
                }
                else {
                    await client.query('INSERT INTO notifikasi (id_pembayaran_member, jenis, pesan) VALUES ($1, $2, $3)', [idPembayaranMember, status, pesan]);
                }
            }
            await client.query('COMMIT');
            response.json({ pembayaran_member: updateRes.rows[0] });
        }
        catch (error) {
            await client.query('ROLLBACK');
            console.error('Error PUT /api/admin/pembayaran-member/:id:', error);
            response.status(500).json({ error: 'Gagal memperbarui status pembayaran member.' });
        }
        finally {
            client.release();
        }
    });
    return router;
}
export const adminRouter = createAdminRouter();
