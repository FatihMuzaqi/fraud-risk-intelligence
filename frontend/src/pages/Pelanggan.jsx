import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { ambilDaftarPelanggan, ambilRingkasanDashboard } from '../services/api';
import KartuStatistik from '../components/KartuStatistik';
import TabelPelanggan from '../components/TabelPelanggan';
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
  return error?.message || 'Terjadi kesalahan saat mengambil data pelanggan.';
}

export default function Pelanggan() {
  const [daftarPelanggan, setDaftarPelanggan] = useState([]);
  const [pagination, setPagination] = useState({
    halaman: 1,
    batas: BATAS_PER_HALAMAN,
    total_data: 0,
    total_halaman: 0,
  });
  const [ringkasan, setRingkasan] = useState(null);

  const [inputCari, setInputCari] = useState('');
  const [kataKunci, setKataKunci] = useState('');
  const [tingkatRisiko, setTingkatRisiko] = useState('');
  const [halaman, setHalaman] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  // Debounce pencarian agar tidak memanggil API pada setiap ketikan
  useEffect(() => {
    const timer = setTimeout(() => {
      const bersih = inputCari.trim();
      setKataKunci((sebelumnya) => {
        if (sebelumnya !== bersih) {
          setHalaman(1);
        }
        return bersih;
      });
    }, 400);

    return () => clearTimeout(timer);
  }, [inputCari]);

  // Ambil ringkasan statistik aktual dari backend
  useEffect(() => {
    let aktif = true;
    async function muatRingkasan() {
      try {
        const res = await ambilRingkasanDashboard();
        if (aktif) {
          setRingkasan(res.data?.data ?? null);
        }
      } catch {
        // Statistik ringkas bersifat pendukung; error utama ditampilkan pada daftar pelanggan
      }
    }
    muatRingkasan();
    return () => {
      aktif = false;
    };
  }, [reloadTick]);

  // Ambil daftar pelanggan sesuai pencarian, filter, dan pagination backend
  useEffect(() => {
    let aktif = true;

    async function muatPelanggan() {
      setLoading(true);
      setError(null);
      try {
        const res = await ambilDaftarPelanggan({
          kata_kunci: kataKunci || undefined,
          tingkat_risiko: tingkatRisiko || undefined,
          halaman,
          batas: BATAS_PER_HALAMAN,
        });

        if (!aktif) return;

        if (res.data?.status === 'failed') {
          setError(res.data?.message || 'Filter tidak valid.');
          setDaftarPelanggan([]);
          return;
        }

        setDaftarPelanggan(res.data?.data ?? []);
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

    muatPelanggan();

    return () => {
      aktif = false;
    };
  }, [kataKunci, tingkatRisiko, halaman, reloadTick]);

  const handleUbahRisiko = useCallback((event) => {
    setTingkatRisiko(event.target.value);
    setHalaman(1);
  }, []);

  const handleResetFilter = useCallback(() => {
    setInputCari('');
    setKataKunci('');
    setTingkatRisiko('');
    setHalaman(1);
  }, []);

  const adaFilterAktif = Boolean(inputCari.trim() || kataKunci || tingkatRisiko);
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
          <h2 className="page-intro-title">Data Pelanggan</h2>
          <p className="page-intro-desc">
            Daftar pelanggan dan hasil pemantauan risiko berdasarkan penilaian terbaru.
          </p>
        </div>

        <div className="page-intro-actions">
          <span className="updated-badge">
            <Users size={14} />
            <span>
              Total: <strong>{formatAngka(ringkasan?.total_pelanggan ?? pagination.total_data)}</strong> pelanggan
            </span>
          </span>
        </div>
      </div>

      {/* Statistik Ringkas */}
      <section className="stats-grid stats-grid-4" aria-label="Ringkasan risiko pelanggan">
        <KartuStatistik
          judul="Total Pelanggan"
          nilai={ringkasan?.total_pelanggan}
          deskripsi="Seluruh pelanggan terdaftar"
          icon={Users}
          warna="blue"
        />
        <KartuStatistik
          judul="Risiko Tinggi"
          nilai={ringkasan?.distribusi_risiko?.tinggi}
          deskripsi="Total penilaian tingkat risiko tinggi"
          icon={AlertTriangle}
          warna="red"
        />
        <KartuStatistik
          judul="Risiko Sedang"
          nilai={ringkasan?.distribusi_risiko?.sedang}
          deskripsi="Total penilaian tingkat risiko sedang"
          icon={ShieldAlert}
          warna="orange"
        />
        <KartuStatistik
          judul="Risiko Rendah"
          nilai={ringkasan?.distribusi_risiko?.rendah}
          deskripsi="Total penilaian tingkat risiko rendah"
          icon={ShieldCheck}
          warna="green"
        />
      </section>

      {/* Toolbar Pencarian & Filter */}
      <section className="filter-card" aria-label="Pencarian dan filter pelanggan">
        <div className="filter-grid">
          <div className="filter-group filter-search">
            <label htmlFor="cari-pelanggan" className="filter-label">
              Pencarian
            </label>
            <div className="search-input-wrap">
              <Search size={16} className="search-input-icon" aria-hidden="true" />
              <input
                id="cari-pelanggan"
                type="text"
                className="filter-input"
                placeholder="Cari ID atau nama pelanggan..."
                value={inputCari}
                onChange={(e) => setInputCari(e.target.value)}
              />
            </div>
          </div>

          <div className="filter-group">
            <label htmlFor="filter-risiko" className="filter-label">
              Tingkat Risiko
            </label>
            <select
              id="filter-risiko"
              className="filter-select"
              value={tingkatRisiko}
              onChange={handleUbahRisiko}
            >
              <option value="">Semua Risiko</option>
              <option value="RENDAH">Rendah</option>
              <option value="SEDANG">Sedang</option>
              <option value="TINGGI">Tinggi</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="filter-anomali" className="filter-label">
              Status Anomali
            </label>
            <select
              id="filter-anomali"
              className="filter-select is-disabled"
              disabled
              defaultValue=""
              title="Endpoint GET /api/pelanggan belum mendukung filter status_anomali"
            >
              <option value="">Belum didukung API</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="filter-prioritas" className="filter-label">
              Prioritas Pemeriksaan
            </label>
            <select
              id="filter-prioritas"
              className="filter-select is-disabled"
              disabled
              defaultValue=""
              title="Endpoint GET /api/pelanggan belum mendukung filter prioritas_pemeriksaan"
            >
              <option value="">Belum didukung API</option>
            </select>
          </div>

          <div className="filter-group filter-action">
            <button
              type="button"
              className="btn-reset"
              onClick={handleResetFilter}
              disabled={!adaFilterAktif}
            >
              <RotateCcw size={14} />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <p className="filter-note">
          Catatan: Filter <strong>Status Anomali</strong> dan{' '}
          <strong>Prioritas Pemeriksaan</strong> dinonaktifkan sementara karena endpoint{' '}
          <code>GET /api/pelanggan</code> saat ini hanya mendukung parameter{' '}
          <code>kata_kunci</code> dan <code>tingkat_risiko</code>.
        </p>
      </section>

      {/* Tabel Data Pelanggan */}
      {error ? (
        <PesanError
          judul="Gagal Memuat Data Pelanggan"
          pesan={error}
          onRetry={() => setReloadTick((prev) => prev + 1)}
        />
      ) : loading ? (
        <section className="table-card">
          <div className="skeleton-line short" />
          {[1, 2, 3, 4, 5, 6].map((baris) => (
            <div key={baris} className="skeleton-line full" />
          ))}
          <p className="loading-caption">Memuat daftar pelanggan dari server...</p>
        </section>
      ) : (
        <>
          <TabelPelanggan
            data={daftarPelanggan}
            judul="Daftar Pelanggan"
            deskripsi={
              pagination.total_data > 0
                ? `Menampilkan ${formatAngka(nomorAwal)}–${formatAngka(nomorAkhir)} dari ${formatAngka(pagination.total_data)} pelanggan.`
                : 'Tidak ada pelanggan yang cocok dengan filter saat ini.'
            }
            tampilkanNama
            tampilkanKesesuaian={false}
            nomorAwal={nomorAwal}
            tautanLihatSemua={null}
            pesanKosong={
              adaFilterAktif
                ? 'Tidak ditemukan pelanggan yang sesuai dengan pencarian atau filter yang dipilih.'
                : 'Belum ada data pelanggan di database.'
            }
          />

          {/* Pagination */}
          {pagination.total_data > 0 && (
            <nav className="pagination-bar" aria-label="Navigasi halaman pelanggan">
              <div className="pagination-info">
                Halaman <strong>{formatAngka(pagination.halaman)}</strong> dari{' '}
                <strong>{formatAngka(pagination.total_halaman)}</strong> ({formatAngka(pagination.total_data)} data)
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
    </div>
  );
}
