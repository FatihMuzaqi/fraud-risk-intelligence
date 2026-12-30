const KONFIG_HASIL = {
  TERINDIKASI: {
    label: 'Terindikasi',
    kelas: 'badge-danger',
  },
  TIDAK_TERINDIKASI: {
    label: 'Tidak Terindikasi',
    kelas: 'badge-success',
  },
  PERLU_PEMERIKSAAN_LANJUT: {
    label: 'Perlu Pemeriksaan Lanjut',
    kelas: 'badge-warning',
  },
};

export default function BadgeHasilPemeriksaan({ nilai }) {
  if (!nilai) return <span className="badge badge-neutral">Belum Diperiksa</span>;
  const key = String(nilai).toUpperCase();
  const config = KONFIG_HASIL[key];
  if (!config) {
    return <span className="badge badge-neutral">{key}</span>;
  }
  return <span className={`badge ${config.kelas}`}>{config.label}</span>;
}
