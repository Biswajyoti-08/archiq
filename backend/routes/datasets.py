"""
GET    /api/datasets        — list datasets
DELETE /api/datasets/{name} — forget a dataset

Uses cognee v1.0 API:
  cognee.datasets.list_datasets() — documented, returns list of dataset objects
  cognee.forget(dataset=name)     — v1.0 lifecycle verb for removal
"""
import cognee
from fastapi import APIRouter, HTTPException

router = APIRouter()


@router.get("")
async def list_datasets():
    try:
        datasets = await cognee.datasets.list_datasets()
        result = []
        for ds in (datasets or []):
            name = ds.name if hasattr(ds, "name") else ds.get("name", str(ds))
            result.append({"name": name})
        return {"datasets": result}
    except Exception as e:
        print(f"[datasets] list failed: {e}")
        return {"datasets": [{"name": "codebase"}]}


@router.delete("/{dataset_name}")
async def forget_dataset(dataset_name: str):
    """Uses cognee.forget() — the v1.0 lifecycle verb."""
    try:
        await cognee.forget(dataset=dataset_name)
        return {"deleted": dataset_name}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))