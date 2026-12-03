# TULIB Smart Discovery

Aplikasi Android berbasis Expo + React Native yang mengimplementasikan delapan alur utama berdasarkan referensi visual: Beranda, Baca Buku, Detail Buku, Konfirmasi Peminjaman, Jelajahi, Cari Buku, Koleksi Saya, dan Profil.

## Menjalankan aplikasi

1. Pasang Node.js LTS dan Expo Go pada perangkat Android.
2. Ekstrak folder proyek, lalu jalankan `npm install`.
3. Jalankan `npm start`.
4. Pindai QR dari terminal menggunakan Expo Go. Untuk emulator Android gunakan `npm run android` (Android Studio/emulator perlu tersedia).

## Fitur yang sudah diimplementasikan

- Navigasi utama lima tab dan navigasi halaman detail/konfirmasi/baca.
- Katalog contoh terpusat dengan enam buku, kategori, penulis, penerbit, ketersediaan, dan metadata.
- Pencarian berdasarkan judul, penulis, penerbit; filter cepat; panel filter.
- Wishlist, peminjaman lokal, koleksi dipinjam, dan progres membaca.
- Pengaturan profil, notifikasi, dan tampilan.
- Persistensi status lokal melalui AsyncStorage.
- Komponen cover buku, kartu, navigasi, dan token warna reusable.

## Batasan integrasi

Data katalog dan transaksi adalah data simulasi lokal. Belum terhubung ke katalog, autentikasi anggota, inventaris, atau layanan peminjaman resmi Perpustakaan Umum Daerah Tuban. Filter kategori/tahun pada panel filter masih berupa kontrol tampilan awal; filter cepat sudah berfungsi. Edit profil, daftar isi, serta beberapa pengaturan lanjutan masih membutuhkan implementasi lanjutan/backend.
