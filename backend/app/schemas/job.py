from datetime import datetime
from pydantic import BaseModel


class JobCreate(BaseModel):
    name: str
    machine_id: str
    experiment_id: str | None = None
    job_type: str = "training"  # training/evaluation
    framework: str = "custom"
    command: str
    config_json: str | None = None
    config_file_remote: str | None = None
    metrics_source: str = "stdout"  # stdout/tensorboard/both
    tb_logdir: str | None = None
    tags: list[str] = []
    notes: str | None = None


class JobUpdate(BaseModel):
    name: str | None = None
    experiment_id: str | None = None
    tags: list[str] | None = None
    notes: str | None = None


class JobRead(BaseModel):
    model_config = {"from_attributes": True}

    id: str
    experiment_id: str | None
    machine_id: str
    name: str
    job_type: str
    framework: str
    command: str
    config_json: str | None
    config_file_remote: str | None
    metrics_source: str
    tb_logdir: str | None
    status: str
    exit_code: int | None
    pid: int | None
    started_at: datetime | None
    finished_at: datetime | None
    created_at: datetime
    tags: list[str] | None
    notes: str | None


class JobListItem(BaseModel):
    model_config = {"from_attributes": True}

    id: str
    name: str
    job_type: str
    framework: str
    status: str
    machine_id: str
    experiment_id: str | None
    created_at: datetime
    started_at: datetime | None
    finished_at: datetime | None
