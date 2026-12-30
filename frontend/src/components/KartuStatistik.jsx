import { formatAngka } from '../utils/format';

export default function KartuStatistik({
  judul,
  nilai,
  deskripsi,
  icon: Icon,
  warna = 'blue',
}) {
  return (
    <article className={`stat-card stat-${warna}`}>
      <div className="stat-card-top">
        <span className="stat-label">{judul}</span>
        {Icon && (
          <div className="stat-icon" aria-hidden="true">
            <Icon size={19} strokeWidth={2} />
          </div>
        )}
      </div>

      <div className="stat-value">
        {nilai !== null && nilai !== undefined ? formatAngka(nilai) : '—'}
      </div>

      <p className="stat-desc">{deskripsi}</p>
    </article>
  );
}
