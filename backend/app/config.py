from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str = "sqlite:///./skillpath.db"
    secret_key: str = "dev-only-secret-change-this-before-deploying-123456"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24  # 1 day
    admin_email: str = "admin@skillpath.com"
    admin_password: str = "Admin@12345"
    cors_origins: str = "http://localhost:3000,http://localhost:5173"
    max_resume_mb: int = 5

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @field_validator("database_url")
    @classmethod
    def fix_postgres_url(cls, v: str) -> str:
        # Hosts hand out 'postgres://...' or 'postgresql://...'. Make the driver explicit
        # so it works on every SQLAlchemy version (we install psycopg2-binary).
        for prefix in ("postgres://", "postgresql://"):
            if v.startswith(prefix):
                return "postgresql+psycopg2://" + v[len(prefix):]
        return v


settings = Settings()