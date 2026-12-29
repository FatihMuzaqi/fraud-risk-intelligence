import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import DashboardLayout from './layouts/DashboardLayout';
import Dashboard from './pages/Dashboard';
import Pelanggan from './pages/Pelanggan';
import PrioritasPemeriksaan from './pages/PrioritasPemeriksaan';
import Analitik from './pages/Analitik';
import RiwayatPenilaian from './pages/RiwayatPenilaian';
import Pemeriksaan from './pages/Pemeriksaan';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/pelanggan" element={<Pelanggan />} />
          <Route path="/prioritas" element={<PrioritasPemeriksaan />} />
          <Route path="/analitik" element={<Analitik />} />
          <Route path="/riwayat" element={<RiwayatPenilaian />} />
          <Route path="/pemeriksaan" element={<Pemeriksaan />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
