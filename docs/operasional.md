# Panduan uji BILLING BUTUNI

Gunakan jaringan privat dan data uji. Cabang ini untuk evaluasi. Server GenieACS dapat ditambahkan kemudian.

## Membuka versi uji dari MacBook

Untuk instalasi yang sudah aktif, biarkan folder lama dan proses PM2 tetap berjalan. Masuk lewat SSH ke Ubuntu. Gunakan direktori terpisah dan basis data kosong agar pengujian tidak menggandakan pengiriman tagihan, isolir atau notifikasi. Periksa port dengan `ss -ltn`.

## Ubuntu Server, Debian, Linux Desktop dan VPS Linux

Pada Ubuntu atau Debian pasang alat kompilasi berikut. Gunakan akun layanan biasa untuk aplikasi.

```bash
sudo apt update
sudo apt install -y git build-essential python3 ca-certificates
```

Pasang [Node.js 22](https://nodejs.org/en/download) sesuai arsitektur mesin. Jika sudah memakai nvm, jalankan `nvm install 22` dan `nvm use 22`. Pastikan `node -v` menampilkan v22. Jangan menyalin node_modules dari mesin lain.

```bash
cd ~
git clone --branch butuni-access-vouchers https://github.com/akball76/billing-butuni-v1.git butuni-uji
cd butuni-uji
npm ci
node -e "require('better-sqlite3')(':memory:')"
npm run setup
node -e "const s=require('./settings.json');s.server_port=3189;s.trust_proxy=false;require('fs').writeFileSync('settings.json',JSON.stringify(s,null,2))"
npm start
```

Jalankan setup sekali saja. Konfigurasi awal memakai 127.0.0.1 dan port 3000. Contoh ini memilih 3189 agar dapat berjalan bersama Billing di 3100. Gunakan akun admin dan baca admin_password di settings.json secara lokal. Ganti sandi dan simpan file itu secara privat. Di desktop Linux buka http://127.0.0.1:3189/admin/login.

Untuk VM atau VPS buka terminal kedua pada Mac dan buat terowongan SSH. Ganti HOST dengan alamat yang dipakai untuk masuk ke Ubuntu. Biarkan koneksi terbuka.

```bash
ssh -L 3189:127.0.0.1:3189 akbal@HOST
```

Jika VirtualBox NAT meneruskan SSH dari port Mac 2222 ke port tamu 22, gunakan `ssh -p 2222 -L 3189:127.0.0.1:3189 akbal@127.0.0.1`. Buka alamat yang sama di Mac. Jika server tidak dapat menjangkau OLT atau MikroTik, periksa rute dari VM ke jaringan manajemen. Di VPS gunakan VPN per operator. Jangan membuka SNMP, Telnet, API router atau API ACS ke internet.

### Menjalankan otomatis di Ubuntu

Setelah uji manual berhasil, hentikan npm start dengan Ctrl+C. Dari folder uji jalankan sebagai pengguna yang sama. Lewati instalasi PM2 bila sudah tersedia.

```bash
npm install -g pm2
pm2 start app-customer.js --name butuni-uji
pm2 status
pm2 startup
```

Jalankan perintah yang dicetak oleh PM2 untuk systemd, kemudian `pm2 save`. Periksa `pm2 logs butuni-uji --lines 30` dan uji setelah reboot. Gunakan satu proses per instalasi agar cron tidak berjalan ganda. Untuk menghentikan uji jalankan `pm2 stop butuni-uji` dan `pm2 save`. Di Linux Desktop matikan suspend otomatis jika mesin dipakai sebagai server.

### VPS dengan domain setelah lolos uji

Arahkan DNS ke VPS, gunakan TLS dan reverse proxy seperti Caddy. Contoh satu domain pada mesin yang sama.

```
uji.example.com {
    reverse_proxy 127.0.0.1:3189
}
```

Gunakan domain sendiri. Aktifkan trust_proxy dan cookie_secure bernilai true di settings.json untuk satu proxy tepercaya dengan HTTPS. Pertahankan bind lokal. Batasi panel admin lewat VPN atau kebijakan akses proxy. Gunakan NODE_ENV=production, batasi SSH, dan buka hanya layanan web yang diperlukan. Verifikasi login, logout, IP pengunjung, webhook uji, log, rotasi rahasia dan pemulihan backup sebelum menerima pelanggan.

## Windows Server dan Windows Desktop

Pilihan untuk server adalah VM Ubuntu di Hyper-V dengan langkah Linux di atas. Untuk uji native pasang Git, Node.js 22 x64 serta Python dan Visual Studio Build Tools dengan beban kerja C++ jika modul SQLite perlu dikompilasi. Buka Command Prompt sebagai akun aplikasi.

```bat
git clone --branch butuni-access-vouchers https://github.com/akball76/billing-butuni-v1.git butuni-uji
cd butuni-uji
npm ci
node -e "require('better-sqlite3')(':memory:')"
npm run setup
npm start
```

Buka http://127.0.0.1:3000/admin/login atau sesuaikan server_port jika bentrok. Batasi akses NTFS ke direktori aplikasi. Untuk mulai otomatis hentikan proses manual, lalu buat tugas Task Scheduler dengan pemicu At startup, program berupa path lengkap node.exe dari `where node`, argumen app-customer.js dan Start in berisi folder absolut butuni-uji. Pilih akun layanan terbatas, aktifkan mulai ulang saat gagal, nonaktifkan batas durasi dan cegah proses ganda. Uji setelah reboot. Untuk macOS gunakan Git dan Node 22 serta langkah npm yang sama. Pasang Xcode Command Line Tools bila kompilasi diperlukan.

## Menguji jaringan dan voucher

1. Tambahkan MikroTik aktif. Cocokkan angka sesi PPPoE dengan PPP Active yang difilter service pppoe. Satu akun dapat memiliki beberapa sesi. Pengguna yang sedang putus tidak dapat dihitung dari daftar sesi aktif saja.
2. Di Manajemen OLT, tambahkan IP privat, merek, port dan community SNMP baca saja. Batasi sumber ke IP server. Gunakan tombol Perbarui di Jaringan akses. Ringkasan dapat tersimpan 10 detik dan tabel lengkap 120 detik. Jika hanya 1/2 OLT terbaca, angka hanya mewakili satu OLT. Bandingkan dengan panel resmi. Hindari mendaftarkan perangkat yang sama dua kali.
3. ACS terpisah dan mungkin menunjukkan Tidak tersedia. Saat sudah ada server, hubungkan API privat dan arahkan Inform TR-069 modem ke alamat yang dapat dijangkau modem. Jangan menjumlahkan hitungan ACS dan OLT.
4. Di Voucher Hotspot pilih batch uji lalu Cetak. Pilih Kartu Butuni untuk mengubah nama WiFi, warna, kolom A4, harga dan kontak. Simpan di browser hanya menyimpan preferensi desain pada origin tersebut. Pengaturan tidak dibagikan antar komputer. Untuk desain lain gunakan MKS, Simple, Minimal atau editor HTML dengan placeholder. Template PHP Mikhmon tidak dijalankan. Hanya gunakan HTML buatan admin tepercaya. Cetak A4 pada skala 100%, nonaktifkan header/footer browser, cek satu lembar dan login dengan satu voucher sebelum mencetak seluruh batch.

### OLT di luar profil bawaan

Daftar merek bawaan meliputi ZTE, Huawei, V-SOL, FiberHome, C-DATA, HIOSO, HSGQ dan BDCOM serta Generic. Pilihan merek bukan jaminan kecocokan firmware. Gunakan profil lokal untuk tabel SNMP v2c dengan satu baris integer per ONU dan indeks bersama. Pada mesin server buat config/olt-profiles.json. Contoh berikut memakai OID ilustrasi yang wajib diganti sesuai MIB vendor. Kunci 7 adalah ID OLT di database, bukan nomor PON.

```json
{
  "7": {
    "pon": "EPON",
    "status": "1.3.6.1.4.1.0.1",
    "name": "1.3.6.1.4.1.0.2",
    "serial": "1.3.6.1.4.1.0.3",
    "online": [1],
    "offline": [2, 3]
  }
}
```

Gunakan EPON atau GPON. name dan serial opsional untuk kolom teks. Gunakan OID kolom tanpa indeks pelanggan. Kolom status wajib, maksimum 5.000 baris per OLT, kode online dan offline harus berbeda. Kode tak dikenal atau tabel kosong menimbulkan peringatan. Restart proses uji untuk membersihkan cache. Bandingkan nomor port, sampel ONU online dan offline dengan panel vendor. Profil ini hanya untuk memantau. Redaman, LOS, penyebab mati, otorisasi dan perubahan WAN memerlukan validasi terpisah. Hapus entri ID untuk kembali ke profil bawaan. File ini diabaikan Git dan harus ikut backup.

### Memeriksa setiap sumber

Buka Dashboard → Jaringan akses → Rincian per router dan OLT. Gunakan Perbarui setelah mengubah konfigurasi. Sesi dan akun dibedakan per router. Dua sesi aktif dengan nama pengguna sama pada router yang sama dihitung sebagai dua sesi dan satu akun. Jumlah ini tidak menyatakan banyaknya pelanggan offline. Bila perangkat gagal dibaca, periksa rute privat dari Ubuntu, izin API MikroTik atau akses SNMP, lalu cocokkan profil OID. Perangkat yang gagal tidak menyumbang angka pada total.

### Daya optik dan penyebab offline untuk profil lokal

Di menu Kelola OLT lihat ID di sebelah nama. Jika MIB vendor mencantumkan tabel RX dan penyebab terakhir, gabungkan properti berikut ke objek ID yang sama di config/olt-profiles.json. Semua angka di contoh ini khusus simulasi. Jangan memakai nilai ini di jaringan nyata tanpa memeriksa MIB untuk model dan firmware terkait.

```json
{
  "rx": "1.3.6.1.4.1.0.4",
  "rxScale": 0.01,
  "rxOffset": 0,
  "reason": "1.3.6.1.4.1.0.5",
  "reasonCodes": {"7": "los", "8": "power", "9": "disabled"}
}
```

Kolom opsional memakai indeks yang sama dengan tabel status. Nilai dBm dihitung dari angka mentah dikali rxScale lalu ditambah rxOffset. Contoh -2810 menjadi -28,10 dBm. Hanya RX ONU online yang dihitung. Di bawah -27 dBm ditandai lemah. Di luar -60 sampai +10 dBm ditampilkan N/A. Periksa satu ONU dengan hasil yang diketahui dari panel OLT. Jika vendor memakai nilai khusus, unit nonlinier atau indeks lain, jangan aktifkan kolom tersebut sebelum ada penyesuaian.

Untuk ONU offline, gunakan los untuk kehilangan sinyal, power untuk Dying Gasp, disabled untuk penonaktifan oleh OLT, dan unknown untuk sebab yang tidak diketahui. LOS dapat terjadi karena berbagai gangguan optik. Pastikan penyebab sebelum mengirim teknisi. Bila OID opsional gagal, lihat peringatan di Manajemen OLT. Informasi yang berasal dari kode tak dikenal tidak boleh dipakai untuk diagnosis pasti.

## Cadangan, pembaruan dan pemulihan

Hentikan proses sebelum menyalin data SQLite. Simpan folder database beserta WAL, data, public/uploads, settings.json, .env, profil OLT serta penyimpanan sesi integrasi yang dipakai. Enkripsi cadangan di lokasi lain dan simpan nomor commit dari git rev-parse HEAD. Uji pemulihan dalam lingkungan terisolasi tanpa akses ke jaringan pelanggan. Untuk pembaruan, uji commit baru dengan npm ci dan node --test dahulu. Bila gagal, hentikan versi baru, pulihkan kode dan cadangan yang berpasangan, periksa jumlah pelanggan, status bayar dan saldo sebelum mengaktifkan cron. Jangan menjalankan setup ulang pada instalasi lama.
