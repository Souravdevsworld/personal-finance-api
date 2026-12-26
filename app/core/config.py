from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


# Find the project root directory
BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    DATABASE_URL: str
    SECRET_KEY: str
    ACCESS_TOKEN_EXPIRE_MINUTES: int
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]


settings = Settings()


# if __name__ == "__main__":
#     print("Database:", settings.DATABASE_URL)
#     print("Secret configured:", bool(settings.SECRET_KEY))
#     print("Token expiry:", settings.ACCESS_TOKEN_EXPIRE_MINUTES)
