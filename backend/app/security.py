"""Rotinas de segurança sem dependência de HTTP, banco ou serviços externos."""

import hashlib
import hmac
import secrets
from urllib.parse import urlparse


def hash_password(password: str) -> str:
    """Armazena apenas um hash scrypt com salt aleatório por senha."""
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=2**14,
        r=8,
        p=1,
    )
    return "scrypt$" + salt.hex() + "$" + digest.hex()


def verify_password(password: str, encoded: str | None) -> bool:
    """Compara o hash em tempo constante e falha de forma segura."""
    if not encoded:
        return False

    try:
        algorithm, salt_hex, digest_hex = encoded.split("$", 2)
        if algorithm != "scrypt":
            return False

        digest = hashlib.scrypt(
            password.encode("utf-8"),
            salt=bytes.fromhex(salt_hex),
            n=2**14,
            r=8,
            p=1,
        )
        return hmac.compare_digest(digest.hex(), digest_hex)
    except (ValueError, TypeError, UnicodeError):
        return False


def _is_https_url(value: str) -> bool:
    parsed = urlparse(value.strip())
    return parsed.scheme == "https" and bool(parsed.netloc)


def validate_production_settings(
    *,
    app_env: str,
    jwt_secret: str,
    session_secret: str,
    database_url: str,
    public_api_url: str,
    cors_origins: str,
    codeforces_client_id: str,
    codeforces_client_secret: str,
    codeforces_callback_url: str,
) -> None:
    """Impede que configurações de desenvolvimento inseguras iniciem em produção."""
    if app_env.strip().lower() != "production":
        return

    if len(jwt_secret.strip()) < 32:
        raise ValueError("JWT_SECRET precisa ter pelo menos 32 caracteres em produção.")
    if len(session_secret.strip()) < 32:
        raise ValueError("SESSION_SECRET precisa ter pelo menos 32 caracteres em produção.")
    if "rankflow:rankflow@" in database_url.lower():
        raise ValueError("DATABASE_URL ainda utiliza a credencial padrão de desenvolvimento.")
    if not _is_https_url(public_api_url):
        raise ValueError("PUBLIC_API_URL precisa utilizar HTTPS em produção.")

    origins = [origin.strip() for origin in cors_origins.split(",") if origin.strip()]
    if not origins or any(origin == "*" or not _is_https_url(origin) for origin in origins):
        raise ValueError("CORS_ORIGINS deve conter somente origens HTTPS explícitas em produção.")

    has_client_id = bool(codeforces_client_id.strip())
    has_client_secret = bool(codeforces_client_secret.strip())
    if has_client_id != has_client_secret:
        raise ValueError("Configure CODEFORCES_CLIENT_ID e CODEFORCES_CLIENT_SECRET em conjunto.")
    if has_client_id and not _is_https_url(codeforces_callback_url):
        raise ValueError("CODEFORCES_CALLBACK_URL precisa utilizar HTTPS em produção.")
