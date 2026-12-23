from sqlalchemy import Column, Integer, String, Text, DateTime
from sqlalchemy.sql import func

from app.database import Base


class Evaluation(Base):

    __tablename__ = "evaluations"

    id = Column(Integer, primary_key=True, index=True)
    domain = Column(String(100), nullable=False)
    model_name = Column(String(100), nullable=False)
    question = Column(Text, nullable=False)
    response = Column(Text, nullable=False)

    status = Column(
        String(30),
        default="pending",
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )