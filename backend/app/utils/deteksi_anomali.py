
from pathlib import Path

import pandas as pd
from sklearn.ensemble import IsolationForest


# ==========================================
# KONFIGURASI
# ==========================================

BENIH_ACAK = 42

JUMLAH_PEMBELAJAR = 200

PROPORSI_ANOMALI = 0.15

VERSI_METODE = "ISOLATION-FOREST-V1.0"


# ==========================================
# LOKASI FILE
# ==========================================

FOLDER_PROYEK = Path(__file__).resolve().parents[3]

FILE_FITUR = (
    FOLDER_PROYEK
    / "data"
    / "olahan"
    / "fitur_pelanggan.csv"
)

FILE_HASIL = (
    FOLDER_PROYEK
    / "data"
    / "olahan"
    / "hasil_anomali.csv"
)


# ==========================================
# FITUR YANG DIGUNAKAN
# ==========================================

KOLOM_FITUR = [
    "jumlah_login_gagal_24_jam",
    "jumlah_perangkat_unik_24_jam",
    "jumlah_akun_perangkat_terbanyak",
    "jumlah_transaksi_gagal_24_jam",
    "total_nominal_transaksi_berhasil_24_jam",
    "nominal_transaksi_terbesar_berhasil_24_jam",
    "jumlah_top_up_1_jam",
    "jumlah_transaksi_5_menit",
    "usia_akun_hari",
]


# ==========================================
# MEMBACA DAN MEMVALIDASI DATA
# ==========================================

def baca_data_fitur():

    if not FILE_FITUR.exists():
        raise FileNotFoundError(
            f"File fitur tidak ditemukan: {FILE_FITUR}"
        )

    data = pd.read_csv(FILE_FITUR)

    kolom_wajib = ["id_pelanggan"] + KOLOM_FITUR

    kolom_hilang = [
        kolom
        for kolom in kolom_wajib
        if kolom not in data.columns
    ]

    if kolom_hilang:
        raise ValueError(
            f"Kolom berikut tidak ditemukan: {kolom_hilang}"
        )

    if data["id_pelanggan"].isna().any():
        raise ValueError("ID pelanggan tidak boleh kosong.")

    if data["id_pelanggan"].duplicated().any():
        raise ValueError("Ditemukan ID pelanggan duplikat.")

    fitur = data[KOLOM_FITUR].copy()

    for kolom in KOLOM_FITUR:

        fitur[kolom] = pd.to_numeric(
            fitur[kolom],
            errors="raise"
        )

    if fitur.isna().any().any():
        raise ValueError("Ditemukan nilai kosong pada fitur.")

    if fitur.isin([float("inf"), float("-inf")]).any().any():
        raise ValueError("Ditemukan nilai tak hingga pada fitur.")

    if (fitur < 0).any().any():
        raise ValueError("Ditemukan nilai negatif pada fitur.")

    return data, fitur


# ==========================================
# MELATIH MODEL ISOLATION FOREST
# ==========================================

def latih_model_isolation_forest(fitur):

    model = IsolationForest(
        n_estimators=JUMLAH_PEMBELAJAR,
        contamination=PROPORSI_ANOMALI,
        random_state=BENIH_ACAK,
        n_jobs=-1
    )

    model.fit(fitur)

    return model


# ==========================================
# DETEKSI ANOMALI
# ==========================================

def deteksi_anomali(model, data, fitur):

    hasil = data[["id_pelanggan"]].copy()

    # Prediksi:
    # -1 = Anomali
    #  1 = Normal

    prediksi = model.predict(fitur)

    # Semakin besar nilainya,
    # semakin tidak biasa pola pelanggan.

    skor_anomali = -model.score_samples(fitur)

    hasil["status_anomali"] = [
        "ANOMALI" if nilai == -1 else "NORMAL"
        for nilai in prediksi
    ]

    hasil["skor_anomali"] = skor_anomali

    hasil["waktu_acuan"] = data["waktu_acuan"]

    hasil["versi_metode"] = VERSI_METODE

    # Peringkat berdasarkan skor anomali.
    hasil = hasil.sort_values(
        by="skor_anomali",
        ascending=False
    ).reset_index(drop=True)

    hasil.insert(
        0,
        "peringkat_anomali",
        range(1, len(hasil) + 1)
    )

    return hasil


# ==========================================
# MENYIMPAN HASIL
# ==========================================

def simpan_hasil(hasil):

    FILE_HASIL.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    hasil.to_csv(
        FILE_HASIL,
        index=False
    )

    print(
        f"\n[BERHASIL] Hasil disimpan: {FILE_HASIL}"
    )


# ==========================================
# PROGRAM UTAMA
# ==========================================

def main():

    print("=" * 45)
    print(" PROSES DETEKSI ANOMALI ISOLATION FOREST")
    print("=" * 45)

    print("\n[1] Membaca data fitur pelanggan...")

    data, fitur = baca_data_fitur()

    print(
        f"[BERHASIL] {len(data)} pelanggan berhasil dibaca."
    )

    print(
        f"[BERHASIL] {len(KOLOM_FITUR)} fitur siap digunakan."
    )

    print("\n[2] Melatih model Isolation Forest...")

    model = latih_model_isolation_forest(fitur)

    print("[BERHASIL] Model selesai dilatih.")

    print("\n[3] Melakukan deteksi anomali...")

    hasil = deteksi_anomali(
        model,
        data,
        fitur
    )

    print("[BERHASIL] Deteksi anomali selesai.")

    print("\n[4] Menyimpan hasil deteksi...")

    simpan_hasil(hasil)

    print("\n" + "=" * 45)
    print(" RINGKASAN HASIL DETEKSI")
    print("=" * 45)

    print(
        hasil["status_anomali"]
        .value_counts()
        .to_string()
    )

    print("\n10 PELANGGAN DENGAN SKOR ANOMALI TERTINGGI:")

    print(
        hasil.head(10).to_string(index=False)
    )

    print("\n[SELESAI] Isolation Forest berhasil dijalankan.")


if __name__ == "__main__":
    main()
