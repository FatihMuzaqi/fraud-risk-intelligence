
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.database.koneksi import ambil_sesi_database

router = APIRouter(
    prefix="/api/dashboard",
    tags=["Dashboard"]
)


@router.get("/ringkasan")
def ambil_ringkasan_dashboard(
    sesi: Session = Depends(ambil_sesi_database)
):
    try:
        # Mengambil jumlah seluruh pelanggan
        hasil_pelanggan = sesi.execute(
            text("""
                SELECT COUNT(*) AS total_pelanggan
                FROM pelanggan
            """)
        ).mappings().first()

        # Mengambil ringkasan hasil penilaian risiko
        hasil_penilaian = sesi.execute(
            text("""
                SELECT
                    COUNT(*) AS total_penilaian,

                    SUM(CASE
                        WHEN tingkat_risiko = 'TINGGI'
                        THEN 1 ELSE 0
                    END) AS risiko_tinggi,

                    SUM(CASE
                        WHEN tingkat_risiko = 'SEDANG'
                        THEN 1 ELSE 0
                    END) AS risiko_sedang,

                    SUM(CASE
                        WHEN tingkat_risiko = 'RENDAH'
                        THEN 1 ELSE 0
                    END) AS risiko_rendah,

                    SUM(CASE
                        WHEN prioritas_pemeriksaan = 'KRITIS'
                        THEN 1 ELSE 0
                    END) AS prioritas_kritis,

                    SUM(CASE
                        WHEN prioritas_pemeriksaan = 'TINGGI'
                        THEN 1 ELSE 0
                    END) AS prioritas_tinggi,

                    SUM(CASE
                        WHEN prioritas_pemeriksaan = 'SEDANG'
                        THEN 1 ELSE 0
                    END) AS prioritas_sedang,

                    SUM(CASE
                        WHEN prioritas_pemeriksaan = 'RENDAH'
                        THEN 1 ELSE 0
                    END) AS prioritas_rendah,

                    SUM(CASE
                        WHEN kesesuaian_metode = 'KEDUANYA_MENDETEKSI'
                        THEN 1 ELSE 0
                    END) AS keduanya_mendeteksi,

                    SUM(CASE
                        WHEN kesesuaian_metode = 'HASIL_BERBEDA'
                        THEN 1 ELSE 0
                    END) AS hasil_berbeda

                FROM risk_assessments
            """)
        ).mappings().first()

        if hasil_penilaian is None:
            raise HTTPException(
                status_code=500,
                detail="Gagal mengambil ringkasan penilaian."
            )

        return {
            "status": "success",
            "data": {
                "total_pelanggan": hasil_pelanggan["total_pelanggan"],
                "total_penilaian": hasil_penilaian["total_penilaian"],

                "distribusi_risiko": {
                    "tinggi": hasil_penilaian["risiko_tinggi"] or 0,
                    "sedang": hasil_penilaian["risiko_sedang"] or 0,
                    "rendah": hasil_penilaian["risiko_rendah"] or 0
                },

                "prioritas_pemeriksaan": {
                    "kritis": hasil_penilaian["prioritas_kritis"] or 0,
                    "tinggi": hasil_penilaian["prioritas_tinggi"] or 0,
                    "sedang": hasil_penilaian["prioritas_sedang"] or 0,
                    "rendah": hasil_penilaian["prioritas_rendah"] or 0
                },

                "kesesuaian_metode": {
                    "keduanya_mendeteksi": hasil_penilaian["keduanya_mendeteksi"] or 0,
                    "hasil_berbeda": hasil_penilaian["hasil_berbeda"] or 0
                }
            }
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Gagal mengambil data dashboard: {str(error)}"
        )
