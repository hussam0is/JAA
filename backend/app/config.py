from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    database_url: str = "sqlite+aiosqlite:///./jaa.db"
    ssh_keys_dir: str = str(Path.home() / ".jaa" / "keys")
    cors_origins: list[str] = ["http://localhost:5173", "http://localhost:3000"]
    metrics_flush_interval_seconds: float = 5.0
    metrics_flush_batch_size: int = 500
    ssh_keepalive_interval: int = 30
    machine_heartbeat_interval: int = 60


settings = Settings()
