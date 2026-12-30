import { Info } from 'lucide-react';
import { formatAngka } from '../utils/format';

export default function MatriksPerbandingan({ perbandingan }) {
  const keduanyaMendeteksi = Number(perbandingan?.keduanya_mendeteksi ?? 0);
  const hanyaRuleBased = Number(perbandingan?.hanya_rule_based ?? 0);
  const hanyaIsolationForest = Number(perbandingan?.hanya_isolation_forest ?? 0);
  const keduanyaNormal = Number(perbandingan?.keduanya_normal ?? 0);
  const totalPelanggan = Number(perbandingan?.total_pelanggan ?? 0);
  const totalTercakup =
    keduanyaMendeteksi +
    hanyaRuleBased +
    hanyaIsolationForest +
    keduanyaNormal;
  const selisihSedang = Math.max(0, totalPelanggan - totalTercakup);

  const hitungPersen = (nilai) => {
    if (!totalPelanggan) return '0,0%';
    return `${((nilai / totalPelanggan) * 100).toFixed(1).replace('.', ',')}%`;
  };

  return (
    <section className="detail-card">
      <div className="chart-card-header">
        <div>
          <h3 className="chart-title">Matriks Perbandingan Metode</h3>
          <p className="chart-subtitle">
            Silang hasil Rule-Based Risk Scoring dan Isolation Forest berdasarkan penilaian terbaru
          </p>
        </div>
      </div>

      <div className="table-scroll">
        <table className="data-table data-table-compact">
          <thead>
            <tr>
              <th>Rule-Based Risk Scoring</th>
              <th>Isolation Forest</th>
              <th>Kategori Hasil</th>
              <th>Jumlah Pelanggan</th>
              <th>Persentase</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <span className="badge badge-danger">Risiko Tinggi</span>
              </td>
              <td>
                <span className="badge badge-purple">Anomali</span>
              </td>
              <td>
                <strong>Keduanya Mendeteksi</strong>
              </td>
              <td className="font-mono">
                <strong>{formatAngka(keduanyaMendeteksi)}</strong>
              </td>
              <td className="text-muted">{hitungPersen(keduanyaMendeteksi)}</td>
            </tr>
            <tr>
              <td>
                <span className="badge badge-danger">Risiko Tinggi</span>
              </td>
              <td>
                <span className="badge badge-neutral">Normal</span>
              </td>
              <td>
                <strong>Hanya Rule-Based</strong>
              </td>
              <td className="font-mono">
                <strong>{formatAngka(hanyaRuleBased)}</strong>
              </td>
              <td className="text-muted">{hitungPersen(hanyaRuleBased)}</td>
            </tr>
            <tr>
              <td>
                <span className="badge badge-success">Risiko Rendah</span>
              </td>
              <td>
                <span className="badge badge-purple">Anomali</span>
              </td>
              <td>
                <strong>Hanya Isolation Forest</strong>
              </td>
              <td className="font-mono">
                <strong>{formatAngka(hanyaIsolationForest)}</strong>
              </td>
              <td className="text-muted">{hitungPersen(hanyaIsolationForest)}</td>
            </tr>
            <tr>
              <td>
                <span className="badge badge-success">Risiko Rendah</span>
              </td>
              <td>
                <span className="badge badge-neutral">Normal</span>
              </td>
              <td>
                <strong>Keduanya Normal</strong>
              </td>
              <td className="font-mono">
                <strong>{formatAngka(keduanyaNormal)}</strong>
              </td>
              <td className="text-muted">{hitungPersen(keduanyaNormal)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {selisihSedang > 0 && (
        <div className="chart-footnote" style={{ marginTop: '14px' }}>
          <Info size={14} style={{ verticalAlign: '-2px', marginRight: '6px' }} />
          Endpoint aktif <code>GET /api/analitik/perbandingan-metode</code> menghitung kombinasi{' '}
          <strong>TINGGI</strong> dan <strong>RENDAH</strong>. Terdapat{' '}
          <strong>{formatAngka(selisihSedang)}</strong> pelanggan dengan kategori risiko{' '}
          <strong>SEDANG</strong> di luar keempat baris matriks di atas.
        </div>
      )}
    </section>
  );
}
