import { Bell, Calendar, ChevronRight, Menu } from 'lucide-react';

function formatTanggalHariIni() {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());
}

export default function Header({ judulHalaman, onOpenMobile }) {
  const tanggalHariIni = formatTanggalHariIni();

  return (
    <header className="top-header">
      <div className="header-left">
        <button
          type="button"
          className="header-menu-btn"
          onClick={onOpenMobile}
          aria-label="Buka menu navigasi"
        >
          <Menu size={20} />
        </button>

        <div className="header-heading">
          <nav className="header-breadcrumb" aria-label="Breadcrumb">
            <span>Beranda</span>
            <ChevronRight size={13} aria-hidden="true" />
            <span className="header-breadcrumb-current">{judulHalaman}</span>
          </nav>
          <h1 className="header-title">{judulHalaman}</h1>
        </div>
      </div>

      <div className="header-right">
        <div className="header-date" aria-label="Tanggal hari ini">
          <Calendar size={15} aria-hidden="true" />
          <span>{tanggalHariIni}</span>
        </div>

        <button
          type="button"
          className="header-icon-btn"
          disabled
          title="Notifikasi belum tersedia"
          aria-label="Notifikasi (belum tersedia)"
        >
          <Bell size={18} />
        </button>

        <div className="header-profile">
          <div className="header-avatar" aria-hidden="true">
            AD
          </div>
          <div className="header-profile-meta">
            <span className="header-profile-name">Administrator</span>
            <span className="header-profile-role">Petugas Risiko</span>
          </div>
        </div>
      </div>
    </header>
  );
}
