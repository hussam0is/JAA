from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.experiment import Experiment
from app.models.job import Job
from app.schemas.experiment import ExperimentCreate, ExperimentUpdate, ExperimentRead

router = APIRouter(prefix="/experiments", tags=["experiments"])


@router.get("", response_model=list[ExperimentRead])
async def list_experiments(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Experiment).order_by(Experiment.created_at.desc()))
    experiments = result.scalars().all()

    # Attach job counts
    enriched = []
    for exp in experiments:
        count_result = await db.execute(
            select(func.count(Job.id)).where(Job.experiment_id == exp.id)
        )
        job_count = count_result.scalar_one()
        exp_read = ExperimentRead.model_validate(exp)
        exp_read.job_count = job_count
        enriched.append(exp_read)
    return enriched


@router.post("", response_model=ExperimentRead, status_code=201)
async def create_experiment(body: ExperimentCreate, db: AsyncSession = Depends(get_db)):
    exp = Experiment(**body.model_dump())
    db.add(exp)
    await db.commit()
    await db.refresh(exp)
    return ExperimentRead.model_validate(exp)


@router.get("/{exp_id}", response_model=ExperimentRead)
async def get_experiment(exp_id: str, db: AsyncSession = Depends(get_db)):
    exp = await db.get(Experiment, exp_id)
    if not exp:
        raise HTTPException(404, "Experiment not found")
    count_result = await db.execute(select(func.count(Job.id)).where(Job.experiment_id == exp_id))
    job_count = count_result.scalar_one()
    exp_read = ExperimentRead.model_validate(exp)
    exp_read.job_count = job_count
    return exp_read


@router.put("/{exp_id}", response_model=ExperimentRead)
async def update_experiment(exp_id: str, body: ExperimentUpdate, db: AsyncSession = Depends(get_db)):
    exp = await db.get(Experiment, exp_id)
    if not exp:
        raise HTTPException(404, "Experiment not found")
    for field, value in body.model_dump(exclude_none=True).items():
        setattr(exp, field, value)
    await db.commit()
    await db.refresh(exp)
    return ExperimentRead.model_validate(exp)


@router.delete("/{exp_id}", status_code=204)
async def delete_experiment(exp_id: str, db: AsyncSession = Depends(get_db)):
    exp = await db.get(Experiment, exp_id)
    if not exp:
        raise HTTPException(404, "Experiment not found")
    await db.delete(exp)
    await db.commit()


@router.post("/{exp_id}/jobs/{job_id}", status_code=204)
async def assign_job(exp_id: str, job_id: str, db: AsyncSession = Depends(get_db)):
    exp = await db.get(Experiment, exp_id)
    if not exp:
        raise HTTPException(404, "Experiment not found")
    job = await db.get(Job, job_id)
    if not job:
        raise HTTPException(404, "Job not found")
    job.experiment_id = exp_id
    await db.commit()


@router.delete("/{exp_id}/jobs/{job_id}", status_code=204)
async def remove_job(exp_id: str, job_id: str, db: AsyncSession = Depends(get_db)):
    job = await db.get(Job, job_id)
    if not job or job.experiment_id != exp_id:
        raise HTTPException(404, "Job not found in this experiment")
    job.experiment_id = None
    await db.commit()


@router.post("/{exp_id}/compare")
async def compare_jobs(exp_id: str, body: dict, db: AsyncSession = Depends(get_db)):
    """Return aligned metric series across multiple jobs for comparison charts."""
    from app.models.metric import Metric
    from app.schemas.metric import CompareRequest, CompareResponse, MetricSeries

    req = CompareRequest(**body)
    job_ids = req.job_ids

    # Collect metric keys
    from sqlalchemy import distinct
    keys_result = await db.execute(
        select(distinct(Metric.key)).where(Metric.job_id.in_(job_ids))
    )
    all_keys = [row[0] for row in keys_result]
    keys = req.keys if req.keys else all_keys

    series = []
    for job_id in job_ids:
        for key in keys:
            points_result = await db.execute(
                select(Metric).where(Metric.job_id == job_id, Metric.key == key)
                .order_by(Metric.step.asc(), Metric.id.asc())
            )
            points = points_result.scalars().all()
            if points:
                series.append(MetricSeries(
                    key=key,
                    job_id=job_id,
                    points=[{"step": p.step, "value": p.value, "wall_time": p.wall_time} for p in points],
                ))

    return CompareResponse(keys=keys, series=series)
