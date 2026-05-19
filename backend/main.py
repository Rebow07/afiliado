import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.routes import settings, platforms, affiliates, coupons, links, dashboard

app = FastAPI(
    title="Rebow Affiliate Hub API",
    description="White-Label SaaS Backend for Multi-Affiliate link generation & customization.",
    version="1.0.0"
)

# CORS configurations to allow frontend connections
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For local development, allow all. Configure properly in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include sub-routers
app.include_router(settings.router)
app.include_router(platforms.router)
app.include_router(affiliates.router)
app.include_router(coupons.router)
app.include_router(links.router)
app.include_router(dashboard.router)

@app.get("/api/health")
def health_check():
    """
    Health check route to verify backend is up and running.
    """
    return {
        "status": "healthy",
        "service": "Rebow Affiliate Hub API",
        "version": "1.0.0"
    }

if __name__ == "__main__":
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
