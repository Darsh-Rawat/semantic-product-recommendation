from fastapi import FastAPI
from contextlib import asynccontextmanager

from app.db.session import create_db_and_tables, get_session

@asynccontextmanager
async def lifespan() : 
    create_db_and_tables()
    yield


app = FastAPI()

@app.get("/")
def end() : 
    return "Welcome"
