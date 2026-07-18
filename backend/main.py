import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

# Database initialization
from database.db import engine, Base
from database import models

# Import API routes
from api.auth import router as auth_router
from api.transactions import router as transactions_router
from api.agents import router as agents_router
from api.insights import router as insights_router
from api.recommendations import router as recommendations_router
from api.budgets import router as budgets_router
from api.goals import router as goals_router

# Create database tables automatically
Base.metadata.create_all(bind=engine)

# Load environmental variables
load_dotenv()

app = FastAPI(
    title="FinanceAgent API",
    description="Autonomous Money Manager Backend API (FastAPI)",
    version="1.0.0"
)

# Allow requests from React Native frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routes
app.include_router(auth_router)
app.include_router(transactions_router)
app.include_router(agents_router)
app.include_router(insights_router)
app.include_router(recommendations_router)
app.include_router(budgets_router)
app.include_router(goals_router)


@app.get("/")
def read_root():
    return {
        "status": "healthy",
        "service": "FinanceAgent API",
        "version": "1.0.0"
    }

@app.get("/health")
def health_check():
    return {"status": "ok"}

