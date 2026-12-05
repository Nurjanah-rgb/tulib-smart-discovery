# TuliB Smart Discovery

**Aplikasi Perpustakaan Digital untuk Menjelajahi, Menemukan, dan Mengelola Koleksi Buku.**

TuliB Smart Discovery merupakan aplikasi perpustakaan digital berbasis mobile yang dikembangkan untuk memudahkan pengguna dalam menemukan dan menjelajahi koleksi buku. Aplikasi ini menyediakan fitur pencarian, penjelajahan berdasarkan kategori, pengelolaan koleksi pribadi, serta akses berdasarkan peran pengguna dan administrator.

---

## About the Project

TuliB Smart Discovery dikembangkan sebagai solusi perpustakaan digital yang mengintegrasikan pengelolaan koleksi buku dengan pengalaman penggunaan melalui perangkat mobile.

Aplikasi menyediakan dua jenis akses utama, yaitu **Pengguna** dan **Admin**, dengan antarmuka serta menu yang disesuaikan berdasarkan hak akses masing-masing.

## Features

### User Features

- **User Authentication** – Registrasi dan login akun pengguna.
- **Home Dashboard** – Menampilkan rekomendasi dan informasi koleksi buku.
- **Book Discovery** – Menjelajahi buku berdasarkan kategori dan topik.
- **Book Search** – Mencari buku berdasarkan judul, penulis, penerbit, atau kategori.
- **Book Filters** – Memfilter koleksi berdasarkan ketersediaan, format, dan waktu penerbitan.
- **My Collection** – Mengakses koleksi buku dan wishlist.
- **User Profile** – Melihat informasi profil dan aktivitas pengguna.
- **Guest Access** – Mengakses katalog melalui mode tamu jika tersedia.

### Admin Features

- **Admin Access** – Akses aplikasi berdasarkan hak administrator.
- **Book Management** – Mengakses fitur pengelolaan katalog buku.
- **Catalog Administration** – Mengelola informasi koleksi buku sesuai hak akses yang diberikan.

## Application Screenshots

Berikut beberapa tampilan aplikasi TuliB Smart Discovery.

### Authentication

| Login | Register |
|:---:|:---:|
| ![Login](docs/screenshots/login.jpeg) | ![Register](docs/screenshots/registrasi-akun.jpeg) |

### User Interface

| Home Dashboard | Book Discovery |
|:---:|:---:|
| ![Home](docs/screenshots/beranda-pengguna.jpeg) | ![Discovery](docs/screenshots/jelajahi-buku.jpeg) |

| Book Search | My Collection |
|:---:|:---:|
| ![Search](docs/screenshots/pencarian-buku.jpeg) | ![Collection](docs/screenshots/koleksi-saya.jpeg) |

### User and Admin Profile

| User Profile | Admin Profile |
|:---:|:---:|
| ![User Profile](docs/screenshots/profil-pengguna.jpeg) | ![Admin Profile](docs/screenshots/profil-admin.jpeg) |

## Technology Stack

Teknologi utama yang digunakan dalam pengembangan aplikasi:

| Technology | Description |
|---|---|
| React Native | Mobile application development |
| Expo | Development and application runtime |
| TypeScript | Programming language |
| Supabase | Backend services and database |

## Getting Started

Ikuti langkah berikut untuk menjalankan project secara lokal.

### Prerequisites

Pastikan perangkat telah memiliki:

- Node.js
- npm
- Expo Go atau Android Emulator
- Koneksi internet
- Konfigurasi project Supabase

### Installation

**1. Clone repository**

```bash
git clone https://github.com/Nurjanah-rgb/tulib-smart-discovery.git
```

**2. Masuk ke direktori project**

```bash
cd tulib-smart-discovery
```

**3. Install dependencies**

```bash
npm install
```

**4. Configure environment variables**

Buat file `.env` berdasarkan template `.env.example`.

```powershell
Copy-Item .env.example .env
```

Isi konfigurasi Supabase sesuai project yang digunakan.

**5. Start the application**

```bash
npx expo start
```

Untuk menjalankan ulang dengan membersihkan cache:

```bash
npx expo start -c
```

Scan QR Code menggunakan Expo Go untuk membuka aplikasi pada perangkat yang kompatibel.

## Environment Configuration

Aplikasi menggunakan environment variables untuk konfigurasi koneksi backend Supabase.

Buat file `.env` di root project dengan mengikuti format `.env.example`.

Contoh variabel:

```env
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
```

**Important:**
- Jangan mengunggah file `.env` ke repository publik.
- Jangan menyimpan Supabase Secret Key atau `service_role` key di aplikasi client.
- Variabel dengan prefix `EXPO_PUBLIC_` dapat diakses dari bundle aplikasi.
- Pastikan kebijakan Row Level Security (RLS) dikonfigurasi dengan benar.

## User Manual

Panduan lengkap penggunaan aplikasi tersedia dalam dokumen berikut:

**[TuliB Smart Discovery – User Manual (PDF)](docs/user-manual.pdf)**

Dokumen tersebut menjelaskan penggunaan aplikasi, navigasi antarmuka, serta panduan fitur bagi pengguna dan administrator.

## Download Application

Versi aplikasi yang telah dirilis dapat diakses melalui halaman GitHub Releases.

**[View All Releases](https://github.com/Nurjanah-rgb/tulib-smart-discovery/releases)**

File instalasi Android (APK) akan tersedia pada bagian Assets setelah release dipublikasikan.

## Project Repository

Source code dan dokumentasi pengembangan tersedia di:

[GitHub – TuliB Smart Discovery](https://github.com/Nurjanah-rgb/tulib-smart-discovery)

## Author

**Nurjanah**

Developer of TuliB Smart Discovery.

---

© 2026 TuliB Smart Discovery. All rights reserved.