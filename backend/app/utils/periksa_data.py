
import csv
from pathlib import Path
from datetime import datetime


# =========================================================
# KONFIGURASI
# =========================================================

FOLDER_PROYEK = Path(__file__).resolve().parents[3]
FOLDER_DATA = FOLDER_PROYEK / "data" / "mentah"


# =========================================================
# FUNGSI MEMBACA CSV
# =========================================================

def baca_csv(nama_file):
    lokasi_file = FOLDER_DATA / nama_file

    with open(lokasi_file, "r", encoding="utf-8-sig") as file:
        pembaca = csv.DictReader(file)
        return list(pembaca)


# =========================================================
# FUNGSI MEMERIKSA ID DUPLIKAT
# =========================================================

def periksa_duplikasi(data, kolom_id):
    seluruh_id = [baris[kolom_id] for baris in data]

    jumlah_unik = len(set(seluruh_id))
    jumlah_duplikat = len(seluruh_id) - jumlah_unik

    return jumlah_duplikat


# =========================================================
# FUNGSI MEMERIKSA DATA KOSONG
# =========================================================

def periksa_data_kosong(data):
    jumlah_kosong = 0

    for baris in data:
        for nilai in baris.values():
            if nilai is None or str(nilai).strip() == "":
                jumlah_kosong += 1

    return jumlah_kosong


# =========================================================
# FUNGSI MEMERIKSA FORMAT TANGGAL
# =========================================================

def tanggal_valid(nilai):
    try:
        datetime.fromisoformat(nilai)
        return True
    except (ValueError, TypeError):
        return False


# =========================================================
# FUNGSI AUDIT PELANGGAN
# =========================================================

def periksa_pelanggan(data):
    kolom_wajib = [
        "id_pelanggan",
        "nama_lengkap",
        "email",
        "tanggal_pembuatan_akun",
        "dibuat_pada"
    ]

    kesalahan = []

    for nomor, baris in enumerate(data, start=2):
        for kolom in kolom_wajib:
            if kolom not in baris or not str(baris.get(kolom, "")).strip():
                kesalahan.append(
                    f"Baris {nomor}: kolom {kolom} kosong atau tidak tersedia"
                )

        if not tanggal_valid(baris.get("dibuat_pada", "")):
            kesalahan.append(
                f"Baris {nomor}: format dibuat_pada tidak valid"
            )

        try:
            datetime.strptime(
                baris.get("tanggal_pembuatan_akun", ""),
                "%Y-%m-%d"
            )
        except ValueError:
            kesalahan.append(
                f"Baris {nomor}: tanggal_pembuatan_akun tidak valid"
            )

    return kesalahan


# =========================================================
# FUNGSI AUDIT PERANGKAT
# =========================================================

def periksa_perangkat(data):
    kesalahan = []

    for nomor, baris in enumerate(data, start=2):
        if not tanggal_valid(baris.get("pertama_digunakan_pada", "")):
            kesalahan.append(
                f"Baris {nomor}: pertama_digunakan_pada tidak valid"
            )

    return kesalahan


# =========================================================
# FUNGSI AUDIT RIWAYAT LOGIN
# =========================================================

def periksa_login(data, id_pelanggan, id_perangkat):
    kesalahan = []

    for nomor, baris in enumerate(data, start=2):
        if baris.get("id_pelanggan") not in id_pelanggan:
            kesalahan.append(
                f"Baris {nomor}: pelanggan tidak ditemukan"
            )

        if baris.get("id_perangkat") not in id_perangkat:
            kesalahan.append(
                f"Baris {nomor}: perangkat tidak ditemukan"
            )

        if baris.get("status_login") not in ["BERHASIL", "GAGAL"]:
            kesalahan.append(
                f"Baris {nomor}: status login tidak valid"
            )

        if not tanggal_valid(baris.get("waktu_login", "")):
            kesalahan.append(
                f"Baris {nomor}: waktu_login tidak valid"
            )

    return kesalahan


# =========================================================
# FUNGSI AUDIT TRANSAKSI
# =========================================================

