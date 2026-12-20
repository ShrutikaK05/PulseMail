
import os
from dotenv import load_dotenv

load_dotenv()


class Config:
    SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-change-later")

    SQLALCHEMY_DATABASE_URI = os.getenv(
        "DATABASE_URL",
        "sqlite:///pulsemail_dev.db"
    )

    SQLALCHEMY_TRACK_MODIFICATIONS = False

    REQUEST_TIMEOUT = 10
