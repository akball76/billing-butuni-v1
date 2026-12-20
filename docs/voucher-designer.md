# Voucher Designer

## Coba dengan data contoh

Buka **Voucher Hotspot → Voucher Designer** atau kunjungi /admin/vouchers/designer setelah masuk. Dua kartu contoh memperlihatkan mode satu kode serta mode username dan password. Kode contoh tidak didaftarkan ke router. Desain juga bisa dibuat sebelum MikroTik terhubung.

1. Pilih A4 (1–3 kolom), termal 58 mm atau termal 80 mm. Pada layar sempit pratinjau A4 menampilkan satu kolom agar terbaca. Periksa jumlah kolom yang sebenarnya di dialog cetak.
2. Pilih gaya Keraton, Garis atau Hemat tinta. Atur nama WiFi, warna, kontak, harga dan durasi. Nilai harga dan durasi mengikuti data batch. Editor hanya mengubah tampilan.
3. Tambahkan logo dan latar PNG, JPEG atau WebP hingga 2 MB per gambar. Gambar diproses di browser. Mode termal dan hemat tinta menyembunyikan latar.
4. Buka **Atur urutan elemen** dan seret baris atau gunakan panah untuk mengurutkan empat bagian kartu.
5. Klik **Simpan desain**. Satu desain aktif tersimpan per alamat situs dan profil browser. Siapa pun yang memakai profil browser yang sama bisa melihat desain dan kontak tersimpan. Penyimpanan privat dapat hilang setelah jendela ditutup. Simpan file logo asli secara terpisah.

## Mencetak kode asli

Pada tabel batch pilih **Desain & cetak**. Pilihan **Cetak** lama tetap tersedia untuk template MKS, Simple, Minimal dan HTML. Jalankan sinkronisasi batch dahulu bila ingin memakai **Belum terpakai saja**. Filter ini mengikuti used_at pada database lokal. Voucher yang sudah dijual tetapi belum dipakai masih bisa lolos filter. Hindari menjual ulang kode yang sama.

Batch besar dibagi menjadi bagian berisi maksimum 120 voucher sesuai urutan kode. Pilih dan cetak setiap bagian satu kali. Catat bagian yang telah dibagikan. Perubahan urutan tidak memengaruhi kode atau kuota.

Untuk A4 gunakan skala 100%, matikan header dan footer, aktifkan grafik latar untuk desain berwarna. Untuk termal pilih media sesuai driver, 58 × 110 mm atau 80 × 100 mm. Target satu voucher per halaman. Cek pratinjau terutama untuk nama panjang, catatan atau gambar. Cetak satu lembar uji sebelum mencetak banyak. Simpan PDF yang berisi kredensial secara privat.

## QR login

QR bersifat opsional dan dibuat secara lokal. Masukkan alamat HTTPS login hotspot milik operator, misalnya https://wifi.example.com/login dengan domain sendiri. Jangan memakai alamat admin billing. Alamat harus berakhir /login tanpa parameter maupun fragmen. Pastikan sertifikat valid dan domain bisa diakses dari WiFi sebelum login.

Aktifkan **Sertakan QR berisi kredensial** lalu cetak satu voucher uji. Hubungkan ponsel ke SSID hotspot, pindai QR dan pastikan sesi yang benar tampil di MikroTik. Fitur ini mengodekan URL login dengan parameter username dan password. Keberhasilan login langsung tergantung pada pengaturan portal. Portal CHAP atau portal yang memerlukan formulir tambahan mungkin tetap meminta login manual.

Siapa pun yang memperoleh QR atau PDF dapat membaca kode. URL bisa tersimpan dalam riwayat dan log. Gunakan voucher terbatas, jangan memakai kata sandi admin, dan nonaktifkan QR jika portal menyimpan URL lengkap. Alamat dan pilihan QR tidak disimpan bersama desain.

## Laporan

Buka **Transaksi Online**, pilih tanggal awal dan akhir, filter router, status atau pencarian, lalu klik **CSV penjualan lunas**. Periode mencakup kedua tanggal, mengikuti paid_at atau created_at jika waktu bayar kosong. Statistik mengikuti filter. CSV mencakup seluruh halaman untuk pesanan paid dan fulfilled, dikelompokkan per tanggal, router dan profil. Nilai penjualan adalah harga paket sebelum biaya lain. Memilih hanya pending atau expired menghasilkan CSV dengan judul kolom saja.

Penjualan tunai voucher cetak dan transaksi agen di luar tabel pesanan online tidak masuk laporan ini. Jangan memakai jumlah cetak atau jumlah login sebagai pengganti bukti pembayaran.
