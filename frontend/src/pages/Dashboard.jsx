import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ClipboardList,
  Clock,
  RefreshCw,
  Users,
} from 'lucide-react';
import {
  ambilDaftarPenilaian,
  ambilDaftarPrioritas,
  ambilPerbandinganMetode,
  ambilRingkasanDashboard,
} from '../services/api';
import KartuStatistik from '../components/KartuStatistik';
import GrafikDistribusiRisiko from '../components/GrafikDistribusiRisiko';
import GrafikPrioritas from '../components/GrafikPrioritas';
import GrafikPerbandinganMetode from '../components/GrafikPerbandinganMetode';
import TabelPelanggan from '../components/TabelPelanggan';
import Loading from '../components/Loading';
import PesanError from '../components/PesanError';

function formatWaktuPembaruan(nilai) {
  if (!nilai) return null;
  const tanggal = new Date(nilai);
  if (Number.isNaN(tanggal.getTime())) return String(nilai);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(tanggal);
}

function ambilPesanError(error) {
  if (error?.response?.data?.detail) {
    return String(error.response.data.detail);
  }
  if (error?.code === 'ERR_NETWORK') {
    return 'Tidak dapat terhubung ke server backend. Pastikan server FastAPI berjalan di http://127.0.0.1:8000 dan CORS sudah aktif.';
  }
  return error?.message || 'Terjadi kesalahan saat mengambil data dashboard.';
}

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [ringkasan, setRingkasan] = useState(null);
  const [perbandingan, setPerbandingan] = useState(null);
  const [prioritasTeratas, setPrioritasTeratas] = useState([]);
  const [totalAnomali, setTotalAnomali] = useState(null);
  const [waktuPembaruan, setWaktuPembaruan] = useState(null);

  const muatDataDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [resRingkasan, resPerbandingan, resPrioritas, resAnomali] =
        await Promise.all([
          ambilRingkasanDashboard(),
          ambilPerbandinganMetode(),
          ambilDaftarPrioritas({ halaman: 1, batas: 10 }),
          ambilDaftarPenilaian({
            status_anomali: 'ANOMALI',
            halaman: 1,
            batas: 1,
          }),
        ]);

      const dataRingkasan = resRingkasan.data?.data ?? null;
      const dataPerbandingan = resPerbandingan.data?.data ?? null;
      const dataPrioritas = resPrioritas.data?.data ?? [];
      const jumlahAnomali = resAnomali.data?.pagination?.total_data ?? null;

      setRingkasan(dataRingkasan);
      setPerbandingan(dataPerbandingan);
      setPrioritasTeratas(dataPrioritas);
      setTotalAnomali(jumlahAnomali);

      const waktuTerbaru = dataPrioritas.reduce((latest, item) => {
        if (!item?.waktu_penilaian) return latest;
        if (!latest) return item.waktu_penilaian;
        return new Date(item.waktu_penilaian) > new Date(latest)
          ? item.waktu_penilaian
          : latest;
      }, null);

      setWaktuPembaruan(waktuTerbaru);
    } catch (err) {
      setError(ambilPesanError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let aktif = true;

    async function ambilAwal() {
      try {
        const [resRingkasan, resPerbandingan, resPrioritas, resAnomali] =
          await Promise.all([
            ambilRingkasanDashboard(),
            ambilPerbandinganMetode(),
            ambilDaftarPrioritas({ halaman: 1, batas: 10 }),
            ambilDaftarPenilaian({
              status_anomali: 'ANOMALI',
              halaman: 1,
              batas: 1,
            }),
          ]);

        if (!aktif) return;

        const dataRingkasan = resRingkasan.data?.data ?? null;
        const dataPerbandingan = resPerbandingan.data?.data ?? null;
        const dataPrioritas = resPrioritas.data?.data ?? [];
        const jumlahAnomali = resAnomali.data?.pagination?.total_data ?? null;

        setRingkasan(dataRingkasan);
        setPerbandingan(dataPerbandingan);
        setPrioritasTeratas(dataPrioritas);
        setTotalAnomali(jumlahAnomali);

        const waktuTerbaru = dataPrioritas.reduce((latest, item) => {
          if (!item?.waktu_penilaian) return latest;
          if (!latest) return item.waktu_penilaian;
          return new Date(item.waktu_penilaian) > new Date(latest)
            ? item.waktu_penilaian
            : latest;
        }, null);

        setWaktuPembaruan(waktuTerbaru);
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

    ambilAwal();

    return () => {
      aktif = false;
    };
  }, []);

  return (
    <div className="dashboard-page">
      {/* Header Dashboard */}
      <div className="page-intro">
        <div>
          <h2 className="page-intro-title">Dashboard</h2>
          <p className="page-intro-desc">
            Ringkasan kondisi risiko dan aktivitas pelanggan berdasarkan hasil Rule-Based Risk Scoring dan Isolation Forest.
          </p>
        </div>

        <div className="page-intro-actions">
          {waktuPembaruan && (
            <div className="updated-badge" title="Waktu penilaian terbaru di database">
              <Clock size={14} />
              <span>Diperbarui: {formatWaktuPembaruan(waktuPembaruan)}</span>
            </div>
          )}
          <button
            type="button"
            className="btn-refresh"
            onClick={muatDataDashboard}
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? 'spin' : ''} />
            <span>Muat Ulang</span>
          </button>
        </div>
      </div>

      {loading ? (
        <Loading pesan="Mengambil data aktual dari backend FastAPI..." />
      ) : error ? (
        <PesanError
          judul="Gagal Memuat Data Dashboard"
          pesan={error}
          onRetry={muatDataDashboard}
        />
      ) : (
        <>
          {/* Kartu Statistik */}
          <section className="stats-grid" aria-label="Statistik utama">
            <KartuStatistik
              judul="Total Pelanggan"
              nilai={ringkasan?.total_pelanggan}
              deskripsi="Seluruh pelanggan terdaftar pada sistem"
              icon={Users}
              warna="blue"
            />
            <KartuStatistik
              judul="Total Penilaian"
              nilai={ringkasan?.total_penilaian}
              deskripsi="Jumlah catatan hasil penilaian risiko"
              icon={ClipboardList}
              warna="green"
            />
            <KartuStatistik
              judul="Risiko Tinggi"
              nilai={ringkasan?.distribusi_risiko?.tinggi}
              deskripsi="Penilaian berkategori tingkat risiko tinggi"
              icon={AlertTriangle}
              warna="red"
            />
            <KartuStatistik
              judul="Prioritas Kritis"
              nilai={ringkasan?.prioritas_pemeriksaan?.kritis}
              deskripsi="Perlu ditinjau petugas sesegera mungkin"
              icon={AlertOctagon}
              warna="orange"
            />
            <KartuStatistik
              judul="Terdeteksi Anomali"
              nilai={totalAnomali}
              deskripsi="Pelanggan dengan status ANOMALI terbaru"
              icon={Activity}
              warna="purple"
            />
          </section>

          {/* Baris Grafik 1: Distribusi Risiko & Prioritas */}
          <section className="charts-grid">
            <GrafikDistribusiRisiko distribusi={ringkasan?.distribusi_risiko} />
            <GrafikPrioritas prioritas={ringkasan?.prioritas_pemeriksaan} />
          </section>

          {/* Baris Grafik 2: Perbandingan Metode */}
          <section className="charts-grid-single">
            <GrafikPerbandinganMetode perbandingan={perbandingan} />
          </section>

          {/* Tabel 10 Prioritas Tertinggi */}
          <TabelPelanggan data={prioritasTeratas} />
        </>
      )}
    </div>
  );
}
