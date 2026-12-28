from pathlib import Path
import pandas as pd


# ==========================================
# KONFIGURASI
# ==========================================

VERSI_METODE = "RULE-V1.0"

BATAS_RENDAH = 29
BATAS_SEDANG = 59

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
    / "hasil_risiko.csv"
)


# ==========================================
# ATURAN DAN BOBOT RISIKO
# ==========================================

ATURAN_RISIKO = [
    {
        "kolom": "jumlah_login_gagal_24_jam",
        "operator": ">=",
        "batas": 5,
        "skor": 20,
        "kode": "LOGIN_GAGAL_BERULANG",
    },
    {
        "kolom": "jumlah_transaksi_5_menit",
        "operator": ">=",
        "batas": 5,
        "skor": 25,
        "kode": "TRANSAKSI_SANGAT_CEPAT",
    },
    {
        "kolom": "jumlah_top_up_1_jam",
        "operator": ">=",
        "batas": 5,
        "skor": 20,
        "kode": "TOP_UP_BERULANG",
    },
    {
        "kolom": "jumlah_akun_perangkat_terbanyak",
        "operator": ">=",
        "batas": 5,
        "skor": 15,
        "kode": "PERANGKAT_DIPAKAI_BANYAK_AKUN",
    },
    {
        "kolom": "total_nominal_transaksi_berhasil_24_jam",
        "operator": ">=",
        "batas": 10_000_000,
        "skor": 10,
        "kode": "NOMINAL_TRANSAKSI_TINGGI",
    },
    {
        "kolom": "nominal_transaksi_terbesar_berhasil_24_jam",
        "operator": ">=",
        "batas": 5_000_000,
        "skor": 10,
        "kode": "NOMINAL_TRANSAKSI_TUNGGAL_TINGGI",
    },
    {
        "kolom": "jumlah_transaksi_gagal_24_jam",
        "operator": ">=",
        "batas": 3,
        "skor": 10,
        "kode": "TRANSAKSI_GAGAL_BERULANG",
    },
    {
        "kolom": "usia_akun_hari",
        "operator": "<=",
        "batas": 7,
        "skor": 10,
        "kode": "AKUN_MASIH_BARU",
    },
]


# ==========================================
# MEMBACA DATA FITUR
# ==========================================

def baca_data_fitur():
    """Membaca dan memvalidasi dataset fitur pelanggan."""

    if not FILE_FITUR.exists():
        raise FileNotFoundError(
            f"File fitur tidak ditemukan: {FILE_FITUR}"
        )

    data = pd.read_csv(FILE_FITUR)

    kolom_wajib = [
        "id_pelanggan",
        "waktu_acuan",
    ] + [
        aturan["kolom"]
        for aturan in ATURAN_RISIKO
    ]

    kolom_hilang = [
        kolom
        for kolom in kolom_wajib
        if kolom not in data.columns
    ]

    if kolom_hilang:
        raise ValueError(
            f"Kolom fitur tidak ditemukan: {kolom_hilang}"
        )

    if data["id_pelanggan"].isna().any():
        raise ValueError(
            "Ditemukan id_pelanggan kosong."
        )

    if data["id_pelanggan"].duplicated().any():
        raise ValueError(
            "Ditemukan id_pelanggan duplikat."
        )

    # Memastikan semua fitur numerik.
    for aturan in ATURAN_RISIKO:
        kolom = aturan["kolom"]

        data[kolom] = pd.to_numeric(
            data[kolom],
            errors="raise"
        )

        if data[kolom].isna().any():
            raise ValueError(
                f"Ditemukan nilai kosong pada fitur {kolom}."
            )

        if (data[kolom] < 0).any():
            raise ValueError(
                f"Ditemukan nilai negatif pada fitur {kolom}."
            )

    data["waktu_acuan"] = pd.to_datetime(
        data["waktu_acuan"],
        errors="raise"
    )

    return data


# ==========================================
# MENENTUKAN APAKAH ATURAN TERPENUHI
# ==========================================

