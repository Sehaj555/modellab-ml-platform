"""
Centralized Redis caching service for ModelLab.

Design principles:
  - Strictly user-scoped keys (`modellab:u{user_id}:...`) so cached data can never leak across accounts.
  - Configurable TTLs per cache domain.
  - Graceful fallback to PostgreSQL whenever REDIS_URL is unset or Redis is unreachable,
    with a short circuit-breaker cooldown so offline environments suffer zero request lag.
"""

from __future__ import annotations

import json
import logging
import os
import time
from typing import Any

import redis

logger = logging.getLogger(__name__)

TTL_WORKSPACE = int(os.getenv("CACHE_TTL_WORKSPACE", "60"))
TTL_SUMMARY = int(os.getenv("CACHE_TTL_SUMMARY", "60"))
TTL_COMPARE = int(os.getenv("CACHE_TTL_COMPARE", "60"))
TTL_DATASET_PROFILE = int(os.getenv("CACHE_TTL_DATASET_PROFILE", "300"))

_CIRCUIT_COOLDOWN_SECONDS = 30.0


class CacheService:
    def __init__(self, client: Any | None = None):
        self._injected_client = client
        self._redis_client: Any | None = None
        self._disabled_until: float = 0.0

    def _get_client(self) -> Any | None:
        if self._injected_client is not None:
            return self._injected_client

        if time.monotonic() < self._disabled_until:
            return None

        redis_url = (os.getenv("REDIS_URL") or "").strip()
        if not redis_url:
            return None

        if self._redis_client is None:
            try:
                self._redis_client = redis.Redis.from_url(
                    redis_url,
                    decode_responses=True,
                    socket_connect_timeout=1.0,
                    socket_timeout=1.0,
                )
            except Exception as exc:
                logger.warning("Failed to initialize Redis client: %s", exc)
                self._trip_circuit()
                return None
        return self._redis_client

    def _trip_circuit(self) -> None:
        self._disabled_until = time.monotonic() + _CIRCUIT_COOLDOWN_SECONDS
        self._redis_client = None

    def set_client_for_testing(self, client: Any | None) -> None:
        """Inject a mock or real Redis client (used by automated tests)."""
        self._injected_client = client
        self._disabled_until = 0.0

    def get_json(self, key: str) -> Any | None:
        client = self._get_client()
        if client is None:
            return None
        try:
            raw = client.get(key)
            if raw is None:
                return None
            return json.loads(raw)
        except Exception as exc:
            logger.warning("Redis GET failed for key %s (%s); falling back to DB.", key, exc)
            if self._injected_client is None:
                self._trip_circuit()
            return None

    def set_json(self, key: str, value: Any, ttl: int = 60) -> bool:
        client = self._get_client()
        if client is None:
            return False
        try:
            serialized = json.dumps(value, default=str)
            client.setex(key, max(1, int(ttl)), serialized)
            return True
        except Exception as exc:
            logger.warning("Redis SETEX failed for key %s (%s); continuing without cache.", key, exc)
            if self._injected_client is None:
                self._trip_circuit()
            return False

    def delete_keys(self, *keys: str) -> int:
        client = self._get_client()
        if client is None or not keys:
            return 0
        try:
            return int(client.delete(*keys))
        except Exception as exc:
            logger.warning("Redis DELETE failed (%s).", exc)
            if self._injected_client is None:
                self._trip_circuit()
            return 0

    def delete_pattern(self, pattern: str) -> int:
        client = self._get_client()
        if client is None:
            return 0
        try:
            deleted = 0
            batch: list[str] = []
            for key in client.scan_iter(match=pattern, count=100):
                batch.append(key)
                if len(batch) >= 100:
                    deleted += int(client.delete(*batch))
                    batch.clear()
            if batch:
                deleted += int(client.delete(*batch))
            return deleted
        except Exception as exc:
            logger.warning("Redis pattern invalidation failed for %s (%s).", pattern, exc)
            if self._injected_client is None:
                self._trip_circuit()
            return 0

    def check_status(self) -> str:
        if self._injected_client is None and not (os.getenv("REDIS_URL") or "").strip():
            return "disabled"
        client = self._get_client()
        if client is None:
            return "unavailable"
        try:
            return "ok" if client.ping() else "unavailable"
        except Exception:
            if self._injected_client is None:
                self._trip_circuit()
            return "unavailable"


cache_service = CacheService()


# User-scoped key builders
def workspace_key(user_id: int, project_id: int) -> str:
    return f"modellab:u{user_id}:project:{project_id}:workspace"


def project_summary_key(user_id: int, project_id: int) -> str:
    return f"modellab:u{user_id}:project:{project_id}:summary"


def experiment_compare_key(user_id: int, project_id: int, experiment_id: int) -> str:
    return f"modellab:u{user_id}:project:{project_id}:exp:{experiment_id}:compare"


def dataset_profile_key(user_id: int, project_id: int, version_id: int) -> str:
    return f"modellab:u{user_id}:project:{project_id}:dataset_ver:{version_id}:profile"


def invalidate_project_cache(user_id: int, project_id: int) -> None:
    """Invalidate workspace, summary, and experiment comparisons for a user's project."""
    cache_service.delete_keys(
        workspace_key(user_id, project_id),
        project_summary_key(user_id, project_id),
    )
    cache_service.delete_pattern(f"modellab:u{user_id}:project:{project_id}:exp:*:compare")
