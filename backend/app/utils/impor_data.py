
import csv
from pathlib import Path
from datetime import datetime, date
from decimal import Decimal

from app.database.koneksi import SesiDatabase

from app.models.pelanggan import Pelanggan
from app.models.perangkat import Perangkat
from app.models.riwayat_login import RiwayatLogin
from app.models.transaksi import Transaksi


# =========================================================
# KONFIGURASI
# =========================================================

FOLDER_PROYEK = Path(__file__).resolve().parents[3]

FOLDER_DATA = FOLDER_PROYEK / "data" / "mentah"

FOLDER_KARANTINA = FOLDER_PROYEK / "data" / "karantina"

FOLDER_KARANTINA.mkdir(parents=True, exist_ok=True)


# =========================================================
# KONFIGURASI DATA YANG AKAN DIIMPOR
# =========================================================

KONFIGURASI_IMPOR = [
    {
        "nama": "Pelanggan",
        "file": "pelanggan.csv",
        "model": Pelanggan,
        "kolom_id": "id_pelanggan",
        "konversi": {
            "tanggal_pembuatan_akun": date.fromisoformat,
            "dibuat_pada": datetime.fromisoformat
        }
    },
    {
        "nama": "Perangkat",
        "file": "perangkat.csv",
        "model": Perangkat,
        "kolom_id": "id_perangkat",
        "konversi": {
            "pertama_digunakan_pada": datetime.fromisoformat,
            "dibuat_pada": datetime.fromisoformat
        }
    },
    {
        "nama": "Riwayat Login",
        "file": "riwayat_login.csv",
        "model": RiwayatLogin,
        "kolom_id": "id_login",
        "konversi": {
            "waktu_login": datetime.fromisoformat
        }
    },
    {
        "nama": "Transaksi",
        "file": "transaksi.csv",
        "model": Transaksi,
        "kolom_id": "id_transaksi",
        "konversi": {
            "waktu_transaksi": datetime.fromisoformat,
            "jumlah_transaksi": Decimal
        }
    }
]


# =========================================================
# MEMBACA FILE CSV
# =========================================================

def baca_csv(nama_file):
    lokasi_file = FOLDER_DATA / nama_file

    with open(
        lokasi_file,
        "r",
        encoding="utf-8-sig",
        newline=""
    ) as file:
        return list(csv.DictReader(file))


# =========================================================
# KONVERSI TIPE DATA
# =========================================================

def konversi_data(baris, aturan_konversi):
    data = baris.copy()

    for kolom, fungsi in aturan_konversi.items():
        data[kolom] = fungsi(data[kolom])

    return data


# =========================================================
# MENYIMPAN DATA GAGAL KE KARANTINA
# =========================================================

def simpan_karantina(nama_file, data_gagal):
    if not data_gagal:
        return

    lokasi_file = FOLDER_KARANTINA / nama_file

    kolom = [
        "nama_file",
        "nomor_baris",
        "alasan",
        "data"
    ]

    with open(
        lokasi_file,
        "w",
        encoding="utf-8-sig",
        newline=""
    ) as file:
        penulis = csv.DictWriter(
            file,
            fieldnames=kolom
        )

        penulis.writeheader()
        penulis.writerows(data_gagal)

    print(f"[KARANTINA] {lokasi_file}")


# =========================================================
# PROSES IMPOR SATU DATASET
# =========================================================

def impor_dataset(sesi, konfigurasi):
    nama = konfigurasi["nama"]
    nama_file = konfigurasi["file"]
    model = konfigurasi["model"]
    kolom_id = konfigurasi["kolom_id"]
    aturan_konversi = konfigurasi["konversi"]

    data_csv = baca_csv(nama_file)

    berhasil = 0
    dilewati = 0
    gagal = 0

    data_karantina = []

    print(f"\nMemproses {nama}...")

    for nomor_baris, baris in enumerate(data_csv, start=2):

        try:
            # Konversi data CSV ke tipe Python
            data = konversi_data(
                baris,
                aturan_konversi
            )

            # Periksa apakah ID sudah tersedia
            nilai_id = data[kolom_id]

            data_lama = sesi.get(model, nilai_id)

            if data_lama is not None:
                dilewati += 1
                continue

            # Simpan satu baris secara aman
            # menggunakan nested transaction
            with sesi.begin_nested():
                objek = model(**data)

                sesi.add(objek)
                sesi.flush()

            berhasil += 1

        except Exception as kesalahan:
            gagal += 1

            data_karantina.append({
                "nama_file": nama_file,
                "nomor_baris": nomor_baris,
                "alasan": str(kesalahan),
                "data": str(baris)
            })

    return {
        "nama": nama,
        "total": len(data_csv),
        "berhasil": berhasil,
        "dilewati": dilewati,
        "gagal": gagal,
        "karantina": data_karantina
    }


# =========================================================
# PROSES IMPOR SELURUH DATASET
# =========================================================

def jalankan_impor():
    sesi = SesiDatabase()

    seluruh_hasil = []

    try:
        print("\n====================================")
        print(" PROSES DATA INGESTION")
        print("====================================")

        for konfigurasi in KONFIGURASI_IMPOR:

            hasil = impor_dataset(
                sesi,
                konfigurasi
            )

            seluruh_hasil.append(hasil)

        # Simpan seluruh perubahan ke database
        sesi.commit()

        print("\n====================================")
        print(" RINGKASAN DATA INGESTION")
        print("====================================")

        for hasil in seluruh_hasil:

            print(f"\n{hasil['nama']}")
            print(f"Total data : {hasil['total']}")
            print(f"Berhasil   : {hasil['berhasil']}")
            print(f"Dilewati   : {hasil['dilewati']}")
            print(f"Gagal      : {hasil['gagal']}")

            if hasil["karantina"]:
                nama_karantina = (
                    "karantina_" +
                    hasil["nama"].lower().replace(" ", "_") +
                    ".csv"
                )

                simpan_karantina(
                    nama_karantina,
                    hasil["karantina"]
                )

        print("\n[BERHASIL] Proses ingestion selesai.")

    except Exception as kesalahan:
        sesi.rollback()

        print("\n[ERROR] Proses ingestion dibatalkan.")
        print(f"Alasan: {kesalahan}")

    finally:
        sesi.close()


if __name__ == "__main__":
    jalankan_impor()
