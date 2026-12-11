from fastapi import Request, HTTPException

from app.services.auth import AuthService
from app.db.session import fetch_db_session
from app.models.user import User

auth = AuthService()

def get_current_user(request:Request):
    token = request.cookies.get("access_token")
    if not token: 
        raise HTTPException(status_code=401, detail="Not authenticated")
    user_id = auth.verify_token(token)
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    with fetch_db_session() as db : 
        user = db.query(User).filter(User.id == user_id).first()
          
    return user