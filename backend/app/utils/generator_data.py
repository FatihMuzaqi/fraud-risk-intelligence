
import csv
import random
from datetime import datetime, timedelta
from pathlib import Path


# =========================================================
# KONFIGURASI GENERATOR
# =========================================================

BENIH_ACAK = 42
JUMLAH_PELANGGAN = 300
JUMLAH_PERANGKAT = 120
JUMLAH_HARI = 60

PERSENTASE_MENCURIGAKAN = 0.15

random.seed(BENIH_ACAK)

# Lokasi folder utama project
FOLDER_PROYEK = Path(__file__).resolve().parents[3]
FOLDER_DATA = FOLDER_PROYEK / "data" / "mentah"

FOLDER_DATA.mkdir(parents=True, exist_ok=True)

WAKTU_AKHIR = datetime.now().replace(microsecond=0)
WAKTU_AWAL = WAKTU_AKHIR - timedelta(days=JUMLAH_HARI)


# =========================================================
# FUNGSI BANTUAN
# =========================================================

def waktu_acak(waktu_awal, waktu_akhir):
    """Menghasilkan waktu acak di antara dua waktu."""
    selisih = int((waktu_akhir - waktu_awal).total_seconds())

    if selisih <= 0:
        return waktu_awal

    detik = random.randint(0, selisih)
    return waktu_awal + timedelta(seconds=detik)


def simpan_csv(nama_file, data):
    """Menyimpan kumpulan data ke dalam file CSV."""
    if not data:
        return

    lokasi_file = FOLDER_DATA / nama_file

    with open(lokasi_file, "w", newline="", encoding="utf-8-sig") as file:
        penulis = csv.DictWriter(
            file,
            fieldnames=list(data[0].keys())
        )

        penulis.writeheader()
        penulis.writerows(data)

    print(f"[BERHASIL] {nama_file}: {len(data)} baris")


# =========================================================
# 1. GENERATOR PELANGGAN
# =========================================================

def buat_data_pelanggan():
    data = []

    for nomor in range(1, JUMLAH_PELANGGAN + 1):
        tanggal_pembuatan = waktu_acak(
            WAKTU_AWAL - timedelta(days=300),
            WAKTU_AWAL
        )

        data.append({
            "id_pelanggan": f"PLG{nomor:04d}",
            "nama_lengkap": f"Pelanggan {nomor:04d}",
            "email": f"pelanggan{nomor:04d}@contoh.com",
            "tanggal_pembuatan_akun": tanggal_pembuatan.date().isoformat(),
            "dibuat_pada": tanggal_pembuatan.isoformat()
        })

    return data


# =========================================================
# 2. GENERATOR PERANGKAT
# =========================================================

def buat_data_perangkat():
    data = []

    jenis_perangkat = [
        "SMARTPHONE",
        "TABLET",
        "KOMPUTER"
    ]

    sistem_operasi = [
        "ANDROID",
        "IOS",
        "WINDOWS",
        "MACOS"
    ]

    for nomor in range(1, JUMLAH_PERANGKAT + 1):
        waktu_digunakan = waktu_acak(
            WAKTU_AWAL - timedelta(days=90),
            WAKTU_AWAL
        )

        data.append({
            "id_perangkat": f"PRK{nomor:04d}",
            "jenis_perangkat": random.choice(jenis_perangkat),
            "sistem_operasi": random.choice(sistem_operasi),
            "pertama_digunakan_pada": waktu_digunakan.isoformat(),
            "dibuat_pada": waktu_digunakan.isoformat()
        })

    return data


# =========================================================
# 3. GENERATOR RIWAYAT LOGIN
# =========================================================

def buat_data_login(pelanggan, perangkat, pelanggan_mencurigakan):
    data = []
    nomor_login = 1

    # Lima perangkat khusus untuk simulasi penggunaan bersama
    perangkat_bersama = perangkat[:5]
    nomor_akun_mencurigakan = 0

    for orang in pelanggan:
        id_pelanggan = orang["id_pelanggan"]
        mencurigakan = id_pelanggan in pelanggan_mencurigakan

        perangkat_utama = random.choice(perangkat)
        jumlah_login = random.randint(8, 20)

        # Aktivitas login normal selama 60 hari
        for _ in range(jumlah_login):
            waktu_login = waktu_acak(WAKTU_AWAL, WAKTU_AKHIR)

            status = random.choices(
                ["BERHASIL", "GAGAL"],
                weights=[0.92, 0.08]
            )[0]

            data.append({
                "id_login": f"LOG{nomor_login:06d}",
                "id_pelanggan": id_pelanggan,
                "id_perangkat": perangkat_utama["id_perangkat"],
                "waktu_login": waktu_login.isoformat(),
                "status_login": status,
                "alamat_ip": (
                    f"192.168.{random.randint(1, 254)}."
                    f"{random.randint(1, 254)}"
                )
            })

            nomor_login += 1

        # Skenario login mencurigakan pada 3 jam terakhir
        if mencurigakan:

            # Beberapa akun menggunakan perangkat yang sama
            perangkat_serangan = perangkat_bersama[
                nomor_akun_mencurigakan % len(perangkat_bersama)
            ]

            nomor_akun_mencurigakan += 1

            waktu_awal_serangan = waktu_acak(
                WAKTU_AKHIR - timedelta(hours=3),
                WAKTU_AKHIR - timedelta(hours=2)
            )

            # Lima percobaan login gagal berulang
            for menit in [0, 2, 4, 7, 10]:
                data.append({
                    "id_login": f"LOG{nomor_login:06d}",
                    "id_pelanggan": id_pelanggan,
                    "id_perangkat": perangkat_serangan["id_perangkat"],
                    "waktu_login": (
                        waktu_awal_serangan + timedelta(minutes=menit)
                    ).isoformat(),
                    "status_login": "GAGAL",
                    "alamat_ip": (
                        f"10.10.{random.randint(1, 254)}."
                        f"{random.randint(1, 254)}"
                    )
                })

                nomor_login += 1

    return data


