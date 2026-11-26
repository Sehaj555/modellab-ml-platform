from pwdlib import PasswordHash
from datetime import datetime, timezone, timedelta

import jwt
from pwdlib import PasswordHash

password_hash=PasswordHash.recommended()

import os
from dotenv import load_dotenv

load_dotenv()

SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM = os.getenv("ALGORITHM")
ACCESS_TOKEN_EXPIRE_MINUTES = int(
    os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30")
)


# Converts the user's plain password into a secure hash before storing it in PostgreSQL.
# even if someone gets access to the db, they should'nt get access to the password
def hash_password(password:str)->str:
    return  password_hash.hash(password)


# checks a login password against the stored hash
# actual password should never be stored in db
def verify_password(password: str, hashed_password: str) -> bool:
    return password_hash.verify(password, hashed_password)


# User logs in -> userid=1 -> data={"sub": "1"} -> add expiration -> {"sub": "1", "exp": ...} -> Sign using SECRET_KEY + HS256
# -> JWT token -> client recieves token 
def create_access_token(data: dict) -> str:
    # copy payload
    to_encode = data.copy()


    # set expiration
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    # add expiration to the payload
    to_encode.update({"exp": expire})

# jwt= JSON web token - digital temporary access pass
    return jwt.encode(
        to_encode,
        SECRET_KEY,
        algorithm=ALGORITHM
    )