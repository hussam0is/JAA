"""
Core SSH job execution engine.

Flow:
  1. submit_job() — creates DB record, fires background task
  2. _run_job() — establishes SSH, streams stdout/stderr, writes metrics/logs to DB, broadcasts via WS
"""
import asyncio
import logging
import time
from datetime import datetime, timezone

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import AsyncSessionLocal
from app.models.job import Job
from app.models.machine import Machine
from app.models.metric import Metric
from app.models.log_line import LogLine
from app.services import ssh_pool
from app.services.metrics_parser import parse_line
from app.config import settings

logger = logging.getLogger(__name__)


# ── Public API ──────────────────────────────────────────────────────────────

async def submit_job(job_id: str) -> None:
    """Kick off a background task to run the job."""
    asyncio.create_task(_run_job(job_id), name=f"job-{job_id}")


async def cancel_job(job_id: str) -> bool:
    """Send SIGTERM to the remote process."""
    async with AsyncSessionLocal() as db:
        job = await db.get(Job, job_id)
        if job is None or job.pid is None:
            return False

        machine = await db.get(Machine, job.machine_id)
        if machine is None:
            return False

        try:
            conn = await ssh_pool.get_connection(
                machine.id, machine.hostname, machine.ssh_port,
                machine.ssh_user, machine.ssh_key_path,
            )
            await conn.run(f"kill -TERM {job.pid}", check=False)
            await _update_job_status(db, job_id, "cancelled")
            await db.commit()
            return True
        except Exception as e:
            logger.error("Cancel failed for job %s: %s", job_id, e)
            return False


# ── Internal execution ───────────────────────────────────────────────────────

async def _run_job(job_id: str) -> None:
    async with AsyncSessionLocal() as db:
        job = await db.get(Job, job_id)
        if job is None:
            logger.error("Job %s not found", job_id)
            return
        machine = await db.get(Machine, job.machine_id)
        if machine is None:
            logger.error("Machine %s not found for job %s", job.machine_id, job_id)
            await _fail_job(db, job_id, "Machine not found")
            return

    try:
        conn = await ssh_pool.get_connection(
            machine.id, machine.hostname, machine.ssh_port,
            machine.ssh_user, machine.ssh_key_path,
        )
    except Exception as e:
        async with AsyncSessionLocal() as db:
            await _fail_job(db, job_id, f"SSH connection failed: {e}")
        return

    # Upload config file if needed
    if job.config_file_remote and job.config_json:
        try:
            async with conn.start_sftp_client() as sftp:
                async with sftp.open(job.config_file_remote, "w") as f:
                    await f.write(job.config_json)
        except Exception as e:
            async with AsyncSessionLocal() as db:
                await _fail_job(db, job_id, f"Config upload failed: {e}")
            return

    # Substitute {config_path} in command
    command = job.command
    if job.config_file_remote:
        command = command.replace("{config_path}", job.config_file_remote)

    # Start remote process
    try:
        process = await conn.create_process(
            command,
            cwd=machine.working_dir,
            stderr=asyncssh.STDOUT,  # merge stderr into stdout
        )
    except Exception as e:
        async with AsyncSessionLocal() as db:
            await _fail_job(db, job_id, f"Process launch failed: {e}")
        return

    # Update status to running
    async with AsyncSessionLocal() as db:
        await db.execute(
            update(Job).where(Job.id == job_id).values(
                status="running",
                started_at=datetime.now(timezone.utc),
            )
        )
        await db.commit()

    await _broadcast_status(job_id, "running")

    # Stream stdout
    metrics_buffer: list[dict] = []
    logs_buffer: list[dict] = []
    seq_counter = [0]
    last_flush = [time.monotonic()]

    async def flush_buffers(db: AsyncSession) -> None:
        if metrics_buffer:
            db.add_all([
                Metric(
                    job_id=job_id,
                    key=m["key"],
                    value=m["value"],
                    step=m.get("step"),
                    epoch=m.get("epoch"),
                    wall_time=m.get("wall_time"),
                )
                for m in metrics_buffer
            ])
            metrics_buffer.clear()
        if logs_buffer:
            db.add_all([
                LogLine(
                    job_id=job_id,
                    seq=ll["seq"],
                    text=ll["text"],
                    wall_time=ll.get("wall_time"),
                    is_metrics=ll.get("is_metrics", False),
                )
                for ll in logs_buffer
            ])
            logs_buffer.clear()
        await db.commit()

    async for line in process.stdout:
        wt = time.time()
        parsed = parse_line(line, wall_time=wt)

        seq = seq_counter[0]
        seq_counter[0] += 1

        logs_buffer.append({"seq": seq, "text": parsed.raw_text, "wall_time": wt, "is_metrics": parsed.is_metrics})

        if parsed.is_metrics:
            metrics_buffer.extend(parsed.metrics)
            # Broadcast live via WS
            await _broadcast_metrics(job_id, parsed.metrics)

        # Broadcast log line
        await _broadcast_log(job_id, seq, parsed.raw_text, wt)

        # Periodic flush
        now = time.monotonic()
        if (len(metrics_buffer) >= settings.metrics_flush_batch_size or
                now - last_flush[0] >= settings.metrics_flush_interval_seconds):
            async with AsyncSessionLocal() as db:
                await flush_buffers(db)
            last_flush[0] = now

    # Final flush
    async with AsyncSessionLocal() as db:
        await flush_buffers(db)

    exit_code = process.exit_status
    final_status = "completed" if exit_code == 0 else "failed"

    async with AsyncSessionLocal() as db:
        await db.execute(
            update(Job).where(Job.id == job_id).values(
                status=final_status,
                exit_code=exit_code,
                finished_at=datetime.now(timezone.utc),
            )
        )
        await db.commit()

    await _broadcast_status(job_id, final_status, exit_code=exit_code)
    logger.info("Job %s finished with status=%s exit_code=%s", job_id, final_status, exit_code)


async def _fail_job(db: AsyncSession, job_id: str, reason: str) -> None:
    logger.error("Job %s failed: %s", job_id, reason)
    await db.execute(
        update(Job).where(Job.id == job_id).values(
            status="failed",
            finished_at=datetime.now(timezone.utc),
        )
    )
    await db.commit()
    await _broadcast_status(job_id, "failed", error=reason)


async def _update_job_status(db: AsyncSession, job_id: str, status: str) -> None:
    await db.execute(update(Job).where(Job.id == job_id).values(status=status))


# ── WS broadcast helpers ─────────────────────────────────────────────────────
# These are late-imported to avoid circular imports.

async def _broadcast_status(job_id: str, status: str, exit_code: int | None = None, error: str | None = None) -> None:
    from app.ws.manager import manager
    payload: dict = {"status": status}
    if exit_code is not None:
        payload["exit_code"] = exit_code
    if error:
        payload["error"] = error
    await manager.broadcast(job_id, {"type": "status", "job_id": job_id, "payload": payload})


async def _broadcast_metrics(job_id: str, metrics: list[dict]) -> None:
    from app.ws.manager import manager
    for m in metrics:
        await manager.broadcast(job_id, {"type": "metrics", "job_id": job_id, "payload": m})


async def _broadcast_log(job_id: str, seq: int, text: str, wall_time: float) -> None:
    from app.ws.manager import manager
    await manager.broadcast(job_id, {"type": "log", "job_id": job_id, "payload": {"seq": seq, "text": text, "wall_time": wall_time}})


# Fix missing import
import asyncssh  # noqa: E402
