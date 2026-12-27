
import os

from dotenv import load_dotenv
from sqlalchemy import create_engine, URL, text
from sqlalchemy.orm import sessionmaker

load_dotenv()

# Konfigurasi koneksi MySQL
alamat_database = URL.create(
    drivername="mysql+pymysql",
    username=os.getenv("DB_USER"),
    password=os.getenv("DB_PASSWORD"),
    host=os.getenv("DB_HOST"),
    port=int(os.getenv("DB_PORT", 3306)),
    database=os.getenv("DB_NAME")
)

# Membuat mesin database
mesin_database = create_engine(
    alamat_database,
    pool_pre_ping=True
)

# Membuat pengelola sesi database
SesiDatabase = sessionmaker(
    bind=mesin_database,
    autoflush=False,
    autocommit=False
)


# Fungsi menguji koneksi database
def uji_koneksi_database():
    with mesin_database.connect() as koneksi:
        hasil = koneksi.execute(text("SELECT 1"))
        return hasil.scalar() == 1


# Fungsi menyediakan sesi database untuk FastAPI
def ambil_sesi_database():
    sesi = SesiDatabase()

    try:
        yield sesi
    finally:
        sesi.close()
