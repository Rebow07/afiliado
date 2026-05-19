from config import settings
from supabase import create_client

print(f"Loaded SUPABASE_URL: '{settings.SUPABASE_URL}'")
print(f"Loaded SUPABASE_ANON_KEY: '{settings.SUPABASE_ANON_KEY}'")
print(f"Loaded SUPABASE_SERVICE_ROLE_KEY: '{settings.SUPABASE_SERVICE_ROLE_KEY[:20]}...'")

try:
    url = settings.SUPABASE_URL.replace('/rest/v1/', '').strip()
    client = create_client(url, settings.SUPABASE_ANON_KEY)
    print("SUCCESS: Supabase client created successfully!")
    # Try a simple select to verify it works
    res = client.table("platforms").select("*").execute()
    print("Platforms from DB:", res.data)
except Exception as e:
    print(f"ERROR: {type(e).__name__}: {str(e)}")
