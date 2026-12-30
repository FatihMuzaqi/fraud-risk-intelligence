import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertOctagon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Eye,
  RotateCcw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  ambilDaftarPemeriksaan,
  ambilDaftarPrioritas,
} from '../services/api';
import KartuStatistik from '../components/KartuStatistik';
import TabelPemeriksaan from '../components/TabelPemeriksaan';
import FormPemeriksaan from '../components/FormPemeriksaan';
import DetailPemeriksaan from '../components/DetailPemeriksaan';
import PesanError from '../components/PesanError';
import {
  BadgeAnomali,
  BadgePrioritas,
  BadgeRisiko,
} from '../components/BadgeRisiko';
import { formatAngka, formatDesimal } from '../utils/format';

const BATAS_PER_HALAMAN = 10;

function ambilPesanError(error) {
  if (error?.response?.data?.detail) {
    return String(error.response.data.detail);
  }
  if (error?.code === 'ERR_NETWORK') {
    return 'Tidak dapat terhubung ke server backend. Pastikan FastAPI berjalan di http://127.0.0.1:8000.';
  }
  return error?.message || 'Terjadi kesalahan saat mengambil data pemeriksaan.';
}

export default function Pemeriksaan() {
  const [tabAktif, setTabAktif] = useState('antrean');
  const [reloadTick, setReloadTick] = useState(0);
  const [pesanSukses, setPesanSukses] = useState('');

  // Ringkasan aktual dari tabel reviewed_outcomes
  const [ringkasan, setRingkasan] = useState({
    total: null,
    terindikasi: null,
    tidakTerindikasi: null,
    perluLanjut: null,
  });

  // State Tab 1: Hasil Pemeriksaan Tersimpan
  const [daftarHasil, setDaftarHasil] = useState([]);
  const [pagHasil, setPagHasil] = useState({
    halaman: 1,
    batas: BATAS_PER_HALAMAN,
    total_data: 0,
    total_halaman: 0,
  });
  const [inputIdHasil, setInputIdHasil] = useState('');
  const [idPelangganHasil, setIdPelangganHasil] = useState('');
  const [filterHasil, setFilterHasil] = useState('');
  const [halHasil, setHalHasil] = useState(1);
  const [loadingHasil, setLoadingHasil] = useState(true);
  const [errorHasil, setErrorHasil] = useState(null);

  // State Tab 2: Antrean Pelanggan Prioritas untuk Diperiksa
  const [daftarAntrean, setDaftarAntrean] = useState([]);
  const [pagAntrean, setPagAntrean] = useState({
    halaman: 1,
    batas: BATAS_PER_HALAMAN,
    total_data: 0,
    total_halaman: 0,
  });
  const [inputCariAntrean, setInputCariAntrean] = useState('');
  const [kataKunciAntrean, setKataKunciAntrean] = useState('');
  const [filterPrioritas, setFilterPrioritas] = useState('');
  const [halAntrean, setHalAntrean] = useState(1);
  const [loadingAntrean, setLoadingAntrean] = useState(true);
  const [errorAntrean, setErrorAntrean] = useState(null);

  // Modal state
  const [penilaianDipilih, setPenilaianDipilih] = useState(null);
  const [idPemeriksaanDetail, setIdPemeriksaanDetail] = useState(null);

  // Debounce pencarian
  useEffect(() => {
    const timer = setTimeout(() => {
      const bersih = inputIdHasil.trim();
      setIdPelangganHasil((prev) => {
        if (prev !== bersih) setHalHasil(1);
        return bersih;
      });
    }, 400);
    return () => clearTimeout(timer);
  }, [inputIdHasil]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const bersih = inputCariAntrean.trim();
      setKataKunciAntrean((prev) => {
        if (prev !== bersih) setHalAntrean(1);
        return bersih;
      });
    }, 400);
    return () => clearTimeout(timer);
  }, [inputCariAntrean]);

  // Ambil ringkasan pemeriksaan aktual dari backend
  useEffect(() => {
    let aktif = true;
    async function muatRingkasan() {
      try {
        const [resTotal, resTerindikasi, resTidak, resLanjut] =
          await Promise.all([
            ambilDaftarPemeriksaan({ halaman: 1, batas: 1 }),
            ambilDaftarPemeriksaan({
              hasil_pemeriksaan: 'TERINDIKASI',
              halaman: 1,
              batas: 1,
            }),
            ambilDaftarPemeriksaan({
              hasil_pemeriksaan: 'TIDAK_TERINDIKASI',
              halaman: 1,
              batas: 1,
            }),
            ambilDaftarPemeriksaan({
              hasil_pemeriksaan: 'PERLU_PEMERIKSAAN_LANJUT',
              halaman: 1,
              batas: 1,
            }),
          ]);

        if (!aktif) return;

        setRingkasan({
          total: resTotal.data?.pagination?.total_data ?? 0,
          terindikasi: resTerindikasi.data?.pagination?.total_data ?? 0,
          tidakTerindikasi: resTidak.data?.pagination?.total_data ?? 0,
          perluLanjut: resLanjut.data?.pagination?.total_data ?? 0,
        });
      } catch {
        // Error utama ditampilkan pada tabel
      }
    }
    muatRingkasan();
    return () => {
      aktif = false;
    };
  }, [reloadTick]);

  // Ambil daftar hasil pemeriksaan tersimpan
  useEffect(() => {
    let aktif = true;
    async function muatHasil() {
      setLoadingHasil(true);
      setErrorHasil(null);
      try {
        const res = await ambilDaftarPemeriksaan({
          id_pelanggan: idPelangganHasil || undefined,
          hasil_pemeriksaan: filterHasil || undefined,
          halaman: halHasil,
          batas: BATAS_PER_HALAMAN,
        });
        if (!aktif) return;
        setDaftarHasil(res.data?.data ?? []);
        setPagHasil(
          res.data?.pagination ?? {
            halaman: halHasil,
            batas: BATAS_PER_HALAMAN,
            total_data: 0,
            total_halaman: 0,
          }
        );
      } catch (err) {
        if (aktif) setErrorHasil(ambilPesanError(err));
      } finally {
        if (aktif) setLoadingHasil(false);
      }
    }
    muatHasil();
    return () => {
      aktif = false;
    };
  }, [idPelangganHasil, filterHasil, halHasil, reloadTick]);

  // Ambil antrean prioritas pelanggan untuk diperiksa
  useEffect(() => {
    let aktif = true;
    async function muatAntrean() {
      setLoadingAntrean(true);
      setErrorAntrean(null);
      try {
        const res = await ambilDaftarPrioritas({
          kata_kunci: kataKunciAntrean || undefined,
          prioritas_pemeriksaan: filterPrioritas || undefined,
          halaman: halAntrean,
          batas: BATAS_PER_HALAMAN,
        });
        if (!aktif) return;
        setDaftarAntrean(res.data?.data ?? []);
        setPagAntrean(
          res.data?.pagination ?? {
            halaman: halAntrean,
            batas: BATAS_PER_HALAMAN,
            total_data: 0,
            total_halaman: 0,
          }
        );
      } catch (err) {
        if (aktif) setErrorAntrean(ambilPesanError(err));
      } finally {
        if (aktif) setLoadingAntrean(false);
      }
    }
    muatAntrean();
    return () => {
      aktif = false;
    };
  }, [kataKunciAntrean, filterPrioritas, halAntrean, reloadTick]);

  const handleResetHasil = useCallback(() => {
    setInputIdHasil('');
    setIdPelangganHasil('');
    setFilterHasil('');
    setHalHasil(1);
  }, []);

  const handleResetAntrean = useCallback(() => {
    setInputCariAntrean('');
    setKataKunciAntrean('');
    setFilterPrioritas('');
    setHalAntrean(1);
  }, []);

  const handleSimpanSukses = useCallback(() => {
    setPenilaianDipilih(null);
    setPesanSukses('Hasil pemeriksaan petugas berhasil disimpan ke database.');
    setReloadTick((prev) => prev + 1);
    setTabAktif('riwayat');
    setTimeout(() => setPesanSukses(''), 5000);
  }, []);

  const awalHasil = (pagHasil.halaman - 1) * pagHasil.batas + 1;
  const akhirHasil = Math.min(
    pagHasil.halaman * pagHasil.batas,
    pagHasil.total_data
  );
  const awalAntrean = (pagAntrean.halaman - 1) * pagAntrean.batas + 1;
  const akhirAntrean = Math.min(
    pagAntrean.halaman * pagAntrean.batas,
    pagAntrean.total_data
  );

  return (
    <div className="dashboard-page">
      {/* Header Halaman */}
      <div className="page-intro">
        <div>
          <h2 className="page-intro-title">Pemeriksaan Petugas</h2>
          <p className="page-intro-desc">
            Pengelolaan, peninjauan manual, dan pencatatan hasil pemeriksaan terhadap rekomendasi sistem.
          </p>
        </div>

        <div className="page-intro-actions">
          <span className="updated-badge">
            <ClipboardCheck size={14} />
            <span>
              Total tercatat: <strong>{formatAngka(ringkasan.total)}</strong> pemeriksaan
            </span>
          </span>
        </div>
      </div>

      {pesanSukses && (
        <div className="success-banner" role="status">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{pesanSukses}</span>
        </div>
      )}

      {/* Ringkasan Statistik Aktual */}
      <section className="stats-grid stats-grid-4" aria-label="Ringkasan pemeriksaan petugas">
        <KartuStatistik
          judul="Total Pemeriksaan"
          nilai={ringkasan.total}
          deskripsi="Catatan tersimpan di reviewed_outcomes"
          icon={ClipboardList}
          warna="blue"
        />
        <KartuStatistik
          judul="Terindikasi"
          nilai={ringkasan.terindikasi}
          deskripsi="Hasil tinjauan petugas terindikasi"
          icon={AlertOctagon}
          warna="red"
        />
        <KartuStatistik
          judul="Perlu Lanjut"
          nilai={ringkasan.perluLanjut}
          deskripsi="Perlu pemeriksaan lanjutan"
          icon={Clock}
          warna="orange"
        />
        <KartuStatistik
          judul="Tidak Terindikasi"
          nilai={ringkasan.tidakTerindikasi}
          deskripsi="Hasil tinjauan tidak terindikasi"
          icon={CheckCircle2}
          warna="green"
        />
      </section>

      {/* Switcher Tab */}
      <div className="tab-bar" role="tablist" aria-label="Tampilan pemeriksaan petugas">
        <button
          type="button"
          role="tab"
          aria-selected={tabAktif === 'antrean'}
          className={`tab-btn ${tabAktif === 'antrean' ? 'is-active' : ''}`}
          onClick={() => setTabAktif('antrean')}
        >
          <ShieldAlert size={16} />
          <span>Pilih Pelanggan untuk Diperiksa</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tabAktif === 'riwayat'}
          className={`tab-btn ${tabAktif === 'riwayat' ? 'is-active' : ''}`}
          onClick={() => setTabAktif('riwayat')}
        >
          <ClipboardCheck size={16} />
          <span>
            Hasil Tersimpan{' '}
            {ringkasan.total !== null ? `(${formatAngka(ringkasan.total)})` : ''}
          </span>
        </button>
      </div>

      {/* Konten Tab: Antrean Pelanggan */}
      {tabAktif === 'antrean' && (
        <>
          <section className="filter-card">
            <div className="filter-grid filter-grid-3">
              <div className="filter-group filter-search">
                <label htmlFor="cari-antrean" className="filter-label">
                  Pencarian Pelanggan
                </label>
                <div className="search-input-wrap">
                  <Search size={16} className="search-input-icon" aria-hidden="true" />
                  <input
                    id="cari-antrean"
                    type="text"
                    className="filter-input"
                    placeholder="Cari ID atau nama pelanggan..."
                    value={inputCariAntrean}
                    onChange={(e) => setInputCariAntrean(e.target.value)}
                  />
                </div>
              </div>

              <div className="filter-group">
                <label htmlFor="filter-prioritas-periksa" className="filter-label">
                  Prioritas Pemeriksaan
                </label>
                <select
                  id="filter-prioritas-periksa"
                  className="filter-select"
                  value={filterPrioritas}
                  onChange={(e) => {
                    setFilterPrioritas(e.target.value);
                    setHalAntrean(1);
                  }}
                >
                  <option value="">Semua Prioritas</option>
                  <option value="KRITIS">Kritis</option>
                  <option value="TINGGI">Tinggi</option>
                  <option value="SEDANG">Sedang</option>
                  <option value="RENDAH">Rendah</option>
                </select>
              </div>

              <div className="filter-group filter-action">
                <button
                  type="button"
                  className="btn-reset"
                  onClick={handleResetAntrean}
                  disabled={!inputCariAntrean.trim() && !filterPrioritas}
                >
                  <RotateCcw size={14} />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          </section>

          {errorAntrean ? (
            <PesanError
              judul="Gagal Memuat Antrean Pemeriksaan"
              pesan={errorAntrean}
              onRetry={() => setReloadTick((prev) => prev + 1)}
            />
          ) : loadingAntrean ? (
            <section className="table-card">
              <div className="skeleton-line short" />
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="skeleton-line full" />
              ))}
            </section>
          ) : (
            <>
              <section className="table-card">
                <div className="table-card-header">
                  <div>
                    <h3 className="chart-title">Antrean Pelanggan Prioritas</h3>
                    <p className="chart-subtitle">
                      {pagAntrean.total_data > 0
                        ? `Menampilkan ${formatAngka(awalAntrean)}–${formatAngka(akhirAntrean)} dari ${formatAngka(pagAntrean.total_data)} pelanggan.`
                        : 'Tidak ada data yang cocok.'}
                    </p>
                  </div>
                </div>

                {daftarAntrean.length === 0 ? (
                  <div className="empty-state">
                    Tidak ada pelanggan yang sesuai dengan filter.
                  </div>
                ) : (
                  <div className="table-scroll">
                    <table className="data-table data-table-wide">
                      <thead>
                        <tr>
                          <th>No</th>
                          <th>ID Pelanggan</th>
                          <th>Nama Pelanggan</th>
                          <th>Skor Risiko</th>
                          <th>Tingkat Risiko</th>
                          <th>Status Anomali</th>
                          <th>Skor Anomali</th>
                          <th>Prioritas</th>
                          <th className="col-action">Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {daftarAntrean.map((baris, idx) => (
                          <tr key={baris.id_penilaian}>
                            <td className="text-muted">{awalAntrean + idx}</td>
                            <td>
                              <span className="cell-id">{baris.id_pelanggan}</span>
                            </td>
                            <td>{baris.nama_lengkap || '—'}</td>
                            <td>
                              <strong>{formatAngka(baris.skor_risiko)}</strong>
                            </td>
                            <td>
                              <BadgeRisiko nilai={baris.tingkat_risiko} />
                            </td>
                            <td>
                              <BadgeAnomali nilai={baris.status_anomali} />
                            </td>
                            <td className="font-mono">
                              {formatDesimal(baris.skor_anomali, 4)}
                            </td>
                            <td>
                              <BadgePrioritas nilai={baris.prioritas_pemeriksaan} />
                            </td>
                            <td className="col-action">
                              <div className="action-btn-group">
                                <Link
                                  to={`/pelanggan/${encodeURIComponent(baris.id_pelanggan)}`}
                                  className="btn-table-action"
                                  title="Lihat detail pelanggan"
                                >
                                  <Eye size={14} />
                                  <span>Detail</span>
                                </Link>
                                <button
                                  type="button"
                                  className="btn-table-action btn-action-emerald"
                                  onClick={() => setPenilaianDipilih(baris)}
                                >
                                  <ClipboardCheck size={14} />
                                  <span>Catat Pemeriksaan</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {pagAntrean.total_data > 0 && (
                <nav className="pagination-bar" aria-label="Navigasi antrean pemeriksaan">
                  <div className="pagination-info">
                    Halaman <strong>{formatAngka(pagAntrean.halaman)}</strong> dari{' '}
                    <strong>{formatAngka(pagAntrean.total_halaman)}</strong> ({formatAngka(pagAntrean.total_data)} pelanggan)
                  </div>
                  <div className="pagination-controls">
                    <button
                      type="button"
                      className="btn-page"
                      onClick={() => setHalAntrean((p) => Math.max(1, p - 1))}
                      disabled={pagAntrean.halaman <= 1}
                    >
                      <ChevronLeft size={16} />
                      <span>Sebelumnya</span>
                    </button>
                    <button
                      type="button"
                      className="btn-page"
                      onClick={() =>
                        setHalAntrean((p) =>
                          Math.min(pagAntrean.total_halaman || p, p + 1)
                        )
                      }
                      disabled={
                        pagAntrean.halaman >= (pagAntrean.total_halaman || 1)
                      }
                    >
                      <span>Berikutnya</span>
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </nav>
              )}
            </>
          )}
        </>
      )}

      {/* Konten Tab: Hasil Pemeriksaan Tersimpan */}
      {tabAktif === 'riwayat' && (
        <>
          <section className="filter-card">
            <div className="filter-grid filter-grid-3">
              <div className="filter-group filter-search">
                <label htmlFor="cari-hasil-id" className="filter-label">
                  Filter ID Pelanggan (Exact Match)
                </label>
                <div className="search-input-wrap">
                  <Search size={16} className="search-input-icon" aria-hidden="true" />
                  <input
                    id="cari-hasil-id"
                    type="text"
                    className="filter-input"
                    placeholder="Masukkan ID pelanggan (contoh: PLG-0001)"
                    value={inputIdHasil}
                    onChange={(e) => setInputIdHasil(e.target.value)}
                  />
                </div>
              </div>

              <div className="filter-group">
                <label htmlFor="filter-hasil-select" className="filter-label">
                  Hasil Pemeriksaan
                </label>
                <select
                  id="filter-hasil-select"
                  className="filter-select"
                  value={filterHasil}
                  onChange={(e) => {
                    setFilterHasil(e.target.value);
                    setHalHasil(1);
                  }}
                >
                  <option value="">Semua Hasil</option>
                  <option value="TERINDIKASI">Terindikasi</option>
                  <option value="TIDAK_TERINDIKASI">Tidak Terindikasi</option>
                  <option value="PERLU_PEMERIKSAAN_LANJUT">
                    Perlu Pemeriksaan Lanjut
                  </option>
                </select>
              </div>

              <div className="filter-group filter-action">
                <button
                  type="button"
                  className="btn-reset"
                  onClick={handleResetHasil}
                  disabled={!inputIdHasil.trim() && !filterHasil}
                >
                  <RotateCcw size={14} />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          </section>

          {errorHasil ? (
            <PesanError
              judul="Gagal Memuat Hasil Pemeriksaan"
              pesan={errorHasil}
              onRetry={() => setReloadTick((prev) => prev + 1)}
            />
          ) : loadingHasil ? (
            <section className="table-card">
              <div className="skeleton-line short" />
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="skeleton-line full" />
              ))}
            </section>
          ) : (
            <>
              <TabelPemeriksaan
                data={daftarHasil}
                nomorAwal={awalHasil}
                deskripsi={
                  pagHasil.total_data > 0
                    ? `Menampilkan ${formatAngka(awalHasil)}–${formatAngka(akhirHasil)} dari ${formatAngka(pagHasil.total_data)} catatan pemeriksaan.`
                    : 'Belum ada hasil pemeriksaan yang cocok dengan filter.'
                }
                onLihatDetail={setIdPemeriksaanDetail}
              />

              {pagHasil.total_data > 0 && (
                <nav className="pagination-bar" aria-label="Navigasi hasil pemeriksaan">
                  <div className="pagination-info">
                    Halaman <strong>{formatAngka(pagHasil.halaman)}</strong> dari{' '}
                    <strong>{formatAngka(pagHasil.total_halaman)}</strong> ({formatAngka(pagHasil.total_data)} catatan)
                  </div>
                  <div className="pagination-controls">
                    <button
                      type="button"
                      className="btn-page"
                      onClick={() => setHalHasil((p) => Math.max(1, p - 1))}
                      disabled={pagHasil.halaman <= 1}
                    >
                      <ChevronLeft size={16} />
                      <span>Sebelumnya</span>
                    </button>
                    <button
                      type="button"
                      className="btn-page"
                      onClick={() =>
                        setHalHasil((p) =>
                          Math.min(pagHasil.total_halaman || p, p + 1)
                        )
                      }
                      disabled={pagHasil.halaman >= (pagHasil.total_halaman || 1)}
                    >
                      <span>Berikutnya</span>
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </nav>
              )}
            </>
          )}
        </>
      )}

      {/* Modal Form Pemeriksaan */}
      <FormPemeriksaan
        penilaian={penilaianDipilih}
        onClose={() => setPenilaianDipilih(null)}
        onSuccess={handleSimpanSukses}
      />

      {/* Modal Detail Pemeriksaan */}
      <DetailPemeriksaan
        idPemeriksaan={idPemeriksaanDetail}
        onClose={() => setIdPemeriksaanDetail(null)}
      />
    </div>
  );
}
