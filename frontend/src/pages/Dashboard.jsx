import { LayoutDashboard } from 'lucide-react';

export default function Dashboard() {
  return (
    <section className="placeholder-page">
      <div className="placeholder-card">
        <div className="placeholder-icon" aria-hidden="true">
          <LayoutDashboard size={24} />
        </div>
        <div className="placeholder-body">
          <span className="placeholder-badge">Tahap 2 — Kerangka Halaman</span>
          <h2 className="placeholder-title">Dashboard</h2>
          <p className="placeholder-desc">
            Ringkasan kondisi risiko pelanggan, grafik distribusi tingkat risiko dan prioritas pemeriksaan, serta daftar prioritas tertinggi akan diintegrasikan dengan backend pada Tahap 3.
          </p>
        </div>
      </div>
    </section>
  );
}
