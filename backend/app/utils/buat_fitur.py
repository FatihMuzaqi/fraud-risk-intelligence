
from pathlib import Path

import pandas as pd
from sqlalchemy import text

from app.database.koneksi import mesin_database


# ==========================================
# KONFIGURASI
# ==========================================

FOLDER_PROYEK = Path(__file__).resolve().parents[3]
FOLDER_OUTPUT = FOLDER_PROYEK / "data" / "olahan"

FOLDER_OUTPUT.mkdir(parents=True, exist_ok=True)

FILE_OUTPUT = FOLDER_OUTPUT / "fitur_pelanggan.csv"


# ==========================================
# 1. MENGAMBIL DATA DARI DATABASE
# ==========================================

def ambil_data_database():

    with mesin_database.connect() as koneksi:

        pelanggan = pd.read_sql(
            text("""
                SELECT
                    id_pelanggan,
                    tanggal_pembuatan_akun
                FROM pelanggan
            """),
            koneksi
        )

        login = pd.read_sql(
            text("""
                SELECT
                    id_login,
                    id_pelanggan,
                    id_perangkat,
                    waktu_login,
                    status_login
                FROM riwayat_login
            """),
            koneksi
        )

        transaksi = pd.read_sql(
            text("""
                SELECT
                    id_transaksi,
                    id_pelanggan,
                    jenis_transaksi,
                    jumlah_transaksi,
                    status_transaksi,
                    waktu_transaksi
                FROM transaksi
            """),
            koneksi
        )

    return pelanggan, login, transaksi


# ==========================================
# 2. MENENTUKAN WAKTU ACUAN
# ==========================================

def tentukan_waktu_acuan(login, transaksi):

    waktu_login_terakhir = pd.to_datetime(
        login["waktu_login"]
    ).max()

    waktu_transaksi_terakhir = pd.to_datetime(
        transaksi["waktu_transaksi"]
    ).max()

    return max(
        waktu_login_terakhir,
        waktu_transaksi_terakhir
    )


# ==========================================
# 3. MEMBUAT FITUR LOGIN
# ==========================================

def buat_fitur_login(login, waktu_acuan):

    login = login.copy()

    login["waktu_login"] = pd.to_datetime(
        login["waktu_login"]
    )

    mulai_24_jam = waktu_acuan - pd.Timedelta(hours=24)

    login_24_jam = login[
        (login["waktu_login"] >= mulai_24_jam)
        & (login["waktu_login"] <= waktu_acuan)
    ].copy()

    # Jumlah login gagal setiap pelanggan
    fitur_gagal = (
        login_24_jam[
            login_24_jam["status_login"] == "GAGAL"
        ]
        .groupby("id_pelanggan")
        .size()
        .rename("jumlah_login_gagal_24_jam")
    )

    # Jumlah perangkat unik setiap pelanggan
    fitur_perangkat = (
        login_24_jam
        .groupby("id_pelanggan")["id_perangkat"]
        .nunique()
        .rename("jumlah_perangkat_unik_24_jam")
    )

    # Menghitung jumlah akun berbeda pada setiap perangkat
    akun_perangkat = (
        login_24_jam
        .groupby("id_perangkat")["id_pelanggan"]
        .nunique()
    )

    login_24_jam["jumlah_akun_perangkat"] = (
        login_24_jam["id_perangkat"]
        .map(akun_perangkat)
    )

    # Jumlah akun terbanyak pada perangkat yang digunakan pelanggan
    fitur_akun_perangkat = (
        login_24_jam
        .groupby("id_pelanggan")["jumlah_akun_perangkat"]
        .max()
        .rename("jumlah_akun_perangkat_terbanyak")
    )

    return pd.concat(
        [
            fitur_gagal,
            fitur_perangkat,
            fitur_akun_perangkat
        ],
        axis=1
    )


# ==========================================
# 4. MEMBUAT FITUR TRANSAKSI
# ==========================================

