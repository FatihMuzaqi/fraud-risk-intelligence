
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
# KONFIGURASI
# ==========================================

FOLDER_PROYEK = Path(__file__).resolve().parents[3]

FILE_HASIL = (
    FOLDER_PROYEK
    / "data"
    / "olahan"
    / "hasil_risiko.csv"
)

FILE_LABEL = (
    FOLDER_PROYEK
    / "data"
    / "mentah"
    / "label_sintetis.csv"
)

BATAS_SKOR_MENCURIGAKAN = 60


# ==========================================
# MEMBACA DATA
# ==========================================

def baca_data_evaluasi():

    hasil = pd.read_csv(FILE_HASIL)
    label = pd.read_csv(FILE_LABEL)

    data = hasil.merge(
        label,
        on="id_pelanggan",
        how="inner",
        validate="one_to_one"
    )

    if len(data) != len(hasil) or len(data) != len(label):
        raise ValueError(
            "Jumlah data hasil dan label tidak cocok."
        )

    return data


# ==========================================
# MEMBUAT LABEL PREDIKSI
# ==========================================

def buat_prediksi(data):

    data["prediksi"] = data["skor_risiko"].apply(
        lambda skor: (
            "MENCURIGAKAN"
            if skor >= BATAS_SKOR_MENCURIGAKAN
            else "NORMAL"
        )
    )

    return data


# ==========================================
# MENGHITUNG METRIK EVALUASI
# ==========================================

def hitung_metrik(data):

    label_asli = data["label_sintetis"]
    prediksi = data["prediksi"]

    akurasi = accuracy_score(
        label_asli,
        prediksi
    )

    presisi = precision_score(
        label_asli,
        prediksi,
        pos_label="MENCURIGAKAN",
        zero_division=0
    )

    recall = recall_score(
        label_asli,
        prediksi,
        pos_label="MENCURIGAKAN",
        zero_division=0
    )

    f1 = f1_score(
        label_asli,
        prediksi,
        pos_label="MENCURIGAKAN",
        zero_division=0
    )

    matriks = confusion_matrix(
        label_asli,
        prediksi,
        labels=["NORMAL", "MENCURIGAKAN"]
    )

    return akurasi, presisi, recall, f1, matriks


# ==========================================
# MENAMPILKAN HASIL
# ==========================================

def tampilkan_hasil(data, metrik):

    akurasi, presisi, recall, f1, matriks = metrik

    print("\n" + "=" * 45)
    print(" HASIL EVALUASI RULE-BASED RISK SCORING")
    print("=" * 45)

    print(f"Total data       : {len(data)}")
    print(f"Akurasi          : {akurasi:.4f}")
    print(f"Precision        : {presisi:.4f}")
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
            data["label_sintetis"],
            data["prediksi"],
            labels=["NORMAL", "MENCURIGAKAN"],
            zero_division=0
        )
    )

    print("\nDISTRIBUSI HASIL PREDIKSI")

    print(
        data["prediksi"]
        .value_counts()
        .to_string()
    )

    print("\nPELANGGAN SALAH PREDIKSI")

    salah = data[
        data["label_sintetis"] != data["prediksi"]
    ]

    if salah.empty:
        print("Tidak ada kesalahan prediksi.")
    else:
        print(
            salah[
                [
                    "id_pelanggan",
                    "skor_risiko",
                    "tingkat_risiko",
                    "label_sintetis",
                    "prediksi",
                ]
            ].to_string(index=False)
        )


# ==========================================
# PROGRAM UTAMA
# ==========================================

def main():

    print("=" * 45)
    print(" EVALUASI RULE-BASED RISK SCORING")
    print("=" * 45)

    data = baca_data_evaluasi()

    print(
        f"\n[BERHASIL] {len(data)} data berhasil digabungkan."
    )

    data = buat_prediksi(data)

    metrik = hitung_metrik(data)

    tampilkan_hasil(data, metrik)

    print("\n[SELESAI] Evaluasi berhasil.")


if __name__ == "__main__":
    main()
