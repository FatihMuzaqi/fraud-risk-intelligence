import { BarChart3 } from 'lucide-react';

export default function Analitik() {
  return (
    <section className="placeholder-page">
      <div className="placeholder-card">
        <div className="placeholder-icon" aria-hidden="true">
          <BarChart3 size={24} />
        </div>
        <div className="placeholder-body">
          <span className="placeholder-badge">Tahap 2 — Kerangka Halaman</span>
          <h2 className="placeholder-title">Analitik &amp; Perbandingan</h2>
          <p className="placeholder-desc">
            Visualisasi distribusi skor risiko, tingkat risiko, serta perbandingan hasil Rule-Based Risk Scoring dan Isolation Forest akan diimplementasikan pada Tahap 5.
          </p>
        </div>
      </div>
    </section>
  );
}
