
from sqlalchemy import Column, String, DateTime, ForeignKey, Enum, DECIMAL, CheckConstraint
from sqlalchemy.orm import relationship

from app.models.index import IndexModel


class Transaksi(IndexModel):
    __tablename__ = "transaksi"

    id_transaksi = Column(String(50), primary_key=True)
    id_pelanggan = Column(
        String(30),
        ForeignKey("pelanggan.id_pelanggan"),
        nullable=False
    )
    jenis_transaksi = Column(
        Enum("TOP_UP", "PEMBAYARAN", "TRANSFER"),
        nullable=False
    )
    jumlah_transaksi = Column(DECIMAL(18, 2), nullable=False)
    status_transaksi = Column(
        Enum("BERHASIL", "GAGAL", "MENUNGGU"),
        nullable=False
    )
    waktu_transaksi = Column(DateTime, nullable=False)

    __table_args__ = (
        CheckConstraint(
            "jumlah_transaksi >= 0",
            name="cek_jumlah_transaksi"
        ),
    )

    pelanggan = relationship(
        "Pelanggan",
        back_populates="transaksi"
    )
