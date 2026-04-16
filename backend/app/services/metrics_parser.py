"""
Parse stdout lines from training scripts.

Contract: scripts emit one JSON object per line.
Numeric values in the object become metric points.
The 'step' and 'epoch' keys are reserved.
Non-JSON lines are stored as plain log lines.
"""
import json
import time
import logging
from dataclasses import dataclass, field
from typing import Any

logger = logging.getLogger(__name__)

RESERVED_KEYS = {"step", "epoch", "wall_time"}


@dataclass
class ParsedLine:
    raw_text: str
    is_metrics: bool = False
    metrics: list[dict] = field(default_factory=list)  # [{key, value, step, epoch, wall_time}]


def parse_line(line: str, wall_time: float | None = None) -> ParsedLine:
    """Attempt to parse a single stdout line as a JSON metrics object."""
    text = line.rstrip("\n\r")
    wt = wall_time or time.time()

    try:
        obj = json.loads(text)
        if not isinstance(obj, dict):
            return ParsedLine(raw_text=text)

        step = _int_or_none(obj.get("step"))
        epoch = _int_or_none(obj.get("epoch"))

        numeric_keys = [
            k for k, v in obj.items()
            if k not in RESERVED_KEYS and isinstance(v, (int, float)) and not isinstance(v, bool)
        ]

        if not numeric_keys:
            return ParsedLine(raw_text=text)

        metrics = [
            {"key": k, "value": float(obj[k]), "step": step, "epoch": epoch, "wall_time": wt}
            for k in numeric_keys
        ]
        return ParsedLine(raw_text=text, is_metrics=True, metrics=metrics)

    except (json.JSONDecodeError, ValueError):
        return ParsedLine(raw_text=text)


def _int_or_none(v: Any) -> int | None:
    if v is None:
        return None
    try:
        return int(v)
    except (TypeError, ValueError):
        return None
