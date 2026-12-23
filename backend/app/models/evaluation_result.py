from sqlalchemy import Column, Integer, Float, Text, ForeignKey, DateTime
from sqlalchemy.sql import func

from app.database import Base


class EvaluationResult(Base):

    __tablename__ = "evaluation_results"

    id = Column(Integer, primary_key=True, index=True)

    evaluation_id = Column(
        Integer,
        ForeignKey("evaluations.id"),
        nullable=False
    )

    accuracy = Column(Float, nullable=True)

    relevance = Column(Float, nullable=True)

    completeness = Column(Float, nullable=True)

    clarity = Column(Float, nullable=True)

    overall_score = Column(Float, nullable=True)

    feedback = Column(Text, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )