"""Tests for new portfolio features: auth/me, CSV export, savings goals, and recurring transactions."""

import sys
from collections.abc import Iterator
from datetime import date
from decimal import Decimal
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, create_engine, delete
from sqlalchemy.orm import Session, sessionmaker

PROJECT_ROOT = Path(__file__).resolve().parents[1]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from app.core.security import create_access_token, hash_password  # noqa: E402
from app.db.database import Base, get_db  # noqa: E402
from app.db.models import RecurringTransaction, SavingsGoal, Transaction, User  # noqa: E402
from app.main import app  # noqa: E402
from app.services.recurring_service import advance_due_date  # noqa: E402


@pytest.fixture(scope="session")
def engine(tmp_path_factory: pytest.TempPathFactory) -> Iterator[Engine]:
    db_path = tmp_path_factory.mktemp("features_db") / "test_features.db"
    test_engine = create_engine(
        f"sqlite:///{db_path}",
        connect_args={"check_same_thread": False},
    )
    Base.metadata.create_all(test_engine)
    try:
        yield test_engine
    finally:
        Base.metadata.drop_all(test_engine)
        test_engine.dispose()


@pytest.fixture(scope="session")
def session_factory(engine: Engine) -> sessionmaker[Session]:
    return sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


@pytest.fixture(autouse=True)
def clean_tables(session_factory: sessionmaker[Session]) -> Iterator[None]:
    yield
    with session_factory() as session:
        session.execute(delete(Transaction))
        session.execute(delete(SavingsGoal))
        session.execute(delete(RecurringTransaction))
        session.execute(delete(User))
        session.commit()


@pytest.fixture
def client(session_factory: sessionmaker[Session]) -> Iterator[TestClient]:
    def override_get_db() -> Iterator[Session]:
        db = session_factory()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    try:
        yield TestClient(app)
    finally:
        app.dependency_overrides.pop(get_db, None)


def make_user(session_factory: sessionmaker[Session], email: str) -> tuple[User, dict[str, str]]:
    with session_factory() as session:
        user = User(email=email, hashed_password=hash_password("strong-pass-123"))
        session.add(user)
        session.commit()
        session.refresh(user)
    token = create_access_token(str(user.id))
    return user, {"Authorization": f"Bearer {token}"}


class TestAuthMe:
    def test_me_returns_authenticated_user(self, client: TestClient, session_factory: sessionmaker[Session]):
        user, headers = make_user(session_factory, "me@example.com")
        res = client.get("/api/auth/me", headers=headers)
        assert res.status_code == 200
        body = res.json()
        assert body["id"] == user.id
        assert body["email"] == "me@example.com"
        assert "hashed_password" not in body

    def test_me_requires_auth(self, client: TestClient):
        assert client.get("/api/auth/me").status_code == 401


class TestTransactionCsvExport:
    def test_export_csv_user_isolated_and_formula_safe(
        self,
        client: TestClient,
        session_factory: sessionmaker[Session],
    ):
        _, headers_a = make_user(session_factory, "csv-a@example.com")
        _, headers_b = make_user(session_factory, "csv-b@example.com")

        client.post(
            "/api/transactions/",
            headers=headers_a,
            json={
                "amount": "125.50",
                "transaction_type": "expense",
                "category": "Food",
                "description": "=SUM(A1:A2)",
                "transaction_date": "2026-10-10",
            },
        )
        client.post(
            "/api/transactions/",
            headers=headers_b,
            json={
                "amount": "999.00",
                "transaction_type": "income",
                "category": "Secret",
                "description": "Other user data",
                "transaction_date": "2026-10-11",
            },
        )

        res = client.get("/api/transactions/export", headers=headers_a)
        assert res.status_code == 200
        assert "text/csv" in res.headers["content-type"]
        text = res.text
        assert "ID,Date,Type,Category,Description,Amount" in text
        assert "Food" in text
        assert "'=SUM(A1:A2)" in text
        assert "125.50" in text
        assert "Secret" not in text
        assert "Other user data" not in text


