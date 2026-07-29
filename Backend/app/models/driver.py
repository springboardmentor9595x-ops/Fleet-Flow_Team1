import uuid
from sqlalchemy import Column, String, ForeignKey
from app.database import Base

class Driver(Base):
    __tablename__ = "drivers"

    driver_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.user_id"), unique=True, nullable=False)
