import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Cpu,
  Info,
  Mail,
  Scale,
  ShieldAlert,
  User,
  UserX,
} from 'lucide-react';
import { ambilDetailPelanggan } from '../services/api';
import {
  BadgeAnomali,
  BadgeKesesuaian,
  BadgePrioritas,
  BadgeRisiko,
} from '../components/BadgeRisiko';
import PesanError from '../components/PesanError';
import {
  formatAngka,
  formatDesimal,
  formatRupiah,
  formatTanggal,
  formatTanggalWaktu,
  parseKodeAlasan,
} from '../utils/format';

const KAMUS_KODE_ALASAN = {
  LOGIN_GAGAL_BERULANG:
    'Terdapat aktivitas login gagal berulang dalam periode pemantauan 24 jam.',
  TRANSAKSI_SANGAT_CEPAT:
    'Terdapat sejumlah transaksi yang dilakukan dalam rentang waktu sangat singkat (5 menit).',
  TOP_UP_BERULANG:
    'Terdapat aktivitas top up berulang dalam periode pemantauan 1 jam.',
  PERANGKAT_DIPAKAI_BANYAK_AKUN:
    'Perangkat yang sama tercatat digunakan oleh sejumlah akun pelanggan yang berbeda.',
  NOMINAL_TRANSAKSI_TINGGI:
    'Total nominal transaksi berhasil dalam 24 jam melewati batas aturan risiko.',
  NOMINAL_TRANSAKSI_TUNGGAL_TINGGI:
    'Terdapat satu transaksi berhasil dengan nominal tinggi dalam 24 jam.',
  TRANSAKSI_GAGAL_BERULANG:
    'Terdapat transaksi gagal berulang dalam periode pemantauan 24 jam.',
  AKUN_MASIH_BARU:
    'Usia akun pelanggan masih tergolong baru (<= 7 hari).',
};

const PENJELASAN_KESESUAIAN = {
  KEDUANYA_MENDETEKSI:
    'Baik Rule-Based Risk Scoring maupun Isolation Forest sama-sama menandai pelanggan ini sebagai perlu perhatian. Kombinasi ini memprioritaskan tinjauan oleh petugas.',
  HASIL_BERBEDA:
    'Salah satu metode menandai pelanggan sebagai berisiko atau anomali, sedangkan metode lainnya tidak. Perbedaan ini tetap perlu ditinjau agar sinyal yang unik tidak terlewat.',
  KEDUANYA_NORMAL:
    'Kedua metode tidak menandai pelanggan ini sebagai risiko tinggi maupun anomali pada waktu acuan penilaian terbaru.',
};

function ambilPesanError(error) {
  if (error?.response?.data?.detail) {
    return String(error.response.data.detail);
  }
  if (error?.code === 'ERR_NETWORK') {
    return 'Tidak dapat terhubung ke server backend. Pastikan FastAPI berjalan di http://127.0.0.1:8000.';
  }
  return error?.message || 'Terjadi kesalahan saat mengambil detail pelanggan.';
}

