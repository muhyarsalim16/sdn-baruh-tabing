# Website SD Negeri Baruh Tabing

## Isi paket
- `public/index.html`  : website utama
- `public/admin/`      : halaman admin (alamat: namasitus.netlify.app/admin)
- `netlify/functions/` : server kecil (login + penyimpanan berita & gambar)
- `netlify.toml`, `package.json` : pengaturan Netlify

## Cara memasang (sekali saja)
1. Buat akun GitHub (gratis) lalu buat repository baru, mis. `sdn-baruh-tabing`.
2. Di repository: Add file > Upload files. Seret SEMUA isi folder ini (termasuk folder
   `public` dan `netlify`) lalu Commit.
3. Di Netlify: Add new site > Import an existing project > GitHub > pilih repository.
   Pengaturan build terisi otomatis dari netlify.toml.
4. SEBELUM klik Deploy, buka "Add environment variable":
   Key   = ADMIN_PASSWORD
   Value = kata sandi admin pilihan Anda (panjang, sulit ditebak)
5. Klik Deploy. Setelah selesai, buka  https://NAMA-SITUS.netlify.app/admin

## Memakai admin
Masuk > Tambah baru > isi judul, kategori, ringkasan, isi, (gambar) > Simpan & terbitkan.
Langsung tampil di website tanpa upload ulang. Gambar otomatis dikecilkan.

## Ganti kata sandi
Netlify > Site configuration > Environment variables > ubah ADMIN_PASSWORD > Deploy ulang.
