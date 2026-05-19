import os
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

# Get workspace directory (project root where .env lives)
BASE_DIR = Path(__file__).resolve().parent.parent

class Settings(BaseSettings):
    # Supabase credentials
    SUPABASE_URL: str
    SUPABASE_ANON_KEY: str
    SUPABASE_SERVICE_ROLE_KEY: str
    
    # Mercado Livre credentials (optional configuration)
    ML_APP_ID: str = ""
    ML_CLIENT_SECRET: str = ""
    ML_AFFILIATE_ID: str = ""
    
    # JWT secret from Supabase (can decode JWTs locally using anon key or custom verification)
    JWT_SECRET: str = ""

    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()
