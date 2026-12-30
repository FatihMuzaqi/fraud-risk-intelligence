export default function Loading({ pesan = 'Memuat data dari server...' }) {
  return (
    <div className="loading-wrapper" role="status" aria-live="polite">
      <div className="skeleton-grid">
        {[1, 2, 3, 4, 5].map((item) => (
          <div key={item} className="skeleton-card">
            <div className="skeleton-line short" />
            <div className="skeleton-line big" />
            <div className="skeleton-line medium" />
          </div>
        ))}
      </div>

      <div className="skeleton-charts">
        <div className="skeleton-chart-card" />
        <div className="skeleton-chart-card" />
      </div>

      <div className="skeleton-table-card">
        <div className="skeleton-line short" />
        {[1, 2, 3, 4, 5].map((row) => (
          <div key={row} className="skeleton-line full" />
        ))}
      </div>

      <p className="loading-caption">{pesan}</p>
    </div>
  );
}
