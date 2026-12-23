# Voucher Designer

## Coba dengan data contoh

Buka **Voucher Hotspot → Voucher Designer** atau kunjungi /admin/vouchers/designer setelah masuk. Dua kartu contoh memperlihatkan mode satu kode serta mode username dan password. Kode contoh tidak didaftarkan ke router. Desain juga bisa dibuat sebelum MikroTik terhubung.

1. Pilih F4 (kode warna), A4 (1–3 kolom), termal 58 mm atau termal 80 mm. Pada layar sempit pratinjau A4 menampilkan satu kolom agar terbaca. Periksa jumlah kolom yang sebenarnya di dialog cetak.
2. Pilih gaya Keraton, Garis atau Hemat tinta. Atur nama WiFi, warna, kontak, harga dan durasi. Nilai harga dan durasi mengikuti data batch. Editor hanya mengubah tampilan.
3. Tambahkan logo dan latar PNG, JPEG atau WebP hingga 2 MB per gambar. Gambar diproses di browser. Mode termal dan hemat tinta menyembunyikan latar.
4. Buka **Atur urutan elemen** dan seret baris atau gunakan panah untuk mengurutkan empat bagian kartu.
5. Klik **Simpan desain**. Satu desain aktif tersimpan per alamat situs dan profil browser. Siapa pun yang memakai profil browser yang sama bisa melihat desain dan kontak tersimpan. Penyimpanan privat dapat hilang setelah jendela ditutup. Simpan file logo asli secara terpisah.

## Mencetak kode asli

Klik **Simpan desain** di Voucher Designer. Di atas tabel batch, periksa **Template cetak → Voucher Designer** dan ukuran kertas tersimpan, lalu pilih **Desain & cetak** pada batch yang sesuai. Di pratinjau batch, klik **Cetak / PDF**. Gunakan alamat billing dan profil browser yang sama saat menyimpan dan mencetak.

Tombol cetak mengikuti pilihan di atas tabel. Pilih Kartu klasik, MKS, Simple, Minimal atau HTML bila diperlukan. Pilihan tetap berlaku setelah halaman dimuat ulang. Menyimpan desain baru dari Voucher Designer akan mengaktifkan kembali desain tersebut untuk cetak batch. Jalankan sinkronisasi batch dahulu bila ingin memakai **Belum terpakai saja**. Filter ini mengikuti used_at pada database lokal. Voucher yang sudah dijual tetapi belum dipakai masih bisa lolos filter. Hindari menjual ulang kode yang sama.

Batch besar dibagi menjadi bagian berisi maksimum 120 voucher sesuai urutan kode. Pilih dan cetak setiap bagian satu kali. Catat bagian yang telah dibagikan. Perubahan urutan tidak memengaruhi kode atau kuota.

Untuk A4 gunakan skala 100%, matikan header dan footer, aktifkan grafik latar untuk desain berwarna. Untuk termal pilih media sesuai driver, 58 × 110 mm atau 80 × 100 mm. Target satu voucher per halaman. Cek pratinjau terutama untuk nama panjang, catatan atau gambar. Cetak satu lembar uji sebelum mencetak banyak. Simpan PDF yang berisi kredensial secara privat.

## QR login

QR bersifat opsional dan dibuat secara lokal. Masukkan alamat HTTPS login hotspot milik operator, misalnya https://wifi.example.com/login dengan domain sendiri. Jangan memakai alamat admin billing. Alamat harus berakhir /login tanpa parameter maupun fragmen. Pastikan sertifikat valid dan domain bisa diakses dari WiFi sebelum login.

Aktifkan **Sertakan QR berisi kredensial** lalu cetak satu voucher uji. Hubungkan ponsel ke SSID hotspot, pindai QR dan pastikan sesi yang benar tampil di MikroTik. Fitur ini mengodekan URL login dengan parameter username dan password. Keberhasilan login langsung tergantung pada pengaturan portal. Portal CHAP atau portal yang memerlukan formulir tambahan mungkin tetap meminta login manual.

