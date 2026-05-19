from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Optional
from datetime import date
from backend.auth import get_current_user, supabase_admin

router = APIRouter(prefix="/api/coupons", tags=["coupons"])

class CouponSchema(BaseModel):
    platform_id: str
    title: str
    code: str
    discount: Optional[str] = None
    url: str
    expiry_date: Optional[date] = None

@router.get("/public/{slug}")
def get_public_coupons(slug: str):
    """
    Get coupons for a public portal by slug.
    """
    try:
        # Find site settings by slug to get user_id
        site_res = supabase_admin.table("site_settings").select("user_id").eq("slug", slug).execute()
        if not site_res.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Portal not found"
            )
        user_id = site_res.data[0]["user_id"]

        # Retrieve coupons
        coupons_res = supabase_admin.table("coupons")\
            .select("*, platforms(name, logo_url)")\
            .eq("user_id", user_id)\
            .execute()
        return coupons_res.data or []
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch public coupons: {str(e)}"
        )

@router.get("")
def get_user_coupons(user = Depends(get_current_user)):
    """
    Get all coupons managed by the authenticated user.
    """
    try:
        response = supabase_admin.table("coupons")\
            .select("*, platforms(name, logo_url)")\
            .eq("user_id", user.id).execute()
        return response.data or []
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch user coupons: {str(e)}"
        )

@router.post("")
def create_coupon(payload: CouponSchema, user = Depends(get_current_user)):
    """
    Create a new coupon.
    """
    try:
        response = supabase_admin.table("coupons").insert({
            "user_id": user.id,
            "platform_id": payload.platform_id,
            "title": payload.title,
            "code": payload.code,
            "discount": payload.discount,
            "url": payload.url,
            "expiry_date": str(payload.expiry_date) if payload.expiry_date else None
        }).execute()
        return response.data[0]
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create coupon: {str(e)}"
        )

@router.put("/{coupon_id}")
def update_coupon(coupon_id: str, payload: CouponSchema, user = Depends(get_current_user)):
    """
    Update a coupon.
    """
    try:
        # Check ownership
        existing = supabase_admin.table("coupons").select("id").eq("id", coupon_id).eq("user_id", user.id).execute()
        if not existing.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Coupon not found or access denied"
            )

        response = supabase_admin.table("coupons").update({
            "platform_id": payload.platform_id,
            "title": payload.title,
            "code": payload.code,
            "discount": payload.discount,
            "url": payload.url,
            "expiry_date": str(payload.expiry_date) if payload.expiry_date else None
        }).eq("id", coupon_id).execute()

        return response.data[0]
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update coupon: {str(e)}"
        )

@router.delete("/{coupon_id}")
def delete_coupon(coupon_id: str, user = Depends(get_current_user)):
    """
    Delete a coupon.
    """
    try:
        # Check ownership
        existing = supabase_admin.table("coupons").select("id").eq("id", coupon_id).eq("user_id", user.id).execute()
        if not existing.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Coupon not found or access denied"
            )

        supabase_admin.table("coupons").delete().eq("id", coupon_id).execute()
        return {"message": "Coupon deleted successfully"}
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to delete coupon: {str(e)}"
        )
