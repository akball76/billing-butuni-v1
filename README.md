# BILLING BUTUNI

[Panduan instalasi dan pengujian](docs/operasional.md) · [Rancangan layanan sewa dan audit awal](docs/komersial.md) · [Voucher Designer](docs/voucher-designer.md) · [GenieACS di VirtualBox](docs/genieacs.md)

Versi web untuk uji lokal. Admin utama dapat mengelola menu di **Pengaturan Sidebar**. Delapan menu tambahan aktif bagi admin utama. Pembayaran, WhatsApp dan Telegram dinonaktifkan saat instalasi baru.

## Instalasi di laptop

Pasang [Node.js 22](https://nodejs.org/en/download) beserta npm. Gunakan Git untuk kloning atau ekstrak arsip ZIP dan langsung mulai dari langkah 2. Pastikan laptop terhubung ke internet selama instalasi.

1. Jika menggunakan Git, jalankan perintah berikut.

   ```sh
   git clone https://github.com/akball76/billing-butuni-v1.git
   cd billing-butuni-v1
   ```

2. Buka terminal di folder yang berisi package.json. Pada Windows, gunakan Command Prompt. Jalankan kedua perintah ini.

   ```sh
   npm ci
   npm start
   ```

3. Biarkan terminal tetap terbuka. Kunjungi [panel admin](http://127.0.0.1:3000/admin/login) atau [portal pelanggan](http://127.0.0.1:3000/customer/login). Nama pengguna awal adalah **admin**. Buka settings.json dengan editor teks dan lihat nilai **admin_password**. Kata sandi dibuat secara acak di laptop saat pertama kali dijalankan. Jangan mengirimkan file ini kepada orang lain.
4. Tekan Ctrl+C untuk berhenti. Untuk membuka kembali cukup jalankan `npm start`. Jika port 3000 terpakai, periksa port di terminal atau ubah server_port di settings.json saat aplikasi berhenti.

## Data dan pemecahan masalah

- Instalasi baru memakai SQLite kosong. Data Cloud tidak disalin. Saat aplikasi berhenti, cadangkan settings.json, .env, database, data dan public/uploads sebelum memperbarui kode. Hindari memasukkan data asli selama uji coba.
- Jika instalasi better-sqlite3 gagal, periksa versi dengan `node -v`. Jika kompilasi lokal diperlukan, pasang Python dan alat kompilasi C++ sesuai [panduan node-gyp](https://github.com/nodejs/node-gyp#installation), lalu jalankan kembali `npm ci`.
- Jika hanya ada .env tanpa settings.json, pulihkan pasangan file dari cadangan atau pindahkan konfigurasi lama ke tempat aman sebelum membuat instalasi baru.
- Uji di komputer sendiri. Tinjau keamanan, kebijakan privasi, pembayaran, HTTPS dan cadangan sebelum penggunaan produksi. Aplikasi Android tidak disertakan.

## Lisensi

[Butuni Digital Networking](https://butunidigitalnetworking.com) · BILLING BUTUNI. Pemberitahuan hak cipta dan lisensi ISC disertakan di [LICENSE](LICENSE).
