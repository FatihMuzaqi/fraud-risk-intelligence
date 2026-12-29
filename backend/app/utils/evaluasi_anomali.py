
from pathlib import Path

import pandas as pd

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
    classification_report,
)


# ==========================================
# LOKASI FILE
# ==========================================

FOLDER_PROYEK = Path(__file__).resolve().parents[3]

FILE_ANOMALI = (
    FOLDER_PROYEK
    / "data"
    / "olahan"
    / "hasil_anomali.csv"
)

FILE_LABEL = (
    FOLDER_PROYEK
    / "data"
    / "mentah"
    / "label_sintetis.csv"
)


# ==========================================
# MEMBACA DAN MENGGABUNGKAN DATA
# ==========================================

def baca_data_evaluasi():

    hasil = pd.read_csv(FILE_ANOMALI)

    label = pd.read_csv(FILE_LABEL)

    data = hasil.merge(
        label,
        on="id_pelanggan",
        how="inner",
        validate="one_to_one"
    )

    if len(data) != len(label):
        raise ValueError(
            "Jumlah data hasil deteksi dan label tidak sesuai."
        )

    return data


# ==========================================
# MENGHITUNG METRIK EVALUASI
# ==========================================

def evaluasi_model(data):

    # Label sebenarnya
    label_asli = data["label_sintetis"]

    # Mengubah status Isolation Forest
    # menjadi format label evaluasi.

    label_prediksi = data["status_anomali"].map({
        "NORMAL": "NORMAL",
        "ANOMALI": "MENCURIGAKAN"
    })

    if label_prediksi.isna().any():
        raise ValueError("Ditemukan status anomali tidak dikenal.")

    akurasi = accuracy_score(
        label_asli,
        label_prediksi
    )

    precision = precision_score(
        label_asli,
        label_prediksi,
        pos_label="MENCURIGAKAN",
        zero_division=0
    )

    recall = recall_score(
        label_asli,
        label_prediksi,
        pos_label="MENCURIGAKAN",
        zero_division=0
    )

    f1 = f1_score(
        label_asli,
        label_prediksi,
        pos_label="MENCURIGAKAN",
        zero_division=0
    )

    matriks = confusion_matrix(
        label_asli,
        label_prediksi,
        labels=["NORMAL", "MENCURIGAKAN"]
    )

    print("\n=============================================")
    print(" HASIL EVALUASI ISOLATION FOREST")
    print("=============================================")

    print(f"Total data       : {len(data)}")
    print(f"Akurasi          : {akurasi:.4f}")
    print(f"Precision        : {precision:.4f}")
    print(f"Recall           : {recall:.4f}")
    print(f"F1-score         : {f1:.4f}")

    print("\nCONFUSION MATRIX")
    print("Baris = label asli")
    print("Kolom = hasil prediksi")
    print("Urutan kelas: NORMAL, MENCURIGAKAN")
    print(matriks)

    print("\nCLASSIFICATION REPORT")

    print(
        classification_report(
            label_asli,
            label_prediksi,
            labels=["NORMAL", "MENCURIGAKAN"],
            zero_division=0
        )
    )

    # Menampilkan data yang salah diprediksi.

    data["prediksi"] = label_prediksi

    salah_prediksi = data[
        data["label_sintetis"] != data["prediksi"]
    ]

    print("\nPELANGGAN SALAH PREDIKSI")

    if salah_prediksi.empty:
        print("Tidak ada kesalahan prediksi.")
    else:
        print(
            salah_prediksi[
                [
                    "id_pelanggan",
                    "label_sintetis",
                    "prediksi",
                    "skor_anomali"
                ]
            ].to_string(index=False)
        )


# ==========================================
# PROGRAM UTAMA
# ==========================================

def main():

    print("=" * 45)
    print(" EVALUASI ISOLATION FOREST")
    print("=" * 45)

    print("\n[1] Membaca hasil deteksi dan label...")

    data = baca_data_evaluasi()

    print(
        f"[BERHASIL] {len(data)} data berhasil digabungkan."
    )

    print("\n[2] Mengevaluasi hasil deteksi...")

    evaluasi_model(data)

    print("\n[SELESAI] Evaluasi berhasil.")


if __name__ == "__main__":
    main()
