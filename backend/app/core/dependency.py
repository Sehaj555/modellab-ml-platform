from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

import jwt

from app.database.session import get_db
from app.models.user import User
from app.core.security import SECRET_KEY, ALGORITHM


# tells fastapi to expect a bearer token in http authorization header, extract tokenn and provide it to dependency
oauth2_scheme=OAuth2PasswordBearer(
    tokenUrl="/api/v1/auth/login"
)

# Request -> Authorization: Bearer <JWT> -> oauth2_scheme extracts JWT
# -> jwt.decode() -> verify secret_key -> Check expiration -> Extract sub = user ID
# -> Find user in PostgreSQL -> return user
def get_current_user(  # jwt verification function
        token:str=Depends(oauth2_scheme),
        db:Session=Depends(get_db)
):
    try:
        payload=jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id=payload.get("sub")

        if user_id is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                                detail="Invalid token")
    except jwt.InvalidTokenError:
        raise HTTPException( status_code=status.HTTP_401_UNAUTHORIZED,
                            detail="Invalid or expired token")  

    user = db.query(User).filter(User.id == int(user_id)).first()
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                            detail="User not found")

    return user

# get_current_user()=the security logic
# Depends(get_current_user)=tells FastAPI to apply that security logic to this endpoint