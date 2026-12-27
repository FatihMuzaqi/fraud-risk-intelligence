
from sqlalchemy import Column, String, DateTime, TIMESTAMP, text
from sqlalchemy.orm import relationship

from app.models.index import IndexModel


class Pelanggan(IndexModel):
    __tablename__ = "pelanggan"

    id_pelanggan = Column(String(30), primary_key=True)
    nama_lengkap = Column(String(100), nullable=False)
    email = Column(String(150))
    tanggal_pembuatan_akun = Column(DateTime, nullable=False)
    dibuat_pada = Column(
        TIMESTAMP,
        server_default=text("CURRENT_TIMESTAMP")
    )

    riwayat_login = relationship(
        "RiwayatLogin",
        back_populates="pelanggan"
    )

    transaksi = relationship(
        "Transaksi",
        back_populates="pelanggan"
    )
