from datetime import datetime, timedelta
import os
from pathlib import Path
from typing import Optional
from zoneinfo import ZoneInfo

from authlib.integrations.starlette_client import OAuth
from dotenv import load_dotenv
from fastapi import HTTPException, Request
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlmodel import Session, select

from app.models.user import User

dotenv_path = Path(__file__).resolve().parent.parent.parent / ".env"
load_dotenv(dotenv_path)

# Password Hashing and Bcrypt Setup
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM = os.getenv("ALGORITHM")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", 30))

# OAuth Setup
oauth = OAuth()
oauth.register(
    name="google",
    client_id=os.getenv("GOOGLE_CLIENT_ID"),
    client_secret=os.getenv("GOOGLE_CLIENT_SECRET"),
    server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
    client_kwargs={
        "scope": "openid email profile",
        "prompt": "select_account",
    },
)


# ---------------- Auth Service Class ---------------
class AuthService:
    # Check Email
    def get_user_from_email(self, email: str, db: Session) -> Optional[User]:
        statement = select(User).where(User.email == email)
        return db.exec(statement).first()

    # Signin
    def signin(self, email: str, password: str, db: Session) -> str:
        user = self.get_user_from_email(email, db)

        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        if not user.hashed_password or not self.verify_password(
            password, user.hashed_password
        ):
            raise HTTPException(status_code=401, detail="Incorrect password")

        token = self._create_jwt_token(data={"sub": str(user.id)})
        return token

    # Signup
    def signup(
        self, email: str, username: str, password: str, db: Session
    ) -> User:
        user = self.get_user_from_email(email, db)

        if user:
            raise HTTPException(status_code=422, detail="User already exists")

        hashed_pwd = self.get_hashed_password(password)
        user_info = User(
            username=username,
            email=email,
            hashed_password=hashed_pwd,
        )

        try:
            db.add(user_info)
            db.commit()
            db.refresh(user_info)
            return user_info
        except Exception as e:
            db.rollback()
            raise HTTPException(status_code=500, detail=str(e))

    # Google Signup
    async def google_signup(self, request: Request):
        redirect_uri = request.url_for("google_callback")
        return await oauth.google.authorize_redirect(request, redirect_uri)

    # Google Callback
    async def google_callback(self, request: Request, db: Session) -> str:
        token = await oauth.google.authorize_access_token(request)

        user_info = token.get("userinfo")
        if not user_info:
            # fallback (rare)
            user_info = await oauth.google.parse_id_token(request, token)

        email = user_info["email"]
        name = user_info.get("name") or email.split("@")[0]
        google_id = user_info["sub"]

        # DB
        user = self.get_user_from_email(email, db)

        if not user:
            user = User(
                email=email,
                username=name,
                google_id=google_id,
                provider="google",
            )
            try:
                db.add(user)
                db.commit()
                db.refresh(user)
            except Exception as e:
                db.rollback()
                raise HTTPException(status_code=500, detail=str(e))

        access_token = self._create_jwt_token(data={"sub": str(user.id)})
        return access_token

    # Password
    def get_hashed_password(self, password: str) -> str:
        return pwd_context.hash(password)

    # Verify Password
    def verify_password(self, password: str, hashed_password: str) -> bool:
        return pwd_context.verify(password, hashed_password)

    # Create JWT
    def _create_jwt_token(self, data: dict) -> str:
        to_encode = data.copy()
        expire = datetime.now(ZoneInfo("Asia/Kolkata")) + timedelta(
            minutes=ACCESS_TOKEN_EXPIRE_MINUTES
        )
        to_encode.update({"exp": expire})
        return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

    # Verify JWT
    def verify_token(self, token: str) -> str:
        try:
            payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
            return payload["sub"]
        except JWTError:
            raise HTTPException(status_code=401, detail="Invalid token")
