from datetime import datetime
from pydantic import BaseModel, Field


class MachineCreate(BaseModel):
    name: str
    hostname: str
    ssh_port: int = 22
    ssh_user: str
    ssh_key_path: str | None = None
    working_dir: str = "/tmp"


class MachineUpdate(BaseModel):
    name: str | None = None
    hostname: str | None = None
    ssh_port: int | None = None
    ssh_user: str | None = None
    ssh_key_path: str | None = None
    working_dir: str | None = None


class MachineRead(BaseModel):
    model_config = {"from_attributes": True}

    id: str
    name: str
    hostname: str
    ssh_port: int
    ssh_user: str
    ssh_key_path: str | None
    working_dir: str
    status: str
    last_seen_at: datetime | None
    created_at: datetime


class ConnectivityResult(BaseModel):
    success: bool
    latency_ms: float | None = None
    ssh_banner: str | None = None
    error: str | None = None
