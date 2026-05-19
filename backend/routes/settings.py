from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Optional
from backend.auth import get_current_user, supabase_admin

router = APIRouter(prefix="/api/settings", tags=["settings"])

class SiteSettingsSchema(BaseModel):
    site_name: str
    slug: str
    logo_url: Optional[str] = None
    favicon_url: Optional[str] = None
    primary_color: str
    secondary_color: str
    dark_mode: bool
    footer_text: str

@router.get("/public/{slug}")
def get_public_settings(slug: str):
    """
    Get site settings by slug. Public route used by the white-label portal.
    """
    try:
        response = supabase_admin.table("site_settings").select("*").eq("slug", slug).execute()
        if not response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Settings for this slug not found"
            )
        return response.data[0]
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch public settings: {str(e)}"
        )

@router.get("")
def get_user_settings(user = Depends(get_current_user)):
    """
    Get the authenticated user's site settings.
    """
    try:
        response = supabase_admin.table("site_settings").select("*").eq("user_id", user.id).execute()
        if not response.data:
            # If not exists, insert default site settings
            slug_seed = user.email.split("@")[0] + "-site"
            insert_res = supabase_admin.table("site_settings").insert({
                "user_id": user.id,
                "slug": slug_seed,
                "site_name": f"Hub de {user.email.split('@')[0]}",
                "primary_color": "#2563eb",
                "secondary_color": "#1e293b",
                "dark_mode": True,
                "footer_text": "© 2026 Rebow Affiliate Hub."
            }).execute()
            return insert_res.data[0]
        return response.data[0]
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch user settings: {str(e)}"
        )

@router.put("")
def update_user_settings(payload: SiteSettingsSchema, user = Depends(get_current_user)):
    """
    Update the authenticated user's site settings.
    """
    try:
        # Check slug uniqueness (if it's changing)
        slug_check = supabase_admin.table("site_settings").select("*").eq("slug", payload.slug).neq("user_id", user.id).execute()
        if slug_check.data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Slug is already taken by another portal"
            )

        response = supabase_admin.table("site_settings").update({
            "site_name": payload.site_name,
            "slug": payload.slug,
            "logo_url": payload.logo_url,
            "favicon_url": payload.favicon_url,
            "primary_color": payload.primary_color,
            "secondary_color": payload.secondary_color,
            "dark_mode": payload.dark_mode,
            "footer_text": payload.footer_text,
            "updated_at": "now()"
        }).eq("user_id", user.id).execute()

        if not response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Site settings not found to update"
            )
        return response.data[0]
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update settings: {str(e)}"
        )
