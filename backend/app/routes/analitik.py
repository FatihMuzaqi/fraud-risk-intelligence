
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.database.koneksi import ambil_sesi_database


router = APIRouter(
    prefix="/api/analitik",
    tags=["Analitik Fraud"]
)


# Memastikan hanya penilaian terbaru setiap pelanggan yang dianalisis
KONDISI_PENILAIAN_TERBARU = """
    NOT EXISTS (
        SELECT 1
        FROM risk_assessments ra2
        WHERE ra2.id_pelanggan = ra.id_pelanggan
        AND (
            ra2.waktu_penilaian > ra.waktu_penilaian
            OR (
                ra2.waktu_penilaian = ra.waktu_penilaian
                AND ra2.id_penilaian > ra.id_penilaian
            )
        )
    )
"""


# 1. Analisis perbandingan kedua metode
@router.get("/perbandingan-metode")
def ambil_perbandingan_metode(
    sesi: Session = Depends(ambil_sesi_database)
):
    try:
        hasil = sesi.execute(
            text(f"""
                SELECT
                    COUNT(*) AS total_pelanggan,

                    SUM(
                        CASE WHEN ra.tingkat_risiko = 'TINGGI'
                        THEN 1 ELSE 0 END
                    ) AS terdeteksi_rule_based,

                    SUM(
                        CASE WHEN ra.status_anomali = 'ANOMALI'
                        THEN 1 ELSE 0 END
                    ) AS terdeteksi_isolation_forest,

                    SUM(
                        CASE WHEN ra.kesesuaian_metode = 'KEDUANYA_MENDETEKSI'
                        THEN 1 ELSE 0 END
                    ) AS keduanya_mendeteksi,

                    SUM(
                        CASE WHEN ra.kesesuaian_metode = 'KEDUANYA_NORMAL'
                        THEN 1 ELSE 0 END
                    ) AS keduanya_normal,

                    SUM(
                        CASE WHEN ra.kesesuaian_metode = 'HASIL_BERBEDA'
                        THEN 1 ELSE 0 END
                    ) AS hasil_berbeda

                FROM risk_assessments ra
                WHERE {KONDISI_PENILAIAN_TERBARU}
            """)
        ).mappings().first()

        total = hasil["total_pelanggan"] or 0
        sama = (
            (hasil["keduanya_mendeteksi"] or 0)
            + (hasil["keduanya_normal"] or 0)
        )

        persentase_kesesuaian = (
            round((sama / total) * 100, 2)
            if total else 0
        )

        return {
            "status": "success",
            "data": {
                "total_pelanggan": total,
                "rule_based": {
                    "terdeteksi": hasil["terdeteksi_rule_based"] or 0
                },
                "isolation_forest": {
                    "terdeteksi": hasil["terdeteksi_isolation_forest"] or 0
                },
                "perbandingan": {
                    "keduanya_mendeteksi": hasil["keduanya_mendeteksi"] or 0,
                    "keduanya_normal": hasil["keduanya_normal"] or 0,
                    "hasil_berbeda": hasil["hasil_berbeda"] or 0
                },
                "persentase_kesesuaian": persentase_kesesuaian
            }
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Gagal mengambil perbandingan metode: {str(error)}"
        )


