
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import dashboard
from app.routes import dashboard, pelanggan, penilaian, analitik, riwayat_penilaian, pemeriksaan
from app.database.koneksi import uji_koneksi_database

# Create FastAPI application
app = FastAPI(
    title="Fraud Risk Intelligence System",
    description="API for analyzing customer activity risks",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(dashboard.router)
app.include_router(pelanggan.router)
app.include_router(penilaian.router)
app.include_router(analitik.router)
app.include_router(riwayat_penilaian.router)
app.include_router(pemeriksaan.router)
# Main endpoint
@app.get("/")
def home():
    return {
        "message": "Fraud Risk Intelligence System is running",
        "status": "success"
    }


# Server health check
@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "Fraud Risk Intelligence System"
    }


# Database health check
@app.get("/health/database")
def database_health_check():
    try:
        connection_status = uji_koneksi_database()

        if connection_status:
            return {
                "status": "success",
                "message": "MySQL connection successful"
            }

        return {
            "status": "failed",
            "message": "MySQL connection failed"
        }

    except Exception as error:
        return {
            "status": "failed",
            "message": "Unable to connect to MySQL database",
            "detail": str(error)
        }
