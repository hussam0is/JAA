"""asyncssh connection pool keyed by machine_id."""
import asyncio
import logging
from typing import Optional

import asyncssh

logger = logging.getLogger(__name__)

_pool: dict[str, asyncssh.SSHClientConnection] = {}
_locks: dict[str, asyncio.Lock] = {}


def _get_lock(machine_id: str) -> asyncio.Lock:
    if machine_id not in _locks:
        _locks[machine_id] = asyncio.Lock()
    return _locks[machine_id]


async def get_connection(
    machine_id: str,
    hostname: str,
    port: int,
    username: str,
    key_path: Optional[str],
) -> asyncssh.SSHClientConnection:
    """Return a live SSH connection for machine_id, creating one if needed."""
    async with _get_lock(machine_id):
        conn = _pool.get(machine_id)
        if conn is not None:
            try:
                # Lightweight liveness check
                await conn.run("echo ok", check=True, timeout=5)
                return conn
            except Exception:
                logger.warning("Stale SSH connection for %s, reconnecting", machine_id)
                try:
                    conn.close()
                except Exception:
                    pass
                _pool.pop(machine_id, None)

        connect_kwargs: dict = {
            "host": hostname,
            "port": port,
            "username": username,
            "known_hosts": None,  # Skip strict host key checking for Tailscale
        }
        if key_path:
            connect_kwargs["client_keys"] = [key_path]

        logger.info("Opening SSH connection to %s@%s:%d", username, hostname, port)
        conn = await asyncssh.connect(**connect_kwargs)
        _pool[machine_id] = conn
        return conn


async def close_connection(machine_id: str) -> None:
    conn = _pool.pop(machine_id, None)
    if conn is not None:
        conn.close()


async def close_all() -> None:
    for conn in list(_pool.values()):
        try:
            conn.close()
        except Exception:
            pass
    _pool.clear()