# 2. Distribusi skor risiko
@router.get("/distribusi-skor")
def ambil_distribusi_skor(
    sesi: Session = Depends(ambil_sesi_database)
):
    try:
        hasil = sesi.execute(
            text(f"""
                SELECT
                    CASE
                        WHEN ra.skor_risiko BETWEEN 0 AND 19
                            THEN '0-19'
                        WHEN ra.skor_risiko BETWEEN 20 AND 39
                            THEN '20-39'
                        WHEN ra.skor_risiko BETWEEN 40 AND 59
                            THEN '40-59'
                        WHEN ra.skor_risiko BETWEEN 60 AND 79
                            THEN '60-79'
                        WHEN ra.skor_risiko BETWEEN 80 AND 100
                            THEN '80-100'
                    END AS rentang_skor,
                    COUNT(*) AS jumlah_pelanggan

                FROM risk_assessments ra
                WHERE {KONDISI_PENILAIAN_TERBARU}

                GROUP BY rentang_skor
                ORDER BY MIN(ra.skor_risiko)
            """)
        ).mappings().all()

        # Menyiapkan semua rentang agar kategori kosong tetap bernilai 0
        distribusi = {
            "0-19": 0,
            "20-39": 0,
            "40-59": 0,
            "60-79": 0,
            "80-100": 0
        }

        for baris in hasil:
            if baris["rentang_skor"] in distribusi:
                distribusi[baris["rentang_skor"]] = baris["jumlah_pelanggan"]

        return {
            "status": "success",
            "data": [
                {
                    "rentang_skor": rentang,
                    "jumlah_pelanggan": jumlah
                }
                for rentang, jumlah in distribusi.items()
            ]
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Gagal mengambil distribusi skor: {str(error)}"
        )


# 3. Tren penilaian berdasarkan waktu proses penilaian
@router.get("/tren-penilaian")
def ambil_tren_penilaian(
    jumlah_hari: int = Query(default=30, ge=1, le=365),
    sesi: Session = Depends(ambil_sesi_database)
):
    try:
        waktu_mulai = datetime.now() - timedelta(days=jumlah_hari)

        hasil = sesi.execute(
            text(f"""
                SELECT
                    DATE_FORMAT(
                        ra.waktu_penilaian,
                        '%Y-%m-%d'
                    ) AS tanggal,

                    COUNT(*) AS total_penilaian,

                    SUM(
                        CASE WHEN ra.tingkat_risiko = 'TINGGI'
                        THEN 1 ELSE 0 END
                    ) AS risiko_tinggi,

                    SUM(
                        CASE WHEN ra.status_anomali = 'ANOMALI'
                        THEN 1 ELSE 0 END
                    ) AS terdeteksi_anomali

                FROM risk_assessments ra

                WHERE ra.waktu_penilaian >= :waktu_mulai
                AND {KONDISI_PENILAIAN_TERBARU}

                GROUP BY DATE(ra.waktu_penilaian)
                ORDER BY DATE(ra.waktu_penilaian) ASC
            """),
            {"waktu_mulai": waktu_mulai}
        ).mappings().all()

        return {
            "status": "success",
            "jumlah_hari": jumlah_hari,
            "data": [dict(baris) for baris in hasil]
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Gagal mengambil tren penilaian: {str(error)}"
        )



from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.database.koneksi import ambil_sesi_database


router = APIRouter(
    prefix="/api/analitik",
    tags=["Analitik Fraud"]
)


# Kondisi untuk mengambil penilaian terbaru setiap pelanggan
KONDISI_PENILAIAN_TERBARU = """
    NOT EXISTS (
        SELECT 1
        FROM risk_assessments ra2
        WHERE ra2.id_pelanggan = ra.id_pelanggan
        AND (
            ra2.waktu_penilaian > ra.waktu_penilaian
            OR (
                ra2.waktu_penilaian = ra.waktu_penilaian
                AND ra2.id_penilaian > ra.id_penilaian
            )
        )
    )
"""


