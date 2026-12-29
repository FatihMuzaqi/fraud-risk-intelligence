
import math

from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.database.koneksi import ambil_sesi_database


router = APIRouter(
    prefix="/api/riwayat-penilaian",
    tags=["Riwayat Penilaian"]
)


@router.get("")
def ambil_semua_riwayat_penilaian(
    id_pelanggan: str | None = Query(default=None),
    halaman: int = Query(default=1, ge=1),
    batas: int = Query(default=10, ge=1, le=100),
    sesi: Session = Depends(ambil_sesi_database)
):
    try:
        parameter = {
            "id_pelanggan": id_pelanggan,
            "batas": batas,
            "offset": (halaman - 1) * batas
        }

        kondisi = """
            (:id_pelanggan IS NULL
             OR ra.id_pelanggan = :id_pelanggan)
        """

        hasil_jumlah = sesi.execute(
            text(f"""
                SELECT COUNT(*) AS total
                FROM risk_assessments ra
                WHERE {kondisi}
            """),
            parameter
        ).mappings().first()

        total_data = hasil_jumlah["total"]

        hasil = sesi.execute(
            text(f"""
                SELECT
                    ra.id_penilaian,
                    ra.id_pelanggan,
                    p.nama_lengkap,
                    ra.skor_risiko,
                    ra.tingkat_risiko,
                    ra.kode_alasan,
                    ra.status_anomali,
                    ra.skor_anomali,
                    ra.kesesuaian_metode,
                    ra.prioritas_pemeriksaan,
                    ra.waktu_acuan,
                    ra.waktu_penilaian,
                    ra.versi_rule,
                    ra.versi_isolation_forest

                FROM risk_assessments ra

                JOIN pelanggan p
                    ON p.id_pelanggan = ra.id_pelanggan

                WHERE {kondisi}

                ORDER BY
                    ra.waktu_penilaian DESC,
                    ra.id_penilaian DESC

                LIMIT :batas OFFSET :offset
            """),
            parameter
        ).mappings().all()

        total_halaman = (
            math.ceil(total_data / batas) if total_data else 0
        )

        return {
            "status": "success",
            "data": [dict(baris) for baris in hasil],
            "pagination": {
                "halaman": halaman,
                "batas": batas,
                "total_data": total_data,
                "total_halaman": total_halaman
            }
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Gagal mengambil riwayat penilaian: {str(error)}"
        )


@router.get("/{id_pelanggan}")
def ambil_riwayat_penilaian_pelanggan(
    id_pelanggan: str,
    sesi: Session = Depends(ambil_sesi_database)
):
    try:
        pelanggan = sesi.execute(
            text("""
                SELECT
                    id_pelanggan,
                    nama_lengkap,
                    email
                FROM pelanggan
                WHERE id_pelanggan = :id_pelanggan
            """),
            {"id_pelanggan": id_pelanggan}
        ).mappings().first()

        if pelanggan is None:
            raise HTTPException(
                status_code=404,
                detail="Pelanggan tidak ditemukan."
            )

        hasil = sesi.execute(
            text("""
                SELECT
                    id_penilaian,
                    skor_risiko,
                    tingkat_risiko,
                    kode_alasan,
                    status_anomali,
                    skor_anomali,
                    kesesuaian_metode,
                    prioritas_pemeriksaan,
                    waktu_acuan,
                    waktu_penilaian,
                    versi_rule,
                    versi_isolation_forest

                FROM risk_assessments

                WHERE id_pelanggan = :id_pelanggan

                ORDER BY
                    waktu_penilaian DESC,
                    id_penilaian DESC
            """),
            {"id_pelanggan": id_pelanggan}
        ).mappings().all()

        return {
            "status": "success",
            "data": {
                "pelanggan": dict(pelanggan),
                "total_riwayat": len(hasil),
                "riwayat_penilaian": [
                    dict(baris) for baris in hasil
                ]
            }
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Gagal mengambil riwayat pelanggan: {str(error)}"
        )
