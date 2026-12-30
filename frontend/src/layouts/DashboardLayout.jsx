import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { MENU_NAVIGASI } from '../components/menuNavigasi';
import Header from '../components/Header';

function cariJudulHalaman(pathname) {
  if (pathname.startsWith('/pelanggan/')) return 'Detail Pelanggan';

  const exact = MENU_NAVIGASI.find((item) => item.path === pathname);
  if (exact) return exact.label;

  const prefix = MENU_NAVIGASI.find(
    (item) => item.path !== '/' && pathname.startsWith(item.path)
  );
  return prefix ? prefix.label : 'Dashboard';
}

export default function DashboardLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const judulHalaman = cariJudulHalaman(location.pathname);

  return (
    <div className={`app-shell ${sidebarCollapsed ? 'is-collapsed' : ''}`}>
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="app-main">
        <Header
          judulHalaman={judulHalaman}
          onOpenMobile={() => setMobileMenuOpen(true)}
        />

        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
