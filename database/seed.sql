-- Seed Data: belalang_tennis_academy (PostgreSQL)
-- Mengacu pada desain Figma dan Struktur_Tabel_Database_Tim_1_(Revisi2).pdf

INSERT INTO pengaturan (kunci, nilai, keterangan) VALUES
('tarif_visit_per_jam', '60000', 'Tarif sewa lapangan visit per jam (Rp)'),
('batas_pembayaran_menit', '10', 'Batas waktu pembayaran QRIS dan penahanan sesi dalam menit'),
('iuran_member_default', '300000', 'Nominal iuran bulanan default member')
ON CONFLICT (kunci) DO NOTHING;

INSERT INTO profil_lapangan (id_profil, nama_tempat, deskripsi, alamat, lokasi_singkat, jam_operasional, foto, label_foto) VALUES
(1,
 'Belalang Tennis Academy',
 'Belalang Tennis Academy memiliki 3 lapangan tenis indoor di Pekanbaru untuk member club, visit, dan coaching.',
 'Jalan Pala 1, Sidomulyo Timur, Marpoyan Damai, Kota Pekanbaru',
 'Marpoyan Damai, Kota Pekanbaru',
 'Setiap hari, 06.00 - 23.00 WIB',
 '/assets/lapangan-indoor.png',
 'LAPANGAN TENIS INDOOR')
ON CONFLICT (id_profil) DO NOTHING;

INSERT INTO kontak_whatsapp (id_kontak, nama_kontak, no_whatsapp, tautan_whatsapp) VALUES
(1, 'Cici', '0895-8007-90200', 'https://wa.me/62895800790200')
ON CONFLICT (id_kontak) DO NOTHING;

INSERT INTO layanan (nama_layanan, deskripsi, urutan, tampil) VALUES
('Member Club', 'Latihan rutin bersama komunitas member BTA.', 1, 1),
('Visit', 'Main tenis dengan memilih sesi kunjungan.', 2, 1),
('Coaching', 'Kembangkan permainan melalui sesi coaching.', 3, 1);

INSERT INTO fasilitas_lapangan (nama_fasilitas, kategori, deskripsi, foto, urutan, tampil) VALUES
('Lapangan Tenis Indoor', 'LAPANGAN', 'Tiga lapangan indoor berstandar latihan dan pertandingan dengan pencahayaan optimal.', '/assets/lapangan-indoor.png', 1, 1),
('Cafe', 'CAFE', 'Cafe yang menyediakan aneka makanan ringan, kopi, dan minuman segar di sela sesi bermain.', '/assets/fasilitas-cafe.png', 2, 1),
('Homestay', 'HOMESTAY', 'Fasilitas penginapan nyaman di area akademi bagi pemain, tamu, maupun peserta turnamen.', '/assets/fasilitas-homestay.png', 3, 1);

INSERT INTO lapangan (kode, nama_lapangan, keterangan, aktif) VALUES
('1', 'LAPANGAN 1', 'Lapangan Tenis Indoor 1', 1),
('2', 'LAPANGAN 2', 'Lapangan Tenis Indoor 2', 1),
('3', 'LAPANGAN 3', 'Lapangan Tenis Indoor 3', 1)
ON CONFLICT (kode) DO NOTHING;

INSERT INTO sesi (nama_sesi, jam_mulai, jam_selesai) VALUES
('06.00 – 08.00', '06:00:00', '08:00:00'),
('08.00 – 13.00', '08:00:00', '13:00:00'),
('13.00 – 18.00', '13:00:00', '18:00:00'),
('18.00 – 23.00', '18:00:00', '23:00:00');

