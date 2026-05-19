from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Optional
from backend.auth import get_current_user, supabase_admin

router = APIRouter(prefix="/api/affiliates", tags=["affiliates"])

class AffiliateAccountSchema(BaseModel):
    platform_id: str
    tracking_code: str
    api_url: Optional[str] = None
    client_id: Optional[str] = None
    client_secret: Optional[str] = None
    status: str = "active"

@router.get("")
def get_affiliates(user = Depends(get_current_user)):
    """
    Get all affiliate configurations for the current user.
    """
    try:
        response = supabase_admin.table("affiliate_accounts")\
            .select("*, platforms(name, logo_url, base_url, tracking_parameter)")\
            .eq("user_id", user.id).execute()
        return response.data or []
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch affiliate configurations: {str(e)}"
        )

@router.post("")
def upsert_affiliate(payload: AffiliateAccountSchema, user = Depends(get_current_user)):
    """
    Create or update affiliate settings for a platform.
    """
    try:
        # Check if platform exists
        platform_check = supabase_admin.table("platforms").select("*").eq("id", payload.platform_id).execute()
        if not platform_check.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Platform does not exist"
            )

        # Upsert operation based on user_id + platform_id uniqueness
        # We search first, if exists we update, else we insert
        existing = supabase_admin.table("affiliate_accounts")\
            .select("id")\
            .eq("user_id", user.id)\
            .eq("platform_id", payload.platform_id)\
            .execute()

        if existing.data:
            response = supabase_admin.table("affiliate_accounts").update({
                "tracking_code": payload.tracking_code,
                "api_url": payload.api_url,
                "client_id": payload.client_id,
                "client_secret": payload.client_secret,
                "status": payload.status,
                "updated_at": "now()"
            }).eq("id", existing.data[0]["id"]).execute()
        else:
            response = supabase_admin.table("affiliate_accounts").insert({
                "user_id": user.id,
                "platform_id": payload.platform_id,
                "tracking_code": payload.tracking_code,
                "api_url": payload.api_url,
                "client_id": payload.client_id,
                "client_secret": payload.client_secret,
                "status": payload.status
            }).execute()

        return response.data[0]
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to save affiliate settings: {str(e)}"
        )

@router.delete("/{affiliate_id}")
def delete_affiliate(affiliate_id: str, user = Depends(get_current_user)):
    """
    Remove platform affiliate configurations.
    """
    try:
        # Confirm user owns this affiliate configuration
        existing = supabase_admin.table("affiliate_accounts")\
            .select("id")\
            .eq("id", affiliate_id)\
            .eq("user_id", user.id)\
            .execute()
        if not existing.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Affiliate account settings not found"
            )

        supabase_admin.table("affiliate_accounts").delete().eq("id", affiliate_id).execute()
        return {"message": "Affiliate settings deleted successfully"}
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to delete affiliate settings: {str(e)}"
        )
