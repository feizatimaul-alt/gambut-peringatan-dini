# Peringatan Dini Kebakaran Gambut Sabangau
Konsep 1: **Peringatan Dini 4 Langkah** (pengguna: pengelola/BPBD). Linimasa risiko 4 hari ke depan dengan banner per level.

## Menjalankan
`python3 -m http.server 8000`, lalu buka http://localhost:8000. Di Vercel: Framework Preset "Other", tanpa build.

## Ringkasan
| Variabel | Metode terbaik | RMSE | MAPE |
|---|---|---|---|
| Muka air tanah | Linier | 0,0313 m | 1,92% |
| Kelembapan tanah | Linier | 2,09 | 2,21% |
| Suhu | Rata-rata bergerak | 1,20 °C | 2,70% |
| Curah hujan | Rata-rata bergerak | 0,0174 | tidak bermakna (nilai dekat 0) |

Pembanding muka air: spline 0,0333; rata-rata bergerak 0,0418.

**Proyeksi:** regresi linier 7 titik terakhir, h = 4. RMSE uji mundur muka air sekitar 0,089 m.

**Aturan risiko:** WT ≥ −0,4 Rendah; −0,7 s.d. < −0,4 Sedang; −1,0 s.d. < −0,7 Tinggi; < −1,0 Ekstrem. SM < 40 naik satu tingkat; rata-rata hujan 7 hari ≥ 0,01 turun satu tingkat.

**Keterbatasan:** bukan alat peringatan resmi; satu lokasi; ambang belum dikalibrasi dengan kejadian kebakaran; proyeksi linier tidak menangkap perubahan mendadak.

## Tangkapan layar
![Halaman utama](halaman_utama.png)

## Sumber dan pustaka
Dataset dari dosen; peatfr (github.com/mellygsln/peatfr); Mahdiyasa dkk. (2025) doi:10.1016/j.ecoinf.2025.103532; Taufik dkk. (2022); Syam'ani (2025), ULM Press; PP No. 57/2016. Tanpa pustaka eksternal. Dibuat dengan bantuan AI (Claude).
