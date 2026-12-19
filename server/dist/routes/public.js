import { Router } from 'express';
import { pool } from '../db.js';
import { cancelMidtransTransaction, createMidtransQrisCharge, getMidtransTransactionStatus, isMidtransConfigured, mapMidtransTransactionStatus, verifyMidtransSignature, } from '../services/midtrans.js';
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
function isValidDateStr(dateStr) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr))
        return false;
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return (dt.getUTCFullYear() === y &&
        dt.getUTCMonth() === m - 1 &&
        dt.getUTCDate() === d);
}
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
function getCurrentMondayIso() {
    const now = new Date();
    const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    const day = today.getUTCDay();
    today.setUTCDate(today.getUTCDate() - (day === 0 ? 6 : day - 1));
    return today.toISOString().slice(0, 10);
}
function isValidIndonesianWhatsapp(value) {
    const cleaned = value.replace(/[\s-]/g, '');
    return /^(\+62|62|0)8[0-9]{7,12}$/.test(cleaned);
}
export function validasiDataPemesan(namaPemesan, noWhatsapp) {
    return (typeof namaPemesan === 'string' &&
        namaPemesan.trim().length >= 2 &&
        typeof noWhatsapp === 'string' &&
        isValidIndonesianWhatsapp(noWhatsapp));
}
export function periksaTautan(kontak) {
    return (typeof kontak?.tautan_whatsapp === 'string' &&
        kontak.tautan_whatsapp.trim().length > 0);
}
export function ambilTautan(kontak) {
    return periksaTautan(kontak)
        ? String(kontak?.tautan_whatsapp)
        : 'https://wa.me/62895800790200';
}
export function periksaKetersediaanSesi(input) {
    if (input.jadwalStatus === 'terisi_member') {
        return 'Jadwal ini digunakan member tetap.';
    }
    if (input.adaPesananAktif) {
        return 'Slot sudah terisi oleh pemesan lain.';
    }
    if (input.adaTahananPembayaran) {
        return 'Slot sedang dalam proses pembayaran oleh pengunjung lain.';
    }
    return null;
}
export function lihatJadwalLapangan(weekStart) {
    return isValidDateStr(weekStart) ? weekStart : getCurrentMondayIso();
}
export function ambilJadwalMingguan(weekStart) {
    return lihatJadwalLapangan(weekStart);
}
export function ambilJadwalTanggal(datesByHari, hari) {
    return datesByHari[hari] ?? '';
}
export function perbaruiJadwal(jadwal) {
    return jadwal;
}
export function tahanSesi(jadwal) {
    return jadwal;
}
export function buatQRIS(payment) {
    return payment;
}
export function kirimKonfirmasiPembayaran(gatewayPayload) {
    return gatewayPayload;
}
export function perbaruiStatusPembayaran(status) {
    return status;
}
export function simpanPesanan(pesanan) {
    return pesanan;
}
export function ubahStatusSesi(jadwal) {
    return jadwal;
}
export function lepasSesi(jadwal) {
    return jadwal;
}
export function periksaBatasWaktuPembayaran(kedaluwarsaPada, now = new Date()) {
    const deadline = new Date(kedaluwarsaPada).getTime();
    return Math.max(0, Math.ceil((deadline - now.getTime()) / 1000));
}
export function tampilkanProfilLapangan(profil) {
    return profil;
}
export function tampilkanFasilitasLapangan(fasilitas) {
    return fasilitas;
}
export function arahkanKeWhatsApp(tautan) {
    return tautan;
}
export function pilihTanggal(jadwal) {
    return jadwal;
}
export function pilihSesi(sesi) {
    return sesi;
}
export function tandaiSesiDipilih(sesi) {
    return sesi;
}
export function tampilkanRingkasanSlot(slot) {
    return slot;
}
export function pesanSekarang(slot) {
    return slot;
}
export function tampilkanFormDataPemesan(data) {
    return data;
}
export function tampilkanQRIS(qris) {
    return qris;
}
export function tampilkanPembayaranBerhasil(pembayaran) {
    return pembayaran;
}
export function tampilkanPemberitahuanSesiTerisi(pesan) {
    return pesan;
}
export function tampilkanPesanDataTidakValid(pesan) {
    return pesan;
}
export function tampilkanPemberitahuanWaktuHabis(pesan) {
    return pesan;
}
export function tutupRingkasanSlot(slot) {
    return slot;
}
export function batalkanPilihanSesi(slot) {
    return slot;
}
export function tampilkanKonfirmasiPembatalan(pembatalan) {
    return pembatalan;
}
export function konfirmasiPembatalan(pembatalan) {
    return pembatalan;
}
export function unduhBuktiPemesanan(bukti) {
    return bukti;
}
export function siapkanBuktiPemesanan(bukti) {
    return bukti;
}
export function kirimBerkasBukti(bukti) {
    return bukti;
}
export function tampilkanNotifikasiUnduhBerhasil(pesan) {
    return pesan;
}
export function pilihOke(nilai) {
    return nilai;
}
async function finalizePaidTransaction(client, pay, gatewayPayload, referensiGateway) {
    if (pay.status !== 'paid') {
        const conflictActive = await client.query(`SELECT id_pemesanan
       FROM pesanan
       WHERE id_jadwal = $1 AND tanggal_main = $2 AND status_pesanan = 'aktif' AND id_pembayaran <> $3
       LIMIT 1`, [pay.id_jadwal, pay.tanggal_main_str, pay.id_pembayaran]);
        if (conflictActive.rows.length > 0) {
            throw new Error('Slot sudah terisi oleh pesanan aktif lain.');
        }
        await client.query(`UPDATE pembayaran
       SET status = 'paid',
           dibayar_pada = COALESCE(dibayar_pada, CURRENT_TIMESTAMP),
           referensi_gateway = COALESCE($2, referensi_gateway),
           respons_gateway = COALESCE($3::jsonb, respons_gateway)
       WHERE id_pembayaran = $1`, [
            pay.id_pembayaran,
            referensiGateway || pay.referensi_gateway || null,
            gatewayPayload ? JSON.stringify(gatewayPayload) : null,
        ]);
    }
    const existingBooking = await client.query(`SELECT *, TO_CHAR(tanggal_main, 'YYYY-MM-DD') AS tanggal_main
     FROM pesanan
     WHERE id_pembayaran = $1`, [pay.id_pembayaran]);
    let pesanan = existingBooking.rows[0];
    if (!pesanan) {
        const tanggalIso = pay.tanggal_main_str;
        const tanggalRaw = tanggalIso.slice(2).replace(/-/g, '');
        const countRes = await client.query(`SELECT COUNT(*)::int AS total FROM pesanan WHERE tanggal_main = $1`, [tanggalIso]);
        const seq = String((countRes.rows[0]?.total ?? 0) + 1).padStart(3, '0');
        let kodepesanan = `BTA-${tanggalRaw}-${seq}`;
        // Gunakan SAVEPOINT agar kegagalan unique constraint pada INSERT tidak membatalkan seluruh transaksi
        await client.query('SAVEPOINT sp_insert_booking');
        try {
            const bookRes = await client.query(`INSERT INTO pesanan (
           kode_pemesanan, id_pembayaran, id_jadwal, tanggal_main,
           nama_pemesan, no_whatsapp, status_pesanan, status_pembayaran
         )
         VALUES ($1, $2, $3, $4, $5, $6, 'aktif', 'lunas')
         ON CONFLICT (id_pembayaran) DO NOTHING
         RETURNING *, TO_CHAR(tanggal_main, 'YYYY-MM-DD') AS tanggal_main`, [
                kodepesanan,
                pay.id_pembayaran,
                pay.id_jadwal,
                tanggalIso,
                pay.nama_pemesan,
                pay.no_whatsapp,
            ]);
            pesanan = bookRes.rows[0];
            await client.query('RELEASE SAVEPOINT sp_insert_booking');
        }
        catch (err) {
            await client.query('ROLLBACK TO SAVEPOINT sp_insert_booking');
            const pgCode = err?.code;
            if (pgCode !== '23505') {
                await client.query('RELEASE SAVEPOINT sp_insert_booking');
                throw err;
            }
            kodepesanan = `BTA-${tanggalRaw}-${String(pay.id_pembayaran).padStart(4, '0')}`;
            try {
                const retryRes = await client.query(`INSERT INTO pesanan (
             kode_pemesanan, id_pembayaran, id_jadwal, tanggal_main,
             nama_pemesan, no_whatsapp, status_pesanan, status_pembayaran
           )
           VALUES ($1, $2, $3, $4, $5, $6, 'aktif', 'lunas')
           ON CONFLICT (id_pembayaran) DO NOTHING
           RETURNING *, TO_CHAR(tanggal_main, 'YYYY-MM-DD') AS tanggal_main`, [
                    kodepesanan,
                    pay.id_pembayaran,
                    pay.id_jadwal,
                    tanggalIso,
                    pay.nama_pemesan,
                    pay.no_whatsapp,
                ]);
                pesanan = retryRes.rows[0];
                await client.query('RELEASE SAVEPOINT sp_insert_booking');
            }
            catch (retryErr) {
                await client.query('ROLLBACK TO SAVEPOINT sp_insert_booking');
                await client.query('RELEASE SAVEPOINT sp_insert_booking');
                throw retryErr;
            }
        }
        if (!pesanan) {
            const refetched = await client.query(`SELECT *, TO_CHAR(tanggal_main, 'YYYY-MM-DD') AS tanggal_main
         FROM pesanan WHERE id_pembayaran = $1`, [pay.id_pembayaran]);
            pesanan = refetched.rows[0];
        }
    }
    return {
        ...pesanan,
        status_pembayaran: 'Lunas',
        nominal: Number(pay.nominal),
        nama_lapangan: pay.nama_lapangan,
        nama_sesi: pay.nama_sesi,
        durasi_jam: Number(pay.durasi_jam),
    };
}
/**
 * Validasi transaksi pending yang melewati kedaluwarsa_pada terhadap Midtrans sebelum melepas slot,
 * sehingga transaksi yang sudah settlement tidak pernah berubah menjadi expired.
 */
