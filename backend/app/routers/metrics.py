from fastapi import APIRouter, Depends, Query
from sqlalchemy import select, distinct
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.metric import Metric
from app.schemas.metric import MetricPoint

router = APIRouter(tags=["metrics"])


@router.get("/jobs/{job_id}/metrics", response_model=list[MetricPoint])
async def get_metrics(
    job_id: str,
    key: str | None = Query(None),
    step_min: int | None = Query(None),
    step_max: int | None = Query(None),
    db: AsyncSession = Depends(get_db),
):
    q = select(Metric).where(Metric.job_id == job_id).order_by(Metric.step.asc(), Metric.id.asc())
    if key:
        q = q.where(Metric.key == key)
    if step_min is not None:
        q = q.where(Metric.step >= step_min)
    if step_max is not None:
        q = q.where(Metric.step <= step_max)
    result = await db.execute(q)
    return result.scalars().all()


@router.get("/jobs/{job_id}/metrics/keys")
async def get_metric_keys(job_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(distinct(Metric.key)).where(Metric.job_id == job_id).order_by(Metric.key)
    )
    return [row[0] for row in result]
