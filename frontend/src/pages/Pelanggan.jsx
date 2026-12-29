import { Users } from 'lucide-react';

export default function Pelanggan() {
  return (
    <section className="placeholder-page">
      <div className="placeholder-card">
        <div className="placeholder-icon" aria-hidden="true">
          <Users size={24} />
        </div>
        <div className="placeholder-body">
          <span className="placeholder-badge">Tahap 2 — Kerangka Halaman</span>
          <h2 className="placeholder-title">Data Pelanggan</h2>
          <p className="placeholder-desc">
            Daftar seluruh pelanggan beserta pencarian, filter tingkat risiko, skor risiko, status anomali, prioritas pemeriksaan, dan navigasi ke detail pelanggan akan diimplementasikan pada Tahap 4.
          </p>
        </div>
      </div>
    </section>
  );
}
