
from database import SessionLocal
from sqlalchemy import text

db = SessionLocal()

try:
    result = db.execute(text("SELECT DATABASE()"))
    print("Session connected successfully!")
    print("Database:", result.scalar())

finally:
    db.close()
    print("Database session closed.")
