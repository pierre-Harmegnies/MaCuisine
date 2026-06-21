from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    mongodb_url: str = "mongodb://localhost:27017"
    mongodb_db: str = "gestion_cuisine"
    upload_dir: str = "/app/uploads"
    max_upload_size: int = 20 * 1024 * 1024  # 20 Mo
    anthropic_api_key: str = ""


settings = Settings()
