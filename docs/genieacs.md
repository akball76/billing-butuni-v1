# GenieACS untuk BILLING BUTUNI di VirtualBox

Panduan lab Ubuntu 24.04 dengan jaringan NAT, billing uji di port 3189 dan SSH Mac ke Ubuntu. Skrip tidak mengubah PM2, MikroTik, ONU atau settings.json. Sediakan ruang kosong beberapa GB dan pantau RAM dengan `free -h`. MongoDB 8 membutuhkan AVX di x86_64 atau ARMv8.2-A ke atas di arm64. Periksa `uname -m` di dalam VM. Gunakan Docker Engine terbaru (minimal 28 untuk pembatasan localhost di jaringan bersama) dan Compose v2.

## 1. Siapkan Ubuntu

Di sesi SSH Ubuntu jalankan `docker --version` dan `docker compose version`. Jika Docker belum dipasang, pada Ubuntu 24.04 gunakan perintah berikut. Jika memakai Docker CE, gunakan plugin docker-compose-plugin dari repositori Docker yang sama dan hindari mencampur paket.

```bash
sudo apt update
sudo apt install -y docker.io docker-compose-v2 curl openssl
sudo systemctl enable --now docker
```

Dari folder uji yang sudah menggunakan cabang butuni-access-vouchers jalankan perintah berikut. Jika cabang berbeda atau git pull gagal, berhenti dan periksa `git status -sb` sebelum melanjutkan.

```bash
cd ~/butuni-uji &&
git pull --ff-only origin butuni-access-vouchers &&
bash scripts/genieacs.sh start &&
pm2 restart butuni-uji
```

Tunggu sampai muncul pesan **Panel dan API siap**. Instalasi pertama mengunduh image dan paket. Skrip memakai sudo untuk Docker jika dibutuhkan. Rahasia sesi panel tersimpan di deploy/genieacs/.env dengan izin 600. Simpan salinan aman di luar Git. Jangan membagikan file ini atau keluaran docker compose config. MongoDB memakai volume butuni-acs_database dan jaringan internal proyek tanpa port host. MongoDB dan NBI tanpa autentikasi khusus dalam lab ini. Gunakan VM tepercaya tanpa pengguna lain dan jangan hubungkan kontainer lain ke jaringan tersebut.

## 2. Buka panel dari Mac

Pada Terminal Mac baru, gunakan port host SSH yang sudah berhasil dipakai. Contoh ini memakai aturan NAT TCP 127.0.0.1 port 2222 ke Ubuntu port 22.

```bash
ssh -N -o ExitOnForwardFailure=yes -p 2222 -L 3300:127.0.0.1:3300 akbal@127.0.0.1
```

Biarkan terminal terbuka dan buka http://127.0.0.1:3300 dari Mac. Selesaikan inisialisasi panel lokal, buat atau ganti kata sandi admin bawaan segera. Periksa preset dan provision bawaan. Nonaktifkan yang belum ditinjau sebelum menghubungkan ONU. Jangan teruskan port panel, NBI, MongoDB atau file server melalui NAT. Bila koneksi SSH lama sudah meneruskan 3189, biarkan aktif.

## 3. Sambungkan billing uji

Buka /admin/settings di billing uji. Catat konfigurasi lama agar bisa dipulihkan. Di **API Eksternal**, nonaktifkan **Gunakan Built-in ACS Server**, isi **GenieACS API URL** dengan `http://127.0.0.1:17557`, lalu kosongkan username dan password API. Akun panel terpisah. Simpan, jalankan `pm2 restart butuni-uji` dan klik **Uji koneksi tersimpan**. Nol perangkat berarti API menjawab dan inventaris masih kosong. Menghubungkan MikroTik saja tidak mendaftarkan ONU ke GenieACS.

## 4. Uji satu ONU melalui NAT

Lewati bagian ini sampai panel dan koneksi billing siap. Gunakan hanya jaringan manajemen lab terisolasi yang Anda kuasai. HTTP di sini tidak terenkripsi. Untuk akses lintas jaringan gunakan VPN atau TLS dan pembatasan sumber. Jangan membuka port internet. Docker dapat melewati aturan UFW biasa.

1. Atur **Admin → Config → cwmp.auth** di GenieACS sebelum membuka akses. Untuk satu ONU lab gunakan ekspresi `AUTH("nama-unik", "rahasia-acak")` dengan dua nilai baru milik Anda. Gunakan kredensial ACS yang sama di ONU. Bedakan dari kredensial Connection Request dan login panel. Uji penolakan kredensial salah sebelum memakai perangkat operasional.
2. Di Ubuntu lihat IP adaptor NAT dengan `ip -4 route get 1.1.1.1` pada bagian src. Ubah hanya baris CWMP_BIND di `nano ~/butuni-uji/deploy/genieacs/.env` menjadi alamat itu, misalnya `CWMP_BIND=10.0.2.15`. Jangan pakai 0.0.0.0. Dari ~/butuni-uji jalankan `bash scripts/genieacs.sh start` lagi.
3. Pada Mac buka VirtualBox → Settings → Network → NAT → Advanced → Port Forwarding. Tambahkan satu aturan TCP. Contoh berikut mengasumsikan IP Mac di jaringan manajemen 192.168.88.20 dan IP NAT guest 10.0.2.15. Ganti kedua IP sesuai jaringan.

| Host IP | Host port | Guest IP | Guest port |
|---|---:|---|---:|
| 192.168.88.20 | 7547 | 10.0.2.15 | 17547 |

4. Batasi akses ke IP ONU uji di firewall jaringan manajemen. Pastikan ONU memiliki rute menuju IP Mac. Jika Mac hanya terhubung ke Wi-Fi pelanggan tanpa rute manajemen, port forwarding saja tidak cukup. Jangan mengubah aturan SSH.
5. Cadangkan pengaturan TR-069 ONU. Isi ACS URL dengan `http://192.168.88.20:7547/` sesuai IP Mac. Aktifkan Periodic Inform, misalnya 300 detik. Tunggu Inform pertama dan periksa serial di Devices, kemudian tes ulang billing. Jika perlu, tautkan serial ke pelanggan. Status Inform tidak membuktikan Connection Request dari ACS bisa menjangkau ONU di balik NAT.
6. Setelah uji, pulihkan konfigurasi ONU, hapus aturan TCP 7547 di VirtualBox, kembalikan CWMP_BIND ke 127.0.0.1 lalu jalankan skrip start kembali.

## Pemeriksaan dan pemulihan

```bash
cd ~/butuni-uji
bash scripts/genieacs.sh status
sudo docker compose -f deploy/genieacs/compose.yaml logs --tail 30 mongo cwmp nbi ui
```

Jangan membagikan log tanpa menyamarkan informasi perangkat. Bila panel tidak muncul, cek tunnel SSH dan port 3300 di Mac. Bila MongoDB gagal, periksa dukungan CPU, ruang disk dan RAM VM. Jika port terpakai, periksa `sudo ss -lntp` sebelum mengubah apa pun. Port file server hanya di localhost 17567 dan belum disiapkan untuk transfer firmware.

Untuk menghentikan lab, pulihkan pengaturan billing sebelumnya, restart PM2 uji dan jalankan `bash scripts/genieacs.sh stop`. Untuk mengaktifkan lagi gunakan start. Jangan hapus volume. Sebelum upgrade, hentikan layanan dan buat snapshot VM dalam keadaan mati beserta disk datanya. Uji pemulihan di salinan terisolasi. Untuk produksi diperlukan pengamanan database dan API, pembatasan jaringan, autentikasi per ONU, backup teruji serta peninjauan preset dan kapasitas.
