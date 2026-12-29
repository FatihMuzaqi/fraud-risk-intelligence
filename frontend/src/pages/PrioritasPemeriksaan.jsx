import { ShieldAlert } from 'lucide-react';

export default function PrioritasPemeriksaan() {
  return (
    <section className="placeholder-page">
      <div className="placeholder-card">
        <div className="placeholder-icon" aria-hidden="true">
          <ShieldAlert size={24} />
        </div>
        <div className="placeholder-body">
          <span className="placeholder-badge">Tahap 2 — Kerangka Halaman</span>
          <h2 className="placeholder-title">Prioritas Pemeriksaan</h2>
          <p className="placeholder-desc">
            Antrean pelanggan yang perlu diperiksa berdasarkan urutan prioritas (Kritis, Tinggi, Sedang, Rendah) akan diimplementasikan pada Tahap 4.
          </p>
        </div>
      </div>
    </section>
  );
}
