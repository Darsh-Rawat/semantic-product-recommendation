from pathlib import Path
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException, Response, Request
from fastapi.responses import JSONResponse, RedirectResponse
from sqlalchemy.orm import Session
import os

from app.db.session import get_db
from app.routers.auth.dependencies import get_current_user

# Services
from app.services.auth import AuthService

# Schema Imports
from app.schemas.auth import SignupRequest, SigninRequest


dotenv_path = Path(__file__).resolve().parent.parent.parent.parent / ".env"
load_dotenv(dotenv_path)
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES"))


router = APIRouter(prefix="/auth")
auth = AuthService()


# --------------- AUTH ROUTES ---------------

@router.post("/signup")
async def signup(sinup_request: SignupRequest, db: Session = Depends(get_db)):
    auth.signup(sinup_request.email, sinup_request.username, sinup_request.password, db)
    
    return JSONResponse(content={
        "message": "User created successfully"
    })

@router.post("/signin")
async def sigin(sigin_request: SigninRequest, response: Response, db: Session = Depends(get_db)):
    access_token = auth.signin(sigin_request.email, sigin_request.password, db)
        
    response = JSONResponse(content={"message": "Login successful"})
    response.set_cookie(
        key="access_token",
        value=access_token ,
        httponly=True,
        secure=False, 
        samesite='lax',
        max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60
    )
    return response
        
@router.post("/logout")
async def logout(user: int = Depends(get_current_user)):
    response = JSONResponse(content={"message": "Logged out"})

    response.delete_cookie(
        key="access_token",
        path="/"
    )

    return response

@router.get("/google/signin")
async def google_sigin(request: Request):
    return await auth.google_signup(request)

@router.get("/google/callback")
async def google_callback(request: Request, db: Session = Depends(get_db)):
    access_token = await auth.google_callback(request, db)
        
    response = RedirectResponse(url="http://127.0.0.1:3000/dashboard")
    response.set_cookie(
        key="access_token",
        value=access_token ,
        httponly=True,
        secure=False, 
        samesite='lax',
        max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60
    )
    return response

@router.get("/me")
async def me(user: dict = Depends(get_current_user)):
    return {
        "id" : user.id,
        "email" : user.email,
        "name" : user.username
    }