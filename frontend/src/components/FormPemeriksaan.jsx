import { useEffect, useState } from 'react';
import { ClipboardCheck, Info, X } from 'lucide-react';
import { simpanHasilPemeriksaan } from '../services/api';
import {
  BadgeAnomali,
  BadgePrioritas,
  BadgeRisiko,
} from './BadgeRisiko';
import {
  formatAngka,
  formatDesimal,
  parseKodeAlasan,
} from '../utils/format';

export default function FormPemeriksaan({ penilaian, onClose, onSuccess }) {
  const [namaPetugas, setNamaPetugas] = useState('');
  const [hasilPemeriksaan, setHasilPemeriksaan] = useState('');
  const [catatan, setCatatan] = useState('');
  const [validasiError, setValidasiError] = useState('');
  const [menyimpan, setMenyimpan] = useState(false);

  useEffect(() => {
    if (!penilaian || menyimpan) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [penilaian, menyimpan, onClose]);

  if (!penilaian) return null;

  const daftarAlasan = parseKodeAlasan(penilaian.kode_alasan);

  async function handleSubmit(event) {
    event.preventDefault();
    setValidasiError('');

    const petugasBersih = namaPetugas.trim();
    const catatanBersih = catatan.trim();

    if (petugasBersih.length < 2) {
      setValidasiError('Nama petugas minimal 2 karakter.');
      return;
    }

    if (!hasilPemeriksaan) {
      setValidasiError('Pilih hasil pemeriksaan terlebih dahulu.');
      return;
    }

    if (catatanBersih.length < 5) {
      setValidasiError('Catatan pemeriksaan wajib diisi minimal 5 karakter.');
      return;
    }

    setMenyimpan(true);
    try {
      await simpanHasilPemeriksaan({
        id_penilaian: Number(penilaian.id_penilaian),
        nama_petugas: petugasBersih,
        hasil_pemeriksaan: hasilPemeriksaan,
        catatan: catatanBersih,
      });
      onSuccess?.();
    } catch (err) {
      const detail =
        err?.response?.data?.detail ||
        err?.message ||
        'Gagal menyimpan hasil pemeriksaan.';
      setValidasiError(
        Array.isArray(detail) ? detail.map((d) => d.msg).join(', ') : String(detail)
      );
    } finally {
      setMenyimpan(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="form-pemeriksaan-title"
      onClick={onClose}
    >
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="placeholder-badge">Pemeriksaan Manual</span>
            <h3 id="form-pemeriksaan-title" className="modal-title">
              Catat Hasil Pemeriksaan
            </h3>
            <p className="chart-subtitle">
              Pelanggan: <strong className="font-mono">{penilaian.id_pelanggan}</strong>
              {penilaian.nama_lengkap ? ` — ${penilaian.nama_lengkap}` : ''}
            </p>
          </div>

          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Tutup formulir"
            disabled={menyimpan}
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="modal-body">
            {/* Ringkasan Hasil Deteksi Otomatis (Read-Only) */}
            <div className="modal-summary-grid">
              <div className="info-item">
                <span className="info-label">Skor Risiko</span>
                <span className="info-value">
                  {formatAngka(penilaian.skor_risiko)} / 100
                </span>
              </div>
              <div className="info-item">
                <span className="info-label">Tingkat Risiko</span>
                <div>
                  <BadgeRisiko nilai={penilaian.tingkat_risiko} />
                </div>
              </div>
              <div className="info-item">
                <span className="info-label">Status Anomali</span>
                <div>
                  <BadgeAnomali nilai={penilaian.status_anomali} />
                </div>
              </div>
              <div className="info-item">
                <span className="info-label">Prioritas</span>
                <div>
                  <BadgePrioritas nilai={penilaian.prioritas_pemeriksaan} />
                </div>
              </div>
            </div>

            <div className="form-meta-line">
              <span>
                ID Penilaian: <strong className="font-mono">#{penilaian.id_penilaian}</strong>
              </span>
              <span>
                Skor Anomali:{' '}
                <strong className="font-mono">
                  {formatDesimal(penilaian.skor_anomali, 4)}
                </strong>
              </span>
            </div>

            {daftarAlasan.length > 0 && (
              <div className="reason-chip-wrap">
                <span className="filter-label">Kode Alasan Aktif:</span>
                <div className="reason-chip-list">
                  {daftarAlasan.map((kode) => (
                    <span key={kode} className="badge badge-danger font-mono">
                      {kode}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Input Petugas */}
            <div className="filter-group">
              <label htmlFor="input-nama-petugas" className="filter-label">
                Nama Petugas *
              </label>
              <input
                id="input-nama-petugas"
                type="text"
                className="filter-input filter-input-no-icon"
                placeholder="Masukkan nama petugas pemeriksa"
                value={namaPetugas}
                onChange={(e) => setNamaPetugas(e.target.value)}
                maxLength={100}
                disabled={menyimpan}
              />
            </div>

            <div className="filter-group">
              <label htmlFor="input-hasil-pemeriksaan" className="filter-label">
                Hasil Pemeriksaan *
              </label>
              <select
                id="input-hasil-pemeriksaan"
                className="filter-select"
                value={hasilPemeriksaan}
                onChange={(e) => setHasilPemeriksaan(e.target.value)}
                disabled={menyimpan}
              >
                <option value="">-- Pilih Hasil Pemeriksaan --</option>
                <option value="TERINDIKASI">Terindikasi</option>
                <option value="TIDAK_TERINDIKASI">Tidak Terindikasi</option>
                <option value="PERLU_PEMERIKSAAN_LANJUT">
                  Perlu Pemeriksaan Lanjut
                </option>
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="input-catatan-pemeriksaan" className="filter-label">
                Catatan Pemeriksaan *
              </label>
              <textarea
                id="input-catatan-pemeriksaan"
                rows={4}
                className="form-textarea"
                placeholder="Catat aktivitas yang diperiksa, temuan petugas, alasan keputusan, dan rekomendasi tindak lanjut..."
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                disabled={menyimpan}
              />
            </div>

            {validasiError && (
              <div className="form-error-box" role="alert">
                {validasiError}
              </div>
            )}

            <div className="disclaimer-banner" role="note">
              <Info size={16} aria-hidden="true" />
              <span>
                Hasil pemeriksaan petugas disimpan terpisah pada tabel{' '}
                <code>reviewed_outcomes</code> dan tidak mengubah skor risiko maupun hasil deteksi otomatis pada{' '}
                <code>risk_assessments</code>.
              </span>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn-reset"
              onClick={onClose}
              disabled={menyimpan}
            >
              Batal
            </button>
            <button type="submit" className="btn-primary" disabled={menyimpan}>
              <ClipboardCheck size={15} />
              <span>{menyimpan ? 'Menyimpan...' : 'Simpan Pemeriksaan'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
