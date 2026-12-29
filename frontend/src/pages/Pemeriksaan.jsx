import { ClipboardCheck } from 'lucide-react';

export default function Pemeriksaan() {
  return (
    <section className="placeholder-page">
      <div className="placeholder-card">
        <div className="placeholder-icon" aria-hidden="true">
          <ClipboardCheck size={24} />
        </div>
        <div className="placeholder-body">
          <span className="placeholder-badge">Tahap 2 — Kerangka Halaman</span>
          <h2 className="placeholder-title">Pemeriksaan Petugas</h2>
          <p className="placeholder-desc">
            Halaman peninjauan manual dan pencatatan hasil pemeriksaan petugas terhadap hasil deteksi sistem akan diimplementasikan pada Tahap 4.
          </p>
        </div>
      </div>
    </section>
  );
}