class TestSavingsGoals:
    def test_crud_and_contribute_and_isolation(
        self,
        client: TestClient,
        session_factory: sessionmaker[Session],
    ):
        _, headers_a = make_user(session_factory, "goal-a@example.com")
        _, headers_b = make_user(session_factory, "goal-b@example.com")

        create = client.post(
            "/api/goals/",
            headers=headers_a,
            json={
                "name": "Emergency Fund",
                "target_amount": "100000.00",
                "current_amount": "20000.00",
                "target_date": "2027-06-01",
                "notes": "6 months expenses",
            },
        )
        assert create.status_code == 201
        goal = create.json()
        goal_id = goal["id"]
        assert goal["name"] == "Emergency Fund"
        assert Decimal(str(goal["current_amount"])) == Decimal("20000.00")

        # Other user cannot view/update/delete/contribute
        assert client.get(f"/api/goals/{goal_id}", headers=headers_b).status_code == 404
        assert client.put(f"/api/goals/{goal_id}", headers=headers_b, json={"name": "Hacked"}).status_code == 404
        assert client.post(f"/api/goals/{goal_id}/contribute", headers=headers_b, json={"amount": "10.00"}).status_code == 404
        assert client.delete(f"/api/goals/{goal_id}", headers=headers_b).status_code == 404

        # Contribute
        contrib = client.post(
            f"/api/goals/{goal_id}/contribute",
            headers=headers_a,
            json={"amount": "5000.50"},
        )
        assert contrib.status_code == 200
        assert Decimal(str(contrib.json()["current_amount"])) == Decimal("25000.50")

        # Update
        upd = client.put(
            f"/api/goals/{goal_id}",
            headers=headers_a,
            json={"name": "Emergency Reserve"},
        )
        assert upd.status_code == 200
        assert upd.json()["name"] == "Emergency Reserve"

        # List
        listing = client.get("/api/goals/", headers=headers_a)
        assert listing.status_code == 200
        assert len(listing.json()) == 1

        # Delete
        assert client.delete(f"/api/goals/{goal_id}", headers=headers_a).status_code == 200
        assert client.get(f"/api/goals/{goal_id}", headers=headers_a).status_code == 404

    def test_invalid_goal_rejected(self, client: TestClient, session_factory: sessionmaker[Session]):
        _, headers = make_user(session_factory, "goal-invalid@example.com")
        res = client.post(
            "/api/goals/",
            headers=headers,
            json={"name": "Bad Goal", "target_amount": "0"},
        )
        assert res.status_code == 422


class TestRecurringTransactions:
    def test_advance_due_date_edges(self):
        assert advance_due_date(date(2026, 1, 31), "monthly") == date(2026, 2, 28)
        assert advance_due_date(date(2024, 2, 29), "yearly") == date(2025, 2, 28)
        assert advance_due_date(date(2026, 12, 15), "monthly") == date(2027, 1, 15)
        assert advance_due_date(date(2026, 10, 1), "weekly") == date(2026, 10, 8)
        assert advance_due_date(date(2026, 10, 1), "daily") == date(2026, 10, 2)

    def test_crud_post_and_isolation(
        self,
        client: TestClient,
        session_factory: sessionmaker[Session],
    ):
        _, headers_a = make_user(session_factory, "rec-a@example.com")
        _, headers_b = make_user(session_factory, "rec-b@example.com")

        create = client.post(
            "/api/recurring/",
            headers=headers_a,
            json={
                "amount": "15000.00",
                "transaction_type": "expense",
                "category": "Rent",
                "description": "Monthly apartment rent",
                "frequency": "monthly",
                "next_due_date": "2026-10-01",
                "is_active": True,
            },
        )
        assert create.status_code == 201
        rec_id = create.json()["id"]

        # Isolation
        assert client.get(f"/api/recurring/{rec_id}", headers=headers_b).status_code == 404
        assert client.post(f"/api/recurring/{rec_id}/post", headers=headers_b).status_code == 404

        # Post records a transaction and advances next_due_date
        posted = client.post(f"/api/recurring/{rec_id}/post", headers=headers_a)
        assert posted.status_code == 201
        tx = posted.json()
        assert tx["category"] == "Rent"
        assert tx["transaction_date"] == "2026-10-01"

        updated_rec = client.get(f"/api/recurring/{rec_id}", headers=headers_a).json()
        assert updated_rec["next_due_date"] == "2026-11-01"

        # Verify transaction exists in list
        txs = client.get("/api/transactions/", headers=headers_a).json()
        assert len(txs) == 1
        assert txs[0]["id"] == tx["id"]

        # Delete recurring rule
        assert client.delete(f"/api/recurring/{rec_id}", headers=headers_a).status_code == 200
        assert client.get(f"/api/recurring/{rec_id}", headers=headers_a).status_code == 404
