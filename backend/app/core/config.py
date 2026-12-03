from typing import Annotated, Any, Literal

from pydantic import (AnyUrl, BeforeValidator, EmailStr, HttpUrl,
                      computed_field, model_validator)
from pydantic_settings import BaseSettings, SettingsConfigDict


def parse_cors(v: Any) -> list[str] | str:
    if isinstance(v, str) and not v.startswith("["):
        return [i.strip() for i in v.split(",")]
    elif isinstance(v, list | str):
        return v
    raise ValueError(v)


class Settings(BaseSettings):
    ACCESS_TOKEN_EXPIRE_MINUTES: int = (
        60 * 24 * 8
    )  # 60 minutes * 24 hours * 8 days = 8 days
    API_V1_STR: str = "/api"
    SECRET_KEY: str = "specialsecret"

    COOKIE_DOMAIN: str = ".shop.localhost"

    CLERK_JWKS_URL: str = ""
    CLERK_ISSUER_URL: str = ""

    DATABASE_URL: str = ""

    PAYSTACK_SECRET_KEY: str = ""

    DOMAIN: str = "localhost"
    FRONTEND_HOST: str = "http://localhost:3000"
    ENVIRONMENT: Literal["local", "staging", "production"] = "local"

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.lower() in ["prod", "production"]

    @computed_field  # type: ignore[misc]
    @property
    def server_host(self) -> str:
        domain = self.DOMAIN.removeprefix("https://").removeprefix("http://").rstrip("/")
        # Use HTTPS for anything other than local development
        scheme = "http" if self.ENVIRONMENT == "local" else "https"
        return f"{scheme}://{domain}"

    ADMIN_EMAIL: str = "teebarg01@gmail.com"
    VAPID_PRIVATE_KEY: str = ""

    REDIS_URL: str = "redis://localhost:6379/0"
    REDIS_MAX_CONNECTIONS: int = 50
    BROKER_URL: str = "redis://localhost:6379/0"
    SENTRY_DSN: HttpUrl | None = None
    SENTRY_TRACES_SAMPLE_RATE: float = 0.1

    # Comma-separated IPs/CIDRs of the reverse proxy / load balancer allowed to set
    # X-Forwarded-For. "*" trusts every caller (clients can then spoof their IP and
    # bypass IP-based rate limits).
    TRUSTED_PROXY_IPS: str = "*"

    SMTP_TLS: bool = True
    SMTP_SSL: bool = False
    SMTP_PORT: int = 587
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""

    EMAILS_FROM_EMAIL: EmailStr | None = None
    EMAILS_FROM_NAME: str | None = None
    EMAILS_ENABLED: bool = False

    # BACKEND_CORS_ORIGINS is a JSON-formatted list of origins
    # e.g: '["http://localhost"]'
    BACKEND_CORS_ORIGINS: Annotated[list[AnyUrl] | str, BeforeValidator(parse_cors)] = (
        []
    )

    @computed_field  # type: ignore[prop-decorator]
    @property
    def all_cors_origins(self) -> list[str]:
        return [str(origin).rstrip("/") for origin in self.BACKEND_CORS_ORIGINS] + [
            self.FRONTEND_HOST
        ]

    MEILI_MASTER_KEY: str = "masterKey"
    MEILI_HOST: str = "http://meilisearch:7700"
    MEILI_PRODUCTS_INDEX: str = ""

    SLACK_ALERTS: str = "https://hooks.slack.com/services/YOUR/WEBHOOK/URL"
    SLACK_ORDERS: str = "https://hooks.slack.com/services/YOUR/WEBHOOK/URL"

    # WhatsApp Business (Cloud API)
    WHATSAPP_TOKEN: str | None = None
    WHATSAPP_PHONE_NUMBER_ID: str | None = None

    DEFAULT_STORAGE_PROVIDER: Literal["supabase", "r2"] = "supabase"
    STORAGE_BUCKET: str = "images-dev"

    SUPABASE_URL: str = ""
    SUPABASE_KEY: str = ""

    CLOUDINARY_NAME: str = ""
    CLOUDINARY_API_KEY: str = ""
    CLOUDINARY_API_SECRET: str = ""

    CLOUDFLARE_ACCOUNT_ID: str = ""
    CLOUDFLARE_R2_ACCESS_KEY_ID: str = ""
    CLOUDFLARE_R2_SECRET_ACCESS_KEY: str = ""
    CLOUDFLARE_R2_PUBLIC_URL: str = ""

    CF_API_TOKEN: str = ""
    CF_ZONE_ID: str = ""

    INTERNAL_WORKER_SECRET: str = ""
    EXTENSION_SECRET_KEY: str = "secret"

    model_config = SettingsConfigDict(
        # Use top level .env file (one level above ./backend/)
        env_file=".env",
        env_ignore_empty=True,
        extra="ignore",
    )


    @model_validator(mode="after")
    def _refuse_default_secrets(self) -> "Settings":
        """Fail fast instead of running staging/production on guessable defaults."""
        if self.ENVIRONMENT == "local":
            return self
        insecure_values: dict[str, set[str]] = {
            "SECRET_KEY": {"", "specialsecret"},
            "PAYSTACK_SECRET_KEY": {""},
            "EXTENSION_SECRET_KEY": {"", "secret"},
            "MEILI_MASTER_KEY": {"", "masterKey"},
            "INTERNAL_WORKER_SECRET": {""},
        }
        bad = [name for name, bad_values in insecure_values.items() if getattr(self, name) in bad_values]
        if bad:
            raise ValueError(
                f"Refusing to start in '{self.ENVIRONMENT}' with default/empty secrets: {', '.join(bad)}"
            )
        return self


settings = Settings()
