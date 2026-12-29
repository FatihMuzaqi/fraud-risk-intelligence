
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
import math

from app.database.koneksi import ambil_sesi_database


router = APIRouter(
    prefix="/api/penilaian",
    tags=["Penilaian Risiko"]
)


def ambil_data_penilaian(
    sesi: Session,
    kata_kunci: str | None,
    prioritas_pemeriksaan: str | None,
    status_anomali: str | None,
    halaman: int,
    batas: int,
    urut_prioritas: bool = False
):
    parameter = {
        "kata_kunci": kata_kunci.strip() if kata_kunci else None,
        "prioritas": prioritas_pemeriksaan,
        "status_anomali": status_anomali,
    }

    # Kondisi untuk mengambil penilaian terbaru setiap pelanggan
    kondisi = """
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
        AND (
            :kata_kunci IS NULL
            OR p.id_pelanggan LIKE CONCAT('%', :kata_kunci, '%')
            OR p.nama_lengkap LIKE CONCAT('%', :kata_kunci, '%')
        )
        AND (
            :prioritas IS NULL
            OR ra.prioritas_pemeriksaan = :prioritas
        )
        AND (
            :status_anomali IS NULL
            OR ra.status_anomali = :status_anomali
        )
    """

    # Menghitung total data sesuai filter
    hasil_jumlah = sesi.execute(
        text(f"""
            SELECT COUNT(*) AS total
            FROM risk_assessments ra
            JOIN pelanggan p
                ON p.id_pelanggan = ra.id_pelanggan
            WHERE {kondisi}
        """),
        parameter
    ).mappings().first()

    total_data = hasil_jumlah["total"]

    # Mengatur pengurutan data
    if urut_prioritas:
        pengurutan = """
            FIELD(
                ra.prioritas_pemeriksaan,
                'KRITIS', 'TINGGI', 'SEDANG', 'RENDAH'
            ),
            ra.skor_risiko DESC,
            ra.skor_anomali DESC
        """
    else:
        pengurutan = """
            ra.skor_risiko DESC,
            ra.skor_anomali DESC
        """

    offset = (halaman - 1) * batas

    # Mengambil data penilaian
    hasil_data = sesi.execute(
        text(f"""
            SELECT
                ra.id_penilaian,
                ra.id_pelanggan,
                p.nama_lengkap,
                p.email,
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

            ORDER BY {pengurutan}

            LIMIT :batas OFFSET :offset
        """),
        {
            **parameter,
            "batas": batas,
            "offset": offset
        }
    ).mappings().all()

    total_halaman = math.ceil(total_data / batas) if total_data else 0

    return {
        "status": "success",
        "data": [dict(baris) for baris in hasil_data],
        "pagination": {
            "halaman": halaman,
            "batas": batas,
            "total_data": total_data,
            "total_halaman": total_halaman
        }
    }


@router.get("")
def ambil_daftar_penilaian(
    kata_kunci: str | None = Query(default=None),
    prioritas_pemeriksaan: str | None = Query(default=None),
    status_anomali: str | None = Query(default=None),
    halaman: int = Query(default=1, ge=1),
    batas: int = Query(default=10, ge=1, le=100),
    sesi: Session = Depends(ambil_sesi_database)
):
    try:
        daftar_prioritas = [
            "KRITIS", "TINGGI", "SEDANG", "RENDAH"
        ]

        daftar_anomali = ["NORMAL", "ANOMALI"]

        if (
            prioritas_pemeriksaan
            and prioritas_pemeriksaan.upper() not in daftar_prioritas
        ):
            raise HTTPException(
                status_code=400,
                detail="Prioritas pemeriksaan tidak valid."
            )

        if (
            status_anomali
            and status_anomali.upper() not in daftar_anomali
        ):
            raise HTTPException(
                status_code=400,
                detail="Status anomali tidak valid."
            )

        return ambil_data_penilaian(
            sesi=sesi,
            kata_kunci=kata_kunci,
            prioritas_pemeriksaan=(
                prioritas_pemeriksaan.upper()
                if prioritas_pemeriksaan else None
            ),
            status_anomali=(
                status_anomali.upper()
                if status_anomali else None
            ),
            halaman=halaman,
            batas=batas
        )

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Gagal mengambil data penilaian: {str(error)}"
        )


@router.get("/prioritas")
def ambil_daftar_prioritas(
    kata_kunci: str | None = Query(default=None),
    prioritas_pemeriksaan: str | None = Query(default=None),
    halaman: int = Query(default=1, ge=1),
    batas: int = Query(default=10, ge=1, le=100),
    sesi: Session = Depends(ambil_sesi_database)
):
    try:
        daftar_prioritas = [
            "KRITIS", "TINGGI", "SEDANG", "RENDAH"
        ]

        if (
            prioritas_pemeriksaan
            and prioritas_pemeriksaan.upper() not in daftar_prioritas
        ):
            raise HTTPException(
                status_code=400,
                detail="Prioritas pemeriksaan tidak valid."
            )

        return ambil_data_penilaian(
            sesi=sesi,
            kata_kunci=kata_kunci,
            prioritas_pemeriksaan=(
                prioritas_pemeriksaan.upper()
                if prioritas_pemeriksaan else None
            ),
            status_anomali=None,
            halaman=halaman,
            batas=batas,
            urut_prioritas=True
        )

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Gagal mengambil daftar prioritas: {str(error)}"
        )