INSERT INTO member (nama_member, jenis_member, nama_penanggung_jawab, kontak, tanggal_bergabung, iuran_bulanan, status) VALUES
('CINDY', 'perorangan', 'Cindy', '0811-1000-0001', '2026-01-10', 300000, 'aktif'),
('CTR', 'klub', 'CTR Coordinator', '0811-1000-0002', '2026-01-12', 300000, 'aktif'),
('LAUGH & RALLY', 'klub', 'Ketua Laugh & Rally', '0811-1000-0003', '2026-01-15', 300000, 'aktif'),
('TENNIS FAMILY', 'klub', 'Ketua Tennis Family', '0811-1000-0004', '2026-01-18', 300000, 'aktif'),
('IVORY TC', 'klub', 'Siti Rahmawati', '0857-2210-4567', '2026-02-01', 300000, 'aktif'),
('HOT', 'klub', 'Ketua HOT', '0811-1000-0006', '2026-02-05', 300000, 'aktif'),
('GAS TENNIS', 'klub', 'Ketua Gas Tennis', '0811-1000-0007', '2026-02-08', 300000, 'aktif'),
('TC CHRIST EVERT', 'klub', 'Ketua TC Christ Evert', '0811-1000-0008', '2026-02-10', 300000, 'aktif'),
('CLUB FAMILY', 'klub', 'Ketua Club Family', '0811-1000-0009', '2026-02-14', 300000, 'aktif'),
('ANGGUN', 'perorangan', 'Anggun', '0811-1000-0010', '2026-02-18', 300000, 'aktif'),
('The Court Ladies TC', 'klub', 'Ketua Court Ladies', '0811-1000-0011', '2026-02-20', 300000, 'aktif'),
('TENNIS DOC', 'klub', 'Ketua Tennis Doc', '0811-1000-0012', '2026-02-22', 300000, 'aktif'),
('ATC', 'klub', 'Ketua ATC', '0811-1000-0013', '2026-02-25', 300000, 'aktif'),
('NYAMUK', 'klub', 'Ketua Nyamuk', '0811-1000-0014', '2026-03-01', 300000, 'aktif'),
('RTC', 'klub', 'Andi Pratama', '0812-3456-7890', '2026-03-03', 300000, 'aktif'),
('PLN UIP', 'instansi', 'PIC PLN UIP', '0811-1000-0016', '2026-03-05', 350000, 'aktif'),
('JTC', 'klub', 'Ketua JTC', '0811-1000-0017', '2026-03-08', 300000, 'aktif'),
('SERVE TENNIS', 'klub', 'Ketua Serve Tennis', '0811-1000-0018', '2026-03-10', 300000, 'aktif'),
('MTC', 'klub', 'Rizky Ramadhan', '0878-5544-3322', '2026-03-12', 350000, 'aktif'),
('LAWO TENNIS CLASS', 'klub', 'Coach Lawo', '0811-1000-0020', '2026-03-15', 300000, 'aktif'),
('FTA', 'klub', 'Ketua FTA', '0811-1000-0021', '2026-03-18', 300000, 'aktif'),
('PELTI', 'instansi', 'PIC PELTI', '0811-1000-0022', '2026-03-20', 350000, 'aktif'),
('ANIS', 'perorangan', 'Anis', '0811-1000-0023', '2026-03-22', 300000, 'aktif'),
('EXCLUSIVE', 'klub', 'Ketua Exclusive', '0811-1000-0024', '2026-03-25', 300000, 'aktif'),
('NISA', 'perorangan', 'Nisa', '0811-1000-0025', '2026-03-27', 300000, 'aktif'),
('VIRGINIA TC', 'klub', 'Budi Santoso', '0813-8765-4321', '2026-04-01', 250000, 'aktif'),
('LALU LIMPAT TC', 'klub', 'Ketua Lalu Limpat', '0811-1000-0027', '2026-04-03', 300000, 'aktif'),
('HURU HARA', 'klub', 'Ketua Huru Hara', '0811-1000-0028', '2026-04-05', 300000, 'aktif'),
('RAMERO FAMILY', 'klub', 'Ketua Ramero', '0811-1000-0029', '2026-04-07', 300000, 'aktif'),
('NOVIHENDRI', 'perorangan', 'Novihendri', '0811-1000-0030', '2026-04-09', 300000, 'aktif'),
('DAVID', 'perorangan', 'David', '0811-1000-0031', '2026-04-11', 300000, 'aktif'),
('LKTC', 'klub', 'Ketua LKTC', '0811-1000-0032', '2026-04-13', 300000, 'aktif'),
('PTC', 'klub', 'Ketua PTC', '0811-1000-0033', '2026-04-15', 300000, 'aktif'),
('RONALDO PLN', 'instansi', 'Ronaldo PLN', '0811-1000-0034', '2026-04-17', 350000, 'aktif'),
('DISPORA', 'instansi', 'Fajar Hidayat', '0852-1133-5577', '2026-04-19', 250000, 'aktif'),
('GTA TENIS', 'klub', 'Dewi Lestari', '0821-9988-7766', '2026-04-21', 250000, 'aktif')
ON CONFLICT (nama_member) DO NOTHING;

-- Inisialisasi 84 slot jadwal mingguan (3 lapangan x 4 sesi x 7 hari)
INSERT INTO jadwal_lapangan (id_lapangan, id_sesi, hari, status)
SELECT l.id_lapangan, s.id_sesi, h.hari, 'kosong'
FROM lapangan l
CROSS JOIN sesi s
CROSS JOIN (VALUES ('senin'), ('selasa'), ('rabu'), ('kamis'), ('jumat'), ('sabtu'), ('minggu')) AS h(hari)
ON CONFLICT (id_lapangan, id_sesi, hari) DO NOTHING;

