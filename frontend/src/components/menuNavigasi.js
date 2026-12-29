import {
  LayoutDashboard,
  Users,
  ShieldAlert,
  BarChart3,
  History,
  ClipboardCheck,
} from 'lucide-react';

export const MENU_NAVIGASI = [
  {
    path: '/',
    label: 'Dashboard',
    icon: LayoutDashboard,
    end: true,
  },
  {
    path: '/pelanggan',
    label: 'Data Pelanggan',
    icon: Users,
  },
  {
    path: '/prioritas',
    label: 'Prioritas Pemeriksaan',
    icon: ShieldAlert,
  },
  {
    path: '/analitik',
    label: 'Analitik & Perbandingan',
    icon: BarChart3,
  },
  {
    path: '/riwayat',
    label: 'Riwayat Penilaian',
    icon: History,
  },
  {
    path: '/pemeriksaan',
    label: 'Pemeriksaan Petugas',
    icon: ClipboardCheck,
  },
];
