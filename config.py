
import os
from dotenv import load_dotenv

load_dotenv()


class Config:
    # Database configuration
    database_url = os.getenv("DATABASE_URL")

    if database_url:
        # Convert Render's PostgreSQL URL to use psycopg 3
        if database_url.startswith("postgres://"):
            database_url = database_url.replace(
                "postgres://",
                "postgresql+psycopg://",
                1
            )
        elif database_url.startswith("postgresql://"):
            database_url = database_url.replace(
                "postgresql://",
                "postgresql+psycopg://",
                1
            )

        SQLALCHEMY_DATABASE_URI = database_url

        # Production must have a secure secret key
        SECRET_KEY = os.getenv("SECRET_KEY")

        if not SECRET_KEY:
            raise ValueError(
                "SECRET_KEY environment variable is required in production."
            )

    else:
        # Local development configuration
        SQLALCHEMY_DATABASE_URI = "sqlite:///pulsemail_dev.db"
        SECRET_KEY = os.getenv(
            "SECRET_KEY",
            "dev-secret-change-later"
        )

    SQLALCHEMY_TRACK_MODIFICATIONS = False

    REQUEST_TIMEOUT = 10
