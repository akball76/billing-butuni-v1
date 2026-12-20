# BILLING BUTUNI untuk operator RT/RW Net

**Keputusan awal** — Lanjutkan uji terbatas dengan data contoh. Tunda penjualan layanan produksi sampai risiko keamanan, pemulihan dan akurasi penagihan lolos uji. Dokumen ini menjelaskan rancangan produk. Panel sewa, registrasi operator dan penagihan langganan belum diimplementasikan.

## Penawaran

Halaman publik [Bilingku](https://bilingku.id/) menampilkan ISP billing, monitoring OLT, WhatsApp, invoice dan remote access sebagai layanan yang saling melengkapi. Gunakan pola pemisahan produk itu sebagai acuan. Alur di bawah merupakan usulan Butuni. Harga dan arsitektur internal Bilingku tidak diasumsikan.

| Paket usulan | Untuk siapa | Fitur dan batas awal untuk divalidasi |
|---|---|---|
| Rintis | Operator satu lokasi | 1 router, sampai 100 pelanggan aktif, invoice, PPPoE dan cetak voucher |
| Tumbuh | Operator fiber | 3 router, sampai 500 pelanggan aktif, FUP, OLT yang sudah diuji, teknisi dan kasir |
| Mandiri | Operator beberapa wilayah | Instans khusus, domain sendiri, batas berdasarkan uji beban dan dukungan terjadwal |

Pisahkan biaya pemasangan, langganan bulanan, pesan berbayar, penyimpanan, integrasi OLT dan ACS. Hitung harga dasar dari biaya server, backup, dukungan, penyedia pembayaran, pajak dan cadangan insiden per operator dibagi satu dikurangi margin sasaran. Uji kesediaan membayar dengan dua atau tiga operator sebelum mengumumkan tarif. Tampilkan kompatibilitas per model dan firmware sebelum menerima pesanan.

## Alur pelanggan sewa

1. Situs Butuni menampilkan demo data fiktif, matriks kompatibilitas, batas paket, biaya tambahan, kebijakan data dan kontak dukungan. Daftar memakai email terverifikasi dan MFA untuk pemilik.
2. Panel pusat membuat ID operator permanen, subdomain, masa percobaan dan instans. Pemilik mengundang staf sesuai peran. Akses bantuan Butuni harus terbatas waktu, disetujui dan tercatat.
3. Sambungkan VPN jaringan operator. Uji akses baca MikroTik dan OLT. Impor daftar pelanggan lewat pratinjau, tandai duplikat dan lakukan rekonsiliasi. Aktifkan aksi tulis hanya setelah uji pada pelanggan contoh.
4. Pisahkan invoice sewa Butuni kepada operator dari invoice internet operator kepada pelanggan. Gunakan ID pembayaran unik, verifikasi webhook, proses transaksi sekali meski webhook dikirim ulang dan cocokkan mutasi harian.
5. Kirim pengingat, beri masa tenggang dan mode baca/ekspor bila sewa habis. Jangan memutus akses internet pelanggan akhir karena keterlambatan operator. Lakukan ekspor, konfirmasi penutupan, cabut kredensial dan hapus sesuai kebijakan retensi.

## Arsitektur yang disarankan

Aplikasi saat ini memakai pengaturan dan SQLite per instalasi. Untuk pilot gunakan satu VM terisolasi per operator atau container terpisah dengan volume, pengguna OS, jaringan, kunci, domain, sesi, cron dan backup masing-masing. Pisahkan rute VPN agar dua operator dengan IP privat identik tidak tertukar. Jalankan satu penjadwal per instans.

Panel pusat menyimpan operator, paket, langganan, invoice sewa, riwayat pembayaran, status instans dan peristiwa audit. Pisahkan dari basis data pelanggan internet. Gunakan antrean penyediaan yang aman untuk dicoba ulang. Simpan rahasia di pengelola rahasia per operator. Akses dashboard pusat cukup memuat kesehatan instans dan statistik agregat.

Jika biaya instans mulai tinggi, ukur alternatif PostgreSQL dengan isolasi tenant, kebijakan akses per baris, pembatasan pekerjaan latar, cache dan penyimpanan file. Wajib uji akses silang sebelum migrasi. Cadangkan dan uji pemulihan satu operator tanpa mengubah operator lain.

## Hasil pemeriksaan cabang uji

- Linux x64, Node 22.16, instalasi npm ci, SQLite, 20 tes Node, login admin, halaman OLT, dashboard tanpa ACS, voucher dan cetak PDF di Chromium. Simulasi SNMP tiga ONU memeriksa RX lemah, LOS dan Dying Gasp di Chromium pada lebar 1366 dan 375 piksel. Empat desain masing-masing diuji dengan 36 kredensial berbeda antara username dan password. Uji lebar 375 piksel memeriksa luapan horizontal halaman cetak. Belum diuji printer fisik, perangkat jaringan riil, Windows, macOS atau pembayaran riil.
- Audit npm dengan opsi --omit=dev pada lockfile lama menghasilkan 47 temuan. Setelah pembaruan dalam rentang versi yang diizinkan tersisa 5, terdiri dari 1 tinggi pada xlsx serta 4 sedang di rantai Telegram dan request. Hasil dapat berubah sesuai basis data advisori. Ulangi sebelum setiap rilis.
- Perbaikan mencakup pemilihan desain cetak, password di Minimal, perubahan status aktif OLT dari nilai formulir 0, port OLT API native, pengurangan pengiriman kredensial OLT ke browser, dan pengaturan trust_proxy false. Tidak ada jaminan bebas bug.

## Syarat rilis dan urutan perbaikan

| Prioritas | Tindakan | Bukti kelulusan |
|---|---|---|
| P0 | Ganti parser xlsx yang terdampak atau nonaktifkan impor berkas tak tepercaya. Evaluasi pengganti dependensi Telegram dan request. | Audit ulang, uji impor terbatas ukuran, uji ekspor, gagal aman pada berkas rusak |
| P0 | Pisahkan operator, batasi peran admin, kasir, agen dan teknisi, hilangkan kunci dari URL dan log, batasi ukuran unggahan, sanitasi HTML template dengan daftar izin, lindungi formulir dari CSRF. Gunakan sesi persisten dan rahasia unik. | Akun A tidak bisa melihat atau mengubah data B melalui URL, API, ekspor, cache, log dan file. Kasir tidak dapat mengubah router. |
| P0 | Simulasikan bayar ganda, jumlah salah, webhook tertunda, isolir dan buka isolir, pembatalan, FUP lintas bulan dan restart saat proses berjalan. | Satu transaksi menghasilkan satu pencatatan, tanpa salah isolir atau perubahan kecepatan ganda |
| P0 | Uji pemulihan dan rollback. Pisahkan backup terenkripsi dari mesin aplikasi. | Pulihkan pelanggan, invoice, voucher dan konfigurasi di mesin kosong, catat durasi dan kehilangan data |
| P1 | Uji model OLT, revisi firmware dan profil MIB. Catat status online, offline, kode tak dikenal, serial dan redaman secara terpisah. | Bandingkan total per PON dengan panel vendor dan cabut satu ONU uji. Kegagalan baca tidak dihitung sebagai seluruh pelanggan offline. |
| P1 | Uji koneksi router lambat, 100 dan 500 pelanggan, batch voucher besar, printer A4 dan termal, serta pemakaian beberapa staf. | Catat latensi persentil 95, memori, keberhasilan cetak dan waktu pemulihan. Tetapkan batas paket dari hasil nyata. |

Pertahankan pemberitahuan hak cipta dan izin ISC dalam setiap salinan sesuai LICENSE. Inventarisasi lisensi dependensi, aset, font dan hak penggunaan merek sebelum distribusi. Siapkan syarat layanan, perjanjian pengolahan data, retensi, prosedur insiden dan telaah kewajiban perlindungan data Indonesia dengan penasihat yang sesuai.
