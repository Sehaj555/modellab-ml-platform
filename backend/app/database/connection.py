import os

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

load_dotenv()

DATABASE_URL=os.getenv("DATABASE_URL")
# "engine" is the connection between our application and PostgreSQL.
engine=create_engine(DATABASE_URL) 

# "SessionLocal" creates db sessions that we will use to read or write data
SessionLocal=sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

with engine.connect() as connection:
    print("Database connected successfully!")

