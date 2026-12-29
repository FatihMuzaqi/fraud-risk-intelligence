
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy import text
from typing import Literal
import math

from app.database.koneksi import ambil_sesi_database


router = APIRouter(
    prefix="/api/pemeriksaan",
    tags=["Pemeriksaan Petugas"]
)


class DataPemeriksaan(BaseModel):
    id_penilaian: int
    nama_petugas: str = Field(min_length=2, max_length=100)
    hasil_pemeriksaan: Literal[
        "TERINDIKASI",
        "TIDAK_TERINDIKASI",
        "PERLU_PEMERIKSAAN_LANJUT"
    ]
    catatan: str | None = None


# 1. Mencatat hasil pemeriksaan petugas
@router.post("")
def simpan_hasil_pemeriksaan(
    data: DataPemeriksaan,
    sesi: Session = Depends(ambil_sesi_database)
):
    try:
        # Memastikan penilaian tersedia
        penilaian = sesi.execute(
            text("""
                SELECT
                    id_penilaian,
                    id_pelanggan
                FROM risk_assessments
                WHERE id_penilaian = :id_penilaian
            """),
            {"id_penilaian": data.id_penilaian}
        ).mappings().first()

        if penilaian is None:
            raise HTTPException(
                status_code=404,
                detail="Data penilaian tidak ditemukan."
            )

        # Menyimpan hasil pemeriksaan
        hasil = sesi.execute(
            text("""
                INSERT INTO reviewed_outcomes (
                    id_penilaian,
                    id_pelanggan,
                    nama_petugas,
                    hasil_pemeriksaan,
                    catatan
                )
                VALUES (
                    :id_penilaian,
                    :id_pelanggan,
                    :nama_petugas,
                    :hasil_pemeriksaan,
                    :catatan
                )
            """),
            {
                "id_penilaian": penilaian["id_penilaian"],
                "id_pelanggan": penilaian["id_pelanggan"],
                "nama_petugas": data.nama_petugas.strip(),
                "hasil_pemeriksaan": data.hasil_pemeriksaan,
                "catatan": data.catatan
            }
        )

        id_pemeriksaan = hasil.lastrowid
        sesi.commit()

        return {
            "status": "success",
            "message": "Hasil pemeriksaan berhasil disimpan.",
            "data": {
                "id_pemeriksaan": id_pemeriksaan,
                "id_penilaian": penilaian["id_penilaian"],
                "id_pelanggan": penilaian["id_pelanggan"],
                "nama_petugas": data.nama_petugas.strip(),
                "hasil_pemeriksaan": data.hasil_pemeriksaan,
                "catatan": data.catatan
            }
        }

    except HTTPException:
        sesi.rollback()
        raise

    except Exception as error:
        sesi.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Gagal menyimpan pemeriksaan: {str(error)}"
        )


# 2. Mengambil daftar hasil pemeriksaan
@router.get("")
def ambil_daftar_pemeriksaan(
    id_pelanggan: str | None = Query(default=None),
    hasil_pemeriksaan: str | None = Query(default=None),
    halaman: int = Query(default=1, ge=1),
    batas: int = Query(default=10, ge=1, le=100),
    sesi: Session = Depends(ambil_sesi_database)
):
    try:
        daftar_hasil = [
            "TERINDIKASI",
            "TIDAK_TERINDIKASI",
            "PERLU_PEMERIKSAAN_LANJUT"
        ]

        if (
            hasil_pemeriksaan
            and hasil_pemeriksaan.upper() not in daftar_hasil
        ):
            raise HTTPException(
                status_code=400,
                detail="Hasil pemeriksaan tidak valid."
            )

        parameter = {
            "id_pelanggan": id_pelanggan,
            "hasil_pemeriksaan": (
                hasil_pemeriksaan.upper()
                if hasil_pemeriksaan else None
            ),
            "batas": batas,
            "offset": (halaman - 1) * batas
        }

        kondisi = """
            (:id_pelanggan IS NULL
             OR rp.id_pelanggan = :id_pelanggan)
            AND
            (:hasil_pemeriksaan IS NULL
             OR rp.hasil_pemeriksaan = :hasil_pemeriksaan)
        """

        total = sesi.execute(
            text(f"""
                SELECT COUNT(*) AS jumlah
                FROM reviewed_outcomes rp
                WHERE {kondisi}
            """),
            parameter
        ).mappings().first()["jumlah"]

        hasil = sesi.execute(
            text(f"""
                SELECT
                    rp.id_pemeriksaan,
                    rp.id_penilaian,
                    rp.id_pelanggan,
                    p.nama_lengkap,
                    rp.nama_petugas,
                    rp.hasil_pemeriksaan,
                    rp.catatan,
                    rp.waktu_pemeriksaan

                FROM reviewed_outcomes rp

                JOIN pelanggan p
                    ON p.id_pelanggan = rp.id_pelanggan

                WHERE {kondisi}

                ORDER BY
                    rp.waktu_pemeriksaan DESC,
                    rp.id_pemeriksaan DESC

                LIMIT :batas OFFSET :offset
            """),
            parameter
        ).mappings().all()

        return {
            "status": "success",
            "data": [dict(baris) for baris in hasil],
            "pagination": {
                "halaman": halaman,
                "batas": batas,
                "total_data": total,
                "total_halaman": math.ceil(total / batas) if total else 0
            }
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Gagal mengambil pemeriksaan: {str(error)}"
        )


# 3. Mengambil detail satu pemeriksaan
@router.get("/{id_pemeriksaan}")
def ambil_detail_pemeriksaan(
    id_pemeriksaan: int,
    sesi: Session = Depends(ambil_sesi_database)
):
    try:
        hasil = sesi.execute(
            text("""
                SELECT
                    rp.id_pemeriksaan,
                    rp.id_penilaian,
                    rp.id_pelanggan,
                    p.nama_lengkap,
                    rp.nama_petugas,
                    rp.hasil_pemeriksaan,
                    rp.catatan,
                    rp.waktu_pemeriksaan,

                    ra.skor_risiko,
                    ra.tingkat_risiko,
                    ra.status_anomali,
                    ra.skor_anomali,
                    ra.prioritas_pemeriksaan

                FROM reviewed_outcomes rp

                JOIN pelanggan p
                    ON p.id_pelanggan = rp.id_pelanggan

                JOIN risk_assessments ra
                    ON ra.id_penilaian = rp.id_penilaian

                WHERE rp.id_pemeriksaan = :id_pemeriksaan
            """),
            {"id_pemeriksaan": id_pemeriksaan}
        ).mappings().first()

        if hasil is None:
            raise HTTPException(
                status_code=404,
                detail="Data pemeriksaan tidak ditemukan."
            )

        return {
            "status": "success",
            "data": dict(hasil)
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Gagal mengambil detail pemeriksaan: {str(error)}"
        )
