import os
os.environ.setdefault("DATABASE_URL", "sqlite:///./ci_test.db")
os.environ.setdefault("SECRET_KEY", "ci-test-secret-key-1234567890")

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database.database import Base, get_db
from app.main import app
from app.models.user import User
from app.core.security import hash_password

SQLALCHEMY_DATABASE_URL = "sqlite://"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture()
def db_session():
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture()
def admin_token(client, db_session):
    admin = User(
        name="Campus Admin",
        email="admin@campus.edu",
        hashed_password=hash_password("AdminPass123!"),
        role="admin",
        is_approved=True,
    )
    db_session.add(admin)
    db_session.commit()

    res = client.post(
        "/api/auth/login",
        data={"username": "admin@campus.edu", "password": "AdminPass123!"},
    )
    return res.json()["access_token"]
