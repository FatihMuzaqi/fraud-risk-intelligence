import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Clock,
  ClipboardList,
  GitBranch,
  History,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  ambilRingkasanDashboard,
  ambilRiwayatPenilaian,
} from '../services/api';
import KartuStatistik from '../components/KartuStatistik';
import TabelRiwayat from '../components/TabelRiwayat';
import DetailRiwayat from '../components/DetailRiwayat';
import PesanError from '../components/PesanError';
import { formatAngka } from '../utils/format';

const BATAS_PER_HALAMAN = 10;

function ambilPesanError(error) {
  if (error?.response?.data?.detail) {
    return String(error.response.data.detail);
  }
  if (error?.code === 'ERR_NETWORK') {
    return 'Tidak dapat terhubung ke server backend. Pastikan FastAPI berjalan di http://127.0.0.1:8000.';
  }
  return error?.message || 'Terjadi kesalahan saat mengambil riwayat penilaian.';
}

export default function RiwayatPenilaian() {
  const [daftarRiwayat, setDaftarRiwayat] = useState([]);
  const [pagination, setPagination] = useState({
    halaman: 1,
    batas: BATAS_PER_HALAMAN,
    total_data: 0,
    total_halaman: 0,
  });
  const [ringkasan, setRingkasan] = useState(null);

  const [inputIdPelanggan, setInputIdPelanggan] = useState('');
  const [idPelangganFilter, setIdPelangganFilter] = useState('');
  const [halaman, setHalaman] = useState(1);

  const [itemTerpilih, setItemTerpilih] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  // Debounce pencarian exact ID pelanggan sesuai parameter backend
  useEffect(() => {
    const timer = setTimeout(() => {
      const bersih = inputIdPelanggan.trim();
      setIdPelangganFilter((sebelumnya) => {
        if (sebelumnya !== bersih) {
          setHalaman(1);
        }
        return bersih;
      });
    }, 400);

    return () => clearTimeout(timer);
  }, [inputIdPelanggan]);

  // Statistik seluruh catatan risk_assessments dari backend
  useEffect(() => {
    let aktif = true;
    async function muatRingkasan() {
      try {
        const res = await ambilRingkasanDashboard();
        if (aktif) {
          setRingkasan(res.data?.data ?? null);
        }
      } catch {
        // Error utama ditampilkan pada tabel riwayat
      }
    }
    muatRingkasan();
    return () => {
      aktif = false;
    };
  }, [reloadTick]);

  // Ambil seluruh riwayat penilaian (termasuk catatan lama) dari GET /api/riwayat-penilaian
  useEffect(() => {
    let aktif = true;

    async function muatRiwayat() {
      setLoading(true);
      setError(null);
      try {
        const res = await ambilRiwayatPenilaian({
          id_pelanggan: idPelangganFilter || undefined,
          halaman,
          batas: BATAS_PER_HALAMAN,
        });

        if (!aktif) return;

        setDaftarRiwayat(res.data?.data ?? []);
        setPagination(
          res.data?.pagination ?? {
            halaman,
            batas: BATAS_PER_HALAMAN,
            total_data: 0,
            total_halaman: 0,
          }
        );
      } catch (err) {
        if (aktif) {
          setError(ambilPesanError(err));
        }
      } finally {
        if (aktif) {
          setLoading(false);
        }
      }
    }

    muatRiwayat();

    return () => {
      aktif = false;
    };
  }, [idPelangganFilter, halaman, reloadTick]);

  const handleReset = useCallback(() => {
    setInputIdPelanggan('');
    setIdPelangganFilter('');
    setHalaman(1);
  }, []);

  const adaFilterAktif = Boolean(inputIdPelanggan.trim() || idPelangganFilter);
  const nomorAwal = (pagination.halaman - 1) * pagination.batas + 1;
  const nomorAkhir = Math.min(
    pagination.halaman * pagination.batas,
    pagination.total_data
  );

  return (
    <div className="dashboard-page">
      {/* Header Halaman */}
      <div className="page-intro">
        <div>
          <h2 className="page-intro-title">Riwayat Penilaian</h2>
          <p className="page-intro-desc">
            Rekam jejak seluruh hasil penilaian risiko pelanggan yang tersimpan pada tabel{' '}
            <code>risk_assessments</code>.
          </p>
        </div>

        <div className="page-intro-actions">
          <span className="updated-badge">
            <History size={14} />
            <span>
              Total catatan:{' '}
              <strong>
                {formatAngka(ringkasan?.total_penilaian ?? pagination.total_data)}
              </strong>
            </span>
          </span>
        </div>
      </div>

      {/* Statistik Ringkas */}
      <section className="stats-grid stats-grid-4" aria-label="Statistik riwayat penilaian">
        <KartuStatistik
          judul="Total Riwayat"
          nilai={ringkasan?.total_penilaian}
          deskripsi="Seluruh catatan penilaian di database"
          icon={ClipboardList}
          warna="blue"
        />
        <KartuStatistik
          judul="Risiko Tinggi"
          nilai={ringkasan?.distribusi_risiko?.tinggi}
          deskripsi="Catatan dengan tingkat risiko TINGGI"
          icon={AlertTriangle}
          warna="red"
        />
        <KartuStatistik
          judul="Risiko Sedang"
          nilai={ringkasan?.distribusi_risiko?.sedang}
          deskripsi="Catatan dengan tingkat risiko SEDANG"
          icon={ShieldAlert}
          warna="orange"
        />
        <KartuStatistik
          judul="Risiko Rendah"
          nilai={ringkasan?.distribusi_risiko?.rendah}
          deskripsi="Catatan dengan tingkat risiko RENDAH"
          icon={ShieldCheck}
          warna="green"
        />
      </section>

      {/* Filter & Pencarian */}
      <section className="filter-card" aria-label="Filter riwayat penilaian">
        <div className="filter-grid filter-grid-history">
          <div className="filter-group filter-search">
            <label htmlFor="cari-riwayat-id" className="filter-label">
              Filter ID Pelanggan (Exact Match)
            </label>
            <div className="search-input-wrap">
              <Search size={16} className="search-input-icon" aria-hidden="true" />
              <input
                id="cari-riwayat-id"
                type="text"
                className="filter-input"
                placeholder="Masukkan ID pelanggan (contoh: PLG-0001)"
                value={inputIdPelanggan}
                onChange={(e) => setInputIdPelanggan(e.target.value)}
              />
            </div>
          </div>

          <div className="filter-group">
            <label htmlFor="filter-riwayat-risiko" className="filter-label">
              Tingkat Risiko
            </label>
            <select
              id="filter-riwayat-risiko"
              className="filter-select is-disabled"
              disabled
              defaultValue=""
            >
              <option value="">Belum didukung API</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="filter-riwayat-anomali" className="filter-label">
              Status Anomali
            </label>
            <select
              id="filter-riwayat-anomali"
              className="filter-select is-disabled"
              disabled
              defaultValue=""
            >
              <option value="">Belum didukung API</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="filter-riwayat-prioritas" className="filter-label">
              Prioritas
            </label>
            <select
              id="filter-riwayat-prioritas"
              className="filter-select is-disabled"
              disabled
              defaultValue=""
            >
              <option value="">Belum didukung API</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="filter-riwayat-mulai" className="filter-label">
              Tanggal Mulai
            </label>
            <input
              id="filter-riwayat-mulai"
              type="date"
              className="filter-input-plain"
              disabled
              title="Endpoint GET /api/riwayat-penilaian belum mendukung filter tanggal"
            />
          </div>

          <div className="filter-group">
            <label htmlFor="filter-riwayat-akhir" className="filter-label">
              Tanggal Akhir
            </label>
            <input
              id="filter-riwayat-akhir"
              type="date"
              className="filter-input-plain"
              disabled
              title="Endpoint GET /api/riwayat-penilaian belum mendukung filter tanggal"
            />
          </div>

          <div className="filter-group filter-action">
            <button
              type="button"
              className="btn-reset"
              onClick={handleReset}
              disabled={!adaFilterAktif}
            >
              <RotateCcw size={14} />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <p className="filter-note">
          Catatan: Endpoint <code>GET /api/riwayat-penilaian</code> sudah mengembalikan seluruh riwayat penilaian (terbaru ke terlama), namun saat ini hanya mendukung parameter filter <code>id_pelanggan</code>, <code>halaman</code>, dan <code>batas</code>. Filter lainnya dinonaktifkan agar tidak memfilter halaman aktif secara palsu.
        </p>
      </section>

      {/* Tabel Riwayat */}
      {error ? (
        <PesanError
          judul="Gagal Memuat Riwayat Penilaian"
          pesan={error}
          onRetry={() => setReloadTick((prev) => prev + 1)}
        />
      ) : loading ? (
        <section className="table-card">
          <div className="skeleton-line short" />
          {[1, 2, 3, 4, 5, 6].map((baris) => (
            <div key={baris} className="skeleton-line full" />
          ))}
          <p className="loading-caption">Memuat riwayat penilaian dari server...</p>
        </section>
      ) : (
        <>
          <TabelRiwayat
            data={daftarRiwayat}
            nomorAwal={nomorAwal}
            deskripsi={
              pagination.total_data > 0
                ? `Menampilkan ${formatAngka(nomorAwal)}–${formatAngka(nomorAkhir)} dari ${formatAngka(pagination.total_data)} catatan penilaian.`
                : 'Tidak ada catatan penilaian yang cocok.'
            }
            pesanKosong={
              adaFilterAktif
                ? `Tidak ditemukan riwayat penilaian untuk ID pelanggan "${idPelangganFilter}".`
                : 'Belum ada riwayat penilaian di database.'
            }
            onPilihDetail={setItemTerpilih}
          />

          {pagination.total_data > 0 && (
            <nav className="pagination-bar" aria-label="Navigasi halaman riwayat">
              <div className="pagination-info">
                Halaman <strong>{formatAngka(pagination.halaman)}</strong> dari{' '}
                <strong>{formatAngka(pagination.total_halaman)}</strong> ({formatAngka(pagination.total_data)} catatan)
              </div>

              <div className="pagination-controls">
                <button
                  type="button"
                  className="btn-page"
                  onClick={() => setHalaman((prev) => Math.max(1, prev - 1))}
                  disabled={pagination.halaman <= 1}
                >
                  <ChevronLeft size={16} />
                  <span>Sebelumnya</span>
                </button>

                <button
                  type="button"
                  className="btn-page"
                  onClick={() =>
                    setHalaman((prev) =>
                      Math.min(pagination.total_halaman || prev, prev + 1)
                    )
                  }
                  disabled={pagination.halaman >= (pagination.total_halaman || 1)}
                >
                  <span>Berikutnya</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            </nav>
          )}
        </>
      )}

      {/* Informasi Audit */}
      <section className="method-grid" aria-label="Informasi audit penilaian">
        <article className="detail-card">
          <div className="detail-card-header">
            <CalendarClock size={17} className="detail-card-icon" aria-hidden="true" />
            <h3 className="chart-title">Waktu Acuan</h3>
          </div>
          <p className="method-text">
            Waktu data aktivitas pelanggan yang digunakan sebagai dasar perhitungan fitur dan proses penilaian risiko.
          </p>
        </article>

        <article className="detail-card">
          <div className="detail-card-header">
            <Clock size={17} className="detail-card-icon" aria-hidden="true" />
            <h3 className="chart-title">Waktu Penilaian</h3>
          </div>
          <p className="method-text">
            Waktu ketika sistem menjalankan evaluasi dan menyimpan catatan hasil penilaian ke dalam tabel database.
          </p>
        </article>

        <article className="detail-card">
          <div className="detail-card-header">
            <GitBranch size={17} className="detail-card-icon" aria-hidden="true" />
            <h3 className="chart-title">Versi Metode</h3>
          </div>
          <p className="method-text">
            Identitas versi algoritma Rule-Based dan Isolation Forest saat penilaian dilakukan untuk keperluan audit dan reproduksi hasil.
          </p>
        </article>
      </section>

      {/* Modal Detail Riwayat */}
      <DetailRiwayat
        item={itemTerpilih}
        onClose={() => setItemTerpilih(null)}
      />
    </div>
  );
}
