from typing import Annotated

import httpx
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from .settings import Settings, get_settings

bearer_scheme = HTTPBearer(auto_error=False)


async def require_owner(
    request: Request,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> dict[str, str]:
    if not settings.supabase_auth_configured or not settings.owner_policy_configured:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Owner authentication is not configured on this backend.")
    if not credentials or credentials.scheme.lower() != "bearer":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="A Supabase bearer token is required.")

    endpoint = f"{settings.supabase_url}/auth/v1/user"
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            response = await client.get(endpoint, headers={"Authorization": f"Bearer {credentials.credentials}", "apikey": settings.supabase_anon_key})
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Supabase authentication could not be reached.") from exc

    if response.status_code != status.HTTP_200_OK:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="The Supabase session is invalid or expired.")
    payload = response.json()
    email = str(payload.get("email") or "").strip().lower()
    if email != settings.owner_email:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This Central Commander endpoint is restricted to the configured owner.")

    request.state.owner_id = payload.get("id")
    request.state.owner_email = email
    return {"id": str(payload.get("id")), "email": email}
