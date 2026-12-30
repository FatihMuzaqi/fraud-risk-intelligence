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

const KATEGORI_PRIORITAS = [
  { key: 'kritis', nama: 'Kritis', warna: '#991b1b' },
  { key: 'tinggi', nama: 'Tinggi', warna: '#ef4444' },
  { key: 'sedang', nama: 'Sedang', warna: '#f59e0b' },
  { key: 'rendah', nama: 'Rendah', warna: '#10b981' },
];

function TooltipKustom({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-title">Prioritas {item.nama}</div>
      <div className="chart-tooltip-value">
        {formatAngka(item.jumlah)} pelanggan
      </div>
    </div>
  );
}

export default function GrafikPrioritas({ prioritas }) {
  const data = KATEGORI_PRIORITAS.map((kat) => ({
    nama: kat.nama,
    warna: kat.warna,
    jumlah: Number(prioritas?.[kat.key] ?? 0),
  }));

  const total = data.reduce((sum, d) => sum + d.jumlah, 0);

  return (
    <section className="chart-card">
      <div className="chart-card-header">
        <div>
          <h3 className="chart-title">Distribusi Prioritas Pemeriksaan</h3>
          <p className="chart-subtitle">
            Jumlah pelanggan berdasarkan kategori urgensi tinjauan petugas
          </p>
        </div>
      </div>

      {total === 0 ? (
        <div className="empty-state">Belum ada data prioritas pemeriksaan.</div>
      ) : (
        <div className="chart-box">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis
                dataKey="nama"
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
              <Bar dataKey="jumlah" radius={[6, 6, 0, 0]} maxBarSize={56}>
                {data.map((entry) => (
                  <Cell key={entry.nama} fill={entry.warna} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
