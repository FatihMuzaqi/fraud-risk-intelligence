
from pathlib import Path

import pandas as pd
from sqlalchemy import text

from app.database.koneksi import mesin_database


# ==========================================
# KONFIGURASI FILE
# ==========================================

FOLDER_PROYEK = Path(__file__).resolve().parents[3]

FILE_HASIL = (
    FOLDER_PROYEK
    / "data"
    / "olahan"
    / "hasil_perbandingan.csv"
)

VERSI_RULE = "RULE-V1.0"

VERSI_ISOLATION_FOREST = "ISOLATION-FOREST-V1.0"


# ==========================================
# MEMBACA HASIL PERBANDINGAN
# ==========================================

def baca_hasil_perbandingan():

    if not FILE_HASIL.exists():
        raise FileNotFoundError(
            f"File tidak ditemukan: {FILE_HASIL}"
        )

    data = pd.read_csv(FILE_HASIL)

    kolom_wajib = [
        "id_pelanggan",
        "skor_risiko",
        "tingkat_risiko",
        "kode_alasan",
        "status_anomali",
        "skor_anomali",
        "kesesuaian_metode",
        "prioritas_pemeriksaan",
        "waktu_acuan_risiko",
        "waktu_acuan_anomali",
        "versi_metode_risiko",
        "versi_metode_anomali"
    ]

    kolom_hilang = [
        kolom
        for kolom in kolom_wajib
        if kolom not in data.columns
    ]

    if kolom_hilang:
        raise ValueError(
            f"Kolom hasil perbandingan tidak lengkap: {kolom_hilang}"
        )

    if data["id_pelanggan"].isna().any():
        raise ValueError("Terdapat ID pelanggan kosong.")

    if data["id_pelanggan"].duplicated().any():
        raise ValueError("Terdapat ID pelanggan duplikat.")

    # Pastikan kedua metode menggunakan waktu acuan yang sama.

    waktu_risiko = pd.to_datetime(
        data["waktu_acuan_risiko"],
        errors="raise"
    )

    waktu_anomali = pd.to_datetime(
        data["waktu_acuan_anomali"],
        errors="raise"
    )

    if not waktu_risiko.equals(waktu_anomali):
        raise ValueError(
            "Waktu acuan kedua metode tidak sama."
        )

    if set(data["versi_metode_risiko"].dropna()) != {VERSI_RULE}:
        raise ValueError("Versi Rule-Based tidak sesuai.")

    if set(data["versi_metode_anomali"].dropna()) != {
        VERSI_ISOLATION_FOREST
    }:
        raise ValueError("Versi Isolation Forest tidak sesuai.")

    data["waktu_acuan"] = waktu_risiko

    return data


# ==========================================
# MENYIMPAN PENILAIAN KE MYSQL
# ==========================================

def simpan_ke_database(data):

    query = text("""
        INSERT IGNORE INTO risk_assessments (
            id_pelanggan,
            skor_risiko,
            tingkat_risiko,
            kode_alasan,
            status_anomali,
            skor_anomali,
            kesesuaian_metode,
            prioritas_pemeriksaan,
            waktu_acuan,
            versi_rule,
            versi_isolation_forest
        )
        VALUES (
            :id_pelanggan,
            :skor_risiko,
            :tingkat_risiko,
            :kode_alasan,
            :status_anomali,
            :skor_anomali,
            :kesesuaian_metode,
            :prioritas_pemeriksaan,
            :waktu_acuan,
            :versi_rule,
            :versi_isolation_forest
        )
    """)

    jumlah_berhasil = 0
    jumlah_dilewati = 0

    with mesin_database.begin() as koneksi:

        for _, baris in data.iterrows():

            parameter = {
                "id_pelanggan": str(baris["id_pelanggan"]),
                "skor_risiko": int(baris["skor_risiko"]),
                "tingkat_risiko": str(baris["tingkat_risiko"]),
                "kode_alasan": str(baris["kode_alasan"]),
                "status_anomali": str(baris["status_anomali"]),
                "skor_anomali": float(baris["skor_anomali"]),
                "kesesuaian_metode": str(baris["kesesuaian_metode"]),
                "prioritas_pemeriksaan": str(
                    baris["prioritas_pemeriksaan"]
                ),
                "waktu_acuan": baris["waktu_acuan"].to_pydatetime(),
                "versi_rule": VERSI_RULE,
                "versi_isolation_forest": VERSI_ISOLATION_FOREST
            }

            hasil = koneksi.execute(query, parameter)

            if hasil.rowcount == 1:
                jumlah_berhasil += 1
            else:
                jumlah_dilewati += 1

    return jumlah_berhasil, jumlah_dilewati


# ==========================================
# PROGRAM UTAMA
# ==========================================

def main():

    print("=" * 50)
    print(" PENYIMPANAN HASIL PENILAIAN RISIKO")
    print("=" * 50)

    print("\n[1] Membaca hasil perbandingan...")

    data = baca_hasil_perbandingan()

    print(
        f"[BERHASIL] {len(data)} hasil penilaian berhasil dibaca."
    )

    print("\n[2] Menyimpan hasil ke MySQL...")

    berhasil, dilewati = simpan_ke_database(data)

    print("\n========================================")
    print(" RINGKASAN PENYIMPANAN")
    print("========================================")

    print(f"Total data       : {len(data)}")
    print(f"Berhasil disimpan: {berhasil}")
    print(f"Dilewati         : {dilewati}")

    print("\n[SELESAI] Penyimpanan hasil penilaian selesai.")


if __name__ == "__main__":
    main()
