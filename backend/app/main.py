from fastapi import FastAPI
from contextlib import asynccontextmanager
from fastapi.middleware.cors import CORSMiddleware

from app.db.session import create_db_and_tables, get_db


# Routers 
from app.routers.auth.route import router as authRouter
from app.routers.retrival.route import router as searchRouter
from app.routers.whishlist.route import router as wishRouter

origins = [
    "http://127.0.0.1:5173",
    "http://localhost:5173"
]

@asynccontextmanager
async def lifespan(app:FastAPI) : 
    create_db_and_tables()
    yield


app = FastAPI(lifespan=lifespan)
app.include_router(authRouter)
app.include_router(searchRouter)
app.include_router(wishRouter)

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def end() : 
    return "Welcome"