# =========================================================
# 4. GENERATOR TRANSAKSI
# =========================================================

def buat_data_transaksi(pelanggan, pelanggan_mencurigakan):
    data = []
    nomor_transaksi = 1

    jenis_transaksi = [
        "TOP_UP",
        "PEMBAYARAN",
        "TRANSFER"
    ]

    for orang in pelanggan:
        id_pelanggan = orang["id_pelanggan"]
        mencurigakan = id_pelanggan in pelanggan_mencurigakan

        jumlah_transaksi = random.randint(10, 30)

        # Aktivitas transaksi normal selama 60 hari
        for _ in range(jumlah_transaksi):
            waktu_transaksi = waktu_acak(
                WAKTU_AWAL,
                WAKTU_AKHIR
            )

            jumlah = random.randint(10000, 500000)

            status = random.choices(
                ["BERHASIL", "GAGAL", "MENUNGGU"],
                weights=[0.90, 0.07, 0.03]
            )[0]

            data.append({
                "id_transaksi": f"TRX{nomor_transaksi:06d}",
                "id_pelanggan": id_pelanggan,
                "jenis_transaksi": random.choice(jenis_transaksi),
                "jumlah_transaksi": jumlah,
                "status_transaksi": status,
                "waktu_transaksi": waktu_transaksi.isoformat()
            })

            nomor_transaksi += 1

        # Skenario transaksi mencurigakan
        if mencurigakan:

            waktu_awal_transaksi = waktu_acak(
                WAKTU_AKHIR - timedelta(minutes=60),
                WAKTU_AKHIR - timedelta(minutes=30)
            )

            # Lima transaksi TOP_UP dalam rentang lima menit
            for menit in [0, 1, 2, 3, 4]:
                data.append({
                    "id_transaksi": f"TRX{nomor_transaksi:06d}",
                    "id_pelanggan": id_pelanggan,
                    "jenis_transaksi": "TOP_UP",
                    "jumlah_transaksi": random.choice([
                        2000000,
                        3000000,
                        5000000
                    ]),
                    "status_transaksi": "BERHASIL",
                    "waktu_transaksi": (
                        waktu_awal_transaksi + timedelta(minutes=menit)
                    ).isoformat()
                })

                nomor_transaksi += 1

    return data


# =========================================================
# 5. LABEL SIMULASI UNTUK EVALUASI
# =========================================================

def buat_label_sintetis(pelanggan, pelanggan_mencurigakan):
    data = []

    for orang in pelanggan:
        id_pelanggan = orang["id_pelanggan"]
        mencurigakan = id_pelanggan in pelanggan_mencurigakan

        data.append({
            "id_pelanggan": id_pelanggan,
            "label_sintetis": (
                "MENCURIGAKAN" if mencurigakan else "NORMAL"
            ),
            "alasan_skenario": (
                "Simulasi login gagal berulang dan transaksi cepat"
                if mencurigakan
                else "Aktivitas normal"
            )
        })

    return data


# =========================================================
# 6. PROSES UTAMA GENERATOR
# =========================================================

def jalankan_generator():
    print("\n====================================")
    print(" GENERATOR DATA FRAUD & RISK")
    print("====================================\n")

    # Menentukan pelanggan yang memiliki skenario mencurigakan
    seluruh_id_pelanggan = [
        f"PLG{nomor:04d}"
        for nomor in range(1, JUMLAH_PELANGGAN + 1)
    ]

    jumlah_mencurigakan = int(
        JUMLAH_PELANGGAN * PERSENTASE_MENCURIGAKAN
    )

    pelanggan_mencurigakan = set(
        random.sample(
            seluruh_id_pelanggan,
            jumlah_mencurigakan
        )
    )

    print("[1/5] Membuat data pelanggan...")
    data_pelanggan = buat_data_pelanggan()

    print("[2/5] Membuat data perangkat...")
    data_perangkat = buat_data_perangkat()

    print("[3/5] Membuat riwayat login...")
    data_login = buat_data_login(
        data_pelanggan,
        data_perangkat,
        pelanggan_mencurigakan
    )

    print("[4/5] Membuat transaksi...")
    data_transaksi = buat_data_transaksi(
        data_pelanggan,
        pelanggan_mencurigakan
    )

    print("[5/5] Membuat label simulasi...")
    data_label = buat_label_sintetis(
        data_pelanggan,
        pelanggan_mencurigakan
    )

    # Simpan seluruh dataset ke CSV
    simpan_csv("pelanggan.csv", data_pelanggan)
    simpan_csv("perangkat.csv", data_perangkat)
    simpan_csv("riwayat_login.csv", data_login)
    simpan_csv("transaksi.csv", data_transaksi)
    simpan_csv("label_sintetis.csv", data_label)

    print("\n====================================")
    print(" GENERATOR SELESAI")
    print("====================================")
    print(f"Total pelanggan       : {len(data_pelanggan)}")
    print(f"Total perangkat       : {len(data_perangkat)}")
    print(f"Total riwayat login   : {len(data_login)}")
    print(f"Total transaksi       : {len(data_transaksi)}")
    print(f"Pelanggan mencurigakan: {jumlah_mencurigakan}")
    print(f"Lokasi data           : {FOLDER_DATA}")


if __name__ == "__main__":
    jalankan_generator()
