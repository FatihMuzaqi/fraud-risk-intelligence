
from sqlalchemy import Column, BigInteger, String, DateTime, ForeignKey, Enum
from sqlalchemy.orm import relationship

from app.models.index import IndexModel


class RiwayatLogin(IndexModel):
    __tablename__ = "riwayat_login"

    id_login = Column(BigInteger, primary_key=True, autoincrement=True)
    id_pelanggan = Column(
        String(30),
        ForeignKey("pelanggan.id_pelanggan"),
        nullable=False
    )
    id_perangkat = Column(
        String(50),
        ForeignKey("perangkat.id_perangkat")
    )
    waktu_login = Column(DateTime, nullable=False)
    status_login = Column(
        Enum("BERHASIL", "GAGAL"),
        nullable=False
    )
    alamat_ip = Column(String(45))

    pelanggan = relationship(
        "Pelanggan",
        back_populates="riwayat_login"
    )

    perangkat = relationship(
        "Perangkat",
        back_populates="riwayat_login"
    )
