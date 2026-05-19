from fastapi import APIRouter, Depends, HTTPException, status, Query
from fastapi.responses import RedirectResponse
from pydantic import BaseModel
from typing import Optional
from urllib.parse import urlparse, urlunparse, parse_qsl, urlencode
import urllib.request
import re
import requests
from backend.auth import get_current_user, supabase_admin
from backend.config import settings

router = APIRouter(prefix="/api/links", tags=["links"])

class LinkGenerateSchema(BaseModel):
    original_url: str
    slug: Optional[str] = None  # If public portal generates it

def scrape_product_info(url: str) -> dict:
    """
    Scrapes product metadata (title, image, price) from OpenGraph headers
    and specific selector patterns without requiring heavy libraries.
    """
    try:
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7'
        }
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=5) as response:
            html = response.read().decode('utf-8', errors='ignore')
            
            # Find og:title
            title_match = re.search(r'<meta[^>]*property=["\']og:title["\'][^>]*content=["\']([^"\']*)["\']', html)
            if not title_match:
                title_match = re.search(r'<meta[^>]*content=["\']([^"\']*)["\'][^>]*property=["\']og:title["\']', html)
            title = title_match.group(1) if title_match else None
            
            if not title:
                html_title_match = re.search(r'<title>([^<]*)</title>', html, re.IGNORECASE)
                title = html_title_match.group(1) if html_title_match else "Produto"

            # Find og:image
            image_match = re.search(r'<meta[^>]*property=["\']og:image["\'][^>]*content=["\']([^"\']*)["\']', html)
            if not image_match:
                image_match = re.search(r'<meta[^>]*content=["\']([^"\']*)["\'][^>]*property=["\']og:image["\']', html)
            image_url = image_match.group(1) if image_match else None

            # Find price
            price = None
            price_match = re.search(r'<meta[^>]*property=["\']product:price:amount["\'][^>]*content=["\']([^"\']*)["\']', html)
            if not price_match:
                price_match = re.search(r'<meta[^>]*content=["\']([^"\']*)["\'][^>]*property=["\']product:price:amount["\']', html)
            if price_match:
                price = f"R$ {price_match.group(1)}"

            # Mercado Livre specific scraping fallback
            if not price and "mercadolivre.com.br" in url:
                ml_price_match = re.search(r'<meta[^>]*itemprop=["\']price["\'][^>]*content=["\']([^"\']*)["\']', html)
                if ml_price_match:
                    price = f"R$ {ml_price_match.group(1)}"
                else:
                    ml_fraction = re.search(r'<span class="andes-money-amount__fraction"[^>]*>([^<]*)</span>', html)
                    if ml_fraction:
                        price = f"R$ {ml_fraction.group(1)}"
            
            # Clean title formatting
            if title:
                title = title.strip()
                title = title.replace("&quot;", '"').replace("&amp;", "&").replace("&#39;", "'")
                
            return {
                "title": title,
                "image_url": image_url,
                "price": price
            }
    except Exception as e:
        print(f"Scraping error: {e}")
        return {
            "title": "Produto",
            "image_url": None,
            "price": "Confira no site"
        }

def generate_ml_link(client_id: str, client_secret: str, affiliate_id: str, original_url: str) -> Optional[str]:
    """
    Calls the official Mercado Livre API to generate a shortened meli.la affiliate link.
    """
    try:
        # 1. OAuth client credentials flow
        token_url = "https://api.mercadolibre.com/oauth/token"
        headers = {
            "Accept": "application/json",
            "Content-Type": "application/x-www-form-urlencoded"
        }
        data = {
            "grant_type": "client_credentials",
            "client_id": client_id.strip(),
            "client_secret": client_secret.strip()
        }
        res = requests.post(token_url, data=data, headers=headers, timeout=5)
        if res.status_code != 200:
            print(f"ML OAuth token request failed: {res.text}")
            return None
        
        token_data = res.json()
        access_token = token_data.get("access_token")
        if not access_token:
            return None
            
        # 2. Call link shortener / link conversion API
        link_url = "https://api.mercadolibre.com/affiliates/links"
        link_headers = {
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json"
        }
        link_body = {
            "link": original_url,
            "affiliate_id": affiliate_id.strip()
        }
        link_res = requests.post(link_url, json=link_body, headers=link_headers, timeout=5)
        if link_res.status_code != 200:
            print(f"ML Affiliate Link creation failed: {link_res.text}")
            return None
            
        link_data = link_res.json()
        # Returns shortened "https://meli.la/..." or long trackable URL
        return link_data.get("short_link") or link_data.get("long_link")
    except Exception as e:
        print(f"ML API link generation error: {e}")
        return None

def append_tracking_param(url: str, param_name: str, param_value: str) -> str:
    """
    Appends or replaces a tracking parameter in a URL cleanly.
    """
    try:
        u = urlparse(url)
        # Ensure scheme is present
        scheme = u.scheme if u.scheme else "https"
        netloc = u.netloc
        path = u.path
        
        # If no netloc (e.g. pasted without http), reparse with scheme
        if not netloc:
            u = urlparse(f"https://{url}")
            scheme = u.scheme
            netloc = u.netloc
            path = u.path

        query_dict = dict(parse_qsl(u.query))
        query_dict[param_name] = param_value
        new_query = urlencode(query_dict)
        return urlunparse((scheme, netloc, path, u.params, new_query, u.fragment))
    except Exception:
        return url

@router.post("/generate")
def generate_link(payload: LinkGenerateSchema, user = Depends(get_current_user)):
    """
    Generate affiliate link for the authenticated user.
    """
    return process_link_generation(payload.original_url, user_id=user.id)

