import { Eye } from 'lucide-react';
import BadgeHasilPemeriksaan from './BadgeHasilPemeriksaan';
import { formatTanggalWaktu } from '../utils/format';

export default function TabelPemeriksaan({
  data = [],
  nomorAwal = 1,
  deskripsi = '',
  pesanKosong = 'Belum ada hasil pemeriksaan petugas yang tercatat.',
  onLihatDetail,
}) {
  return (
    <section className="table-card">
      <div className="table-card-header">
        <div>
          <h3 className="chart-title">Daftar Hasil Pemeriksaan Tersimpan</h3>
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
                <th>ID Pemeriksaan</th>
                <th>ID Pelanggan</th>
                <th>Nama Pelanggan</th>
                <th>Nama Petugas</th>
                <th>Hasil Pemeriksaan</th>
                <th>Catatan</th>
                <th>Waktu Pemeriksaan</th>
                <th className="col-action">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {data.map((baris, idx) => (
                <tr key={baris.id_pemeriksaan}>
                  <td className="text-muted">{nomorAwal + idx}</td>
                  <td className="font-mono">#{baris.id_pemeriksaan}</td>
                  <td>
                    <span className="cell-id">{baris.id_pelanggan}</span>
                  </td>
                  <td>{baris.nama_lengkap || '—'}</td>
                  <td>{baris.nama_petugas || '—'}</td>
                  <td>
                    <BadgeHasilPemeriksaan nilai={baris.hasil_pemeriksaan} />
                  </td>
                  <td className="cell-catatan">
                    {baris.catatan || '—'}
                  </td>
                  <td>{formatTanggalWaktu(baris.waktu_pemeriksaan)}</td>
                  <td className="col-action">
                    <button
                      type="button"
                      className="btn-table-action"
                      onClick={() => onLihatDetail?.(baris.id_pemeriksaan)}
                    >
                      <Eye size={14} />
                      <span>Lihat Hasil</span>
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
