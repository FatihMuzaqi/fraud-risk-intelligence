const LABEL_KESESUAIAN = {
  KEDUANYA_MENDETEKSI: 'Keduanya Mendeteksi',
  HASIL_BERBEDA: 'Hasil Berbeda',
  KEDUANYA_NORMAL: 'Keduanya Normal',
};

export function BadgeRisiko({ nilai }) {
  if (!nilai) return <span className="badge badge-neutral">—</span>;
  const key = String(nilai).toUpperCase();
  const kelasMap = {
    TINGGI: 'badge-danger',
    SEDANG: 'badge-warning',
    RENDAH: 'badge-success',
  };
  return (
    <span className={`badge ${kelasMap[key] || 'badge-neutral'}`}>
      {key}
    </span>
  );
}

export function BadgeAnomali({ nilai }) {
  if (!nilai) return <span className="badge badge-neutral">—</span>;
  const key = String(nilai).toUpperCase();
  const kelas = key === 'ANOMALI' ? 'badge-purple' : 'badge-neutral';
  return <span className={`badge ${kelas}`}>{key}</span>;
}

export function BadgePrioritas({ nilai }) {
  if (!nilai) return <span className="badge badge-neutral">—</span>;
  const key = String(nilai).toUpperCase();
  const kelasMap = {
    KRITIS: 'badge-critical',
    TINGGI: 'badge-danger',
    SEDANG: 'badge-warning',
    RENDAH: 'badge-success',
  };
  return (
    <span className={`badge ${kelasMap[key] || 'badge-neutral'}`}>
      {key}
    </span>
  );
}

export function BadgeKesesuaian({ nilai }) {
  if (!nilai) return <span className="badge badge-neutral">—</span>;
  const key = String(nilai).toUpperCase();
  const kelasMap = {
    KEDUANYA_MENDETEKSI: 'badge-danger-soft',
    HASIL_BERBEDA: 'badge-warning',
    KEDUANYA_NORMAL: 'badge-neutral',
  };
  return (
    <span className={`badge ${kelasMap[key] || 'badge-neutral'}`}>
      {LABEL_KESESUAIAN[key] || key}
    </span>
  );
}
