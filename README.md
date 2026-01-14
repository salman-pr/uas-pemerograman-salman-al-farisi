# Panduan Penggunaan Sistem Absensi Face Recognition

Sistem ini adalah aplikasi web berbasis browser yang menggunakan **face-api.js** untuk mendeteksi dan mengenali wajah. Karena alasan keamanan browser modern, aplikasi ini **membutuhkan Local Server** agar dapat mengakses kamera web dan memuat model AI dengan benar.

## 1. Cara Menjalankan Aplikasi

Anda tidak bisa hanya men-double click file `index.html`. Browser akan memblokir akses jika dijalankan langsung sebagai file.

### Opsi A: Menggunakan VS Code (Disarankan)
1.  Buka folder `attendance_app` menggunakan **Visual Studio Code**.
2.  Instal ekstensi **"Live Server"** (oleh Ritwick Dey) jika belum ada.
3.  Buka file `index.html`.
4.  Klik kanan di area kode, lalu pilih **"Open with Live Server"**.
5.  Browser akan otomatis terbuka di alamat seperti `http://127.0.0.1:5500`.

### Opsi B: Menggunakan Python (Jika ada)
1.  Buka Terminal/CMD di dalam folder `attendance_app`.
2.  Ketik perintah: `python -m http.server 8000`
3.  Buka browser dan akses `http://localhost:8000`.

### Opsi C: Menggunakan Node.js
1.  Buka Terminal di folder tersebut.
2.  Jalankan: `npx http-server .`
3.  Buka alamat yang muncul di terminal.

---

## 2. Cara Menggunakan

Saat halaman terbuka pertama kali, sistem akan memuat Model AI (sekitar 5-10 detik tergantung internet). Jika sudah muncul pesan "Sistem Siap", ikuti langkah berikut:

### Langkah 1: Registrasi Wajah (Wajib dilakukan pertama kali)
Sistem belum mengenali siapa pun. Anda harus mendaftarkan wajah mahasiswa satu per satu.

1.  Klik tombol **"Menu Registrasi"** (tombol transparan). Panel baru akan muncul.
2.  Klik tombol utama **"Mulai Absensi"** (atau "Nyalakan Kamera") agar kamera aktif.
3.  Minta mahasiswa (contoh: **Ahmad Rizki**) duduk di depan kamera.
4.  Pada dropdown **"Pilih Mahasiswa"**, pilih nama "Ahmad Rizki".
5.  Pastikan wajah terlihat jelas (ada kotak hijau di sekitar wajah).
6.  Klik tombol **"Ambil Foto & Simpan"**.
7.  Akan muncul notifikasi "Wajah berhasil didaftarkan".
    *   *Tips: Untuk akurasi lebih baik, Anda bisa mendaftarkan 1 mahasiswa beberapa kali dengan ekspresi atau posisi sedikit berbeda.*

### Langkah 2: Proses Absensi
Setelah wajah terdaftar, mahasiswa bisa melakukan absensi mandiri.

1.  Tutup panel registrasi (klik lagi tombol "Menu Registrasi" untuk menyembunyikan).
2.  Pastikan kamera menyala (Mode "Mulai Absensi").
3.  Biarkan mahasiswa menghadap kamera.
4.  Sistem akan mendeteksi wajah secara real-time.
5.  Jika wajah cocok (Threshold kemiripan > 60%), sistem akan:
    *   Menampilkan kotak nama di video.
    *   Otomatis mengubah status di tabel menjadi **"Hadir"** (warna hijau).
    *   Mencatat **Waktu** saat itu juga.
    *   Muncul notifikasi sukses di pojok kanan atas.

### Langkah 3: Reset & Hapus Data
*   **Reset Harian**: Klik tombol merah **"Reset Absensi Hari Ini"** untuk mengembalikan status semua siswa menjadi "Belum Hadir", TAPI data wajah tetap tersimpan. Gunakan ini setiap ganti hari.
*   **Hapus Data**: Di dalam Menu Registrasi, ada tombol **"Hapus Semua Data"**. Ini akan menghapus seluruh database wajah. Gunakan hanya jika ingin mulai dari nol.

## Troubleshooting

*   **Kamera tidak muncul?** Pastikan Anda menekan "Allow/Izinkan" saat browser meminta akses kamera. Pastikan juga tidak ada aplikasi lain (seperti Zoom) yang sedang menggunakan kamera.
*   **Wajah "Unknown" terus?** Cobalah lakukan registrasi ulang dengan pencahayaan yang lebih baik (jangan membelakangi cahaya/backlight).
*   **Model gagal dimuat?** Pastikan internet terhubung karena sistem mengambil model AI dari CDN (Cloud).
