from datetime import datetime
from pydantic import BaseModel


class ExperimentCreate(BaseModel):
    name: str
    description: str | None = None
    tags: list[str] = []


class ExperimentUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    tags: list[str] | None = None


class ExperimentRead(BaseModel):
    model_config = {"from_attributes": True}

    id: str
    name: str
    description: str | None
    tags: list[str] | None
    created_at: datetime
    updated_at: datetime
    job_count: int = 0