export default function DetailPelanggan() {
  const { idPelanggan } = useParams();

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let aktif = true;

    async function muatDetail() {
      setLoading(true);
      setError(null);
      setNotFound(false);

      try {
        const res = await ambilDetailPelanggan(idPelanggan);
        if (!aktif) return;
        setDetail(res.data?.data ?? null);
      } catch (err) {
        if (!aktif) return;
        if (err?.response?.status === 404) {
          setNotFound(true);
        } else {
          setError(ambilPesanError(err));
        }
      } finally {
        if (aktif) {
          setLoading(false);
        }
      }
    }

    if (idPelanggan) {
      muatDetail();
    }

    return () => {
      aktif = false;
    };
  }, [idPelanggan, reloadTick]);

  if (loading) {
    return (
      <div className="dashboard-page">
        <div className="skeleton-line short" />
        <div className="skeleton-grid skeleton-grid-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton-card">
              <div className="skeleton-line short" />
              <div className="skeleton-line big" />
            </div>
          ))}
        </div>
        <div className="skeleton-table-card">
          <div className="skeleton-line full" />
          <div className="skeleton-line full" />
          <div className="skeleton-line full" />
        </div>
        <p className="loading-caption">Memuat detail pelanggan {idPelanggan}...</p>
      </div>
    );
  }

  if (notFound) {
    return (
      <section className="placeholder-page">
        <div className="placeholder-card">
          <div className="not-found-icon" aria-hidden="true">
            <UserX size={28} />
          </div>
          <div className="placeholder-body">
            <span className="badge badge-danger">404 — Tidak Ditemukan</span>
            <h2 className="placeholder-title">
              Pelanggan {idPelanggan} Tidak Ditemukan
            </h2>
            <p className="placeholder-desc">
              Data pelanggan dengan ID tersebut tidak tersedia di database. Periksa kembali ID pelanggan atau kembali ke halaman Data Pelanggan.
            </p>
            <div style={{ marginTop: '12px' }}>
              <Link to="/pelanggan" className="btn-refresh">
                <ArrowLeft size={15} />
                <span>Kembali ke Data Pelanggan</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <div className="dashboard-page">
        <Link to="/pelanggan" className="back-link">
          <ArrowLeft size={15} />
          <span>Kembali ke Data Pelanggan</span>
        </Link>
        <PesanError
          judul="Gagal Memuat Detail Pelanggan"
          pesan={error}
          onRetry={() => setReloadTick((prev) => prev + 1)}
        />
      </div>
    );
  }

  const pelanggan = detail?.pelanggan ?? {};
  const penilaian = detail?.penilaian_risiko ?? null;
  const riwayatLogin = detail?.riwayat_login ?? [];
  const riwayatTransaksi = detail?.riwayat_transaksi ?? [];
  const daftarAlasan = parseKodeAlasan(penilaian?.kode_alasan);

  return (
    <div className="dashboard-page">
      {/* Navigasi Kembali & Header */}
      <div className="detail-top-nav">
        <Link to="/pelanggan" className="back-link">
          <ArrowLeft size={15} />
          <span>Kembali ke Data Pelanggan</span>
        </Link>
      </div>

      <div className="page-intro">
        <div>
          <div className="detail-title-row">
            <h2 className="page-intro-title">
              {pelanggan.nama_lengkap || pelanggan.id_pelanggan}
            </h2>
            {penilaian?.prioritas_pemeriksaan && (
              <BadgePrioritas nilai={penilaian.prioritas_pemeriksaan} />
            )}
          </div>
          <p className="page-intro-desc">
            ID Pelanggan: <span className="font-mono">{pelanggan.id_pelanggan}</span>
          </p>
        </div>
      </div>

      {/* A. Informasi Pelanggan */}
      <section className="detail-card">
        <div className="detail-card-header">
          <User size={18} className="detail-card-icon" aria-hidden="true" />
          <h3 className="chart-title">Informasi Pelanggan</h3>
        </div>

        <div className="info-grid">
          <div className="info-item">
            <span className="info-label">ID Pelanggan</span>
            <span className="info-value font-mono">
              {pelanggan.id_pelanggan || 'Belum tersedia'}
            </span>
          </div>
          <div className="info-item">
            <span className="info-label">Nama Lengkap</span>
            <span className="info-value">
              {pelanggan.nama_lengkap || 'Belum tersedia'}
            </span>
          </div>
          <div className="info-item">
            <span className="info-label">
              <Mail size={13} aria-hidden="true" /> Email
            </span>
            <span className="info-value">
              {pelanggan.email || 'Belum tersedia'}
            </span>
          </div>
          <div className="info-item">
            <span className="info-label">
              <Calendar size={13} aria-hidden="true" /> Tanggal Registrasi
            </span>
            <span className="info-value">
              {formatTanggal(pelanggan.tanggal_pembuatan_akun)}
            </span>
          </div>
          <div className="info-item">
            <span className="info-label">Nomor Telepon</span>
            <span className="info-value text-muted">
              Belum tersedia di database
            </span>
          </div>
        </div>
      </section>

      {/* B. Ringkasan Risiko */}
      {penilaian ? (
        <>
          <section className="stats-grid stats-grid-4" aria-label="Ringkasan risiko pelanggan">
            <article className="stat-card stat-blue">
              <div className="stat-card-top">
                <span className="stat-label">Skor Risiko</span>
                <div className="stat-icon" aria-hidden="true">
                  <ShieldAlert size={19} />
                </div>
              </div>
              <div className="stat-value">
                {formatAngka(penilaian.skor_risiko)}
                <span className="stat-unit"> / 100</span>
              </div>
              <p className="stat-desc">Hasil Rule-Based Risk Scoring</p>
            </article>

            <article className="stat-card stat-red">
              <div className="stat-card-top">
                <span className="stat-label">Tingkat Risiko</span>
                <div className="stat-icon" aria-hidden="true">
                  <AlertTriangle size={19} />
                </div>
              </div>
              <div className="stat-badge-value">
                <BadgeRisiko nilai={penilaian.tingkat_risiko} />
              </div>
              <p className="stat-desc">Kategori berdasarkan ambang skor aturan</p>
            </article>

            <article className="stat-card stat-purple">
              <div className="stat-card-top">
                <span className="stat-label">Status Anomali</span>
                <div className="stat-icon" aria-hidden="true">
                  <Activity size={19} />
                </div>
              </div>
              <div className="stat-badge-value">
                <BadgeAnomali nilai={penilaian.status_anomali} />
              </div>
              <p className="stat-desc">
                Skor anomali: <strong className="font-mono">{formatDesimal(penilaian.skor_anomali, 4)}</strong>
              </p>
            </article>

            <article className="stat-card stat-orange">
              <div className="stat-card-top">
                <span className="stat-label">Prioritas Pemeriksaan</span>
                <div className="stat-icon" aria-hidden="true">
                  <AlertOctagon size={19} />
                </div>
              </div>
              <div className="stat-badge-value">
                <BadgePrioritas nilai={penilaian.prioritas_pemeriksaan} />
              </div>
              <p className="stat-desc">Urgensi tinjauan manual petugas</p>
            </article>
          </section>

          {/* C. Penjelasan Hasil Penilaian */}
          <section className="detail-card">
            <div className="detail-card-header">
              <Info size={18} className="detail-card-icon" aria-hidden="true" />
              <h3 className="chart-title">Penjelasan Hasil Penilaian</h3>
            </div>

            <div className="detail-subgrid">
              <div>
                <h4 className="detail-subtitle">
                  Kode Alasan Risiko (Reason Codes)
                </h4>
                {daftarAlasan.length === 0 ? (
                  <div className="empty-state">
                    Tidak ada kode alasan risiko yang aktif pada penilaian ini.
                  </div>
                ) : (
                  <ul className="reason-list">
                    {daftarAlasan.map((kode) => (
                      <li key={kode} className="reason-item">
                        <span className="reason-code font-mono">{kode}</span>
                        <p className="reason-desc">
                          {KAMUS_KODE_ALASAN[kode] ||
                            'Kode alasan terdeteksi oleh aturan risiko sistem.'}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h4 className="detail-subtitle">Metadata Penilaian</h4>
                <dl className="meta-list">
                  <div className="meta-row">
                    <dt>ID Penilaian</dt>
                    <dd className="font-mono">{penilaian.id_penilaian ?? '—'}</dd>
                  </div>
                  <div className="meta-row">
                    <dt>Skor Anomali (Isolation Forest)</dt>
                    <dd className="font-mono">
                      {formatDesimal(penilaian.skor_anomali, 4)}
                    </dd>
                  </div>
                  <div className="meta-row">
                    <dt>Kesesuaian Metode</dt>
                    <dd>
                      <BadgeKesesuaian nilai={penilaian.kesesuaian_metode} />
                    </dd>
                  </div>
                  <div className="meta-row">
                    <dt>Waktu Acuan</dt>
                    <dd>{formatTanggalWaktu(penilaian.waktu_acuan)}</dd>
                  </div>
                  <div className="meta-row">
                    <dt>Waktu Penilaian</dt>
                    <dd>{formatTanggalWaktu(penilaian.waktu_penilaian)}</dd>
                  </div>
                  <div className="meta-row">
                    <dt>Versi Rule-Based</dt>
                    <dd className="font-mono">
                      {penilaian.versi_rule || 'Belum tersedia'}
                    </dd>
                  </div>
                  <div className="meta-row">
                    <dt>Versi Isolation Forest</dt>
                    <dd className="font-mono">
                      {penilaian.versi_isolation_forest || 'Belum tersedia'}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </section>

          {/* D. Penjelasan Metode */}
          <section className="method-grid" aria-label="Penjelasan metode analisis">
            <article className="detail-card">
              <div className="detail-card-header">
                <ShieldAlert size={17} className="detail-card-icon" aria-hidden="true" />
                <h3 className="chart-title">Rule-Based Risk Scoring</h3>
              </div>
              <p className="method-text">
                Menilai pelanggan berdasarkan aturan dan ambang batas yang telah ditentukan. Hasilnya berupa skor risiko 0–100 beserta kode alasan (reason codes) yang aktif.
              </p>
            </article>

            <article className="detail-card">
              <div className="detail-card-header">
                <Cpu size={17} className="detail-card-icon" aria-hidden="true" />
                <h3 className="chart-title">Isolation Forest</h3>
              </div>
              <p className="method-text">
                Menganalisis pola aktivitas pelanggan menggunakan machine learning untuk mendeteksi perilaku yang menyimpang (anomali) dari pola mayoritas.
              </p>
            </article>

            <article className="detail-card">
              <div className="detail-card-header">
                <Scale size={17} className="detail-card-icon" aria-hidden="true" />
                <h3 className="chart-title">Perbandingan Metode</h3>
              </div>
              <p className="method-text">
                {PENJELASAN_KESESUAIAN[penilaian.kesesuaian_metode] ||
                  'Hasil perbandingan kedua metode ditampilkan berdasarkan evaluasi terbaru.'}
              </p>
            </article>
          </section>

          <div className="disclaimer-banner" role="note">
            <Info size={16} aria-hidden="true" />
            <span>
              <strong>Catatan Penting:</strong> Hasil deteksi merupakan alat bantu pendukung keputusan untuk menentukan prioritas pemeriksaan, bukan bukti pasti terjadinya fraud. Setiap temuan tetap memerlukan peninjauan manual oleh petugas.
            </span>
          </div>
        </>
      ) : (
        <section className="detail-card">
          <div className="empty-state">
            Informasi penilaian risiko belum tersedia untuk pelanggan ini.
          </div>
        </section>
      )}

      {/* E. Aktivitas Terbaru (Data Aktual dari Endpoint Detail) */}
      <section className="charts-grid">
        <article className="table-card">
          <div className="table-card-header">
            <div>
              <h3 className="chart-title">10 Aktivitas Login Terbaru</h3>
              <p className="chart-subtitle">Data aktual dari tabel riwayat_login</p>
            </div>
          </div>

          {riwayatLogin.length === 0 ? (
            <div className="empty-state">Belum ada riwayat login.</div>
          ) : (
            <div className="table-scroll">
              <table className="data-table data-table-compact">
                <thead>
                  <tr>
                    <th>Waktu</th>
                    <th>Status</th>
                    <th>Perangkat</th>
                    <th>Alamat IP</th>
                  </tr>
                </thead>
                <tbody>
                  {riwayatLogin.map((item) => (
                    <tr key={item.id_login}>
                      <td>{formatTanggalWaktu(item.waktu_login)}</td>
                      <td>
                        <span
                          className={`badge ${
                            String(item.status_login).toUpperCase() === 'GAGAL'
                              ? 'badge-danger'
                              : 'badge-success'
                          }`}
                        >
                          {item.status_login || '—'}
                        </span>
                      </td>
                      <td className="font-mono">{item.id_perangkat || '—'}</td>
                      <td className="font-mono">{item.alamat_ip || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>

        <article className="table-card">
          <div className="table-card-header">
            <div>
              <h3 className="chart-title">10 Transaksi Terbaru</h3>
              <p className="chart-subtitle">Data aktual dari tabel transaksi</p>
            </div>
          </div>

          {riwayatTransaksi.length === 0 ? (
            <div className="empty-state">Belum ada riwayat transaksi.</div>
          ) : (
            <div className="table-scroll">
              <table className="data-table data-table-compact">
                <thead>
                  <tr>
                    <th>Waktu</th>
                    <th>Jenis</th>
                    <th>Nominal</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {riwayatTransaksi.map((trx) => (
                    <tr key={trx.id_transaksi}>
                      <td>{formatTanggalWaktu(trx.waktu_transaksi)}</td>
                      <td>{trx.jenis_transaksi || '—'}</td>
                      <td className="font-mono">
                        {formatRupiah(trx.jumlah_transaksi)}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            String(trx.status_transaksi).toUpperCase() === 'GAGAL'
                              ? 'badge-danger'
                              : 'badge-success'
                          }`}
                        >
                          {trx.status_transaksi || '—'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>
      </section>
    </div>
  );
}
