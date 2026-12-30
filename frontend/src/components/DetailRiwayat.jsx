import { Link } from 'react-router-dom';
import { ExternalLink, X } from 'lucide-react';
import {
  BadgeAnomali,
  BadgeKesesuaian,
  BadgePrioritas,
  BadgeRisiko,
} from './BadgeRisiko';
import {
  formatAngka,
  formatDesimal,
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

export default function DetailRiwayat({ item, onClose }) {
  if (!item) return null;

  const daftarAlasan = parseKodeAlasan(item.kode_alasan);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-riwayat-title"
      onClick={onClose}
    >
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="placeholder-badge">Snapshot Penilaian Historis</span>
            <h3 id="modal-riwayat-title" className="modal-title">
              Penilaian #{item.id_penilaian}
            </h3>
            <p className="chart-subtitle">
              Pelanggan: <strong className="font-mono">{item.id_pelanggan}</strong>
              {item.nama_lengkap ? ` — ${item.nama_lengkap}` : ''}
            </p>
          </div>

          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Tutup detail penilaian"
          >
            <X size={19} />
          </button>
        </div>

        <div className="modal-body">
          {/* Ringkasan Snapshot */}
          <div className="modal-summary-grid">
            <div className="info-item">
              <span className="info-label">Skor Risiko</span>
              <span className="info-value">{formatAngka(item.skor_risiko)} / 100</span>
            </div>
            <div className="info-item">
              <span className="info-label">Tingkat Risiko</span>
              <div>
                <BadgeRisiko nilai={item.tingkat_risiko} />
              </div>
            </div>
            <div className="info-item">
              <span className="info-label">Status Anomali</span>
              <div>
                <BadgeAnomali nilai={item.status_anomali} />
              </div>
            </div>
            <div className="info-item">
              <span className="info-label">Prioritas</span>
              <div>
                <BadgePrioritas nilai={item.prioritas_pemeriksaan} />
              </div>
            </div>
          </div>

          {/* Metadata Audit */}
          <div>
            <h4 className="detail-subtitle">Metadata &amp; Versi Metode</h4>
            <dl className="meta-list">
              <div className="meta-row">
                <dt>ID Penilaian</dt>
                <dd className="font-mono">{item.id_penilaian ?? '—'}</dd>
              </div>
              <div className="meta-row">
                <dt>Skor Anomali</dt>
                <dd className="font-mono">{formatDesimal(item.skor_anomali, 4)}</dd>
              </div>
              <div className="meta-row">
                <dt>Kesesuaian Metode</dt>
                <dd>
                  <BadgeKesesuaian nilai={item.kesesuaian_metode} />
                </dd>
              </div>
              <div className="meta-row">
                <dt>Waktu Acuan</dt>
                <dd>{formatTanggalWaktu(item.waktu_acuan)}</dd>
              </div>
              <div className="meta-row">
                <dt>Waktu Penilaian</dt>
                <dd>{formatTanggalWaktu(item.waktu_penilaian)}</dd>
              </div>
              <div className="meta-row">
                <dt>Versi Rule-Based</dt>
                <dd className="font-mono">{item.versi_rule || 'Belum tersedia'}</dd>
              </div>
              <div className="meta-row">
                <dt>Versi Isolation Forest</dt>
                <dd className="font-mono">
                  {item.versi_isolation_forest || 'Belum tersedia'}
                </dd>
              </div>
            </dl>
          </div>

          {/* Kode Alasan */}
          <div>
            <h4 className="detail-subtitle">
              Kode Alasan Risiko Saat Penilaian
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
        </div>

        <div className="modal-footer">
          <Link
            to={`/pelanggan/${encodeURIComponent(item.id_pelanggan)}`}
            className="btn-table-action"
          >
            <ExternalLink size={14} />
            <span>Buka Detail Pelanggan</span>
          </Link>
          <button type="button" className="btn-reset" onClick={onClose}>
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
