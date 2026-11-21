# RumaMap

**Sistem Informasi Jual Beli Perumahan Berbasis Geographic Information System (GIS)**

RumaMap merupakan aplikasi berbasis web untuk membantu masyarakat mencari, melihat, dan memperoleh informasi properti berdasarkan lokasi geografis.

## Teknologi

- Next.js
- React
- JavaScript
- PostgreSQL
- Prisma ORM
- Tailwind CSS
- Leaflet.js

## Fitur Utama

- Peta persebaran properti.
- Katalog dan pencarian properti.
- Filter lokasi, harga, luas, dan tipe.
- Detail properti dan galeri foto.
- Favorit dan pengajuan kunjungan.
- Dashboard Pembeli, Penjual/Agen, dan Admin.
- Verifikasi listing properti.
- Web Push Notification.

## Menjalankan Project

Pastikan Node.js sudah terpasang.

Install dependencies:

```bash
npm install
```

Jalankan development server:

```bash
npm run dev
```

Buka browser:

http://localhost:3000

## Struktur Pengguna

1. Pembeli
2. Penjual/Agen
3. Admin

## Tim Pengembang

Proyek ini dikembangkan oleh kelompok beranggotakan tiga orang sebagai tugas pengembangan aplikasi web full-stack.

## Status Proyek

Dalam tahap pengembangan.

## Database Setup (Tahap 1)

Schema PostgreSQL/Supabase dan migration berada di `prisma/`. Buat file `.env`
lokal dari `.env.example`, lalu isi `DATABASE_URL` dengan connection string
Supabase pooler dan `DIRECT_URL` dengan connection string langsung. Jangan
commit file environment atau membagikan kredensialnya.

Prisma Migrate hanya mengelola schema `public`; schema internal Supabase `auth`
berada di luar cakupan Prisma. Kolom `profiles.auth_user_id` menyimpan UUID
Supabase Auth, dan migration awal menambahkan foreign key dari tabel RumaMap ke
`auth.users` tanpa membuat atau mengubah tabel tersebut. Karena schema Auth
berada di luar datasource Prisma, relasi tersebut tidak tersedia sebagai
Prisma Client relation dan constraint-nya dikelola pada SQL migration.
Migration juga mengaktifkan PostGIS di schema `extensions` dan Row Level
Security pada tabel aplikasi. RLS belum memiliki policy akses client, sehingga
aplikasi harus mengakses tabel melalui backend tepercaya pada tahap berikutnya.

Migration tidak menghapus data, tetapi mengasumsikan tabel aplikasi tersebut
belum ada. Periksa schema Supabase terlebih dahulu; jika database sudah berisi
tabel dengan nama yang sama, buat rencana baseline/rekonsiliasi sebelum
menerapkan migration.

Jalankan setelah koneksi Supabase dikonfigurasi:

```bash
npm run db:generate
npm run db:migrate
npm run db:seed:check
npm run db:seed
```

Seed menggunakan fixture yang sudah ada di `src/data/`, memvalidasi relasi
sebelum menulis, dan tidak menghapus data. Profil demo tidak membuat akun
Supabase Auth atau password; `auth_user_id` tetap kosong. Seed demo ditolak saat
`NODE_ENV=production`. Pastikan target database benar sebelum menjalankan
migration maupun seed.
