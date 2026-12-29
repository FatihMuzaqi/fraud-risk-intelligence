
from pathlib import Path
import pandas as pd


# ==========================================
# KONFIGURASI LOKASI FILE
# ==========================================

FOLDER_PROYEK = Path(__file__).resolve().parents[3]

FILE_RISIKO = (
    FOLDER_PROYEK
    / "data"
    / "olahan"
    / "hasil_risiko.csv"
)

FILE_ANOMALI = (
    FOLDER_PROYEK
    / "data"
    / "olahan"
    / "hasil_anomali.csv"
)

FILE_HASIL = (
    FOLDER_PROYEK
    / "data"
    / "olahan"
    / "hasil_perbandingan.csv"
)


# ==========================================
# MEMBACA HASIL KEDUA METODE
# ==========================================

def baca_hasil_metode():

    if not FILE_RISIKO.exists():
        raise FileNotFoundError("File hasil risiko tidak ditemukan.")

    if not FILE_ANOMALI.exists():
        raise FileNotFoundError("File hasil anomali tidak ditemukan.")

    risiko = pd.read_csv(FILE_RISIKO)

    anomali = pd.read_csv(FILE_ANOMALI)

    if risiko["id_pelanggan"].duplicated().any():
        raise ValueError("ID pelanggan duplikat pada hasil risiko.")

    if anomali["id_pelanggan"].duplicated().any():
        raise ValueError("ID pelanggan duplikat pada hasil anomali.")

    if set(risiko["id_pelanggan"]) != set(anomali["id_pelanggan"]):
        raise ValueError("Daftar pelanggan kedua metode tidak sama.")

    return risiko, anomali


# ==========================================
# MENGGABUNGKAN HASIL KEDUA METODE
# ==========================================

def gabungkan_hasil(risiko, anomali):

    data = risiko.merge(
        anomali,
        on="id_pelanggan",
        how="inner",
        suffixes=("_risiko", "_anomali"),
        validate="one_to_one"
    )

    # Membandingkan hasil kedua metode.

    kondisi = [
        (
            (data["tingkat_risiko"] == "TINGGI")
            & (data["status_anomali"] == "ANOMALI")
        ),
        (
            (data["tingkat_risiko"] == "RENDAH")
            & (data["status_anomali"] == "NORMAL")
        ),
    ]

    pilihan = [
        "KEDUANYA_MENDETEKSI",
        "KEDUANYA_NORMAL"
    ]

    data["kesesuaian_metode"] = pd.Series(
        "HASIL_BERBEDA",
        index=data.index
    )

    data.loc[kondisi[0], "kesesuaian_metode"] = pilihan[0]

    data.loc[kondisi[1], "kesesuaian_metode"] = pilihan[1]

    # Menentukan prioritas pemeriksaan.
    # Ini adalah prioritas operasional, bukan label fraud.

    data["prioritas_pemeriksaan"] = "RENDAH"

    data.loc[
        data["status_anomali"] == "ANOMALI",
        "prioritas_pemeriksaan"
    ] = "SEDANG"

    data.loc[
        data["tingkat_risiko"] == "TINGGI",
        "prioritas_pemeriksaan"
    ] = "TINGGI"

    # Pelanggan dengan kedua sinyal mendapat prioritas tertinggi.

    data.loc[
        (data["tingkat_risiko"] == "TINGGI")
        & (data["status_anomali"] == "ANOMALI"),
        "prioritas_pemeriksaan"
    ] = "KRITIS"

    # Urutkan berdasarkan prioritas pemeriksaan.

    urutan = {
        "KRITIS": 1,
        "TINGGI": 2,
        "SEDANG": 3,
        "RENDAH": 4
    }

    data["_urutan"] = data["prioritas_pemeriksaan"].map(urutan)

    data = data.sort_values(
        by=["_urutan", "skor_risiko", "skor_anomali"],
        ascending=[True, False, False]
    )

    data = data.drop(columns=["_urutan"])

    return data


# ==========================================
# MENYIMPAN HASIL PERBANDINGAN
# ==========================================

def simpan_hasil(data):

    FILE_HASIL.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    data.to_csv(FILE_HASIL, index=False)

    print(f"\n[BERHASIL] Hasil disimpan: {FILE_HASIL}")


# ==========================================
# PROGRAM UTAMA
# ==========================================

def main():

    print("=" * 50)
    print(" PERBANDINGAN RULE-BASED DAN ISOLATION FOREST")
    print("=" * 50)

    print("\n[1] Membaca hasil kedua metode...")

    risiko, anomali = baca_hasil_metode()

    print(f"[BERHASIL] Hasil Rule-Based: {len(risiko)} pelanggan")
    print(f"[BERHASIL] Hasil Isolation Forest: {len(anomali)} pelanggan")

    print("\n[2] Menggabungkan hasil kedua metode...")

    hasil = gabungkan_hasil(risiko, anomali)

    print(f"[BERHASIL] {len(hasil)} pelanggan berhasil dibandingkan.")

    print("\n[3] Menyimpan hasil perbandingan...")

    simpan_hasil(hasil)

    print("\n" + "=" * 50)
    print(" RINGKASAN KESESUAIAN METODE")
    print("=" * 50)

    print(
        hasil["kesesuaian_metode"]
        .value_counts()
        .to_string()
    )

    print("\nPRIORITAS PEMERIKSAAN")

    print(
        hasil["prioritas_pemeriksaan"]
        .value_counts()
        .to_string()
    )

    print("\n10 PELANGGAN PRIORITAS TERTINGGI")

    kolom_tampil = [
        "id_pelanggan",
        "skor_risiko",
        "tingkat_risiko",
        "status_anomali",
        "skor_anomali",
        "kesesuaian_metode",
        "prioritas_pemeriksaan"
    ]

    print(
        hasil[kolom_tampil]
        .head(10)
        .to_string(index=False)
    )

    print("\n[SELESAI] Perbandingan kedua metode berhasil.")


if __name__ == "__main__":
    main()
