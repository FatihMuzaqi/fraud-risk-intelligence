import { History } from 'lucide-react';

export default function RiwayatPenilaian() {
  return (
    <section className="placeholder-page">
      <div className="placeholder-card">
        <div className="placeholder-icon" aria-hidden="true">
          <History size={24} />
        </div>
        <div className="placeholder-body">
          <span className="placeholder-badge">Tahap 2 — Kerangka Halaman</span>
          <h2 className="placeholder-title">Riwayat Penilaian</h2>
          <p className="placeholder-desc">
            Arsip riwayat penilaian risiko pelanggan beserta skor, status anomali, waktu acuan, waktu penilaian, dan versi metode akan diimplementasikan pada Tahap 4.
          </p>
        </div>
      </div>
    </section>
  );
}
