from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.job import Job
from app.models.log_line import LogLine
from app.schemas.job import JobCreate, JobUpdate, JobRead, JobListItem
from app.schemas.metric import LogLineRead
from app.services.job_runner import submit_job, cancel_job

router = APIRouter(prefix="/jobs", tags=["jobs"])


@router.get("", response_model=list[JobListItem])
async def list_jobs(
    status: str | None = Query(None),
    experiment_id: str | None = Query(None),
    machine_id: str | None = Query(None),
    framework: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
):
    q = select(Job).order_by(Job.created_at.desc())
    if status:
        q = q.where(Job.status == status)
    if experiment_id:
        q = q.where(Job.experiment_id == experiment_id)
    if machine_id:
        q = q.where(Job.machine_id == machine_id)
    if framework:
        q = q.where(Job.framework == framework)
    result = await db.execute(q)
    return result.scalars().all()


@router.post("", response_model=JobRead, status_code=201)
async def create_job(body: JobCreate, db: AsyncSession = Depends(get_db)):
    job = Job(**body.model_dump())
    db.add(job)
    await db.commit()
    await db.refresh(job)
    # Fire background task
    await submit_job(job.id)
    return job


@router.get("/{job_id}", response_model=JobRead)
async def get_job(job_id: str, db: AsyncSession = Depends(get_db)):
    job = await db.get(Job, job_id)
    if not job:
        raise HTTPException(404, "Job not found")
    return job


@router.put("/{job_id}", response_model=JobRead)
async def update_job(job_id: str, body: JobUpdate, db: AsyncSession = Depends(get_db)):
    job = await db.get(Job, job_id)
    if not job:
        raise HTTPException(404, "Job not found")
    for field, value in body.model_dump(exclude_none=True).items():
        setattr(job, field, value)
    await db.commit()
    await db.refresh(job)
    return job


@router.delete("/{job_id}", status_code=204)
async def delete_job(job_id: str, db: AsyncSession = Depends(get_db)):
    job = await db.get(Job, job_id)
    if not job:
        raise HTTPException(404, "Job not found")
    await db.delete(job)
    await db.commit()


@router.post("/{job_id}/cancel")
async def cancel(job_id: str, db: AsyncSession = Depends(get_db)):
    job = await db.get(Job, job_id)
    if not job:
        raise HTTPException(404, "Job not found")
    success = await cancel_job(job_id)
    return {"success": success}


@router.post("/{job_id}/resubmit", response_model=JobRead, status_code=201)
async def resubmit(job_id: str, db: AsyncSession = Depends(get_db)):
    original = await db.get(Job, job_id)
    if not original:
        raise HTTPException(404, "Job not found")
    new_job = Job(
        name=f"{original.name} (resubmit)",
        machine_id=original.machine_id,
        experiment_id=original.experiment_id,
        job_type=original.job_type,
        framework=original.framework,
        command=original.command,
        config_json=original.config_json,
        config_file_remote=original.config_file_remote,
        metrics_source=original.metrics_source,
        tb_logdir=original.tb_logdir,
        tags=original.tags,
        notes=original.notes,
    )
    db.add(new_job)
    await db.commit()
    await db.refresh(new_job)
    await submit_job(new_job.id)
    return new_job


@router.get("/{job_id}/logs", response_model=list[LogLineRead])
async def get_logs(
    job_id: str,
    offset: int = Query(0, ge=0),
    limit: int = Query(200, ge=1, le=1000),
    after_seq: int | None = Query(None),
    db: AsyncSession = Depends(get_db),
):
    q = select(LogLine).where(LogLine.job_id == job_id).order_by(LogLine.seq.asc())
    if after_seq is not None:
        q = q.where(LogLine.seq > after_seq)
    q = q.offset(offset).limit(limit)
    result = await db.execute(q)
    return result.scalars().all()
