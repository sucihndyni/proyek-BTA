import { Router } from 'express';
import { pool } from '../db.js';
export const publicRouter = Router();
const DAYS_ORDER = [
    'senin',
    'selasa',
    'rabu',
    'kamis',
    'jumat',
    'sabtu',
    'minggu',
];
function getHariFromDateStr(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    const jsDay = dt.getUTCDay(); // 0=Sun..6=Sat
    const map = ['minggu', 'senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];
    return map[jsDay];
}
function addDays(dateStr, days) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + days));
    return dt.toISOString().slice(0, 10);
}
// GET /api/public/bootstrap — profil, kontak_whatsapp, layanan, fasilitas, jumlah_lapangan
publicRouter.get('/bootstrap', async (_req, res) => {
    try {
        const [profilRes, kontakRes, layananRes, fasilitasRes, lapanganCountRes, pengaturanRes] = await Promise.all([
            pool.query('SELECT * FROM profil_lapangan WHERE id_profil = 1'),
            pool.query('SELECT * FROM kontak_whatsapp WHERE id_kontak = 1'),
            pool.query('SELECT * FROM layanan WHERE tampil = 1 ORDER BY urutan ASC, id_layanan ASC'),
            pool.query('SELECT * FROM fasilitas_lapangan WHERE tampil = 1 ORDER BY urutan ASC, id_fasilitas ASC'),
            pool.query('SELECT COUNT(*)::int AS total FROM lapangan WHERE aktif = 1'),
            pool.query("SELECT kunci, nilai FROM pengaturan"),
        ]);
        const pengaturan = {};
        for (const row of pengaturanRes.rows) {
            pengaturan[row.kunci] = row.nilai;
        }
        res.json({
            source: 'postgresql',
            profil: profilRes.rows[0] || null,
            kontak: kontakRes.rows[0] || null,
            layanan: layananRes.rows,
            fasilitas: fasilitasRes.rows,
            jumlah_lapangan: lapanganCountRes.rows[0]?.total ?? 3,
            pengaturan,
        });
    }
    catch (error) {
        console.error('Error /api/public/bootstrap:', error);
        res.status(503).json({
            error: 'Database PostgreSQL belum terhubung.',
            detail: error instanceof Error ? error.message : String(error),
        });
    }
});
// GET /api/public/jadwal?weekStart=YYYY-MM-DD
publicRouter.get('/jadwal', async (req, res) => {
    const weekStart = typeof req.query.weekStart === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.weekStart)
        ? req.query.weekStart
        : '2026-11-02';
    const weekEnd = addDays(weekStart, 6);
    try {
        // Expire pending payments past kedaluwarsa_pada
        await pool.query(`UPDATE pembayaran
       SET status = 'expired'
       WHERE status = 'pending' AND kedaluwarsa_pada < CURRENT_TIMESTAMP`);
        const [lapanganRes, sesiRes, jadwalRes, pembayaranPendingRes, pemesananAktifRes, pengaturanRes] = await Promise.all([
            pool.query('SELECT * FROM lapangan WHERE aktif = 1 ORDER BY id_lapangan ASC'),
            pool.query('SELECT * FROM sesi ORDER BY jam_mulai ASC'),
            pool.query(`SELECT j.id_jadwal, j.id_lapangan, j.id_sesi, j.hari, j.id_member, j.status, j.catatan,
                  m.nama_member
           FROM jadwal_lapangan j
           LEFT JOIN member m ON m.id_member = j.id_member AND m.status = 'aktif'`),
            pool.query(`SELECT id_pembayaran, id_jadwal, TO_CHAR(tanggal_main, 'YYYY-MM-DD') AS tanggal_main,
                  nama_pemesan, order_id, kedaluwarsa_pada
           FROM pembayaran
           WHERE status = 'pending' AND tanggal_main BETWEEN $1 AND $2`, [weekStart, weekEnd]),
            pool.query(`SELECT id_pemesanan, kode_pemesanan, id_jadwal, TO_CHAR(tanggal_main, 'YYYY-MM-DD') AS tanggal_main,
                  nama_pemesan
           FROM pesanan
           WHERE status_pesanan = 'aktif' AND tanggal_main BETWEEN $1 AND $2`, [weekStart, weekEnd]),
            pool.query("SELECT nilai FROM pengaturan WHERE kunci = 'tarif_visit_per_jam'"),
        ]);
        const tarifPerJam = Number(pengaturanRes.rows[0]?.nilai ?? 60000);
        const pendingMap = new Map();
        for (const p of pembayaranPendingRes.rows) {
            pendingMap.set(`${p.id_jadwal}:${p.tanggal_main}`, p);
        }
        const bookedMap = new Map();
        for (const b of pemesananAktifRes.rows) {
            bookedMap.set(`${b.id_jadwal}:${b.tanggal_main}`, b);
        }
        const datesByHari = {};
        DAYS_ORDER.forEach((hari, idx) => {
            datesByHari[hari] = addDays(weekStart, idx);
        });
        const slots = jadwalRes.rows.map((row) => {
            const tanggalMain = datesByHari[row.hari];
            const key = `${row.id_jadwal}:${tanggalMain}`;
            const activeBooking = bookedMap.get(key);
            const pendingPayment = pendingMap.get(key);
            let displayStatus = 'tersedia';
            let labelNama = 'SLOT';
            let labelKeterangan = 'Tersedia';
            if (row.status === 'terisi_member' && row.nama_member) {
                displayStatus = 'terisi_member';
                labelNama = row.nama_member;
                labelKeterangan = 'Member';
            }
            else if (activeBooking) {
                displayStatus = 'terisi_visit';
                labelNama = String(activeBooking.nama_pemesan || 'VISIT').trim().toUpperCase();
                labelKeterangan = 'Visit';
            }
            else if (pendingPayment) {
                displayStatus = 'menunggu_pembayaran';
                labelNama = 'MENUNGGU';
                labelKeterangan = 'Pembayaran';
            }
            return {
                id_jadwal: row.id_jadwal,
                id_lapangan: row.id_lapangan,
                id_sesi: row.id_sesi,
                hari: row.hari,
                tanggal_main: tanggalMain,
                display_status: displayStatus,
                label_nama: labelNama,
                label_keterangan: labelKeterangan,
            };
        });
        res.json({
            source: 'postgresql',
            weekStart,
            weekEnd,
            tarif_per_jam: tarifPerJam,
            lapangan: lapanganRes.rows,
            sesi: sesiRes.rows,
            datesByHari,
            slots,
        });
    }
    catch (error) {
        console.error('Error /api/public/jadwal:', error);
        res.status(503).json({
            error: 'Gagal memuat jadwal lapangan dari PostgreSQL.',
        });
    }
});
// POST /api/public/pembayaran — tahan slot 10 menit & buat QRIS
publicRouter.post('/pembayaran', async (req, res) => {
    const { id_jadwal, tanggal_main, nama_pemesan, no_whatsapp } = req.body ?? {};
    if (!id_jadwal || !tanggal_main || !nama_pemesan?.trim() || !no_whatsapp?.trim()) {
        res.status(400).json({ error: 'Data pemesan dan slot jadwal wajib diisi.' });
        return;
    }
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        // Release expired holds first
        await client.query(`UPDATE pembayaran SET status = 'expired' WHERE status = 'pending' AND kedaluwarsa_pada < CURRENT_TIMESTAMP`);
        const jadwalRes = await client.query(`SELECT j.id_jadwal, j.status, j.hari, l.nama_lapangan, s.nama_sesi, s.durasi_jam
       FROM jadwal_lapangan j
       JOIN lapangan l ON l.id_lapangan = j.id_lapangan
       JOIN sesi s ON s.id_sesi = j.id_sesi
       WHERE j.id_jadwal = $1`, [id_jadwal]);
        const jadwal = jadwalRes.rows[0];
        if (!jadwal) {
            await client.query('ROLLBACK');
            res.status(404).json({ error: 'Slot jadwal tidak ditemukan.' });
            return;
        }
        if (jadwal.hari !== getHariFromDateStr(tanggal_main)) {
            await client.query('ROLLBACK');
            res.status(400).json({ error: 'Tanggal bermain tidak sesuai dengan hari jadwal.' });
            return;
        }
        if (jadwal.status === 'terisi_member') {
            await client.query('ROLLBACK');
            res.status(409).json({ error: 'Jadwal ini digunakan member tetap.' });
            return;
        }
        const existingBooking = await client.query(`SELECT id_pemesanan FROM pesanan WHERE id_jadwal = $1 AND tanggal_main = $2 AND status_pesanan = 'aktif'`, [id_jadwal, tanggal_main]);
        if (existingBooking.rows.length > 0) {
            await client.query('ROLLBACK');
            res.status(409).json({ error: 'Slot sudah terisi oleh pemesan lain.' });
            return;
        }
        const existingHold = await client.query(`SELECT id_pembayaran FROM pembayaran WHERE id_jadwal = $1 AND tanggal_main = $2 AND status = 'pending'`, [id_jadwal, tanggal_main]);
        if (existingHold.rows.length > 0) {
            await client.query('ROLLBACK');
            res.status(409).json({ error: 'Slot sedang dalam proses pembayaran oleh pengunjung lain.' });
            return;
        }
        const tarifRes = await client.query("SELECT nilai FROM pengaturan WHERE kunci = 'tarif_visit_per_jam'");
        const batasRes = await client.query("SELECT nilai FROM pengaturan WHERE kunci = 'batas_pembayaran_menit'");
        const tarifPerJam = Number(tarifRes.rows[0]?.nilai ?? 60000);
        const batasMenit = Number(batasRes.rows[0]?.nilai ?? 10);
        const nominal = Math.round(Number(jadwal.durasi_jam) * tarifPerJam);
        const orderId = `ORD-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
        const qrisData = `00020101021226580016ID.CO.BTA.QRIS0118936009140000000001520479975303360540${nominal}5802ID5923Belalang Tennis Academy6009Pekanbaru62240120${orderId}6304BTA1`;
        const insertRes = await client.query(`INSERT INTO pembayaran (
         id_jadwal, tanggal_main, nama_pemesan, no_whatsapp,
         order_id, nominal, status, qris_data, kedaluwarsa_pada
       )
       VALUES ($1, $2, $3, $4, $5, $6, 'pending', $7, CURRENT_TIMESTAMP + ($8 || ' minutes')::INTERVAL)
       RETURNING id_pembayaran, id_jadwal, TO_CHAR(tanggal_main, 'YYYY-MM-DD') AS tanggal_main,
                 nama_pemesan, no_whatsapp, order_id, nominal, status, qris_data, kedaluwarsa_pada`, [
            id_jadwal,
            tanggal_main,
            nama_pemesan.trim(),
            no_whatsapp.trim(),
            orderId,
            nominal,
            qrisData,
            String(batasMenit),
        ]);
        await client.query('COMMIT');
        res.status(201).json({
            source: 'postgresql',
            pembayaran: {
                ...insertRes.rows[0],
                nama_lapangan: jadwal.nama_lapangan,
                nama_sesi: jadwal.nama_sesi,
                durasi_jam: Number(jadwal.durasi_jam),
            },
        });
    }
    catch (error) {
        await client.query('ROLLBACK');
        console.error('Error POST /api/public/pembayaran:', error);
        res.status(503).json({ error: 'Gagal membuat transaksi pembayaran QRIS.' });
    }
    finally {
        client.release();
    }
});
// POST /api/public/pembayaran/:orderId/konfirmasi
publicRouter.post('/pembayaran/:orderId/konfirmasi', async (req, res) => {
    const { orderId } = req.params;
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const payRes = await client.query(`SELECT p.*, TO_CHAR(p.tanggal_main, 'YYYY-MM-DD') AS tanggal_main_str,
              l.nama_lapangan, s.nama_sesi, s.durasi_jam
       FROM pembayaran p
       JOIN jadwal_lapangan j ON j.id_jadwal = p.id_jadwal
       JOIN lapangan l ON l.id_lapangan = j.id_lapangan
       JOIN sesi s ON s.id_sesi = j.id_sesi
       WHERE p.order_id = $1
       FOR UPDATE`, [orderId]);
        const pay = payRes.rows[0];
        if (!pay) {
            await client.query('ROLLBACK');
            res.status(404).json({ error: 'Pembayaran tidak ditemukan.' });
            return;
        }
        if (pay.status === 'pending' && new Date(pay.kedaluwarsa_pada).getTime() < Date.now()) {
            await client.query(`UPDATE pembayaran SET status = 'expired' WHERE id_pembayaran = $1`, [
                pay.id_pembayaran,
            ]);
            await client.query('COMMIT');
            res.status(410).json({ error: 'Waktu pembayaran habis.', status: 'expired' });
            return;
        }
        if (pay.status === 'dibatalkan' || pay.status === 'expired' || pay.status === 'failed') {
            await client.query('ROLLBACK');
            res.status(409).json({ error: `Pembayaran berstatus ${pay.status}.` });
            return;
        }
        if (pay.status === 'pending') {
            await client.query(`UPDATE pembayaran
         SET status = 'paid', dibayar_pada = CURRENT_TIMESTAMP, referensi_gateway = $2
         WHERE id_pembayaran = $1`, [pay.id_pembayaran, `GW-${pay.id_pembayaran}-${Date.now()}`]);
        }
        const existingBooking = await client.query(`SELECT *, TO_CHAR(tanggal_main, 'YYYY-MM-DD') AS tanggal_main FROM pesanan WHERE id_pembayaran = $1`, [pay.id_pembayaran]);
        let pemesanan = existingBooking.rows[0];
        if (!pemesanan) {
            const tanggalIso = pay.tanggal_main_str;
            const tanggalRaw = tanggalIso.slice(2).replace(/-/g, '');
            const countRes = await client.query(`SELECT COUNT(*)::int AS total FROM pesanan WHERE tanggal_main = $1`, [tanggalIso]);
            const seq = String((countRes.rows[0]?.total ?? 0) + 1).padStart(3, '0');
            const kodePemesanan = `BTA-${tanggalRaw}-${seq}`;
            const bookRes = await client.query(`INSERT INTO pesanan (
           kode_pemesanan, id_pembayaran, id_jadwal, tanggal_main,
           nama_pemesan, no_whatsapp, status_pesanan, status_pembayaran
         )
         VALUES ($1, $2, $3, $4, $5, $6, 'aktif', 'lunas')
         RETURNING *, TO_CHAR(tanggal_main, 'YYYY-MM-DD') AS tanggal_main`, [
                kodePemesanan,
                pay.id_pembayaran,
                pay.id_jadwal,
                tanggalIso,
                pay.nama_pemesan,
                pay.no_whatsapp,
            ]);
            pemesanan = bookRes.rows[0];
        }
        await client.query('COMMIT');
        res.json({
            source: 'postgresql',
            pemesanan: {
                ...pemesanan,
                nominal: Number(pay.nominal),
                nama_lapangan: pay.nama_lapangan,
                nama_sesi: pay.nama_sesi,
                durasi_jam: Number(pay.durasi_jam),
            },
        });
    }
    catch (error) {
        await client.query('ROLLBACK');
        console.error('Error konfirmasi pembayaran:', error);
        res.status(503).json({ error: 'Gagal mengonfirmasi pembayaran.' });
    }
    finally {
        client.release();
    }
});
// POST /api/public/pembayaran/:orderId/batalkan
publicRouter.post('/pembayaran/:orderId/batalkan', async (req, res) => {
    const { orderId } = req.params;
    try {
        const result = await pool.query(`UPDATE pembayaran
       SET status = 'dibatalkan'
       WHERE order_id = $1 AND status = 'pending'
       RETURNING id_pembayaran, status`, [orderId]);
        if (result.rows.length === 0) {
            res.status(404).json({ error: 'Pembayaran pending tidak ditemukan.' });
            return;
        }
        res.json({ source: 'postgresql', status: 'dibatalkan' });
    }
    catch (error) {
        console.error('Error batalkan pembayaran:', error);
        res.status(503).json({ error: 'Gagal membatalkan pembayaran.' });
    }
});
