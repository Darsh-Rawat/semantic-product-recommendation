from contextlib import contextmanager
from typing import Generator

from sqlmodel import SQLModel, Session, create_engine
import app.models

DATABASE_URL = "sqlite:///./app/db/database.sqlite"

engine = create_engine(DATABASE_URL, echo=False, connect_args={"check_same_thread": False})


def create_db_and_tables() :
    SQLModel.metadata.create_all(engine)


def get_db():
    with Session(engine) as session:
        yield session

@contextmanager
def fetch_db_session() -> Generator[Session, None, None]:
    with Session(engine) as session:
        yield session
