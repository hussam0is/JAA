import json
from pathlib import Path

from fastapi import APIRouter, HTTPException

router = APIRouter(prefix="/frameworks", tags=["frameworks"])

TEMPLATES_DIR = Path(__file__).parent.parent / "framework_templates"


def _load_templates() -> list[dict]:
    templates = []
    for path in sorted(TEMPLATES_DIR.glob("*.json")):
        with open(path) as f:
            templates.append(json.load(f))
    return templates


@router.get("")
async def list_frameworks():
    return _load_templates()


@router.get("/{framework_id}")
async def get_framework(framework_id: str):
    path = TEMPLATES_DIR / f"{framework_id}.json"
    if not path.exists():
        raise HTTPException(404, f"Framework template '{framework_id}' not found")
    with open(path) as f:
        return json.load(f)
