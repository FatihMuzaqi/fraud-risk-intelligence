export function formatAngka(nilai) {
  if (nilai === null || nilai === undefined || Number.isNaN(Number(nilai))) {
    return '—';
  }
  return new Intl.NumberFormat('id-ID').format(Number(nilai));
}

export function formatDesimal(nilai, digit = 2) {
  if (nilai === null || nilai === undefined || Number.isNaN(Number(nilai))) {
    return '—';
  }
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: digit,
    maximumFractionDigits: digit,
  }).format(Number(nilai));
}

export function formatRupiah(nilai) {
  if (nilai === null || nilai === undefined || Number.isNaN(Number(nilai))) {
    return '—';
  }
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(nilai));
}

export function formatTanggal(nilai) {
  if (!nilai) return 'Belum tersedia';
  const tanggal = new Date(nilai);
  if (Number.isNaN(tanggal.getTime())) return String(nilai);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(tanggal);
}

export function formatTanggalWaktu(nilai) {
  if (!nilai) return 'Belum tersedia';
  const tanggal = new Date(nilai);
  if (Number.isNaN(tanggal.getTime())) return String(nilai);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(tanggal);
}

export function parseKodeAlasan(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.map((x) => String(x).trim()).filter((x) => x && x !== '-' && x !== 'TIDAK_ADA');
  }

  const text = String(raw).trim();
  if (!text || text === '-' || text.toUpperCase() === 'TIDAK_ADA' || text.toUpperCase() === 'NONE') {
    return [];
  }

  if (text.startsWith('[') && text.endsWith(']')) {
    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) {
        return parsed.map((x) => String(x).trim()).filter(Boolean);
      }
    } catch {
      // lanjut ke pemisahan delimiter biasa
    }
  }

  return text
    .split(/[;,|]+/)
    .map((item) => item.trim())
    .filter((item) => item && item !== '-' && item.toUpperCase() !== 'TIDAK_ADA');
}
