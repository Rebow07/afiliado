from fastapi import APIRouter, Depends, HTTPException, status
from backend.auth import get_current_user, supabase_admin
from collections import defaultdict
from datetime import datetime, timedelta

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])

@router.get("/stats")
def get_dashboard_stats(user = Depends(get_current_user)):
    """
    Get dashboard metrics, charts, and recent activity log.
    """
    try:
        # Retrieve all user's generated links
        links_res = supabase_admin.table("generated_links")\
            .select("id, user_id, platform_id, original_url, affiliate_url, clicks, created_at, platforms(name, logo_url)")\
            .eq("user_id", user.id)\
            .execute()
        
        links = links_res.data or []
        
        # Calculate general KPIs
        total_links = len(links)
        total_clicks = sum(link.get("clicks", 0) for link in links)
        
        # Count user's configured/active platforms
        affiliate_res = supabase_admin.table("affiliate_accounts")\
            .select("id")\
            .eq("user_id", user.id)\
            .eq("status", "active")\
            .execute()
        active_platforms_count = len(affiliate_res.data or [])

        # Click stats per platform
        platform_clicks = defaultdict(int)
        platform_links = defaultdict(int)
        for link in links:
            plat_name = link.get("platforms", {}).get("name", "Outro") if link.get("platforms") else "Outro"
            platform_clicks[plat_name] += link.get("clicks", 0)
            platform_links[plat_name] += 1
            
        platform_chart_data = [
            {"name": name, "clicks": clicks, "links": platform_links[name]} 
            for name, clicks in platform_clicks.items()
        ]

        # Click trends over time (last 7 days)
        # Seed last 7 days
        today = datetime.utcnow().date()
        date_clicks = { (today - timedelta(days=i)).strftime("%Y-%m-%d"): 0 for i in range(6, -1, -1) }
        date_links = { (today - timedelta(days=i)).strftime("%Y-%m-%d"): 0 for i in range(6, -1, -1) }
        
        for link in links:
            created_str = link.get("created_at")
            if created_str:
                created_date = datetime.fromisoformat(created_str.replace("Z", "+00:00")).date()
                date_key = created_date.strftime("%Y-%m-%d")
                if date_key in date_clicks:
                    date_clicks[date_key] += link.get("clicks", 0)
                    date_links[date_key] += 1

        trends_chart_data = [
            {"date": date, "clicks": date_clicks[date], "links": date_links[date]}
            for date in sorted(date_clicks.keys())
        ]

        # Recent activity (last 10 links)
        sorted_links = sorted(links, key=lambda x: x.get("created_at", ""), reverse=True)
        recent_links = sorted_links[:10]
        
        # Extract clean data for recent links
        formatted_recent = []
        for rl in recent_links:
            formatted_recent.append({
                "id": rl["id"],
                "platform": rl.get("platforms", {}).get("name", "Unknown"),
                "original_url": rl["original_url"],
                "affiliate_url": rl["affiliate_url"],
                "clicks": rl["clicks"],
                "created_at": rl["created_at"]
            })

        return {
            "kpis": {
                "total_links": total_links,
                "total_clicks": total_clicks,
                "active_platforms": active_platforms_count,
                "average_ctr": round((total_clicks / total_links * 100), 1) if total_links > 0 else 0.0
            },
            "platform_distribution": platform_chart_data,
            "trends": trends_chart_data,
            "recent_links": formatted_recent
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch dashboard statistics: {str(e)}"
        )
