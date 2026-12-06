from fastapi import FastAPI
from contextlib import asynccontextmanager

from app.db.session import create_db_and_tables, get_db


# Routers 
from app.routers.auth.route import router as authRouter

@asynccontextmanager
async def lifespan(app:FastAPI) : 
    create_db_and_tables()
    yield


app = FastAPI(lifespan=lifespan)
app.include_router(authRouter)

@app.get("/")
def end() : 
    return "Welcome"
