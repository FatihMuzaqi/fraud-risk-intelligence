import { NavLink } from 'react-router-dom';
import {
  ShieldCheck,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { MENU_NAVIGASI } from './menuNavigasi';

export default function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  return (
    <>
      <div
        className={`sidebar-overlay ${mobileOpen ? 'is-visible' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />

      <aside
        className={`sidebar ${collapsed ? 'is-collapsed' : ''} ${
          mobileOpen ? 'is-mobile-open' : ''
        }`}
        aria-label="Navigasi utama"
      >
        {/* Logo & Nama Aplikasi */}
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <div className="sidebar-logo" aria-hidden="true">
              <ShieldCheck size={20} strokeWidth={2.2} />
            </div>
            {(!collapsed || mobileOpen) && (
              <div className="sidebar-brand-text">
                <span className="sidebar-brand-title">Fraud &amp; Risk</span>
                <span className="sidebar-brand-subtitle">Intelligence System</span>
              </div>
            )}
          </div>

          <button
            type="button"
            className="sidebar-mobile-close"
            onClick={onCloseMobile}
            aria-label="Tutup menu navigasi"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tombol Collapse / Expand (Desktop) */}
        <div className="sidebar-collapse-row">
          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={onToggleCollapse}
            title={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
            aria-label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
          >
            {collapsed ? (
              <PanelLeftOpen size={16} />
            ) : (
              <>
                <PanelLeftClose size={16} />
                <span>Ciutkan</span>
              </>
            )}
          </button>
        </div>

        {/* Menu Navigasi */}
        <nav className="sidebar-nav">
          <span className="sidebar-section-label">Menu Utama</span>

          {MENU_NAVIGASI.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onClick={onCloseMobile}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? 'active' : ''}`
                }
              >
                <span className="sidebar-link-icon">
                  <Icon size={19} strokeWidth={1.9} />
                </span>
                <span className="sidebar-link-label">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Profil Pengguna */}
        <div className="sidebar-footer">
          <div className="sidebar-user" title={collapsed ? 'Administrator' : undefined}>
            <div className="sidebar-user-avatar" aria-hidden="true">
              AD
            </div>
            {(!collapsed || mobileOpen) && (
              <div className="sidebar-user-info">
                <span className="sidebar-user-name">Administrator</span>
                <span className="sidebar-user-role">Risk Operations</span>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
