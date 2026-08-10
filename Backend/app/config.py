import os
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    PROJECT_NAME: str = "FleetFlow API"
    API_V1_STR: str = "/api/v1"
    SECRET_KEY: str = os.getenv("SECRET_KEY", "fleetflow_super_secret_jwt_key_change_in_production")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./fleetflow.db")

    # SMTP and OTP Configuration
    SMTP_SERVER: str = os.getenv("SMTP_SERVER", "")
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USER: str = os.getenv("SMTP_USER", "")
    SMTP_PASSWORD: str = os.getenv("SMTP_PASSWORD", "")
    EMAILS_FROM_EMAIL: str = os.getenv("EMAILS_FROM_EMAIL", "noreply@fleetflow.com")
    SMTP_TLS: bool = True
    OTP_EXPIRE_MINUTES: int = 10

    # OpenStreetMap & OSRM Routing Integration
    OSRM_ROUTING_URL: str = os.getenv("OSRM_ROUTING_URL", "https://router.project-osrm.org/route/v1/driving")

    # Manager / Admin Access Code for elevated role registration
    MANAGER_ACCESS_CODE: str = os.getenv("MANAGER_ACCESS_CODE", "FLEET2026")

    model_config = SettingsConfigDict(env_file=".env", case_sensitive=True)

settings = Settings()


