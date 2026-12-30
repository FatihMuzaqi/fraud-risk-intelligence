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

const WARNA_RENTANG = {
  '0-19': '#10b981',
  '20-39': '#34d399',
  '40-59': '#f59e0b',
  '60-79': '#f97316',
  '80-100': '#dc2626',
};

function TooltipKustom({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-title">Rentang Skor {item.rentang_skor}</div>
      <div className="chart-tooltip-value">
        {formatAngka(item.jumlah_pelanggan)} pelanggan
      </div>
    </div>
  );
}

export default function GrafikSebaranSkor({ sebaran = [] }) {
  const data = Array.isArray(sebaran)
    ? sebaran.map((item) => ({
        rentang_skor: item.rentang_skor,
        jumlah_pelanggan: Number(item.jumlah_pelanggan ?? 0),
        warna: WARNA_RENTANG[item.rentang_skor] || '#10b981',
      }))
    : [];

  const total = data.reduce((sum, item) => sum + item.jumlah_pelanggan, 0);

  return (
    <section className="chart-card">
      <div className="chart-card-header">
        <div>
          <h3 className="chart-title">Sebaran Skor Risiko (0–100)</h3>
          <p className="chart-subtitle">
            Distribusi jumlah pelanggan pada setiap rentang skor Rule-Based
          </p>
        </div>
        {total > 0 && (
          <span className="chart-meta-pill">
            Total: {formatAngka(total)}
          </span>
        )}
      </div>

      {total === 0 ? (
        <div className="empty-state">Belum ada data sebaran skor risiko.</div>
      ) : (
        <div className="chart-box">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis
                dataKey="rentang_skor"
                tick={{ fill: '#475569', fontSize: 12.5 }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#64748b', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
                tickFormatter={(val) => formatAngka(val)}
              />
              <Tooltip content={<TooltipKustom />} cursor={{ fill: '#f8fafc' }} />
              <Bar dataKey="jumlah_pelanggan" radius={[6, 6, 0, 0]} maxBarSize={56}>
                {data.map((entry) => (
                  <Cell key={entry.rentang_skor} fill={entry.warna} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