Siapa pun yang memperoleh QR atau PDF dapat membaca kode. URL bisa tersimpan dalam riwayat dan log. Gunakan voucher terbatas, jangan memakai kata sandi admin, dan nonaktifkan QR jika portal menyimpan URL lengkap. Alamat dan pilihan QR tidak disimpan bersama desain.

## Laporan

Buka **Transaksi Online**, pilih tanggal awal dan akhir, filter router, status atau pencarian, lalu klik **CSV penjualan lunas**. Periode mencakup kedua tanggal, mengikuti paid_at atau created_at jika waktu bayar kosong. Statistik mengikuti filter. CSV mencakup seluruh halaman untuk pesanan paid dan fulfilled, dikelompokkan per tanggal, router dan profil. Nilai penjualan adalah harga paket sebelum biaya lain. Memilih hanya pending atau expired menghasilkan CSV dengan judul kolom saja.

Penjualan tunai voucher cetak dan transaksi agen di luar tabel pesanan online tidak masuk laporan ini. Jangan memakai jumlah cetak atau jumlah login sebagai pengganti bukti pembayaran.

## Kartu kode warna F4

Buka **Voucher Hotspot → Voucher Designer** untuk contoh, atau pilih **Desain & cetak** pada baris batch. Pilih **F4 · Kode warna**. Desain sebelumnya yang sudah disimpan tetap dapat digunakan. Untuk menjadikan F4 pilihan berikutnya, klik Simpan desain. Tidak perlu menempel PHP ke editor.

![Contoh dua jenis kartu F4 dengan data simulasi](tampilan/voucher-f4.png)

- Gunakan ukuran khusus 215 × 330 mm, margin 4 mm, skala 100% dan aktifkan grafik latar. Matikan header dan footer browser. Target 5 kolom × 10 baris per halaman. Uji satu halaman karena area cetak tiap printer berbeda.
- Kartu berukuran 152 × 116 piksel CSS, menampilkan logo atau nama, nominal, kode tunggal atau username dan password, WiFi, DNS, masa aktif, kuota opsional dan nomor WhatsApp. Warna mengikuti harga Rp1.000, 2.000, 3.000, 5.000, 10.000, 15.000, 20.000, 30.000, 50.000 dan 60.000. Harga lainnya memakai biru.
- Aturan durasi menampilkan satuan terbesar. Contoh 24h5m menjadi 24 JAM, 1w2d menjadi 9 HARI. Kuota dan DNS adalah keterangan cetak. Batas data tetap harus sesuai pengaturan router.
- QR berukuran 40 piksel CSS. Pilih QR login MikroTik, isi URL HTTPS tepercaya dan centang persetujuan. Jika hasil sulit dipindai, gunakan A4 untuk QR lebih besar. Cek kode panjang dengan tombol Cetak / PDF. Gunakan A4 bila isian melampaui ukuran kartu.

## Login Page Hotspot

Buka **Voucher Hotspot → Login Page Hotspot** di /admin/vouchers/hotspot-login. Pilih Voucher (kode sama dengan password), Member (username dan password berbeda) atau keduanya. Edit petunjuk, nama, warna, mode terang atau malam, kontak, paket, logo dan gambar latar. Daftar paket adalah teks informasi. Desain ini tidak mengubah tarif, profil Hotspot ataupun halaman login billing.

![Editor halaman login](tampilan/login-hotspot.png)

1. Gunakan data simulasi di pratinjau. Simpan desain di browser, lalu unduh login.html. Logo dan latar disematkan ke file. Pastikan ruang penyimpanan router mencukupi.
2. Di WinBox periksa **IP → Hotspot → Server Profiles** dan catat profil serta HTML Directory yang aktif. Unduh salinan lengkap folder tersebut lewat Files. Buat folder uji berisi salinan semua file bawaan. Ganti hanya login.html pada salinan. Pertahankan md5.js bawaan untuk HTTP-CHAP. Pertahankan juga halaman status dan logout.
3. Pakai profil dan SSID uji yang mengarah ke folder salinan. Pastikan domain hotspot, HTTPS dan sertifikatnya valid. Gunakan satu kode uji dan satu akun member untuk memeriksa login, penolakan password salah, pengalihan, status, dan logout. Halaman yang dibuka langsung dari laptop belum diproses RouterOS.
4. Jika berhasil, terapkan folder baru pada profil tujuan. Bila bermasalah, kembalikan HTML Directory ke folder lama. Aplikasi tidak mengunggah file atau mengubah router otomatis.