@router.post("/generate-public")
def generate_link_public(payload: LinkGenerateSchema):
    """
    Generate affiliate link for public white-label landing pages.
    Requires slug to determine the portal owner's tracking credentials.
    """
    if not payload.slug:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Portal slug is required for public generation"
        )
    
    # Resolve user_id from slug
    site_res = supabase_admin.table("site_settings").select("user_id").eq("slug", payload.slug).execute()
    if not site_res.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Branded portal not found"
        )
    owner_user_id = site_res.data[0]["user_id"]
    
    return process_link_generation(payload.original_url, user_id=owner_user_id)

def process_link_generation(original_url: str, user_id: str):
    try:
        # Determine platform based on URL
        parsed_url = urlparse(original_url)
        domain = parsed_url.netloc.lower() or original_url.lower()

        # Get all platforms
        platforms_res = supabase_admin.table("platforms").select("*").eq("status", "active").execute()
        platforms = platforms_res.data or []

        matched_platform = None
        for plat in platforms:
            if plat["base_url"] in domain:
                matched_platform = plat
                break

        if not matched_platform:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="URL matches no supported or active affiliate platform"
            )

        # Retrieve the user's tracking credentials for this platform
        affiliate_res = supabase_admin.table("affiliate_accounts")\
            .select("*")\
            .eq("user_id", user_id)\
            .eq("platform_id", matched_platform["id"])\
            .eq("status", "active")\
            .execute()

        if not affiliate_res.data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Affiliate tracking code not configured for platform '{matched_platform['name']}' on this portal."
            )

        tracking_code = affiliate_res.data[0]["tracking_code"]
        tracking_param = matched_platform["tracking_parameter"]

        # Generate affiliate link
        affiliate_url = None

        # Check if platform is Mercado Livre and try API generation
        if matched_platform["name"].lower() == "mercado livre":
            ml_client_id = affiliate_res.data[0].get("client_id")
            ml_client_secret = affiliate_res.data[0].get("client_secret")
            ml_affiliate_id = tracking_code
            
            # Fallback to system env credentials if db is empty
            if not ml_client_id or not ml_client_secret:
                ml_client_id = settings.ML_APP_ID
                ml_client_secret = settings.ML_CLIENT_SECRET
                ml_affiliate_id = tracking_code or settings.ML_AFFILIATE_ID
                
            if ml_client_id and ml_client_secret and ml_affiliate_id:
                affiliate_url = generate_ml_link(ml_client_id, ml_client_secret, ml_affiliate_id, original_url)

        # Default fallback to query parameter insertion
        if not affiliate_url:
            affiliate_url = append_tracking_param(original_url, tracking_param, tracking_code)

        # Scrap product metadata
        meta = scrape_product_info(original_url)

        # Record generated link (only columns that exist in the DB table)
        inserted_link = supabase_admin.table("generated_links").insert({
            "user_id": user_id,
            "platform_id": matched_platform["id"],
            "original_url": original_url,
            "affiliate_url": affiliate_url,
            "clicks": 0
        }).execute()
        link_data = inserted_link.data[0]

        return {
            "id": link_data["id"],
            "platform_name": matched_platform["name"],
            "original_url": original_url,
            "affiliate_url": affiliate_url,
            "tracking_url": f"/api/links/go/{link_data['id']}",
            "title": meta.get("title", "Produto"),
            "image_url": meta.get("image_url"),
            "price": meta.get("price", "Confira no site")
        }

    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate affiliate link: {str(e)}"
        )

@router.get("/public-links/{slug}")
def get_public_links(slug: str, limit: int = 12):
    """
    Get recently generated affiliate links for a portal slug.
    """
    try:
        # Resolve user_id from slug
        site_res = supabase_admin.table("site_settings").select("user_id").eq("slug", slug).execute()
        if not site_res.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Branded portal not found"
            )
        owner_user_id = site_res.data[0]["user_id"]

        response = supabase_admin.table("generated_links")\
            .select("id, user_id, platform_id, original_url, affiliate_url, clicks, created_at, platforms(name, logo_url)")\
            .eq("user_id", owner_user_id)\
            .order("created_at", desc=True)\
            .limit(limit)\
            .execute()

        items = []
        for item in (response.data or []):
            items.append({
                "id": item["id"],
                "title": "Produto",
                "image_url": None,
                "price": "Confira no site",
                "affiliate_url": item["affiliate_url"],
                "tracking_url": f"/api/links/go/{item['id']}",
                "platform_name": item.get("platforms", {}).get("name") if item.get("platforms") else "Plataforma",
                "created_at": item["created_at"]
            })
        return items
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e)
        )

@router.get("/go/{link_id}")
def redirect_to_affiliate(link_id: str):
    """
    Public redirect endpoint. Increments click count and redirects user to affiliate link.
    """
    try:
        # Retrieve the generated link details
        link_res = supabase_admin.table("generated_links").select("affiliate_url, clicks").eq("id", link_id).execute()
        if not link_res.data:
            return HTMLResponse(content="<h1>Link not found</h1>", status_code=404)
        
        link = link_res.data[0]
        new_clicks = link.get("clicks", 0) + 1

        # Async or direct update click counter
        supabase_admin.table("generated_links").update({"clicks": new_clicks}).eq("id", link_id).execute()

        # Redirect client to affiliate destination
        return RedirectResponse(url=link["affiliate_url"], status_code=status.HTTP_307_TEMPORARY_REDIRECT)
    except Exception as e:
        # Fallback to plain error
        return RedirectResponse(url="/", status_code=status.HTTP_307_TEMPORARY_REDIRECT)
