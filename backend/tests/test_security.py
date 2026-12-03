import unittest

from app.security import hash_password, validate_production_settings, verify_password


class PasswordSecurityTests(unittest.TestCase):
    def test_password_hash_is_salted_and_verifiable(self):
        first = hash_password("correct-horse-battery")
        second = hash_password("correct-horse-battery")
        self.assertNotEqual(first, second)
        self.assertTrue(verify_password("correct-horse-battery", first))
        self.assertFalse(verify_password("wrong-password", first))

    def test_invalid_or_unknown_hash_fails_closed(self):
        self.assertFalse(verify_password("password", None))
        self.assertFalse(verify_password("password", "unknown$format"))
        self.assertFalse(verify_password("password", "scrypt$invalid$invalid"))

    def test_production_rejects_short_secrets(self):
        with self.assertRaisesRegex(ValueError, "JWT_SECRET"):
            validate_production_settings(
                app_env="production", jwt_secret="short", session_secret="s" * 40,
                database_url="postgresql://user:strong@db/rankflow",
                public_api_url="https://api.example.com", cors_origins="https://app.example.com",
                codeforces_client_id="", codeforces_client_secret="",
                codeforces_callback_url="https://api.example.com/callback",
            )

    def test_production_rejects_http_api_url(self):
        with self.assertRaisesRegex(ValueError, "HTTPS"):
            validate_production_settings(
                app_env="production", jwt_secret="j" * 40, session_secret="s" * 40,
                database_url="postgresql://user:strong@db/rankflow",
                public_api_url="http://api.example.com", cors_origins="https://app.example.com",
                codeforces_client_id="", codeforces_client_secret="",
                codeforces_callback_url="https://api.example.com/callback",
            )

    def test_development_keeps_local_http_available(self):
        validate_production_settings(
            app_env="development", jwt_secret="development-secret", session_secret="development-secret",
            database_url="postgresql://rankflow:rankflow@localhost/rankflow",
            public_api_url="http://localhost:8000", cors_origins="http://localhost:8081",
            codeforces_client_id="", codeforces_client_secret="",
            codeforces_callback_url="http://localhost:8000/callback",
        )


if __name__ == "__main__":
    unittest.main()