def buat_fitur_transaksi(transaksi, waktu_acuan):

    transaksi = transaksi.copy()

    transaksi["waktu_transaksi"] = pd.to_datetime(
        transaksi["waktu_transaksi"]
    )

    transaksi["jumlah_transaksi"] = pd.to_numeric(
        transaksi["jumlah_transaksi"]
    )

    mulai_24_jam = waktu_acuan - pd.Timedelta(hours=24)
    mulai_1_jam = waktu_acuan - pd.Timedelta(hours=1)

    transaksi_24_jam = transaksi[
        (transaksi["waktu_transaksi"] >= mulai_24_jam)
        & (transaksi["waktu_transaksi"] <= waktu_acuan)
    ].copy()

    transaksi_1_jam = transaksi[
        (transaksi["waktu_transaksi"] >= mulai_1_jam)
        & (transaksi["waktu_transaksi"] <= waktu_acuan)
    ].copy()

    # Jumlah transaksi gagal selama 24 jam
    fitur_gagal = (
        transaksi_24_jam[
            transaksi_24_jam["status_transaksi"] == "GAGAL"
        ]
        .groupby("id_pelanggan")
        .size()
        .rename("jumlah_transaksi_gagal_24_jam")
    )

    # Total nominal transaksi berhasil selama 24 jam
    berhasil = transaksi_24_jam[
        transaksi_24_jam["status_transaksi"] == "BERHASIL"
    ]

    fitur_total_nominal = (
        berhasil
        .groupby("id_pelanggan")["jumlah_transaksi"]
        .sum()
        .rename("total_nominal_transaksi_berhasil_24_jam")
    )

    # Nominal transaksi berhasil terbesar
    fitur_nominal_terbesar = (
        berhasil
        .groupby("id_pelanggan")["jumlah_transaksi"]
        .max()
        .rename("nominal_transaksi_terbesar_berhasil_24_jam")
    )

    # Jumlah TOP_UP selama 1 jam terakhir
    fitur_top_up = (
        transaksi_1_jam[
            transaksi_1_jam["jenis_transaksi"] == "TOP_UP"
        ]
        .groupby("id_pelanggan")
        .size()
        .rename("jumlah_top_up_1_jam")
    )

    # Jumlah transaksi terbanyak dalam jendela 5 menit
    hasil_rolling = {}

    for id_pelanggan, grup in transaksi_24_jam.groupby(
        "id_pelanggan"
    ):

        waktu = grup["waktu_transaksi"]

        jumlah_per_waktu = pd.Series(
            1,
            index=waktu
        ).sort_index()

        jumlah_maksimum = (
            jumlah_per_waktu
            .rolling("5min")
            .sum()
            .max()
        )

        hasil_rolling[id_pelanggan] = int(jumlah_maksimum)

    fitur_transaksi_5_menit = pd.Series(
        hasil_rolling,
        name="jumlah_transaksi_5_menit"
    )

    return pd.concat(
        [
            fitur_gagal,
            fitur_total_nominal,
            fitur_nominal_terbesar,
            fitur_top_up,
            fitur_transaksi_5_menit
        ],
        axis=1
    )


# ==========================================
# 5. MEMBUAT FITUR USIA AKUN
# ==========================================

def buat_fitur_usia_akun(pelanggan, waktu_acuan):

    pelanggan = pelanggan.copy()

    pelanggan["tanggal_pembuatan_akun"] = pd.to_datetime(
        pelanggan["tanggal_pembuatan_akun"]
    )

    pelanggan["usia_akun_hari"] = (
        waktu_acuan.normalize()
        - pelanggan["tanggal_pembuatan_akun"]
    ).dt.days

    pelanggan["usia_akun_hari"] = (
        pelanggan["usia_akun_hari"].clip(lower=0)
    )

    return pelanggan[
        ["id_pelanggan", "usia_akun_hari"]
    ].set_index("id_pelanggan")


# ==========================================
# 6. MENGGABUNGKAN SELURUH FITUR
# ==========================================

def buat_dataset_fitur():

    print("\nMengambil data dari MySQL...")

    pelanggan, login, transaksi = ambil_data_database()

    if pelanggan.empty:
        raise ValueError("Data pelanggan tidak ditemukan.")

    if login.empty or transaksi.empty:
        raise ValueError(
            "Data login atau transaksi masih kosong."
        )

    print("Menentukan waktu acuan...")

    waktu_acuan = tentukan_waktu_acuan(
        login,
        transaksi
    )

    print("Waktu acuan:", waktu_acuan)

    print("\nMembuat fitur login...")

    fitur_login = buat_fitur_login(
        login,
        waktu_acuan
    )

    print("Membuat fitur transaksi...")

    fitur_transaksi = buat_fitur_transaksi(
        transaksi,
        waktu_acuan
    )

    print("Membuat fitur usia akun...")

    fitur_usia = buat_fitur_usia_akun(
        pelanggan,
        waktu_acuan
    )

    # Seluruh pelanggan menjadi dasar dataset
    dataset = pelanggan[
        ["id_pelanggan"]
    ].drop_duplicates().set_index("id_pelanggan")

    dataset = dataset.join(fitur_login)
    dataset = dataset.join(fitur_transaksi)
    dataset = dataset.join(fitur_usia)

    # Aktivitas yang tidak ditemukan diberi nilai 0
    kolom_fitur = [
        "jumlah_login_gagal_24_jam",
        "jumlah_perangkat_unik_24_jam",
        "jumlah_akun_perangkat_terbanyak",
        "jumlah_transaksi_gagal_24_jam",
        "total_nominal_transaksi_berhasil_24_jam",
        "nominal_transaksi_terbesar_berhasil_24_jam",
        "jumlah_top_up_1_jam",
        "jumlah_transaksi_5_menit",
        "usia_akun_hari"
    ]

    dataset[kolom_fitur] = dataset[kolom_fitur].fillna(0)

    dataset["waktu_acuan"] = waktu_acuan

    dataset = dataset.reset_index()

    return dataset


# ==========================================
# 7. MENYIMPAN DATASET FITUR
# ==========================================

def simpan_dataset(dataset):

    dataset.to_csv(
        FILE_OUTPUT,
        index=False
    )

    print("\n====================================")
    print(" HASIL FEATURE ENGINEERING")
    print("====================================")

    print("Jumlah pelanggan:", len(dataset))
    print("Jumlah fitur:", 9)
    print("Jumlah kolom:", len(dataset.columns))

    print("\nLokasi penyimpanan:")
    print(FILE_OUTPUT)

    print("\nContoh hasil:")
    print(dataset.head(5).to_string(index=False))

    print("\n[BERHASIL] Feature Engineering selesai.")


# ==========================================
# PROGRAM UTAMA
# ==========================================

if __name__ == "__main__":

    dataset = buat_dataset_fitur()

    simpan_dataset(dataset)
