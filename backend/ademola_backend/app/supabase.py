from typing import Any

import httpx
from fastapi import HTTPException, Request, status

from .settings import Settings


def _headers(request: Request, settings: Settings) -> dict[str, str]:
    authorization = request.headers.get("authorization")
    if not authorization or not settings.supabase_anon_key:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="A valid authenticated session is required.")
    return {
        "Authorization": authorization,
        "apikey": settings.supabase_anon_key,
        "Content-Type": "application/json",
    }


async def select_rows(request: Request, settings: Settings, table: str, owner_id: str, limit: int = 50) -> list[dict[str, Any]]:
    url = f"{settings.supabase_url}/rest/v1/{table}"
    params = {"owner_id": f"eq.{owner_id}", "order": "created_at.desc", "limit": str(limit)}
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(url, headers=_headers(request, settings), params=params)
            response.raise_for_status()
            return response.json()
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Owner data could not be retrieved from Supabase.") from exc


async def insert_row(request: Request, settings: Settings, table: str, row: dict[str, Any]) -> dict[str, Any]:
    url = f"{settings.supabase_url}/rest/v1/{table}"
    headers = {**_headers(request, settings), "Prefer": "return=representation"}
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(url, headers=headers, json=row)
            response.raise_for_status()
            records = response.json()
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Owner data could not be saved to Supabase.") from exc
    if not records:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Supabase did not return the saved record.")
    return records[0]