## Pesan dan warna voucher

1. Buka **Desain & cetak** pada batch yang diinginkan. Pilih **F4 · Kode warna** lalu ubah **Pesan di bawah voucher**. Kosongkan pesan bila hanya ingin menampilkan nomor WhatsApp. Kosongkan keduanya untuk menghilangkan seluruh teks bagian bawah pada voucher asli. Kartu contoh tetap ditandai CONTOH.
2. Buka **Warna per profil atau harga**. Pilih Profil untuk mencocokkan nama paket atau Harga untuk mencocokkan nominal rupiah tanpa tanda pemisah. Isian awal mengikuti batch yang dibuka. Pilih warna dan tekan **Terapkan warna**. Klik nama aturan untuk mengeditnya atau Hapus untuk kembali ke warna sebelumnya.
3. Klik **Simpan desain**. Aturan berlaku di browser dan alamat billing yang sama, termasuk batch lain dengan profil atau harga yang cocok. Nama profil tidak membedakan huruf besar dan kecil. Aturan profil mengalahkan aturan harga. Misalnya jika semua voucher 5000 berwarna hijau dan profil Malam berwarna ungu, voucher Malam seharga 5000 tetap ungu. Tanpa aturan, F4 mengikuti palet bawaan dan A4 mengikuti warna utama. Mode hemat tinta dan termal tetap monokrom.

## Perataan dan banner login hotspot

Di **Login Page Hotspot**, atur **Perataan teks** ke kiri, tengah atau kanan. Buka **Banner iklan geser** dan tambahkan hingga lima gambar PNG, JPEG atau WebP, masing-masing maksimal 2 MB. Rasio yang disarankan 3:1, misalnya 900 × 300 piksel. Atur deskripsi, urutan dan posisi banner sebelum judul atau setelah tombol masuk.

Satu gambar ditampilkan tanpa tombol. Untuk beberapa gambar, pelanggan dapat menggeser dengan jari atau menekan tombol panah. Banner dimuat dari file login.html sehingga tidak memerlukan akses internet sebelum login. Klik **Simpan desain**, lalu **Unduh login.html** dan pasang ulang di folder uji router. Periksa ukuran file hasil ekspor dan ruang penyimpanan router.

## Generate voucher dari profil manual

1. Di WinBox, pastikan nama profil muncul di IP → Hotspot → User Profiles pada router yang benar. Server Profiles dan Paket Voucher lokal saja tidak membuat User Profile di MikroTik.
2. Buka Voucher Hotspot → Voucher (Batch), pilih router dan klik Muat ulang profil. Pilih profil hotspot. Metadata Mikhmon atau Paket Voucher aktif dengan router dan nama profil yang sama dapat mengisi harga serta batas waktu otomatis.
3. Untuk profil manual, ketik harga rupiah tanpa pemisah dan batas pemakaian, misalnya 5000 dan 3h. Nilai 0 pada harga berarti gratis. Durasi dikirim ke limit-uptime MikroTik (total waktu online). Jika butuh kedaluwarsa kalender, periksa pengaturan profil router secara terpisah.
4. Coba jumlah 1 dan mode Voucher untuk satu kode atau Member untuk username dan sandi berbeda. Klik Buat sekali. Tindakan ini mendaftarkan pengguna ke MikroTik dan memerlukan izin tulis.
5. Tunggu ready, klik Desain & cetak lalu Cetak / PDF. Untuk partial hanya kode yang berhasil diteruskan ke halaman cetak. Jika failed, periksa koneksi, izin API, profil dan daftar pengguna di router sebelum mencoba lagi.
