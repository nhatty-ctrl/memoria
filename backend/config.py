from dataclasses import dataclass
import os
from pathlib import Path

from dotenv import load_dotenv


load_dotenv()


@dataclass(frozen=True)
class Settings:
    gemini_api_key: str | None
    api_host: str
    api_port: int
    storage_dir: Path
    memory_store_path: Path
    upload_dir: Path
    extract_model_fast: str
    extract_model_deep: str
    answer_model_fast: str
    answer_model_deep: str


def _build_settings() -> Settings:
    storage_dir = Path(os.getenv("MEMORIA_STORAGE_DIR", "backend/data")).resolve()
    return Settings(
        gemini_api_key=os.getenv("GEMINI_API_KEY"),
        api_host=os.getenv("API_HOST", "0.0.0.0"),
        api_port=int(os.getenv("API_PORT", "8000")),
        storage_dir=storage_dir,
        memory_store_path=storage_dir / "memories.json",
        upload_dir=storage_dir / "uploads",
        extract_model_fast=os.getenv("GEMINI_EXTRACT_FAST_MODEL", "gemini-2.0-flash"),
        extract_model_deep=os.getenv("GEMINI_EXTRACT_DEEP_MODEL", "gemini-2.5-pro"),
        answer_model_fast=os.getenv("GEMINI_QUERY_FAST_MODEL", "gemini-2.0-flash"),
        answer_model_deep=os.getenv("GEMINI_QUERY_DEEP_MODEL", "gemini-2.5-pro"),
    )


settings = _build_settings()
