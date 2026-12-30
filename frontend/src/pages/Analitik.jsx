import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Info,
  RefreshCw,
  Scale,
  ShieldAlert,
  Users,
} from 'lucide-react';
import {
  ambilDaftarPenilaian,
  ambilDistribusiRisiko,
  ambilPerbandinganMetode,
  ambilSebaranSkor,
} from '../services/api';
import KartuStatistik from '../components/KartuStatistik';
import GrafikDistribusiRisiko from '../components/GrafikDistribusiRisiko';
import GrafikSebaranSkor from '../components/GrafikSebaranSkor';
import GrafikPerbandinganMetode from '../components/GrafikPerbandinganMetode';
import MatriksPerbandingan from '../components/MatriksPerbandingan';
import Loading from '../components/Loading';
import PesanError from '../components/PesanError';
import { formatAngka } from '../utils/format';

function ambilPesanError(error) {
  if (error?.response?.data?.detail) {
    return String(error.response.data.detail);
  }
  if (error?.code === 'ERR_NETWORK') {
    return 'Tidak dapat terhubung ke server backend. Pastikan FastAPI berjalan di http://127.0.0.1:8000.';
  }
  return error?.message || 'Terjadi kesalahan saat mengambil data analitik.';
}

export default function Analitik() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [distribusiData, setDistribusiData] = useState(null);
  const [sebaranData, setSebaranData] = useState([]);
  const [perbandinganData, setPerbandinganData] = useState(null);
  const [totalAnomali, setTotalAnomali] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let aktif = true;

    async function muatAnalitik() {
      setLoading(true);
      setError(null);
      try {
        const [resDistribusi, resSebaran, resPerbandingan, resAnomali] =
          await Promise.all([
            ambilDistribusiRisiko(),
            ambilSebaranSkor(),
            ambilPerbandinganMetode(),
            ambilDaftarPenilaian({
              status_anomali: 'ANOMALI',
              halaman: 1,
              batas: 1,
            }),
          ]);

        if (!aktif) return;

        setDistribusiData(resDistribusi.data?.data ?? null);
        setSebaranData(resSebaran.data?.data ?? []);
        setPerbandinganData(resPerbandingan.data?.data ?? null);
        setTotalAnomali(resAnomali.data?.pagination?.total_data ?? null);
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

    muatAnalitik();

    return () => {
      aktif = false;
    };
  }, [reloadTick]);

  const handleReload = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  const keduanyaMendeteksi = Number(perbandinganData?.keduanya_mendeteksi ?? 0);
  const hanyaRuleBased = Number(perbandinganData?.hanya_rule_based ?? 0);
  const hanyaIsolationForest = Number(
    perbandinganData?.hanya_isolation_forest ?? 0
  );
  const keduanyaNormal = Number(perbandinganData?.keduanya_normal ?? 0);
  const hasilBerbeda = hanyaRuleBased + hanyaIsolationForest;
  const totalDianalisis =
    distribusiData?.total_pelanggan ?? perbandinganData?.total_pelanggan ?? null;

  return (
    <div className="dashboard-page">
      {/* Header Halaman */}
      <div className="page-intro">
        <div>
          <h2 className="page-intro-title">Analitik &amp; Perbandingan</h2>
          <p className="page-intro-desc">
            Analisis distribusi risiko, sebaran skor, dan perbandingan hasil Rule-Based Risk Scoring terhadap Isolation Forest.
          </p>
        </div>

        <div className="page-intro-actions">
          <button
            type="button"
            className="btn-refresh"
            onClick={handleReload}
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? 'spin' : ''} />
            <span>Muat Ulang</span>
          </button>
        </div>
      </div>

      {loading ? (
        <Loading pesan="Memuat data analitik aktual dari backend..." />
      ) : error ? (
        <PesanError
          judul="Gagal Memuat Data Analitik"
          pesan={error}
          onRetry={handleReload}
        />
      ) : (
        <>
          {/* Ringkasan Statistik */}
          <section className="stats-grid" aria-label="Ringkasan statistik analitik">
            <KartuStatistik
              judul="Total Dianalisis"
              nilai={totalDianalisis}
              deskripsi="Pelanggan dengan penilaian terbaru"
              icon={Users}
              warna="blue"
            />
            <KartuStatistik
              judul="Risiko Tinggi"
              nilai={distribusiData?.distribusi_risiko?.tinggi}
              deskripsi="Hasil Rule-Based kategori TINGGI"
              icon={AlertTriangle}
              warna="red"
            />
            <KartuStatistik
              judul="Terdeteksi Anomali"
              nilai={totalAnomali}
              deskripsi="Hasil Isolation Forest status ANOMALI"
              icon={Activity}
              warna="purple"
            />
            <KartuStatistik
              judul="Kedua Metode"
              nilai={keduanyaMendeteksi}
              deskripsi="Terdeteksi oleh Rule-Based & ML"
              icon={ShieldAlert}
              warna="orange"
            />
            <KartuStatistik
              judul="Hasil Berbeda"
              nilai={hasilBerbeda}
              deskripsi="Hanya salah satu metode mendeteksi"
              icon={Scale}
              warna="green"
            />
          </section>

          {/* Distribusi Risiko & Sebaran Skor */}
          <section className="charts-grid">
            <GrafikDistribusiRisiko distribusi={distribusiData?.distribusi_risiko} />
            <GrafikSebaranSkor sebaran={sebaranData} />
          </section>

          {/* Grafik Perbandingan Metode */}
          <section className="charts-grid-single">
            <GrafikPerbandinganMetode perbandingan={perbandinganData} />
          </section>

          {/* Matriks Perbandingan */}
          <MatriksPerbandingan perbandingan={perbandinganData} />

          {/* Interpretasi Dinamis dari Data Aktual */}
          <section className="detail-card">
            <div className="detail-card-header">
              <BarChart3 size={18} className="detail-card-icon" aria-hidden="true" />
              <h3 className="chart-title">Ringkasan Interpretasi Hasil</h3>
            </div>

            <div className="insight-grid">
              <article className="insight-item">
                <span className="insight-value">{formatAngka(keduanyaMendeteksi)}</span>
                <p className="insight-text">
                  pelanggan terdeteksi oleh <strong>kedua metode</strong> (risiko tinggi sekaligus anomali) sehingga menjadi prioritas pemeriksaan paling atas.
                </p>
              </article>

              <article className="insight-item">
                <span className="insight-value">{formatAngka(hanyaRuleBased)}</span>
                <p className="insight-text">
                  pelanggan hanya terdeteksi oleh <strong>Rule-Based Risk Scoring</strong> berdasarkan ambang batas aturan bisnis yang ditentukan.
                </p>
              </article>

              <article className="insight-item">
                <span className="insight-value">{formatAngka(hanyaIsolationForest)}</span>
                <p className="insight-text">
                  pelanggan hanya terdeteksi oleh <strong>Isolation Forest</strong> karena pola aktivitasnya menyimpang dari mayoritas data.
                </p>
              </article>

              <article className="insight-item">
                <span className="insight-value">{formatAngka(keduanyaNormal)}</span>
                <p className="insight-text">
                  pelanggan tidak terdeteksi oleh kedua metode berdasarkan konfigurasi aturan dan model saat ini.
                </p>
              </article>
            </div>

            <p className="method-text" style={{ marginTop: '14px' }}>
              Perbedaan hasil menunjukkan bahwa kedua pendekatan saling melengkapi: Rule-Based menangkap pelanggaran aturan eksplisit, sementara Isolation Forest menangkap pola anomali statistik. Jumlah deteksi tidak dapat digunakan sendiri untuk menyatakan salah satu metode lebih akurat tanpa metrik evaluasi berlabel.
            </p>
          </section>

          {/* Status Metrik Evaluasi Model */}
          <section className="detail-card">
            <div className="detail-card-header">
              <Info size={18} className="detail-card-icon" aria-hidden="true" />
              <h3 className="chart-title">Evaluasi Performa Model (Dataset Eksperimen)</h3>
            </div>

            <div className="disclaimer-banner" role="note">
              <Info size={16} aria-hidden="true" />
              <span>
                Metrik evaluasi (<strong>Accuracy, Precision, Recall, F1-Score, Confusion Matrix</strong>) belum ditampilkan karena backend FastAPI saat ini belum menyediakan endpoint untuk membaca hasil dari <code>evaluasi_risiko.py</code> maupun <code>evaluasi_anomali.py</code>. Sesuai kebijakan sistem, tidak ada angka metrik yang dibuat secara manual. Evaluasi pada dataset sintetis hanya berlaku untuk pengujian eksperimen dan tidak menjamin performa pada data operasional nyata.
              </span>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
