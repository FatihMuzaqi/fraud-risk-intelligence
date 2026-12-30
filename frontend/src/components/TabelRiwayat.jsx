import { Eye } from 'lucide-react';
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

export default function TabelRiwayat({
  data = [],
  nomorAwal = 1,
  deskripsi = '',
  pesanKosong = 'Belum ada riwayat penilaian untuk ditampilkan.',
  onPilihDetail,
}) {
  return (
    <section className="table-card">
      <div className="table-card-header">
        <div>
          <h3 className="chart-title">Daftar Riwayat Penilaian</h3>
          {deskripsi && <p className="chart-subtitle">{deskripsi}</p>}
        </div>
      </div>

      {data.length === 0 ? (
        <div className="empty-state">{pesanKosong}</div>
      ) : (
        <div className="table-scroll">
          <table className="data-table data-table-wide">
            <thead>
              <tr>
                <th>No</th>
                <th>ID Penilaian</th>
                <th>ID Pelanggan</th>
                <th>Nama Pelanggan</th>
                <th>Skor Risiko</th>
                <th>Tingkat Risiko</th>
                <th>Status Anomali</th>
                <th>Skor Anomali</th>
                <th>Prioritas</th>
                <th>Waktu Acuan</th>
                <th>Waktu Penilaian</th>
                <th className="col-action">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {data.map((baris, idx) => (
                <tr key={baris.id_penilaian ?? `${baris.id_pelanggan}-${idx}`}>
                  <td className="text-muted">{nomorAwal + idx}</td>
                  <td className="font-mono">#{baris.id_penilaian}</td>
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
                  <td>{formatTanggalWaktu(baris.waktu_acuan)}</td>
                  <td>{formatTanggalWaktu(baris.waktu_penilaian)}</td>
                  <td className="col-action">
                    <button
                      type="button"
                      className="btn-table-action"
                      onClick={() => onPilihDetail?.(baris)}
                    >
                      <Eye size={14} />
                      <span>Detail</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
