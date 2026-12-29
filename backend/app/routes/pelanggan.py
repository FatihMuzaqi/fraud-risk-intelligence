
import math

from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.database.koneksi import ambil_sesi_database


router = APIRouter(
    prefix="/api/pelanggan",
    tags=["Pelanggan"]
)


@router.get("")
def ambil_daftar_pelanggan(
    kata_kunci: str | None = Query(default=None),
    tingkat_risiko: str | None = Query(default=None),
    halaman: int = Query(default=1, ge=1),
    batas: int = Query(default=10, ge=1, le=100),
    sesi: Session = Depends(ambil_sesi_database)
):
    try:
        # Validasi filter tingkat risiko
        daftar_risiko = ["RENDAH", "SEDANG", "TINGGI"]

        if tingkat_risiko and tingkat_risiko.upper() not in daftar_risiko:
            return {
                "status": "failed",
                "message": "Tingkat risiko tidak valid."
            }

        kata_kunci = kata_kunci.strip() if kata_kunci else None

        parameter = {
            "kata_kunci": kata_kunci,
            "tingkat_risiko": tingkat_risiko.upper() if tingkat_risiko else None
        }

        # Menghitung total pelanggan sesuai filter
        kueri_jumlah = text("""
            SELECT COUNT(*) AS total
            FROM pelanggan p
            WHERE
                (
                    :kata_kunci IS NULL
                    OR p.id_pelanggan LIKE CONCAT('%', :kata_kunci, '%')
                    OR p.nama_lengkap LIKE CONCAT('%', :kata_kunci, '%')
                    OR p.email LIKE CONCAT('%', :kata_kunci, '%')
                )
                AND
                (
                    :tingkat_risiko IS NULL
                    OR EXISTS (
                        SELECT 1
                        FROM risk_assessments ra
                        WHERE ra.id_pelanggan = p.id_pelanggan
                        AND ra.tingkat_risiko = :tingkat_risiko
                    )
                )
        """)

        hasil_jumlah = sesi.execute(
            kueri_jumlah,
            parameter
        ).mappings().first()

        total_data = hasil_jumlah["total"]

        # Mengambil daftar pelanggan dan penilaian terakhir
        kueri_data = text("""
            SELECT
                p.id_pelanggan,
                p.nama_lengkap,
                p.email,
                p.tanggal_pembuatan_akun,

                ra.skor_risiko,
                ra.tingkat_risiko,
                ra.status_anomali,
                ra.skor_anomali,
                ra.kesesuaian_metode,
                ra.prioritas_pemeriksaan,
                ra.waktu_acuan

            FROM pelanggan p

            LEFT JOIN (
                SELECT
                    id_pelanggan,
                    MAX(waktu_penilaian) AS waktu_terakhir
                FROM risk_assessments
                GROUP BY id_pelanggan
            ) penilaian_terakhir
                ON penilaian_terakhir.id_pelanggan = p.id_pelanggan

            LEFT JOIN risk_assessments ra
                ON ra.id_pelanggan = penilaian_terakhir.id_pelanggan
                AND ra.waktu_penilaian = penilaian_terakhir.waktu_terakhir

            WHERE
                (
                    :kata_kunci IS NULL
                    OR p.id_pelanggan LIKE CONCAT('%', :kata_kunci, '%')
                    OR p.nama_lengkap LIKE CONCAT('%', :kata_kunci, '%')
                    OR p.email LIKE CONCAT('%', :kata_kunci, '%')
                )
                AND
                (
                    :tingkat_risiko IS NULL
                    OR ra.tingkat_risiko = :tingkat_risiko
                )

            ORDER BY
                ra.skor_risiko DESC,
                p.id_pelanggan ASC

            LIMIT :batas OFFSET :offset
        """)

        offset = (halaman - 1) * batas

        parameter_data = {
            **parameter,
            "batas": batas,
            "offset": offset
        }

        hasil_data = sesi.execute(
            kueri_data,
            parameter_data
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

    except Exception as error:
        from fastapi import HTTPException

        raise HTTPException(
            status_code=500,
            detail=f"Gagal mengambil daftar pelanggan: {str(error)}"
        )



@router.get("/{id_pelanggan}")
def ambil_detail_pelanggan(
    id_pelanggan: str,
    sesi: Session = Depends(ambil_sesi_database)
):
    try:
        # 1. Mengambil profil pelanggan
        pelanggan = sesi.execute(
            text("""
                SELECT
                    id_pelanggan,
                    nama_lengkap,
                    email,
                    tanggal_pembuatan_akun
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

        # 2. Mengambil penilaian risiko terbaru
        penilaian = sesi.execute(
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
                ORDER BY waktu_penilaian DESC, id_penilaian DESC
                LIMIT 1
            """),
            {"id_pelanggan": id_pelanggan}
        ).mappings().first()

        # 3. Mengambil 10 aktivitas login terbaru
        riwayat_login = sesi.execute(
            text("""
                SELECT
                    id_login,
                    id_perangkat,
                    waktu_login,
                    status_login,
                    alamat_ip
                FROM riwayat_login
                WHERE id_pelanggan = :id_pelanggan
                ORDER BY waktu_login DESC
                LIMIT 10
            """),
            {"id_pelanggan": id_pelanggan}
        ).mappings().all()

        # 4. Mengambil 10 transaksi terbaru
        riwayat_transaksi = sesi.execute(
            text("""
                SELECT
                    id_transaksi,
                    jenis_transaksi,
                    jumlah_transaksi,
                    status_transaksi,
                    waktu_transaksi
                FROM transaksi
                WHERE id_pelanggan = :id_pelanggan
                ORDER BY waktu_transaksi DESC
                LIMIT 10
            """),
            {"id_pelanggan": id_pelanggan}
        ).mappings().all()

        return {
            "status": "success",
            "data": {
                "pelanggan": dict(pelanggan),
                "penilaian_risiko": (
                    dict(penilaian) if penilaian else None
                ),
                "riwayat_login": [
                    dict(baris) for baris in riwayat_login
                ],
                "riwayat_transaksi": [
                    dict(baris) for baris in riwayat_transaksi
                ]
            }
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Gagal mengambil detail pelanggan: {str(error)}"
        )
