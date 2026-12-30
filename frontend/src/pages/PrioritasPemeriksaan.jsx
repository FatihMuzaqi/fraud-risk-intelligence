import { useCallback, useEffect, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Info,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  ambilDaftarPrioritas,
  ambilRingkasanDashboard,
} from '../services/api';
import KartuStatistik from '../components/KartuStatistik';
import TabelPelanggan from '../components/TabelPelanggan';
import PesanError from '../components/PesanError';
import { BadgePrioritas } from '../components/BadgeRisiko';
import { formatAngka } from '../utils/format';

const BATAS_PER_HALAMAN = 10;

const ATURAN_PRIORITAS = [
  {
    kondisi:
      'Rule-Based mendeteksi risiko tinggi dan Isolation Forest mendeteksi anomali',
    prioritas: 'KRITIS',
    penjelasan:
      'Kedua pendekatan sama-sama memberikan sinyal risiko/anomali.',
  },
  {
    kondisi: 'Rule-Based mendeteksi risiko tinggi saja',
    prioritas: 'TINGGI',
    penjelasan: 'Rule-Based memberikan sinyal risiko tinggi.',
  },
  {
    kondisi: 'Isolation Forest mendeteksi anomali saja',
    prioritas: 'SEDANG',
    penjelasan: 'Isolation Forest mendeteksi pola aktivitas yang menyimpang.',
  },
  {
    kondisi: 'Kedua metode tidak mendeteksi',
    prioritas: 'RENDAH',
    penjelasan:
      'Kedua metode tidak memberikan sinyal deteksi pada konfigurasi saat ini.',
  },
];

function ambilPesanError(error) {
  if (error?.response?.data?.detail) {
    return String(error.response.data.detail);
  }
  if (error?.code === 'ERR_NETWORK') {
    return 'Tidak dapat terhubung ke server backend. Pastikan FastAPI berjalan di http://127.0.0.1:8000.';
  }
  return error?.message || 'Terjadi kesalahan saat mengambil daftar prioritas.';
}

