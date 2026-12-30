import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { formatAngka } from '../utils/format';

const KATEGORI_RISIKO = [
  { key: 'rendah', nama: 'Risiko Rendah', warna: '#10b981' },
  { key: 'sedang', nama: 'Risiko Sedang', warna: '#f59e0b' },
  { key: 'tinggi', nama: 'Risiko Tinggi', warna: '#ef4444' },
];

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

export default function GrafikDistribusiRisiko({ distribusi }) {
  const data = KATEGORI_RISIKO.map((kat) => ({
    nama: kat.nama,
    warna: kat.warna,
    jumlah: Number(distribusi?.[kat.key] ?? 0),
  }));

  const total = data.reduce((sum, d) => sum + d.jumlah, 0);

  return (
    <section className="chart-card">
      <div className="chart-card-header">
        <div>
          <h3 className="chart-title">Distribusi Tingkat Risiko</h3>
          <p className="chart-subtitle">
            Sebaran hasil penilaian risiko berbasis aturan (Rule-Based)
          </p>
        </div>
      </div>

      {total === 0 ? (
        <div className="empty-state">Belum ada data distribusi risiko.</div>
      ) : (
        <div className="donut-layout">
          <div className="donut-chart-box">
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={data}
                  dataKey="jumlah"
                  nameKey="nama"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={94}
                  paddingAngle={2}
                >
                  {data.map((entry) => (
                    <Cell key={entry.nama} fill={entry.warna} />
                  ))}
                </Pie>
                <Tooltip content={<TooltipKustom />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="donut-center">
              <span className="donut-center-value">{formatAngka(total)}</span>
              <span className="donut-center-label">Total</span>
            </div>
          </div>

          <ul className="chart-legend-list">
            {data.map((item) => {
              const persen = total > 0 ? ((item.jumlah / total) * 100).toFixed(1) : '0.0';
              return (
                <li key={item.nama} className="chart-legend-item">
                  <div className="chart-legend-label">
                    <span
                      className="chart-legend-dot"
                      style={{ backgroundColor: item.warna }}
                    />
                    <span>{item.nama}</span>
                  </div>
                  <div className="chart-legend-values">
                    <strong>{formatAngka(item.jumlah)}</strong>
                    <span>{persen}%</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
