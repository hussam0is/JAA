"""SSH connectivity testing."""
import time
import logging
from typing import Optional

import asyncssh

from app.schemas.machine import ConnectivityResult

logger = logging.getLogger(__name__)


async def test_ssh_connectivity(
    hostname: str,
    port: int,
    username: str,
    key_path: Optional[str],
) -> ConnectivityResult:
    start = time.monotonic()
    try:
        connect_kwargs: dict = {
            "host": hostname,
            "port": port,
            "username": username,
            "known_hosts": None,
            "connect_timeout": 10,
        }
        if key_path:
            connect_kwargs["client_keys"] = [key_path]

        async with asyncssh.connect(**connect_kwargs) as conn:
            latency_ms = (time.monotonic() - start) * 1000
            result = await conn.run("echo ok", timeout=5)
            banner = conn.get_extra_info("server_version", "unknown")
            if result.returncode == 0:
                return ConnectivityResult(
                    success=True,
                    latency_ms=round(latency_ms, 2),
                    ssh_banner=banner,
                )
            return ConnectivityResult(success=False, error=f"Remote echo failed: {result.stderr}")
    except asyncssh.DisconnectError as e:
        return ConnectivityResult(success=False, error=f"SSH disconnected: {e}")
    except asyncssh.PermissionDenied:
        return ConnectivityResult(success=False, error="Permission denied — check SSH key / username")
    except OSError as e:
        return ConnectivityResult(success=False, error=f"Network error: {e}")
    except Exception as e:
        return ConnectivityResult(success=False, error=str(e))
