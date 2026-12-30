import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatAngka } from '../utils/format';

function TooltipKustom({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-title">{item.nama}</div>
      <div className="chart-tooltip-value">
        {formatAngka(item.jumlah)} pelanggan
      </div>
    </div>
  );
}

export default function GrafikPerbandinganMetode({ perbandingan }) {
  const data = [
    {
      nama: 'Keduanya Mendeteksi',
      jumlah: Number(perbandingan?.keduanya_mendeteksi ?? 0),
      warna: '#dc2626',
    },
    {
      nama: 'Hanya Rule-Based',
      jumlah: Number(perbandingan?.hanya_rule_based ?? 0),
      warna: '#f59e0b',
    },
    {
      nama: 'Hanya Isolation Forest',
      jumlah: Number(perbandingan?.hanya_isolation_forest ?? 0),
      warna: '#7c3aed',
    },
    {
      nama: 'Keduanya Tidak Mendeteksi',
      jumlah: Number(perbandingan?.keduanya_normal ?? 0),
      warna: '#10b981',
    },
  ];

  const totalTercakup = data.reduce((sum, d) => sum + d.jumlah, 0);
  const totalPelanggan = Number(perbandingan?.total_pelanggan ?? 0);

  return (
    <section className="chart-card chart-card-wide">
      <div className="chart-card-header">
        <div>
          <h3 className="chart-title">
            Perbandingan Rule-Based &amp; Isolation Forest
          </h3>
          <p className="chart-subtitle">
            Kesesuaian deteksi antara skor risiko berbasis aturan dan deteksi anomali machine learning
          </p>
        </div>
        {totalPelanggan > 0 && (
          <span className="chart-meta-pill">
            Total dinilai: {formatAngka(totalPelanggan)}
          </span>
        )}
      </div>

      {totalTercakup === 0 ? (
        <div className="empty-state">Belum ada data perbandingan metode.</div>
      ) : (
        <>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart
                data={data}
                layout="vertical"
                margin={{ top: 6, right: 24, left: 16, bottom: 6 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis
                  type="number"
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                  allowDecimals={false}
                  tickFormatter={(val) => formatAngka(val)}
                />
                <YAxis
                  type="category"
                  dataKey="nama"
                  width={185}
                  tick={{ fill: '#334155', fontSize: 12.5 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<TooltipKustom />} cursor={{ fill: '#f8fafc' }} />
                <Bar dataKey="jumlah" radius={[0, 6, 6, 0]} barSize={28}>
                  {data.map((entry) => (
                    <Cell key={entry.nama} fill={entry.warna} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {totalPelanggan > totalTercakup && (
            <p className="chart-footnote">
              Catatan: API perbandingan saat ini mengelompokkan pelanggan dengan tingkat risiko{' '}
              <strong>TINGGI</strong> dan <strong>RENDAH</strong>. Sebanyak{' '}
              <strong>{formatAngka(totalPelanggan - totalTercakup)}</strong> pelanggan dengan kategori risiko{' '}
              <strong>SEDANG</strong> tidak termasuk dalam empat kategori di atas.
            </p>
          )}
        </>
      )}
    </section>
  );
}
