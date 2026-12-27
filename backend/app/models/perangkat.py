
from sqlalchemy import Column, String, DateTime, TIMESTAMP, text
from sqlalchemy.orm import relationship

from app.models.index import IndexModel


class Perangkat(IndexModel):
    __tablename__ = "perangkat"

    id_perangkat = Column(String(50), primary_key=True)
    jenis_perangkat = Column(String(50))
    sistem_operasi = Column(String(50))
    pertama_digunakan_pada = Column(DateTime)
    dibuat_pada = Column(
        TIMESTAMP,
        server_default=text("CURRENT_TIMESTAMP")
    )

    riwayat_login = relationship(
        "RiwayatLogin",
        back_populates="perangkat"
    )
