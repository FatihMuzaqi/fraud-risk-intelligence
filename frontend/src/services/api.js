import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Helper untuk membersihkan parameter query kosong (undefined, null, "")
function bersihkanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  );
}

// Health check
export const cekKesehatanServer = () => api.get('/health');
export const cekKesehatanDatabase = () => api.get('/health/database');

// Dashboard
export const ambilRingkasanDashboard = () => api.get('/api/dashboard/ringkasan');

// Pelanggan
export const ambilDaftarPelanggan = (params = {}) =>
  api.get('/api/pelanggan', { params: bersihkanParams(params) });

export const ambilDetailPelanggan = (idPelanggan) =>
  api.get(`/api/pelanggan/${encodeURIComponent(idPelanggan)}`);

// Penilaian & Prioritas Pemeriksaan
export const ambilDaftarPenilaian = (params = {}) =>
  api.get('/api/penilaian', { params: bersihkanParams(params) });

export const ambilDaftarPrioritas = (params = {}) =>
  api.get('/api/penilaian/prioritas', { params: bersihkanParams(params) });

// Analitik
export const ambilDistribusiRisiko = () =>
  api.get('/api/analitik/distribusi-risiko');

export const ambilSebaranSkor = () =>
  api.get('/api/analitik/sebaran-skor');

export const ambilPerbandinganMetode = () =>
  api.get('/api/analitik/perbandingan-metode');

// Riwayat Penilaian
export const ambilRiwayatPenilaian = (params = {}) =>
  api.get('/api/riwayat-penilaian', { params: bersihkanParams(params) });

export const ambilRiwayatPenilaianPelanggan = (idPelanggan) =>
  api.get(`/api/riwayat-penilaian/${encodeURIComponent(idPelanggan)}`);

// Pemeriksaan Petugas
export const ambilDaftarPemeriksaan = (params = {}) =>
  api.get('/api/pemeriksaan', { params: bersihkanParams(params) });

export const ambilDetailPemeriksaan = (idPemeriksaan) =>
  api.get(`/api/pemeriksaan/${idPemeriksaan}`);

export const simpanHasilPemeriksaan = (payload) =>
  api.post('/api/pemeriksaan', payload);

export default api;
