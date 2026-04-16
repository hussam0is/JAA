from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.machine import Machine
from app.schemas.machine import MachineCreate, MachineUpdate, MachineRead, ConnectivityResult
from app.services.connectivity import test_ssh_connectivity

router = APIRouter(prefix="/machines", tags=["machines"])


@router.get("", response_model=list[MachineRead])
async def list_machines(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Machine).order_by(Machine.created_at.desc()))
    return result.scalars().all()


@router.post("", response_model=MachineRead, status_code=201)
async def create_machine(body: MachineCreate, db: AsyncSession = Depends(get_db)):
    machine = Machine(**body.model_dump())
    db.add(machine)
    await db.commit()
    await db.refresh(machine)
    return machine


@router.get("/{machine_id}", response_model=MachineRead)
async def get_machine(machine_id: str, db: AsyncSession = Depends(get_db)):
    machine = await db.get(Machine, machine_id)
    if not machine:
        raise HTTPException(404, "Machine not found")
    return machine


@router.put("/{machine_id}", response_model=MachineRead)
async def update_machine(machine_id: str, body: MachineUpdate, db: AsyncSession = Depends(get_db)):
    machine = await db.get(Machine, machine_id)
    if not machine:
        raise HTTPException(404, "Machine not found")
    for field, value in body.model_dump(exclude_none=True).items():
        setattr(machine, field, value)
    await db.commit()
    await db.refresh(machine)
    return machine


@router.delete("/{machine_id}", status_code=204)
async def delete_machine(machine_id: str, db: AsyncSession = Depends(get_db)):
    machine = await db.get(Machine, machine_id)
    if not machine:
        raise HTTPException(404, "Machine not found")
    await db.delete(machine)
    await db.commit()


@router.post("/{machine_id}/test", response_model=ConnectivityResult)
async def test_machine(machine_id: str, db: AsyncSession = Depends(get_db)):
    machine = await db.get(Machine, machine_id)
    if not machine:
        raise HTTPException(404, "Machine not found")

    result = await test_ssh_connectivity(
        machine.hostname, machine.ssh_port, machine.ssh_user, machine.ssh_key_path
    )

    machine.status = "online" if result.success else "offline"
    machine.last_seen_at = datetime.now(timezone.utc)
    await db.commit()

    return result
