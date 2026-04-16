from pydantic import BaseModel


class MetricPoint(BaseModel):
    step: int | None
    epoch: int | None
    wall_time: float | None
    key: str
    value: float


class MetricSeries(BaseModel):
    key: str
    job_id: str
    points: list[dict]  # [{step, value, wall_time}]


class CompareRequest(BaseModel):
    job_ids: list[str]
    keys: list[str] | None = None  # None = all shared keys


class CompareResponse(BaseModel):
    keys: list[str]
    series: list[MetricSeries]


class LogLineRead(BaseModel):
    model_config = {"from_attributes": True}

    id: int
    job_id: str
    seq: int
    wall_time: float | None
    text: str
    is_metrics: bool