# 1. Distribusi tingkat risiko dan prioritas pemeriksaan
@router.get("/distribusi-risiko")
def ambil_distribusi_risiko(
    sesi: Session = Depends(ambil_sesi_database)
):
    try:
        hasil = sesi.execute(
            text(f"""
                SELECT
                    COUNT(*) AS total_pelanggan,

                    SUM(CASE
                        WHEN ra.tingkat_risiko = 'TINGGI'
                        THEN 1 ELSE 0
                    END) AS risiko_tinggi,

                    SUM(CASE
                        WHEN ra.tingkat_risiko = 'SEDANG'
                        THEN 1 ELSE 0
                    END) AS risiko_sedang,

                    SUM(CASE
                        WHEN ra.tingkat_risiko = 'RENDAH'
                        THEN 1 ELSE 0
                    END) AS risiko_rendah,

                    SUM(CASE
                        WHEN ra.prioritas_pemeriksaan = 'KRITIS'
                        THEN 1 ELSE 0
                    END) AS prioritas_kritis,

                    SUM(CASE
                        WHEN ra.prioritas_pemeriksaan = 'TINGGI'
                        THEN 1 ELSE 0
                    END) AS prioritas_tinggi,

                    SUM(CASE
                        WHEN ra.prioritas_pemeriksaan = 'SEDANG'
                        THEN 1 ELSE 0
                    END) AS prioritas_sedang,

                    SUM(CASE
                        WHEN ra.prioritas_pemeriksaan = 'RENDAH'
                        THEN 1 ELSE 0
                    END) AS prioritas_rendah

                FROM risk_assessments ra
                WHERE {KONDISI_PENILAIAN_TERBARU}
            """)
        ).mappings().first()

        return {
            "status": "success",
            "data": {
                "total_pelanggan": hasil["total_pelanggan"] or 0,
                "distribusi_risiko": {
                    "tinggi": hasil["risiko_tinggi"] or 0,
                    "sedang": hasil["risiko_sedang"] or 0,
                    "rendah": hasil["risiko_rendah"] or 0
                },
                "prioritas_pemeriksaan": {
                    "kritis": hasil["prioritas_kritis"] or 0,
                    "tinggi": hasil["prioritas_tinggi"] or 0,
                    "sedang": hasil["prioritas_sedang"] or 0,
                    "rendah": hasil["prioritas_rendah"] or 0
                }
            }
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Gagal mengambil distribusi risiko: {str(error)}"
        )


# 2. Sebaran skor risiko
@router.get("/sebaran-skor")
def ambil_sebaran_skor(
    sesi: Session = Depends(ambil_sesi_database)
):
    try:
        hasil = sesi.execute(
            text(f"""
                SELECT
                    CASE
                        WHEN ra.skor_risiko BETWEEN 0 AND 19
                            THEN '0-19'
                        WHEN ra.skor_risiko BETWEEN 20 AND 39
                            THEN '20-39'
                        WHEN ra.skor_risiko BETWEEN 40 AND 59
                            THEN '40-59'
                        WHEN ra.skor_risiko BETWEEN 60 AND 79
                            THEN '60-79'
                        WHEN ra.skor_risiko BETWEEN 80 AND 100
                            THEN '80-100'
                    END AS rentang_skor,

                    COUNT(*) AS jumlah_pelanggan

                FROM risk_assessments ra

                WHERE {KONDISI_PENILAIAN_TERBARU}

                GROUP BY rentang_skor
                ORDER BY MIN(ra.skor_risiko)
            """)
        ).mappings().all()

        # Menyiapkan seluruh rentang agar grafik tetap konsisten
        rentang_skor = [
            "0-19",
            "20-39",
            "40-59",
            "60-79",
            "80-100"
        ]

        hasil_database = {
            baris["rentang_skor"]: baris["jumlah_pelanggan"]
            for baris in hasil
        }

        data = [
            {
                "rentang_skor": rentang,
                "jumlah_pelanggan": hasil_database.get(rentang, 0)
            }
            for rentang in rentang_skor
        ]

        return {
            "status": "success",
            "data": data
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Gagal mengambil sebaran skor: {str(error)}"
        )