-- Isi slot member tetap sesuai matriks jadwal resmi di Figma
WITH slot_member(kode_lapangan, nama_sesi, hari, nama_member) AS (
    VALUES
    -- LAPANGAN 1
    ('1', '06.00 – 08.00', 'rabu', 'CINDY'),
    ('1', '06.00 – 08.00', 'kamis', 'CINDY'),
    ('1', '06.00 – 08.00', 'minggu', 'CTR'),
    ('1', '08.00 – 13.00', 'senin', 'LAUGH & RALLY'),
    ('1', '08.00 – 13.00', 'selasa', 'TENNIS FAMILY'),
    ('1', '08.00 – 13.00', 'rabu', 'IVORY TC'),
    ('1', '08.00 – 13.00', 'kamis', 'HOT'),
    ('1', '08.00 – 13.00', 'jumat', 'IVORY TC'),
    ('1', '08.00 – 13.00', 'sabtu', 'GAS TENNIS'),
    ('1', '08.00 – 13.00', 'minggu', 'TC CHRIST EVERT'),
    ('1', '13.00 – 18.00', 'senin', 'CLUB FAMILY'),
    ('1', '13.00 – 18.00', 'rabu', 'ANGGUN'),
    ('1', '13.00 – 18.00', 'kamis', 'The Court Ladies TC'),
    ('1', '13.00 – 18.00', 'jumat', 'TENNIS DOC'),
    ('1', '13.00 – 18.00', 'sabtu', 'ATC'),
    ('1', '13.00 – 18.00', 'minggu', 'NYAMUK'),
    ('1', '18.00 – 23.00', 'senin', 'RTC'),
    ('1', '18.00 – 23.00', 'selasa', 'PLN UIP'),
    ('1', '18.00 – 23.00', 'rabu', 'JTC'),
    ('1', '18.00 – 23.00', 'kamis', 'SERVE TENNIS'),
    ('1', '18.00 – 23.00', 'jumat', 'MTC'),
    ('1', '18.00 – 23.00', 'sabtu', 'LAWO TENNIS CLASS'),
    ('1', '18.00 – 23.00', 'minggu', 'FTA'),
    -- LAPANGAN 2
    ('2', '06.00 – 08.00', 'sabtu', 'LAWO TENNIS CLASS'),
    ('2', '08.00 – 13.00', 'senin', 'ANIS'),
    ('2', '08.00 – 13.00', 'selasa', 'EXCLUSIVE'),
    ('2', '08.00 – 13.00', 'rabu', 'EXCLUSIVE'),
    ('2', '08.00 – 13.00', 'kamis', 'NISA'),
    ('2', '08.00 – 13.00', 'jumat', 'VIRGINIA TC'),
    ('2', '08.00 – 13.00', 'sabtu', 'PELTI'),
    ('2', '08.00 – 13.00', 'minggu', 'PELTI'),
    ('2', '13.00 – 18.00', 'senin', 'VIRGINIA TC'),
    ('2', '13.00 – 18.00', 'rabu', 'RTC'),
    ('2', '13.00 – 18.00', 'kamis', 'LALU LIMPAT TC'),
    ('2', '13.00 – 18.00', 'jumat', 'CTR'),
    ('2', '13.00 – 18.00', 'sabtu', 'HURU HARA'),
    ('2', '13.00 – 18.00', 'minggu', 'RAMERO FAMILY'),
    ('2', '18.00 – 23.00', 'senin', 'NOVIHENDRI'),
    ('2', '18.00 – 23.00', 'selasa', 'DAVID'),
    ('2', '18.00 – 23.00', 'rabu', 'LKTC'),
    ('2', '18.00 – 23.00', 'kamis', 'PTC'),
    ('2', '18.00 – 23.00', 'jumat', 'NOVIHENDRI'),
    ('2', '18.00 – 23.00', 'sabtu', 'JTC'),
    ('2', '18.00 – 23.00', 'minggu', 'RONALDO PLN'),
    -- LAPANGAN 3
    ('3', '08.00 – 13.00', 'selasa', 'DISPORA'),
    ('3', '08.00 – 13.00', 'sabtu', 'PELTI'),
    ('3', '13.00 – 18.00', 'jumat', 'GTA TENIS'),
    ('3', '18.00 – 23.00', 'rabu', 'RTC'),
    ('3', '18.00 – 23.00', 'sabtu', 'MTC')
)
UPDATE jadwal_lapangan j
SET id_member = m.id_member,
    status = 'terisi_member'
FROM slot_member sm
JOIN lapangan l ON l.kode = sm.kode_lapangan
JOIN sesi s ON s.nama_sesi = sm.nama_sesi
JOIN member m ON m.nama_member = sm.nama_member
WHERE j.id_lapangan = l.id_lapangan
  AND j.id_sesi = s.id_sesi
  AND j.hari = sm.hari;
