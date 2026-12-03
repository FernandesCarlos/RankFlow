from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict

from app.security import validate_production_settings


class Settings(BaseSettings):
    app_env: str = "development"
    database_url: str
    jwt_secret: str
    jwt_expire_minutes: int = 10080
    session_secret: str
    codeforces_client_id: str = ""
    codeforces_client_secret: str = ""
    codeforces_discovery_url: str = "https://codeforces.com/.well-known/openid-configuration"
    codeforces_callback_url: str = "http://localhost:8000/api/auth/codeforces/callback"
    mobile_redirect_uri: str = "rankflow://auth/callback"
    cors_origins: str = "http://localhost:8081"
    public_api_url: str = ""
    upload_dir: str = "/app/uploads"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def settings() -> Settings:
    config = Settings()
    validate_production_settings(
        app_env=config.app_env,
        jwt_secret=config.jwt_secret,
        session_secret=config.session_secret,
        database_url=config.database_url,
        public_api_url=config.public_api_url,
        cors_origins=config.cors_origins,
        codeforces_client_id=config.codeforces_client_id,
        codeforces_client_secret=config.codeforces_client_secret,
        codeforces_callback_url=config.codeforces_callback_url,
    )
    return config
