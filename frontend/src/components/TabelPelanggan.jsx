import { Link } from 'react-router-dom';
import { Eye } from 'lucide-react';
import {
  BadgeAnomali,
  BadgeKesesuaian,
  BadgePrioritas,
  BadgeRisiko,
} from './BadgeRisiko';
import { formatAngka, formatDesimal } from '../utils/format';

export default function TabelPelanggan({
  data = [],
  judul = '10 Pelanggan Prioritas Pemeriksaan Tertinggi',
  deskripsi = 'Diurutkan berdasarkan prioritas (KRITIS, TINGGI, SEDANG, RENDAH), skor risiko, dan skor anomali.',
  tampilkanNama = false,
  tampilkanKesesuaian = true,
  nomorAwal = 1,
  tautanLihatSemua = '/prioritas',
  labelLihatSemua = 'Lihat Semua',
  pesanKosong = 'Belum ada data penilaian pelanggan untuk ditampilkan.',
}) {
  return (
    <section className="table-card">
      {(judul || deskripsi || tautanLihatSemua) && (
        <div className="table-card-header">
          <div>
            {judul && <h3 className="chart-title">{judul}</h3>}
            {deskripsi && <p className="chart-subtitle">{deskripsi}</p>}
          </div>
          {tautanLihatSemua && (
            <Link to={tautanLihatSemua} className="table-header-link">
              {labelLihatSemua}
            </Link>
          )}
        </div>
      )}

      {data.length === 0 ? (
        <div className="empty-state">{pesanKosong}</div>
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>No</th>
                <th>ID Pelanggan</th>
                {tampilkanNama && <th>Nama Pelanggan</th>}
                <th>Skor Risiko</th>
                <th>Tingkat Risiko</th>
                <th>Status Anomali</th>
                <th>Skor Anomali</th>
                {tampilkanKesesuaian && <th>Kesesuaian Metode</th>}
                <th>Prioritas</th>
                <th className="col-action">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {data.map((baris, idx) => (
                <tr key={baris.id_penilaian ?? `${baris.id_pelanggan}-${idx}`}>
                  <td className="text-muted">{nomorAwal + idx}</td>
                  <td>
                    <span className="cell-id">{baris.id_pelanggan}</span>
                  </td>
                  {tampilkanNama && (
                    <td>
                      <div className="cell-nama-wrap">
                        <span className="cell-nama">{baris.nama_lengkap || '—'}</span>
                        {baris.email && (
                          <span className="cell-email">{baris.email}</span>
                        )}
                      </div>
                    </td>
                  )}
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
                  {tampilkanKesesuaian && (
                    <td>
                      <BadgeKesesuaian nilai={baris.kesesuaian_metode} />
                    </td>
                  )}
                  <td>
                    <BadgePrioritas nilai={baris.prioritas_pemeriksaan} />
                  </td>
                  <td className="col-action">
                    <Link
                      to={`/pelanggan/${encodeURIComponent(baris.id_pelanggan)}`}
                      className="btn-table-action"
                      title={`Lihat detail ${baris.id_pelanggan}`}
                    >
                      <Eye size={15} />
                      <span>Detail</span>
                    </Link>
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
