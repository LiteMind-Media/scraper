from dataclasses import dataclass
import os


@dataclass
class Config:
    db_path: str = os.environ.get("BASKETBALL_DB_PATH", "basketball.db")
    user_agent: str = os.environ.get(
        "BASKETBALL_UA",
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    )
    request_timeout: int = int(os.environ.get("BASKETBALL_TIMEOUT", "20"))
    max_retries: int = int(os.environ.get("BASKETBALL_RETRIES", "3"))
    ncaa_api_base: str = os.environ.get("NCAA_API_BASE", "http://localhost:3000")


def get_config() -> Config:
    return Config()
