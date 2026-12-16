# Belalang Tennis Academy (BTA) — Web Application

Implementasi web **Belalang Tennis Academy** berdasarkan desain UI/UX Figma dan struktur database PostgreSQL (14 tabel pada `Struktur_Tabel_Database_Tim_1_(Revisi2).pdf`).

## Struktur Folder

- `database/schema.sql` — Skema PostgreSQL lengkap (14 tabel + constraint + trigger).
- `database/seed.sql` — Data awal profil, kontak WhatsApp, layanan, fasilitas, lapangan, sesi, member, dan jadwal mingguan.
- `server/` — Backend API Express + TypeScript + `pg` (PostgreSQL).
- `src/` — Frontend React + TypeScript + Vite + Tailwind CSS.
- `public/assets/` — Aset statis (foto lapangan, fasilitas, ikon, logo BTA) yang diunduh lokal.

## Menjalankan Proyek

### 1. Setup Database PostgreSQL
Buat database `belalang_tennis_academy`, lalu jalankan:
```bash
psql -U postgres -d belalang_tennis_academy -f database/schema.sql
psql -U postgres -d belalang_tennis_academy -f database/seed.sql
```

### 2. Jalankan Backend API (`server/`)
```bash
cd server
cp .env.example .env
npm install
npm run dev
```

### 3. Jalankan Frontend React
```bash
npm install
npm run dev
```