def periksa_transaksi(data, id_pelanggan):
    kesalahan = []

    jenis_valid = ["TOP_UP", "PEMBAYARAN", "TRANSFER"]
    status_valid = ["BERHASIL", "GAGAL", "MENUNGGU"]

    for nomor, baris in enumerate(data, start=2):
        if baris.get("id_pelanggan") not in id_pelanggan:
            kesalahan.append(
                f"Baris {nomor}: pelanggan tidak ditemukan"
            )

        if baris.get("jenis_transaksi") not in jenis_valid:
            kesalahan.append(
                f"Baris {nomor}: jenis transaksi tidak valid"
            )

        if baris.get("status_transaksi") not in status_valid:
            kesalahan.append(
                f"Baris {nomor}: status transaksi tidak valid"
            )

        try:
            jumlah = float(baris.get("jumlah_transaksi", ""))

            if jumlah < 0:
                kesalahan.append(
                    f"Baris {nomor}: nominal transaksi negatif"
                )
        except (ValueError, TypeError):
            kesalahan.append(
                f"Baris {nomor}: nominal transaksi bukan angka"
            )

        if not tanggal_valid(baris.get("waktu_transaksi", "")):
            kesalahan.append(
                f"Baris {nomor}: waktu_transaksi tidak valid"
            )

    return kesalahan


# =========================================================
# PROSES AUDIT UTAMA
# =========================================================

def jalankan_audit():
    print("\n======================================")
    print(" AUDIT KUALITAS DATA MENTAH")
    print("======================================")

    pelanggan = baca_csv("pelanggan.csv")
    perangkat = baca_csv("perangkat.csv")
    login = baca_csv("riwayat_login.csv")
    transaksi = baca_csv("transaksi.csv")
    label = baca_csv("label_sintetis.csv")

    id_pelanggan = {
        baris["id_pelanggan"] for baris in pelanggan
    }

    id_perangkat = {
        baris["id_perangkat"] for baris in perangkat
    }

    hasil = {
        "Pelanggan": {
            "data": pelanggan,
            "id": "id_pelanggan",
            "kesalahan": periksa_pelanggan(pelanggan)
        },
        "Perangkat": {
            "data": perangkat,
            "id": "id_perangkat",
            "kesalahan": periksa_perangkat(perangkat)
        },
        "Riwayat Login": {
            "data": login,
            "id": "id_login",
            "kesalahan": periksa_login(
                login, id_pelanggan, id_perangkat
            )
        },
        "Transaksi": {
            "data": transaksi,
            "id": "id_transaksi",
            "kesalahan": periksa_transaksi(
                transaksi, id_pelanggan
            )
        },
        "Label Sintetis": {
            "data": label,
            "id": "id_pelanggan",
            "kesalahan": []
        }
    }

    total_kesalahan = 0

    for nama, informasi in hasil.items():
        data = informasi["data"]
        kolom_id = informasi["id"]

        duplikat = periksa_duplikasi(data, kolom_id)
        kosong = periksa_data_kosong(data)
        kesalahan = informasi["kesalahan"]

        total = duplikat + kosong + len(kesalahan)
        total_kesalahan += total

        print(f"\n--- {nama} ---")
        print(f"Jumlah data       : {len(data)}")
        print(f"ID duplikat       : {duplikat}")
        print(f"Nilai kosong      : {kosong}")
        print(f"Kesalahan validasi: {len(kesalahan)}")

        for pesan in kesalahan[:5]:
            print(f"  [ERROR] {pesan}")

        if len(kesalahan) > 5:
            print(f"  ... dan {len(kesalahan) - 5} kesalahan lainnya")

    print("\n======================================")
    print(f"TOTAL KESALAHAN: {total_kesalahan}")
    print("======================================")

    if total_kesalahan == 0:
        print("[BERHASIL] Seluruh pemeriksaan dasar lolos.")
    else:
        print("[PERHATIAN] Ditemukan data yang perlu diperiksa.")


if __name__ == "__main__":
    jalankan_audit()
