from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Optional, List
from backend.auth import get_current_user, supabase_admin

router = APIRouter(prefix="/api/platforms", tags=["platforms"])

class PlatformSchema(BaseModel):
    name: str
    logo_url: Optional[str] = None
    base_url: str
    tracking_parameter: str
    status: str = "active"

def is_admin(user):
    try:
        profile = supabase_admin.table("profiles").select("role").eq("id", user.id).execute()
        if not profile.data or profile.data[0].get("role") != "admin":
            return False
        return True
    except Exception:
        return False

@router.get("")
def get_platforms():
    """
    Get all platforms (public route).
    """
    try:
        response = supabase_admin.table("platforms").select("*").execute()
        return response.data or []
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch platforms: {str(e)}"
        )

@router.post("")
def create_platform(payload: PlatformSchema, user = Depends(get_current_user)):
    """
    Create a new platform (Admin only).
    """
    if not is_admin(user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin privileges required"
        )
    try:
        response = supabase_admin.table("platforms").insert({
            "name": payload.name,
            "logo_url": payload.logo_url,
            "base_url": payload.base_url,
            "tracking_parameter": payload.tracking_parameter,
            "status": payload.status
        }).execute()
        return response.data[0]
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create platform: {str(e)}"
        )

@router.put("/{platform_id}")
def update_platform(platform_id: str, payload: PlatformSchema, user = Depends(get_current_user)):
    """
    Update a platform (Admin only).
    """
    if not is_admin(user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin privileges required"
        )
    try:
        response = supabase_admin.table("platforms").update({
            "name": payload.name,
            "logo_url": payload.logo_url,
            "base_url": payload.base_url,
            "tracking_parameter": payload.tracking_parameter,
            "status": payload.status
        }).eq("id", platform_id).execute()
        if not response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Platform not found"
            )
        return response.data[0]
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update platform: {str(e)}"
        )

@router.delete("/{platform_id}")
def delete_platform(platform_id: str, user = Depends(get_current_user)):
    """
    Delete a platform (Admin only).
    """
    if not is_admin(user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin privileges required"
        )
    try:
        response = supabase_admin.table("platforms").delete().eq("id", platform_id).execute()
        return {"message": "Platform deleted successfully"}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to delete platform: {str(e)}"
        )
