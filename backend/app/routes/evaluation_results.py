from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import EvaluationResult


router = APIRouter(
    prefix="/evaluation-results",
    tags=["Evaluation Results"]
)


@router.get("/{evaluation_id}")
def get_evaluation_result(
    evaluation_id: int,
    db: Session = Depends(get_db)
):

    result = db.query(EvaluationResult).filter(
        EvaluationResult.evaluation_id == evaluation_id
    ).first()

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Evaluation result not found yet"
        )

    return result