# 3. Perbandingan hasil kedua metode
@router.get("/perbandingan-metode")
def ambil_perbandingan_metode(
    sesi: Session = Depends(ambil_sesi_database)
):
    try:
        hasil = sesi.execute(
            text(f"""
                SELECT
                    COUNT(*) AS total_pelanggan,

                    SUM(CASE
                        WHEN ra.tingkat_risiko = 'TINGGI'
                        AND ra.status_anomali = 'ANOMALI'
                        THEN 1 ELSE 0
                    END) AS keduanya_mendeteksi,

                    SUM(CASE
                        WHEN ra.tingkat_risiko = 'TINGGI'
                        AND ra.status_anomali = 'NORMAL'
                        THEN 1 ELSE 0
                    END) AS hanya_rule_based,

                    SUM(CASE
                        WHEN ra.tingkat_risiko = 'RENDAH'
                        AND ra.status_anomali = 'ANOMALI'
                        THEN 1 ELSE 0
                    END) AS hanya_isolation_forest,

                    SUM(CASE
                        WHEN ra.tingkat_risiko = 'RENDAH'
                        AND ra.status_anomali = 'NORMAL'
                        THEN 1 ELSE 0
                    END) AS keduanya_normal

                FROM risk_assessments ra

                WHERE {KONDISI_PENILAIAN_TERBARU}
            """)
        ).mappings().first()

        return {
            "status": "success",
            "data": {
                "total_pelanggan": hasil["total_pelanggan"] or 0,
                "keduanya_mendeteksi": hasil["keduanya_mendeteksi"] or 0,
                "hanya_rule_based": hasil["hanya_rule_based"] or 0,
                "hanya_isolation_forest": hasil["hanya_isolation_forest"] or 0,
                "keduanya_normal": hasil["keduanya_normal"] or 0
            }
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Gagal membandingkan metode: {str(error)}"
        )


from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.database.koneksi import ambil_sesi_database


router = APIRouter(
    prefix="/api/analitik",
    tags=["Analitik Fraud"]
)


# Kondisi untuk mengambil penilaian terbaru setiap pelanggan
KONDISI_PENILAIAN_TERBARU = """
    NOT EXISTS (
        SELECT 1
        FROM risk_assessments ra2
        WHERE ra2.id_pelanggan = ra.id_pelanggan
        AND (
            ra2.waktu_penilaian > ra.waktu_penilaian
            OR (
                ra2.waktu_penilaian = ra.waktu_penilaian
                AND ra2.id_penilaian > ra.id_penilaian
            )
        )
    )
"""


# 1. Distribusi tingkat risiko dan prioritas pemeriksaan
@router.get("/distribusi-risiko")
def ambil_distribusi_risiko(
    sesi: Session = Depends(ambil_sesi_database)
):
    try:
        hasil = sesi.execute(
            text(f"""
                SELECT
                    COUNT(*) AS total_pelanggan,

                    SUM(CASE
                        WHEN ra.tingkat_risiko = 'TINGGI'
                        THEN 1 ELSE 0
                    END) AS risiko_tinggi,

                    SUM(CASE
                        WHEN ra.tingkat_risiko = 'SEDANG'
                        THEN 1 ELSE 0
                    END) AS risiko_sedang,

                    SUM(CASE
                        WHEN ra.tingkat_risiko = 'RENDAH'
                        THEN 1 ELSE 0
                    END) AS risiko_rendah,

                    SUM(CASE
                        WHEN ra.prioritas_pemeriksaan = 'KRITIS'
                        THEN 1 ELSE 0
                    END) AS prioritas_kritis,

                    SUM(CASE
                        WHEN ra.prioritas_pemeriksaan = 'TINGGI'
                        THEN 1 ELSE 0
                    END) AS prioritas_tinggi,

                    SUM(CASE
                        WHEN ra.prioritas_pemeriksaan = 'SEDANG'
                        THEN 1 ELSE 0
                    END) AS prioritas_sedang,

                    SUM(CASE
                        WHEN ra.prioritas_pemeriksaan = 'RENDAH'
                        THEN 1 ELSE 0
                    END) AS prioritas_rendah

                FROM risk_assessments ra
                WHERE {KONDISI_PENILAIAN_TERBARU}
            """)
        ).mappings().first()

        return {
            "status": "success",
            "data": {
                "total_pelanggan": hasil["total_pelanggan"] or 0,
                "distribusi_risiko": {
                    "tinggi": hasil["risiko_tinggi"] or 0,
                    "sedang": hasil["risiko_sedang"] or 0,
                    "rendah": hasil["risiko_rendah"] or 0
                },
                "prioritas_pemeriksaan": {
                    "kritis": hasil["prioritas_kritis"] or 0,
                    "tinggi": hasil["prioritas_tinggi"] or 0,
                    "sedang": hasil["prioritas_sedang"] or 0,
                    "rendah": hasil["prioritas_rendah"] or 0
                }
            }
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Gagal mengambil distribusi risiko: {str(error)}"
        )


