from fastapi import HTTPException, Security, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from supabase import create_client, Client
from backend.config import settings

# Initialize Supabase clients
# Clean and extract standard Supabase URL
supabase_url = settings.SUPABASE_URL.replace('/rest/v1/', '').replace('/rest/v1', '').strip()
supabase_client: Client = create_client(supabase_url, settings.SUPABASE_SERVICE_ROLE_KEY)
supabase_admin: Client = supabase_client

security = HTTPBearer()

async def get_current_user(credentials: HTTPAuthorizationCredentials = Security(security)):
    """
    FastAPI dependency to retrieve the authenticated user from the Supabase JWT.
    """
    token = credentials.credentials
    try:
        # Get user details from Supabase using the token
        res = supabase_client.auth.get_user(token)
        if not res or not res.user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired token"
            )
        return res.user
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Authentication failed: {str(e)}"
        )
