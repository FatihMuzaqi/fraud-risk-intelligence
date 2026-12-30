import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Info, X } from 'lucide-react';
import { ambilDetailPemeriksaan } from '../services/api';
import BadgeHasilPemeriksaan from './BadgeHasilPemeriksaan';
import {
  BadgeAnomali,
  BadgePrioritas,
  BadgeRisiko,
} from './BadgeRisiko';
import {
  formatAngka,
  formatDesimal,
  formatTanggalWaktu,
} from '../utils/format';

export default function DetailPemeriksaan({ idPemeriksaan, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let aktif = true;
    async function muat() {
      setLoading(true);
      setError(null);
      try {
        const res = await ambilDetailPemeriksaan(idPemeriksaan);
        if (aktif) {
          setData(res.data?.data ?? null);
        }
      } catch (err) {
        if (aktif) {
          setError(
            err?.response?.data?.detail ||
              err?.message ||
              'Gagal memuat detail pemeriksaan.'
          );
        }
      } finally {
        if (aktif) {
          setLoading(false);
        }
      }
    }

    if (idPemeriksaan) {
      muat();
    }
    return () => {
      aktif = false;
    };
  }, [idPemeriksaan]);

  useEffect(() => {
    if (!idPemeriksaan) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [idPemeriksaan, onClose]);

  if (!idPemeriksaan) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-pemeriksaan-title"
      onClick={onClose}
    >
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="placeholder-badge">Hasil Pemeriksaan Petugas</span>
            <h3 id="detail-pemeriksaan-title" className="modal-title">
              Pemeriksaan #{idPemeriksaan}
            </h3>
            {data && (
              <p className="chart-subtitle">
                Pelanggan: <strong className="font-mono">{data.id_pelanggan}</strong>
                {data.nama_lengkap ? ` — ${data.nama_lengkap}` : ''}
              </p>
            )}
          </div>

          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Tutup detail pemeriksaan"
          >
            <X size={19} />
          </button>
        </div>

        <div className="modal-body">
          {loading ? (
            <>
              <div className="skeleton-line full" />
              <div className="skeleton-line full" />
              <div className="skeleton-line medium" />
            </>
          ) : error ? (
            <div className="form-error-box" role="alert">
              {error}
            </div>
          ) : data ? (
            <>
              <div>
                <h4 className="detail-subtitle">Hasil Pemeriksaan Petugas</h4>
                <dl className="meta-list">
                  <div className="meta-row">
                    <dt>Hasil Pemeriksaan</dt>
                    <dd>
                      <BadgeHasilPemeriksaan nilai={data.hasil_pemeriksaan} />
                    </dd>
                  </div>
                  <div className="meta-row">
                    <dt>Nama Petugas</dt>
                    <dd>{data.nama_petugas || '—'}</dd>
                  </div>
                  <div className="meta-row">
                    <dt>Waktu Pemeriksaan</dt>
                    <dd>{formatTanggalWaktu(data.waktu_pemeriksaan)}</dd>
                  </div>
                  <div className="meta-row">
                    <dt>ID Penilaian Terkait</dt>
                    <dd className="font-mono">#{data.id_penilaian}</dd>
                  </div>
                </dl>
              </div>

              <div>
                <h4 className="detail-subtitle">Catatan Pemeriksaan</h4>
                <div className="note-box">
                  {data.catatan || 'Tidak ada catatan tambahan.'}
                </div>
              </div>

              <div>
                <h4 className="detail-subtitle">
                  Hasil Deteksi Otomatis (Tidak Diubah)
                </h4>
                <div className="modal-summary-grid">
                  <div className="info-item">
                    <span className="info-label">Skor Risiko</span>
                    <span className="info-value">
                      {formatAngka(data.skor_risiko)} / 100
                    </span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Tingkat Risiko</span>
                    <div>
                      <BadgeRisiko nilai={data.tingkat_risiko} />
                    </div>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Status Anomali</span>
                    <div>
                      <BadgeAnomali nilai={data.status_anomali} />
                    </div>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Prioritas</span>
                    <div>
                      <BadgePrioritas nilai={data.prioritas_pemeriksaan} />
                    </div>
                  </div>
                </div>
                <p className="chart-subtitle" style={{ marginTop: '8px' }}>
                  Skor anomali Isolation Forest:{' '}
                  <strong className="font-mono">
                    {formatDesimal(data.skor_anomali, 4)}
                  </strong>
                </p>
              </div>

              <div className="disclaimer-banner" role="note">
                <Info size={16} aria-hidden="true" />
                <span>
                  Catatan pemeriksaan ini tersimpan terpisah dan tidak mengubah hasil perhitungan algoritma deteksi otomatis.
                </span>
              </div>
            </>
          ) : null}
        </div>

        <div className="modal-footer">
          {data?.id_pelanggan && (
            <Link
              to={`/pelanggan/${encodeURIComponent(data.id_pelanggan)}`}
              className="btn-table-action"
            >
              <ExternalLink size={14} />
              <span>Buka Detail Pelanggan</span>
            </Link>
          )}
          <button type="button" className="btn-reset" onClick={onClose}>
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