# 2. Sebaran skor risiko
@router.get("/sebaran-skor")
def ambil_sebaran_skor(
    sesi: Session = Depends(ambil_sesi_database)
):
    try:
        hasil = sesi.execute(
            text(f"""
                SELECT
                    CASE
                        WHEN ra.skor_risiko BETWEEN 0 AND 19
                            THEN '0-19'
                        WHEN ra.skor_risiko BETWEEN 20 AND 39
                            THEN '20-39'
                        WHEN ra.skor_risiko BETWEEN 40 AND 59
                            THEN '40-59'
                        WHEN ra.skor_risiko BETWEEN 60 AND 79
                            THEN '60-79'
                        WHEN ra.skor_risiko BETWEEN 80 AND 100
                            THEN '80-100'
                    END AS rentang_skor,

                    COUNT(*) AS jumlah_pelanggan

                FROM risk_assessments ra

                WHERE {KONDISI_PENILAIAN_TERBARU}

                GROUP BY rentang_skor
                ORDER BY MIN(ra.skor_risiko)
            """)
        ).mappings().all()

        # Menyiapkan seluruh rentang agar grafik tetap konsisten
        rentang_skor = [
            "0-19",
            "20-39",
            "40-59",
            "60-79",
            "80-100"
        ]

        hasil_database = {
            baris["rentang_skor"]: baris["jumlah_pelanggan"]
            for baris in hasil
        }

        data = [
            {
                "rentang_skor": rentang,
                "jumlah_pelanggan": hasil_database.get(rentang, 0)
            }
            for rentang in rentang_skor
        ]

        return {
            "status": "success",
            "data": data
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Gagal mengambil sebaran skor: {str(error)}"
        )


# 3. Perbandingan hasil kedua metode
@router.get("/perbandingan-metode")
def ambil_perbandingan_metode(
    sesi: Session = Depends(ambil_sesi_database)
):
    try:
        hasil = sesi.execute(
            text(f"""
                SELECT
                    COUNT(*) AS total_pelanggan,

                    SUM(CASE
                        WHEN ra.tingkat_risiko = 'TINGGI'
                        AND ra.status_anomali = 'ANOMALI'
                        THEN 1 ELSE 0
                    END) AS keduanya_mendeteksi,

                    SUM(CASE
                        WHEN ra.tingkat_risiko = 'TINGGI'
                        AND ra.status_anomali = 'NORMAL'
                        THEN 1 ELSE 0
                    END) AS hanya_rule_based,

                    SUM(CASE
                        WHEN ra.tingkat_risiko = 'RENDAH'
                        AND ra.status_anomali = 'ANOMALI'
                        THEN 1 ELSE 0
                    END) AS hanya_isolation_forest,

                    SUM(CASE
                        WHEN ra.tingkat_risiko = 'RENDAH'
                        AND ra.status_anomali = 'NORMAL'
                        THEN 1 ELSE 0
                    END) AS keduanya_normal

                FROM risk_assessments ra

                WHERE {KONDISI_PENILAIAN_TERBARU}
            """)
        ).mappings().first()

        return {
            "status": "success",
            "data": {
                "total_pelanggan": hasil["total_pelanggan"] or 0,
                "keduanya_mendeteksi": hasil["keduanya_mendeteksi"] or 0,
                "hanya_rule_based": hasil["hanya_rule_based"] or 0,
                "hanya_isolation_forest": hasil["hanya_isolation_forest"] or 0,
                "keduanya_normal": hasil["keduanya_normal"] or 0
            }
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Gagal membandingkan metode: {str(error)}"
        )
