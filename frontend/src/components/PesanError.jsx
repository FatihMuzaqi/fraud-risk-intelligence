import { AlertCircle, RefreshCw } from 'lucide-react';

export default function PesanError({
  judul = 'Gagal Memuat Data',
  pesan = 'Terjadi kesalahan saat menghubungi server API.',
  onRetry,
}) {
  return (
    <div className="error-card" role="alert">
      <div className="error-icon" aria-hidden="true">
        <AlertCircle size={24} />
      </div>
      <div className="error-body">
        <h3 className="error-title">{judul}</h3>
        <p className="error-desc">{pesan}</p>
        {onRetry && (
          <button type="button" className="btn-retry" onClick={onRetry}>
            <RefreshCw size={15} />
            <span>Coba Lagi</span>
          </button>
        )}
      </div>
    </div>
  );
}