def aturan_terpenuhi(nilai, operator, batas):
    """Membandingkan nilai fitur dengan batas aturan."""

    if operator == ">=":
        return nilai >= batas

    if operator == "<=":
        return nilai <= batas

    raise ValueError(
        f"Operator tidak dikenal: {operator}"
    )


# ==========================================
# MENGHITUNG SKOR SATU PELANGGAN
# ==========================================

def hitung_skor_pelanggan(pelanggan):
    """Menghitung skor risiko dan alasan setiap pelanggan."""

    total_skor = 0
    daftar_alasan = []

    for aturan in ATURAN_RISIKO:
        kolom = aturan["kolom"]
        nilai = pelanggan[kolom]

        terpenuhi = aturan_terpenuhi(
            nilai,
            aturan["operator"],
            aturan["batas"]
        )

        if terpenuhi:
            total_skor += aturan["skor"]
            daftar_alasan.append(aturan["kode"])

    # Membatasi skor maksimal 100.
    total_skor = min(total_skor, 100)

    return total_skor, daftar_alasan


# ==========================================
# MENENTUKAN KATEGORI RISIKO
# ==========================================

def tentukan_tingkat_risiko(skor):
    """Mengubah skor menjadi kategori risiko."""

    if skor <= BATAS_RENDAH:
        return "RENDAH"

    if skor <= BATAS_SEDANG:
        return "SEDANG"

    return "TINGGI"


# ==========================================
# MEMPROSES SELURUH PELANGGAN
# ==========================================

def proses_perhitungan_risiko(data):
    """Menghitung skor risiko seluruh pelanggan."""

    hasil = []

    for _, pelanggan in data.iterrows():

        skor, alasan = hitung_skor_pelanggan(
            pelanggan
        )

        hasil.append({
            "id_pelanggan": pelanggan["id_pelanggan"],
            "skor_risiko": skor,
            "tingkat_risiko": tentukan_tingkat_risiko(skor),
            "kode_alasan": (
                "|".join(alasan) if alasan else "-"
            ),
            "waktu_acuan": pelanggan["waktu_acuan"],
            "versi_metode": VERSI_METODE,
        })

    return pd.DataFrame(hasil)


# ==========================================
# MENYIMPAN HASIL PERHITUNGAN
# ==========================================

def simpan_hasil_risiko(hasil):
    """Menyimpan hasil perhitungan ke CSV."""

    FILE_HASIL.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    hasil.to_csv(
        FILE_HASIL,
        index=False
    )

    print(
        f"\n[BERHASIL] Hasil risiko disimpan: {FILE_HASIL}"
    )


# ==========================================
# PROGRAM UTAMA
# ==========================================

def main():

    print("=" * 45)
    print(" PROSES RULE-BASED RISK SCORING")
    print("=" * 45)

    print("\n[1] Membaca data fitur pelanggan...")

    data = baca_data_fitur()

    print(
        f"[BERHASIL] {len(data)} pelanggan berhasil dibaca."
    )

    print("\n[2] Menghitung skor risiko...")

    hasil = proses_perhitungan_risiko(data)

    print(
        f"[BERHASIL] {len(hasil)} pelanggan selesai dinilai."
    )

    print("\n[3] Menyimpan hasil risiko...")

    simpan_hasil_risiko(hasil)

    print("\n" + "=" * 45)
    print(" RINGKASAN HASIL RISIKO")
    print("=" * 45)

    print(
        hasil["tingkat_risiko"]
        .value_counts()
        .reindex(
            ["TINGGI", "SEDANG", "RENDAH"],
            fill_value=0
        )
        .to_string()
    )

    print("\nRata-rata skor risiko:")
    print(round(hasil["skor_risiko"].mean(), 2))

    print("\n10 PELANGGAN DENGAN RISIKO TERTINGGI:")

    print(
        hasil.sort_values(
            by="skor_risiko",
            ascending=False
        ).head(10).to_string(index=False)
    )

    print("\n[SELESAI] Rule-Based Risk Scoring berhasil.")


if __name__ == "__main__":
    main()