export default function PrioritasPemeriksaan() {
  const [daftarPrioritas, setDaftarPrioritas] = useState([]);
  const [pagination, setPagination] = useState({
    halaman: 1,
    batas: BATAS_PER_HALAMAN,
    total_data: 0,
    total_halaman: 0,
  });
  const [ringkasan, setRingkasan] = useState(null);

  const [inputCari, setInputCari] = useState('');
  const [kataKunci, setKataKunci] = useState('');
  const [prioritas, setPrioritas] = useState('');
  const [halaman, setHalaman] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  // Debounce pencarian ID / nama pelanggan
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

  // Ambil ringkasan jumlah prioritas aktual dari backend
  useEffect(() => {
    let aktif = true;
    async function muatRingkasan() {
      try {
        const res = await ambilRingkasanDashboard();
        if (aktif) {
          setRingkasan(res.data?.data ?? null);
        }
      } catch {
        // Error utama ditampilkan pada tabel prioritas
      }
    }
    muatRingkasan();
    return () => {
      aktif = false;
    };
  }, [reloadTick]);

  // Ambil antrean prioritas sesuai parameter backend
  useEffect(() => {
    let aktif = true;

    async function muatPrioritas() {
      setLoading(true);
      setError(null);
      try {
        const res = await ambilDaftarPrioritas({
          kata_kunci: kataKunci || undefined,
          prioritas_pemeriksaan: prioritas || undefined,
          halaman,
          batas: BATAS_PER_HALAMAN,
        });

        if (!aktif) return;

        setDaftarPrioritas(res.data?.data ?? []);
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

    muatPrioritas();

    return () => {
      aktif = false;
    };
  }, [kataKunci, prioritas, halaman, reloadTick]);

  const handleUbahPrioritas = useCallback((event) => {
    setPrioritas(event.target.value);
    setHalaman(1);
  }, []);

  const handleResetFilter = useCallback(() => {
    setInputCari('');
    setKataKunci('');
    setPrioritas('');
    setHalaman(1);
  }, []);

  const adaFilterAktif = Boolean(inputCari.trim() || kataKunci || prioritas);
  const jumlahPerluDitinjau = ringkasan?.prioritas_pemeriksaan
    ? Number(ringkasan.prioritas_pemeriksaan.kritis ?? 0) +
      Number(ringkasan.prioritas_pemeriksaan.tinggi ?? 0) +
      Number(ringkasan.prioritas_pemeriksaan.sedang ?? 0)
    : null;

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
          <h2 className="page-intro-title">Prioritas Pemeriksaan</h2>
          <p className="page-intro-desc">
            Daftar pelanggan berdasarkan tingkat urgensi pemeriksaan hasil kombinasi Rule-Based Risk Scoring dan Isolation Forest.
          </p>
        </div>

        <div className="page-intro-actions">
          {jumlahPerluDitinjau !== null && (
            <span className="updated-badge">
              <ShieldAlert size={14} />
              <span>
                Perlu ditinjau (Kritis–Sedang):{' '}
                <strong>{formatAngka(jumlahPerluDitinjau)}</strong> pelanggan
              </span>
            </span>
          )}
        </div>
      </div>

      {/* Ringkasan 4 Kartu Prioritas */}
      <section className="stats-grid stats-grid-4" aria-label="Ringkasan prioritas pemeriksaan">
        <KartuStatistik
          judul="Kritis"
          nilai={ringkasan?.prioritas_pemeriksaan?.kritis}
          deskripsi="Risiko tinggi & anomali terdeteksi"
          icon={AlertOctagon}
          warna="red"
        />
        <KartuStatistik
          judul="Tinggi"
          nilai={ringkasan?.prioritas_pemeriksaan?.tinggi}
          deskripsi="Rule-Based risiko tinggi saja"
          icon={AlertTriangle}
          warna="orange"
        />
        <KartuStatistik
          judul="Sedang"
          nilai={ringkasan?.prioritas_pemeriksaan?.sedang}
          deskripsi="Isolation Forest anomali saja"
          icon={ShieldAlert}
          warna="yellow"
        />
        <KartuStatistik
          judul="Rendah"
          nilai={ringkasan?.prioritas_pemeriksaan?.rendah}
          deskripsi="Tidak terdeteksi kedua metode"
          icon={ShieldCheck}
          warna="green"
        />
      </section>

      {/* Filter & Pencarian */}
      <section className="filter-card" aria-label="Filter prioritas pemeriksaan">
        <div className="filter-grid">
          <div className="filter-group filter-search">
            <label htmlFor="cari-prioritas" className="filter-label">
              Pencarian
            </label>
            <div className="search-input-wrap">
              <Search size={16} className="search-input-icon" aria-hidden="true" />
              <input
                id="cari-prioritas"
                type="text"
                className="filter-input"
                placeholder="Cari ID atau nama pelanggan..."
                value={inputCari}
                onChange={(e) => setInputCari(e.target.value)}
              />
            </div>
          </div>

          <div className="filter-group">
            <label htmlFor="filter-prioritas-utama" className="filter-label">
              Prioritas Pemeriksaan
            </label>
            <select
              id="filter-prioritas-utama"
              className="filter-select"
              value={prioritas}
              onChange={handleUbahPrioritas}
            >
              <option value="">Semua Prioritas</option>
              <option value="KRITIS">Kritis</option>
              <option value="TINGGI">Tinggi</option>
              <option value="SEDANG">Sedang</option>
              <option value="RENDAH">Rendah</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="filter-risiko-prioritas" className="filter-label">
              Tingkat Risiko
            </label>
            <select
              id="filter-risiko-prioritas"
              className="filter-select is-disabled"
              disabled
              defaultValue=""
              title="Endpoint GET /api/penilaian/prioritas belum mendukung filter tingkat_risiko"
            >
              <option value="">Belum didukung API</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="filter-anomali-prioritas" className="filter-label">
              Status Anomali
            </label>
            <select
              id="filter-anomali-prioritas"
              className="filter-select is-disabled"
              disabled
              defaultValue=""
              title="Endpoint GET /api/penilaian/prioritas belum mendukung filter status_anomali"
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
          Catatan: Filter <strong>Tingkat Risiko</strong> dan{' '}
          <strong>Status Anomali</strong> dinonaktifkan sementara karena endpoint{' '}
          <code>GET /api/penilaian/prioritas</code> saat ini hanya meneruskan parameter{' '}
          <code>kata_kunci</code> dan <code>prioritas_pemeriksaan</code>.
        </p>
      </section>

      {/* Tabel Prioritas Pemeriksaan */}
      {error ? (
        <PesanError
          judul="Gagal Memuat Prioritas Pemeriksaan"
          pesan={error}
          onRetry={() => setReloadTick((prev) => prev + 1)}
        />
      ) : loading ? (
        <section className="table-card">
          <div className="skeleton-line short" />
          {[1, 2, 3, 4, 5, 6].map((baris) => (
            <div key={baris} className="skeleton-line full" />
          ))}
          <p className="loading-caption">Memuat daftar prioritas dari server...</p>
        </section>
      ) : (
        <>
          <TabelPelanggan
            data={daftarPrioritas}
            judul="Antrean Prioritas Pemeriksaan"
            deskripsi={
              pagination.total_data > 0
                ? `Menampilkan ${formatAngka(nomorAwal)}–${formatAngka(nomorAkhir)} dari ${formatAngka(pagination.total_data)} pelanggan (urut KRITIS → TINGGI → SEDANG → RENDAH).`
                : 'Tidak ada data yang cocok dengan filter saat ini.'
            }
            tampilkanNama
            tampilkanKesesuaian
            nomorAwal={nomorAwal}
            tautanLihatSemua={null}
            pesanKosong={
              adaFilterAktif
                ? 'Tidak ditemukan pelanggan yang sesuai dengan pencarian atau filter prioritas.'
                : 'Belum ada data prioritas pemeriksaan di database.'
            }
          />

          {/* Pagination */}
          {pagination.total_data > 0 && (
            <nav className="pagination-bar" aria-label="Navigasi halaman prioritas">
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

      {/* Penjelasan Aturan Prioritas Sistem */}
      <section className="detail-card">
        <div className="detail-card-header">
          <Info size={18} className="detail-card-icon" aria-hidden="true" />
          <h3 className="chart-title">Penjelasan Penentuan Prioritas Sistem</h3>
        </div>

        <p className="method-text" style={{ marginBottom: '14px' }}>
          Sesuai logika penggabungan pada backend (<code>bandingkan_metode.py</code>), sistem menentukan prioritas pemeriksaan operasional berdasarkan kombinasi sinyal Rule-Based Risk Scoring dan Isolation Forest:
        </p>

        <div className="table-scroll">
          <table className="data-table data-table-compact">
            <thead>
              <tr>
                <th>Kondisi Deteksi</th>
                <th>Prioritas</th>
                <th>Keterangan</th>
              </tr>
            </thead>
            <tbody>
              {ATURAN_PRIORITAS.map((row) => (
                <tr key={row.prioritas}>
                  <td>{row.kondisi}</td>
                  <td>
                    <BadgePrioritas nilai={row.prioritas} />
                  </td>
                  <td className="text-muted">{row.penjelasan}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="disclaimer-banner" role="note" style={{ marginTop: '14px' }}>
          <Info size={16} aria-hidden="true" />
          <span>
            <strong>Catatan:</strong> Prioritas pemeriksaan merupakan rekomendasi urutan tinjauan operasional, bukan keputusan final bahwa pelanggan melakukan fraud.
          </span>
        </div>
      </section>
    </div>
  );
}
