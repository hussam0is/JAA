import uuid
from datetime import datetime, timezone
from sqlalchemy import String, Integer, Float, DateTime, ForeignKey, JSON, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def _now():
    return datetime.now(timezone.utc)


class Job(Base):
    __tablename__ = "jobs"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    experiment_id: Mapped[str | None] = mapped_column(String, ForeignKey("experiments.id", ondelete="SET NULL"), nullable=True)
    machine_id: Mapped[str] = mapped_column(String, ForeignKey("machines.id", ondelete="RESTRICT"), nullable=False)
    name: Mapped[str] = mapped_column(String, nullable=False)
    job_type: Mapped[str] = mapped_column(String, nullable=False, default="training")  # training/evaluation
    framework: Mapped[str] = mapped_column(String, nullable=False, default="custom")
    command: Mapped[str] = mapped_column(Text, nullable=False)
    config_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    config_file_remote: Mapped[str | None] = mapped_column(String, nullable=True)
    metrics_source: Mapped[str] = mapped_column(String, default="stdout")  # stdout/tensorboard/both
    tb_logdir: Mapped[str | None] = mapped_column(String, nullable=True)
    status: Mapped[str] = mapped_column(String, default="pending")  # pending/queued/running/completed/failed/cancelled
    exit_code: Mapped[int | None] = mapped_column(Integer, nullable=True)
    pid: Mapped[int | None] = mapped_column(Integer, nullable=True)
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    tags: Mapped[list | None] = mapped_column(JSON, nullable=True, default=list)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    machine: Mapped["Machine"] = relationship("Machine", back_populates="jobs")  # type: ignore[name-defined]
    experiment: Mapped["Experiment | None"] = relationship("Experiment", back_populates="jobs")  # type: ignore[name-defined]
    metrics: Mapped[list["Metric"]] = relationship("Metric", back_populates="job", cascade="all, delete-orphan")  # type: ignore[name-defined]
    log_lines: Mapped[list["LogLine"]] = relationship("LogLine", back_populates="job", cascade="all, delete-orphan")  # type: ignore[name-defined]
