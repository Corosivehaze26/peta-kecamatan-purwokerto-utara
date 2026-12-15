# WebGIS & Profil Wilayah Kecamatan Purwokerto Utara

Website **WebGIS & Profil Wilayah Interaktif** untuk tingkat **Kecamatan Purwokerto Utara, Kabupaten Banyumas**, dibangun dengan antarmuka *Modern Government / Smart City Dashboard* yang kompatibel dengan struktur file ekspor **qgis2web (`data/*.js`, `markers/*.svg`)** dan siap di-deploy ke **Vercel**.

---

## Struktur Folder Proyek

```text
webgis-purwokerto-utara/
├── index.html                  # Halaman utama WebGIS (Leaflet + Tailwind + Lucide)
├── vercel.json                 # Routing & cache header statis untuk Vercel
├── README.md                   # Dokumentasi penggunaan, edit data, dan deployment
├── custom_code/
│   ├── custom.css              # Tema Emerald-Navy, glassmorphism, label kelurahan, marker SVG
│   └── custom.js               # Logika peta, kontrol layer, pencarian, detail panel, lazy-load
├── data/
│   ├── BatasKecamatanPurwokertoUtara_1.js      # Default ON (1 poligon)
│   ├── Batas5KelurahanPurwokertoUtara_2.js     # Default ON (5 poligon: NAME_4)
│   ├── FasilitasUmum5Kelurahan_3.js            # Opsional OFF (92 titik: 85 fasum + 7 rumah)
│   ├── RuangTerbukaHijau5Kelurahan_4.js        # Opsional OFF (163 poligon)
│   ├── JaringanJalanBancarkembar_5.js          # Opsional OFF (244 ruas)
│   ├── JaringanJalanSumampir_6.js              # Opsional OFF (240 ruas)
│   ├── JaringanJalanGrendeng_7.js              # Opsional OFF (213 ruas)
│   ├── JaringanJalanKarangwangkal_8.js         # Opsional OFF (103 ruas)
│   ├── JaringanJalanPabuaran_9.js              # Opsional OFF (133 ruas)
│   └── Bangunan5Kelurahan_10.js                # Opsional OFF + Lazy Load (11.186 poligon)
└── markers/
    ├── kesehatan.svg
    ├── masjid.svg
    ├── pemerintahan.svg
    ├── polisi.svg
    ├── rumah.svg
    └── sekolah.svg
```

---

## Fitur Utama

1. **Tampilan Awal Bersih & Fokus (`Default ON` hanya 2 Layer):**
   - `Batas Kecamatan Purwokerto Utara` (`9,48 km²`, kode `33.02.27`)
   - `Batas 5 Kelurahan (Purwokerto Utara)`: **Bancarkembar, Sumampir, Grendeng, Karangwangkal, dan Pabuaran** (total cakupan `640,88 Ha / 6,41 km²`)
   - Seluruh layer lama grup `Referensi Bancarkembar (UTS)` disembunyikan sepenuhnya.
2. **Layer Tematik Opsional (Default `OFF`):**
   - **Fasilitas Umum (5 Kelurahan)** dilengkapi filter kategori (`Sekolah`, `Tempat Ibadah`, `Fasilitas Kesehatan`, `Kantor Pemerintahan`, `Kantor Polisi`, `Rumah`) dan tautan langsung ke Google Maps.
   - **Ruang Terbuka Hijau (5 Kelurahan)** (`163 poligon`, `88,01 Ha`).
   - **Jaringan Jalan per Kelurahan** dengan toggle induk dan sub-toggle masing-masing kelurahan (`933 ruas / 102,51 km`).
   - **Bangunan (5 Kelurahan)** (`11.186 poligon`) dimuat secara *lazy load* hanya saat pengguna menyalakannya, dirender via Leaflet `L.canvas()` agar tetap ringan.
3. **Navigasi & Pencarian Interaktif:**
   - Pencarian langsung berdasarkan `NAME_4` (nama kelurahan) maupun `Nama` pada `Fasilitas Umum`.
   - Klik poligon atau daftar kelurahan memicu `flyToBounds`, sorotan poligon, dan membuka **Panel Detail Kelurahan** di sisi kanan.
4. **4 Peta Dasar & Mode Presentasi:**
   - Pilihan basemap: **OSM**, **Satelit (Esri)**, **Clean (CARTO Light)**, dan **Gelap (CARTO Dark)**, serta tombol **Presentasi** (layar penuh) dan modal **Profil Kecamatan**.

---

## Cara Mengubah Angka Penduduk & Menyesuaikan Ekspor `qgis2web`

### 1. Mengedit Jumlah Penduduk Kecamatan
Buka `custom_code/custom.js` pada bagian `CONFIG` di baris paling atas:

```javascript
const CONFIG = {
  pendudukKecamatan: 50955, // <-- Ubah angka penduduk di sini
  sumberPenduduk: 'BPS Kec. Purwokerto Utara',
  ...
```

### 2. Menyesuaikan Hasil Ekspor Ulang `qgis2web` (`data/*.js`)
Apabila Anda mengekspor ulang dari `Project_Purwokerto_Utara.qgz` menggunakan plugin `qgis2web` dan nomor indeks file berubah (misalnya `Batas5KelurahanPurwokertoUtara_2.js` menjadi `Batas5KelurahanPurwokertoUtara_4.js`):
1. Salin file `data/*.js` baru dari folder ekspor `qgis2web` ke dalam folder `data/` proyek ini.
2. Sesuaikan tag `<script src="./data/..."></script>` di bagian bawah `index.html` serta properti `lazyBuildingsScript` pada `CONFIG` di `custom_code/custom.js`.
3. Nama variabel global `var json_<NamaLayer>_<indeks>` akan otomatis dikenali oleh fungsi `resolveLayerData()` di `custom_code/custom.js` selama prefiks namanya tetap sama.

---

## Preview Lokal & Deploy ke Vercel

### Preview Lokal
Jalankan server HTTP statis dari dalam folder proyek (jangan buka `index.html` dengan `file://` agar SVG dan lazy-load bekerja optimal):

```powershell
python -m http.server 8765 --directory E:\Coding\GIS\webgis-purwokerto-utara
```

Lalu buka `http://localhost:8765` di browser.

### Deploy ke GitHub & Vercel
1. Inisialisasi Git dan unggah folder `webgis-purwokerto-utara` ke repositori GitHub Anda:
   ```powershell
   cd E:\Coding\GIS\webgis-purwokerto-utara
   git init
   git add .
   git commit -m "Initial commit: WebGIS Kecamatan Purwokerto Utara"
   git branch -M main
   git remote add origin https://github.com/<username>/<repo-name>.git
   git push -u origin main
   ```
2. Masuk ke dashboard [Vercel](https://vercel.com), klik **Add New Project**, pilih repositori tersebut.
3. Pada pengaturan build:
   - **Framework Preset:** `Other`
   - **Build Command:** *(kosongkan)*
   - **Output Directory:** `.` *(default)*
4. Klik **Deploy**. Konfigurasi di `vercel.json` akan otomatis mengatur `cleanUrls` dan header caching aset statis.
