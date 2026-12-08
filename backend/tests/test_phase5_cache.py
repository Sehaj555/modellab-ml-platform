"""Phase 5 tests: Redis caching hit/miss, user-scoped isolation, invalidation, and DB fallback."""

import fnmatch
import uuid

from fastapi.testclient import TestClient

from app.database.connection import SessionLocal
from app.main import app
from app.models.user import User
from app.services.cache_service import cache_service, workspace_key

client = TestClient(app)


class FakeRedis:
    def __init__(self):
        self.store: dict[str, str] = {}
        self.get_calls = 0
        self.set_calls = 0

    def get(self, key: str):
        self.get_calls += 1
        return self.store.get(key)

    def setex(self, key: str, ttl: int, value: str):
        self.set_calls += 1
        self.store[key] = value
        return True

    def delete(self, *keys: str):
        removed = 0
        for k in keys:
            if k in self.store:
                del self.store[k]
                removed += 1
        return removed

    def scan_iter(self, match: str = "*", count: int = 100):
        for k in list(self.store.keys()):
            if fnmatch.fnmatch(k, match):
                yield k

    def ping(self):
        return True


class BrokenRedis:
    def get(self, key: str):
        raise ConnectionError("Redis down")

    def setex(self, key: str, ttl: int, value: str):
        raise ConnectionError("Redis down")

    def delete(self, *keys: str):
        raise ConnectionError("Redis down")

    def scan_iter(self, match: str = "*", count: int = 100):
        raise ConnectionError("Redis down")

    def ping(self):
        raise ConnectionError("Redis down")


def _register_and_login():
    email = f"phase5_{uuid.uuid4().hex[:10]}@modellab.test"
    password = "TestPassword123!"
    reg = client.post("/api/v1/auth/register", json={"email": email, "password": password})
    assert reg.status_code == 200, reg.text
    uid = reg.json()["id"]
    tok = client.post("/api/v1/auth/login", data={"username": email, "password": password}).json()["access_token"]
    return uid, {"Authorization": f"Bearer {tok}"}


def _cleanup(user_ids: list[int]):
    db = SessionLocal()
    try:
        for uid in user_ids:
            u = db.query(User).filter(User.id == uid).first()
            if u:
                db.delete(u)
        db.commit()
    finally:
        db.close()


def test_redis_cache_hit_invalidation_and_user_scoping():
    fake = FakeRedis()
    cache_service.set_client_for_testing(fake)
    uid_a, headers_a = _register_and_login()
    uid_b, headers_b = _register_and_login()

    try:
        proj = client.post(
            "/api/v1/projects/",
            json={"name": "Cache Test Project", "description": "Testing Redis"},
            headers=headers_a,
        ).json()
        pid = proj["id"]

        # 1. Miss -> populates user-scoped key
        ws1 = client.get(f"/api/v1/projects/{pid}/workspace", headers=headers_a)
        assert ws1.status_code == 200
        assert ws1.json()["summary"]["total_experiments"] == 0
        key_a = workspace_key(uid_a, pid)
        assert key_a in fake.store
        assert fake.set_calls == 1

        # 2. Second read -> cache hit (no new set_calls)
        ws2 = client.get(f"/api/v1/projects/{pid}/workspace", headers=headers_a)
        assert ws2.status_code == 200
        assert fake.set_calls == 1

        # 3. User B cannot access User A's cached project (404, separate namespace)
        ws_b = client.get(f"/api/v1/projects/{pid}/workspace", headers=headers_b)
        assert ws_b.status_code == 404

        # 4. Creating an experiment invalidates the cached workspace
        exp = client.post(
            f"/api/v1/projects/{pid}/experiments/",
            json={"name": "Cache Exp", "description": "Triggers invalidation"},
            headers=headers_a,
        ).json()
        assert key_a not in fake.store

        # Next fetch repopulates with updated total_experiments == 1
        ws3 = client.get(f"/api/v1/projects/{pid}/workspace", headers=headers_a)
        assert ws3.status_code == 200
        assert ws3.json()["summary"]["total_experiments"] == 1
        assert fake.set_calls == 2

        # 5. Logging a run + metric invalidates compare & workspace cache
        run = client.post(
            f"/api/v1/experiments/{exp['id']}/runs/",
            json={"model_name": "RF"},
            headers=headers_a,
        ).json()
        comp1 = client.get(
            f"/api/v1/projects/{pid}/experiments/{exp['id']}/compare",
            headers=headers_a,
        )
        assert comp1.status_code == 200
        assert comp1.json()["runs"][0]["metrics"] == {}

        client.post(
            f"/api/v1/runs/{run['id']}/metrics",
            json={"name": "accuracy", "value": 0.93},
            headers=headers_a,
        )
        comp2 = client.get(
            f"/api/v1/projects/{pid}/experiments/{exp['id']}/compare",
            headers=headers_a,
        )
        assert comp2.json()["runs"][0]["metrics"]["accuracy"] == 0.93

        # 6. /ready reports redis: ok
        ready = client.get("/ready").json()
        assert ready["checks"]["redis"] == "ok"

        client.delete(f"/api/v1/projects/{pid}", headers=headers_a)
    finally:
        cache_service.set_client_for_testing(None)
        _cleanup([uid_a, uid_b])


def test_redis_unavailable_graceful_fallback_to_database():
    cache_service.set_client_for_testing(BrokenRedis())
    uid, headers = _register_and_login()

    try:
        proj = client.post(
            "/api/v1/projects/",
            json={"name": "Fallback Project", "description": "No Redis"},
            headers=headers,
        ).json()
        pid = proj["id"]

        # Must succeed directly from PostgreSQL without 500 error
        ws = client.get(f"/api/v1/projects/{pid}/workspace", headers=headers)
        assert ws.status_code == 200
        assert ws.json()["project"]["name"] == "Fallback Project"

        ready = client.get("/ready")
        assert ready.status_code == 200
        assert ready.json()["checks"]["redis"] == "unavailable"

        client.delete(f"/api/v1/projects/{pid}", headers=headers)
    finally:
        cache_service.set_client_for_testing(None)
        _cleanup([uid])