export async function syncExpiredPendingPaymentsWithGateway() {
    const overdueRes = await pool.query(`SELECT id_pembayaran, order_id
     FROM pembayaran
     WHERE status = 'pending' AND kedaluwarsa_pada < CURRENT_TIMESTAMP`);
    for (const row of overdueRes.rows) {
        let outcome = 'expired';
        let gatewayStatus = null;
        if (isMidtransConfigured()) {
            try {
                gatewayStatus = await getMidtransTransactionStatus(row.order_id);
                if (gatewayStatus) {
                    outcome = mapMidtransTransactionStatus(gatewayStatus.transaction_status, gatewayStatus.fraud_status);
                    if (outcome === 'pending') {
                        // Jika di Midtrans masih pending padahal kedaluwarsa_pada lokal sudah habis, lepas slot menjadi expired
                        outcome = 'expired';
                    }
                }
            }
            catch (err) {
                console.warn(`Gagal memvalidasi status Midtrans untuk ${row.order_id}:`, err);
                continue;
            }
        }
        const client = await pool.connect();
        let txStarted = false;
        try {
            await client.query('BEGIN');
            txStarted = true;
            const payRes = await client.query(`SELECT p.*, TO_CHAR(p.tanggal_main, 'YYYY-MM-DD') AS tanggal_main_str,
                l.nama_lapangan, s.nama_sesi, s.durasi_jam
         FROM pembayaran p
         JOIN jadwal_lapangan j ON j.id_jadwal = p.id_jadwal
         JOIN lapangan l ON l.id_lapangan = j.id_lapangan
         JOIN sesi s ON s.id_sesi = j.id_sesi
         WHERE p.id_pembayaran = $1
         FOR UPDATE OF p`, [row.id_pembayaran]);
            const locked = payRes.rows[0];
            if (!locked || locked.status !== 'pending') {
                await client.query('COMMIT');
                continue;
            }
            if (outcome === 'paid') {
                await finalizePaidTransaction(client, locked, gatewayStatus, gatewayStatus?.transaction_id ?? null);
            }
            else {
                const nextStatus = outcome === 'dibatalkan' || outcome === 'failed' ? outcome : 'expired';
                await client.query(`UPDATE pembayaran
           SET status = $2,
               respons_gateway = COALESCE($3::jsonb, respons_gateway)
           WHERE id_pembayaran = $1 AND status = 'pending'`, [row.id_pembayaran, nextStatus, gatewayStatus ? JSON.stringify(gatewayStatus) : null]);
            }
            await client.query('COMMIT');
        }
        catch (err) {
            if (txStarted) {
                await client.query('ROLLBACK').catch(() => { });
            }
            console.error(`Gagal sinkronisasi pembayaran ${row.order_id}:`, err);
        }
        finally {
            client.release();
        }
    }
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
            pool.query('SELECT kunci, nilai FROM pengaturan'),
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
    const weekStart = typeof req.query.weekStart === 'string' && isValidDateStr(req.query.weekStart)
        ? req.query.weekStart
        : getCurrentMondayIso();
    const weekEnd = addDays(weekStart, 6);
    try {
        await syncExpiredPendingPaymentsWithGateway();
        const [lapanganRes, sesiRes, jadwalRes, pembayaranPendingRes, pesananAktifRes, pengaturanRes] = await Promise.all([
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
        for (const b of pesananAktifRes.rows) {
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
// POST /api/public/pembayaran — tahan slot 10 menit & buat transaksi QRIS Midtrans Sandbox
publicRouter.post('/pembayaran', async (req, res) => {
    const { id_jadwal, tanggal_main, nama_pemesan, no_whatsapp } = req.body ?? {};
    if (!id_jadwal ||
        typeof tanggal_main !== 'string' ||
        !isValidDateStr(tanggal_main) ||
        !validasiDataPemesan(nama_pemesan, no_whatsapp)) {
        res.status(400).json({ error: 'Data pemesan dan slot jadwal wajib diisi dengan benar.' });
        return;
    }
    if (!isMidtransConfigured()) {
        res.status(503).json({ error: 'Konfigurasi Midtrans Server Key belum tersedia di server.' });
        return;
    }
    // Jalankan sebelum pool.connect() agar tidak menahan koneksi DB saat helper memakai pool
    try {
        await syncExpiredPendingPaymentsWithGateway();
    }
    catch (err) {
        console.warn('Gagal menjalankan sinkronisasi pembayaran kedaluwarsa:', err);
    }
    const client = await pool.connect();
    let txStarted = false;
    try {
        await client.query('BEGIN');
        txStarted = true;
        const jadwalRes = await client.query(`SELECT j.id_jadwal, j.status, j.hari, l.nama_lapangan, s.nama_sesi, s.durasi_jam
       FROM jadwal_lapangan j
       JOIN lapangan l ON l.id_lapangan = j.id_lapangan
       JOIN sesi s ON s.id_sesi = j.id_sesi
       WHERE j.id_jadwal = $1
       FOR UPDATE OF j`, [id_jadwal]);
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
        const existingBooking = await client.query(`SELECT id_pemesanan FROM pesanan WHERE id_jadwal = $1 AND tanggal_main = $2 AND status_pesanan = 'aktif'`, [id_jadwal, tanggal_main]);
        const existingHold = await client.query(`SELECT id_pembayaran FROM pembayaran WHERE id_jadwal = $1 AND tanggal_main = $2 AND status = 'pending'`, [id_jadwal, tanggal_main]);
        const ketersediaanError = periksaKetersediaanSesi({
            jadwalStatus: jadwal.status,
            adaPesananAktif: existingBooking.rows.length > 0,
            adaTahananPembayaran: existingHold.rows.length > 0,
        });
        if (ketersediaanError) {
            await client.query('ROLLBACK');
            res.status(409).json({ error: ketersediaanError });
            return;
        }
        const tarifRes = await client.query("SELECT nilai FROM pengaturan WHERE kunci = 'tarif_visit_per_jam'");
        const batasRes = await client.query("SELECT nilai FROM pengaturan WHERE kunci = 'batas_pembayaran_menit'");
        const tarifPerJam = Number(tarifRes.rows[0]?.nilai ?? 60000);
        const batasMenit = Number(batasRes.rows[0]?.nilai ?? 10);
        const nominal = Math.round(Number(jadwal.durasi_jam) * tarifPerJam);
        const orderId = `BTA-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
        const charge = await createMidtransQrisCharge({
            orderId,
            grossAmount: nominal,
            customerName: nama_pemesan.trim(),
            customerPhone: no_whatsapp.trim(),
            itemName: `${jadwal.nama_lapangan} (${jadwal.nama_sesi})`,
            expiryMinutes: batasMenit,
        });
        const insertRes = await client.query(`INSERT INTO pembayaran (
         id_jadwal, tanggal_main, nama_pemesan, no_whatsapp,
         order_id, referensi_gateway, nominal, status, qris_data, kedaluwarsa_pada, respons_gateway
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending', $8, CURRENT_TIMESTAMP + ($9 || ' minutes')::INTERVAL, $10::jsonb)
       RETURNING id_pembayaran, id_jadwal, TO_CHAR(tanggal_main, 'YYYY-MM-DD') AS tanggal_main,
                 nama_pemesan, no_whatsapp, order_id, referensi_gateway, nominal::float8 AS nominal,
                 status, qris_data, kedaluwarsa_pada,
                 GREATEST(0, CEIL(EXTRACT(EPOCH FROM (kedaluwarsa_pada - CURRENT_TIMESTAMP))))::int AS remaining_seconds`, [
            id_jadwal,
            tanggal_main,
            nama_pemesan.trim(),
            no_whatsapp.trim(),
            orderId,
            charge.raw.transaction_id ?? null,
            nominal,
            charge.qrCodeUrl,
            String(batasMenit),
            JSON.stringify(charge.raw),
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
        if (txStarted) {
            await client.query('ROLLBACK').catch(() => { });
        }
        console.error('Error POST /api/public/pembayaran:', error);
        res.status(502).json({
            error: error instanceof Error
                ? error.message
                : 'Gagal membuat transaksi pembayaran QRIS Midtrans.',
        });
    }
    finally {
        client.release();
    }
});
// POST /api/public/midtrans/webhook — Payment Notification URL dari Midtrans Sandbox
publicRouter.post('/midtrans/webhook', async (req, res) => {
    const { order_id: orderId, status_code: statusCode, gross_amount: grossAmount, signature_key: signatureKey, transaction_status: transactionStatus, fraud_status: fraudStatus, transaction_id: transactionId, } = req.body ?? {};
    if (typeof orderId !== 'string' ||
        !orderId.trim() ||
        statusCode === undefined ||
        statusCode === null ||
        String(statusCode).trim() === '' ||
        grossAmount === undefined ||
        grossAmount === null ||
        String(grossAmount).trim() === '' ||
        typeof signatureKey !== 'string' ||
        !signatureKey.trim()) {
        res.status(400).json({ error: 'Payload notifikasi Midtrans tidak lengkap.' });
        return;
    }
    const isSignatureValid = verifyMidtransSignature({
        orderId,
        statusCode: String(statusCode),
        grossAmount: String(grossAmount),
        signatureKey,
    });
    if (!isSignatureValid) {
        console.warn(`Webhook Midtrans ditolak (403): signature_key tidak valid untuk order_id=${orderId}. Pastikan MIDTRANS_SIGNATURE_KEY / MIDTRANS_SERVER_KEY sesuai.`);
        res.status(403).json({ error: 'Signature key tidak valid.' });
        return;
    }
    const client = await pool.connect();
    let txStarted = false;
    try {
        await client.query('BEGIN');
        txStarted = true;
        const payRes = await client.query(`SELECT p.*, TO_CHAR(p.tanggal_main, 'YYYY-MM-DD') AS tanggal_main_str,
              l.nama_lapangan, s.nama_sesi, s.durasi_jam
       FROM pembayaran p
       JOIN jadwal_lapangan j ON j.id_jadwal = p.id_jadwal
       JOIN lapangan l ON l.id_lapangan = j.id_lapangan
       JOIN sesi s ON s.id_sesi = j.id_sesi
       WHERE p.order_id = $1
       FOR UPDATE OF p`, [orderId]);
        const pay = payRes.rows[0];
        if (!pay) {
            await client.query('ROLLBACK');
            res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
            return;
        }
        const parsedGrossAmount = Number(grossAmount);
        if (!Number.isFinite(parsedGrossAmount) ||
            Math.round(Number(pay.nominal)) !== Math.round(parsedGrossAmount)) {
            await client.query('ROLLBACK');
            res.status(400).json({ error: 'Nominal pembayaran tidak sesuai.' });
            return;
        }
        const mappedOutcome = mapMidtransTransactionStatus(typeof transactionStatus === 'string' ? transactionStatus : undefined, typeof fraudStatus === 'string' ? fraudStatus : undefined);
        if (mappedOutcome === 'paid') {
            await finalizePaidTransaction(client, pay, req.body, typeof transactionId === 'string' ? transactionId : null);
            await client.query('COMMIT');
            res.json({ ok: true, order_id: orderId, status: 'paid' });
            return;
        }
        if (pay.status === 'paid') {
            // Transaksi yang sudah berhasil tidak boleh diturunkan menjadi expired/failed
            await client.query('COMMIT');
            res.json({ ok: true, order_id: orderId, status: 'paid' });
            return;
        }
        if (mappedOutcome === 'expired' || mappedOutcome === 'dibatalkan' || mappedOutcome === 'failed') {
            await client.query(`UPDATE pembayaran
         SET status = $2,
             referensi_gateway = COALESCE($3, referensi_gateway),
             respons_gateway = $4::jsonb
         WHERE id_pembayaran = $1 AND status = 'pending'`, [
                pay.id_pembayaran,
                mappedOutcome,
                typeof transactionId === 'string' ? transactionId : null,
                JSON.stringify(req.body),
            ]);
            await client.query('COMMIT');
            res.json({ ok: true, order_id: orderId, status: mappedOutcome });
            return;
        }
        await client.query(`UPDATE pembayaran
       SET referensi_gateway = COALESCE($2, referensi_gateway),
           respons_gateway = $3::jsonb
       WHERE id_pembayaran = $1 AND status = 'pending'`, [
            pay.id_pembayaran,
            typeof transactionId === 'string' ? transactionId : null,
            JSON.stringify(req.body),
        ]);
        await client.query('COMMIT');
        res.json({ ok: true, order_id: orderId, status: pay.status });
    }
    catch (error) {
        if (txStarted) {
            await client.query('ROLLBACK').catch(() => { });
        }
        console.error('Error POST /api/public/midtrans/webhook:', error);
        res.status(500).json({ error: 'Gagal memproses notifikasi Midtrans.' });
    }
    finally {
        client.release();
    }
});
// GET /api/public/pembayaran/:orderId/status — polling otomatis status transaksi oleh halaman pelanggan
publicRouter.get('/pembayaran/:orderId/status', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    const { orderId } = req.params;
    try {
        // 1. Baca status awal TANPA lock agar tidak memblokir webhook atau polling lain
        const initialRes = await pool.query(`SELECT p.*, TO_CHAR(p.tanggal_main, 'YYYY-MM-DD') AS tanggal_main_str,
              (p.kedaluwarsa_pada <= CURRENT_TIMESTAMP) AS db_expired,
              GREATEST(0, CEIL(EXTRACT(EPOCH FROM (p.kedaluwarsa_pada - CURRENT_TIMESTAMP))))::int AS remaining_seconds,
              l.nama_lapangan, s.nama_sesi, s.durasi_jam
       FROM pembayaran p
       JOIN jadwal_lapangan j ON j.id_jadwal = p.id_jadwal
       JOIN lapangan l ON l.id_lapangan = j.id_lapangan
       JOIN sesi s ON s.id_sesi = j.id_sesi
       WHERE p.order_id = $1`, [orderId]);
        const initialPay = initialRes.rows[0];
        if (!initialPay) {
            res.status(404).json({ error: 'Transaksi pembayaran tidak ditemukan.' });
            return;
        }
        if (initialPay.status !== 'pending' && initialPay.status !== 'paid') {
            res.json({ status: initialPay.status, remaining_seconds: 0 });
            return;
        }
        // 2. Cek status ke Midtrans di luar transaksi database
        let gatewayStatus = null;
        let outcome = 'pending';
        let gatewayCheckFailed = false;
        if (initialPay.status === 'pending' && isMidtransConfigured()) {
            try {
                gatewayStatus = await getMidtransTransactionStatus(orderId);
                if (gatewayStatus) {
                    outcome = mapMidtransTransactionStatus(gatewayStatus.transaction_status, gatewayStatus.fraud_status);
                }
            }
            catch (err) {
                gatewayCheckFailed = true;
                console.warn(`Polling gagal cek status Midtrans ${orderId}:`, err);
            }
        }
        const dbExpired = Boolean(initialPay.db_expired);
        // Jangan tandai expired jika pengecekan ke Midtrans gagal (error jaringan/API sementara)
        const resolvedExpired = outcome === 'expired' || (outcome === 'pending' && dbExpired && !gatewayCheckFailed);
        if (initialPay.status === 'pending' &&
            outcome !== 'paid' &&
            !resolvedExpired &&
            outcome !== 'dibatalkan' &&
            outcome !== 'failed') {
            res.json({
                status: 'pending',
                kedaluwarsa_pada: initialPay.kedaluwarsa_pada,
                remaining_seconds: Number(initialPay.remaining_seconds ?? 0),
            });
            return;
        }
        // 3. Buka transaksi & lock baris hanya saat perlu update atau finalisasi paid
        const client = await pool.connect();
        let txStarted = false;
        try {
            await client.query('BEGIN');
            txStarted = true;
            const payRes = await client.query(`SELECT p.*, TO_CHAR(p.tanggal_main, 'YYYY-MM-DD') AS tanggal_main_str,
                l.nama_lapangan, s.nama_sesi, s.durasi_jam
         FROM pembayaran p
         JOIN jadwal_lapangan j ON j.id_jadwal = p.id_jadwal
         JOIN lapangan l ON l.id_lapangan = j.id_lapangan
         JOIN sesi s ON s.id_sesi = j.id_sesi
         WHERE p.order_id = $1
         FOR UPDATE OF p`, [orderId]);
            const pay = payRes.rows[0];
            if (!pay) {
                await client.query('ROLLBACK');
                res.status(404).json({ error: 'Transaksi pembayaran tidak ditemukan.' });
                return;
            }
            if (pay.status === 'paid' || outcome === 'paid') {
                const booking = await finalizePaidTransaction(client, pay, outcome === 'paid' ? gatewayStatus : null, outcome === 'paid' ? (gatewayStatus?.transaction_id ?? null) : pay.referensi_gateway);
                await client.query('COMMIT');
                res.json({ status: 'paid', pemesanan: booking });
                return;
            }
            if (pay.status !== 'pending') {
                await client.query('COMMIT');
                res.json({ status: pay.status, remaining_seconds: 0 });
                return;
            }
            const nextStatus = outcome === 'dibatalkan' || outcome === 'failed' ? outcome : 'expired';
            await client.query(`UPDATE pembayaran
         SET status = $2,
             respons_gateway = COALESCE($3::jsonb, respons_gateway)
         WHERE id_pembayaran = $1 AND status = 'pending'`, [
                pay.id_pembayaran,
                nextStatus,
                gatewayStatus ? JSON.stringify(gatewayStatus) : null,
            ]);
            await client.query('COMMIT');
            res.json({ status: nextStatus, remaining_seconds: 0 });
        }
        catch (txError) {
            if (txStarted) {
                await client.query('ROLLBACK').catch(() => { });
            }
            throw txError;
        }
        finally {
            client.release();
        }
    }
    catch (error) {
        console.error('Error GET /api/public/pembayaran/:orderId/status:', error);
        res.status(503).json({ error: 'Gagal memeriksa status pembayaran.' });
    }
});
// POST /api/public/pembayaran/:orderId/batalkan
publicRouter.post('/pembayaran/:orderId/batalkan', async (req, res) => {
    const { orderId } = req.params;
    try {
        const existingRes = await pool.query('SELECT status FROM pembayaran WHERE order_id = $1', [
            orderId,
        ]);
        const currentStatus = existingRes.rows[0]?.status;
        if (!currentStatus) {
            res.status(404).json({ error: 'Pembayaran pending tidak ditemukan.' });
            return;
        }
        if (currentStatus === 'paid') {
            res.status(409).json({
                error: 'Pembayaran sudah berhasil terkonfirmasi dan tidak dapat dibatalkan.',
            });
            return;
        }
        if (currentStatus !== 'pending') {
            res.status(404).json({ error: 'Pembayaran pending tidak ditemukan.' });
            return;
        }
        // Pastikan transaksi belum terbayar di Midtrans sebelum membatalkan
        if (isMidtransConfigured()) {
            const gatewayStatus = await getMidtransTransactionStatus(orderId);
            if (gatewayStatus &&
                mapMidtransTransactionStatus(gatewayStatus.transaction_status, gatewayStatus.fraud_status) === 'paid') {
                const client = await pool.connect();
                let txStarted = false;
                try {
                    await client.query('BEGIN');
                    txStarted = true;
                    const payRes = await client.query(`SELECT p.*, TO_CHAR(p.tanggal_main, 'YYYY-MM-DD') AS tanggal_main_str,
                    l.nama_lapangan, s.nama_sesi, s.durasi_jam
             FROM pembayaran p
             JOIN jadwal_lapangan j ON j.id_jadwal = p.id_jadwal
             JOIN lapangan l ON l.id_lapangan = j.id_lapangan
             JOIN sesi s ON s.id_sesi = j.id_sesi
             WHERE p.order_id = $1
             FOR UPDATE OF p`, [orderId]);
                    const pay = payRes.rows[0];
                    if (pay) {
                        const booking = await finalizePaidTransaction(client, pay, gatewayStatus, gatewayStatus.transaction_id ?? null);
                        await client.query('COMMIT');
                        res.status(409).json({
                            error: 'Pembayaran sudah berhasil terkonfirmasi di Midtrans dan tidak dapat dibatalkan.',
                            status: 'paid',
                            pemesanan: booking,
                        });
                        return;
                    }
                    await client.query('ROLLBACK');
                }
                catch (txError) {
                    if (txStarted) {
                        await client.query('ROLLBACK').catch(() => { });
                    }
                    throw txError;
                }
                finally {
                    client.release();
                }
            }
        }
        await cancelMidtransTransaction(orderId);
        const result = await pool.query(`UPDATE pembayaran
       SET status = 'dibatalkan'
       WHERE order_id = $1 AND status = 'pending'
       RETURNING id_pembayaran, status`, [orderId]);
        if (result.rows.length === 0) {
            const existing = await pool.query('SELECT status FROM pembayaran WHERE order_id = $1', [
                orderId,
            ]);
            if (existing.rows[0]?.status === 'paid') {
                res.status(409).json({
                    error: 'Pembayaran sudah berhasil terkonfirmasi dan tidak dapat dibatalkan.',
                });
                return;
            }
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
