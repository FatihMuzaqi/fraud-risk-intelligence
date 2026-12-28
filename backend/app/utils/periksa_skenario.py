import pandas as pd
from pathlib import Path

# Lokasi dataset
FOLDER_DATA = (
    Path(__file__).resolve().parents[3]
    / "data"
    / "mentah"
)

# Membaca dataset
pelanggan = pd.read_csv(FOLDER_DATA / "pelanggan.csv")
login = pd.read_csv(FOLDER_DATA / "riwayat_login.csv")
transaksi = pd.read_csv(FOLDER_DATA / "transaksi.csv")
label = pd.read_csv(FOLDER_DATA / "label_sintetis.csv")

# Mengubah kolom waktu
login["waktu_login"] = pd.to_datetime(login["waktu_login"])
transaksi["waktu_transaksi"] = pd.to_datetime(
    transaksi["waktu_transaksi"]
)

# Menggunakan waktu kejadian terbaru sebagai batas pengamatan
waktu_acuan = max(
    login["waktu_login"].max(),
    transaksi["waktu_transaksi"].max()
)

batas_24_jam = waktu_acuan - pd.Timedelta(hours=24)

print("\n====================================")
print(" VALIDASI SKENARIO DATA SINTETIS")
print("====================================")

print(f"\nJumlah pelanggan: {len(pelanggan)}")

print(
    "Pelanggan mencurigakan:",
    (label["label_sintetis"] == "MENCURIGAKAN").sum()
)

# 1. Pemeriksaan login gagal 24 jam
login_24_jam = login[
    (login["waktu_login"] >= batas_24_jam)
    & (login["waktu_login"] <= waktu_acuan)
]

login_gagal = login_24_jam[
    login_24_jam["status_login"] == "GAGAL"
]

print("\n[1] LOGIN GAGAL 24 JAM")
print("Total login gagal:", len(login_gagal))
print(
    "Pelanggan dengan login gagal:",
    login_gagal["id_pelanggan"].nunique()
)

# 2. Pemeriksaan perangkat bersama
akun_perangkat = login.groupby(
    "id_perangkat"
)["id_pelanggan"].nunique()

perangkat_bersama = akun_perangkat[akun_perangkat > 1]

print("\n[2] PERANGKAT BERSAMA")
print("Jumlah perangkat bersama:", len(perangkat_bersama))
print(
    "Jumlah akun yang berbagi perangkat:",
    akun_perangkat[akun_perangkat > 1].sum()
)

# 3. Pemeriksaan transaksi TOP_UP dalam 5 menit
top_up = transaksi[
    (transaksi["jenis_transaksi"] == "TOP_UP")
    & (transaksi["status_transaksi"] == "BERHASIL")
    & (transaksi["waktu_transaksi"] >= batas_24_jam)
    & (transaksi["waktu_transaksi"] <= waktu_acuan)
].copy()

top_up = top_up.sort_values("waktu_transaksi")

pelanggan_transaksi_cepat = set()

for id_pelanggan, kelompok in top_up.groupby("id_pelanggan"):
    waktu = kelompok["waktu_transaksi"].tolist()

    for indeks in range(len(waktu)):
        akhir = waktu[indeks] + pd.Timedelta(minutes=5)

        jumlah = sum(
            waktu[indeks] <= waktu_lanjut <= akhir
            for waktu_lanjut in waktu
        )

        if jumlah >= 5:
            pelanggan_transaksi_cepat.add(id_pelanggan)
            break

print("\n[3] TRANSAKSI CEPAT")
print(
    "Pelanggan dengan minimal 5 TOP_UP dalam 5 menit:",
    len(pelanggan_transaksi_cepat)
)

print("\n====================================")
print(" VALIDASI SELESAI")
print("====================================")