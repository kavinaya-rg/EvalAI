
import json
import logging
import re
import traceback

from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    HTTPException,
    Query
)
from sqlalchemy import desc
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db, SessionLocal
from app.models import Evaluation, EvaluationResult
from app.gemini_client import evaluate_response


router = APIRouter(
    prefix="/evaluations",
    tags=["Evaluations"]
)

logger = logging.getLogger(__name__)


class EvaluationCreate(BaseModel):
    domain: str = Field(min_length=1, max_length=100)
    model_name: str = Field(min_length=1, max_length=100)
    question: str = Field(min_length=1)
    response: str = Field(min_length=1)


# ==========================================
# BACKGROUND EVALUATION PROCESSING
# ==========================================

def process_evaluation(evaluation_id: int):

    db = SessionLocal()

    try:
        logger.info("Evaluation %s: Worker started", evaluation_id)

        evaluation = db.query(Evaluation).filter(
            Evaluation.id == evaluation_id
        ).first()

        if evaluation is None:
            raise ValueError(
                f"Evaluation {evaluation_id} not found"
            )

        evaluation.status = "processing"
        db.commit()

        logger.info(
            "Evaluation %s: Calling Gemini",
            evaluation_id
        )

        gemini_response = evaluate_response(
            domain=evaluation.domain,
            model_name=evaluation.model_name,
            question=evaluation.question,
            response=evaluation.response
        )

        logger.info(
            "Evaluation %s: Gemini response received",
            evaluation_id
        )

        if not gemini_response:
            raise ValueError("Gemini returned an empty response")

        cleaned_response = re.sub(
            r"^```(?:json)?\s*|\s*```$",
            "",
            gemini_response.strip()
        )

        result_data = json.loads(cleaned_response)

        required_fields = [
            "accuracy",
            "relevance",
            "completeness",
            "clarity",
            "feedback"
        ]

        missing_fields = [
            field for field in required_fields
            if field not in result_data
        ]

        if missing_fields:
            raise ValueError(
                f"Missing Gemini response fields: {missing_fields}"
            )

        accuracy = float(result_data["accuracy"])
        relevance = float(result_data["relevance"])
        completeness = float(result_data["completeness"])
        clarity = float(result_data["clarity"])

        scores = [
            accuracy,
            relevance,
            completeness,
            clarity
        ]

        if not all(
            0 <= score <= 100 for score in scores
        ):
            raise ValueError(
                "Scores must be between 0 and 100"
            )

        feedback = result_data["feedback"]

        if not isinstance(feedback, str):
            raise ValueError("Feedback must be text")

        overall_score = sum(scores) / 4

        new_result = EvaluationResult(
            evaluation_id=evaluation.id,
            accuracy=accuracy,
            relevance=relevance,
            completeness=completeness,
            clarity=clarity,
            overall_score=overall_score,
            feedback=feedback
        )

        db.add(new_result)

        evaluation.status = "completed"

        db.commit()

        logger.info(
            "Evaluation %s completed. Score: %.2f",
            evaluation_id,
            overall_score
        )

    except Exception as error:

        db.rollback()

        print("\n========== EVALUATION ERROR ==========")
        print(f"Evaluation ID: {evaluation_id}")
        print(f"Error type: {type(error).__name__}")
        print(f"Error message: {error}")
        traceback.print_exc()
        print("======================================\n")

        logger.exception(
            "Evaluation %s failed",
            evaluation_id
        )

        try:
            evaluation = db.query(Evaluation).filter(
                Evaluation.id == evaluation_id
            ).first()

            if evaluation:
                evaluation.status = "failed"
                db.commit()

        except Exception:
            db.rollback()

            logger.exception(
                "Could not update failure status for evaluation %s",
                evaluation_id
            )

    finally:

        db.close()

        logger.info(
            "Evaluation %s: Database session closed",
            evaluation_id
        )


# ==========================================
# CREATE EVALUATION
# ==========================================

@router.post("/")
def create_evaluation(
    evaluation_data: EvaluationCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):

    new_evaluation = Evaluation(
        domain=evaluation_data.domain,
        model_name=evaluation_data.model_name,
        question=evaluation_data.question,
        response=evaluation_data.response,
        status="pending"
    )

    db.add(new_evaluation)
    db.commit()
    db.refresh(new_evaluation)

    background_tasks.add_task(
        process_evaluation,
        new_evaluation.id
    )

    logger.info(
        "Evaluation %s submitted successfully",
        new_evaluation.id
    )

    return {
        "message": "Evaluation submitted successfully.",
        "evaluation_id": new_evaluation.id,
        "status": new_evaluation.status
    }


# ==========================================
# EVALUATION HISTORY WITH FILTERS
# ==========================================

@router.get("/")
def get_evaluation_history(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    domain: str | None = None,
    model_name: str | None = None,
    status: str | None = None,
    db: Session = Depends(get_db)
):

    query = db.query(Evaluation)

    if domain:
        query = query.filter(
            Evaluation.domain.ilike(f"%{domain}%")
        )

    if model_name:
        query = query.filter(
            Evaluation.model_name.ilike(f"%{model_name}%")
        )

    if status:
        query = query.filter(
            Evaluation.status == status.lower()
        )

    total = query.count()

    evaluations = (
        query
        .order_by(desc(Evaluation.id))
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    results = []

    for evaluation in evaluations:

        result = db.query(EvaluationResult).filter(
            EvaluationResult.evaluation_id == evaluation.id
        ).first()

        results.append({
            "evaluation_id": evaluation.id,
            "domain": evaluation.domain,
            "model_name": evaluation.model_name,
            "question": evaluation.question,
            "response": evaluation.response,
            "status": evaluation.status,
            "created_at": evaluation.created_at,
            "overall_score": (
                result.overall_score if result else None
            )
        })

    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size,
        "evaluations": results
    }


# ==========================================
# MODEL COMPARISON ENGINE
# ==========================================

@router.get("/compare")
def compare_models(
    evaluation_ids: list[int] = Query(...),
    db: Session = Depends(get_db)
):

    if len(evaluation_ids) < 2:
        raise HTTPException(
            status_code=400,
            detail="Provide at least two evaluation IDs."
        )

    if len(set(evaluation_ids)) != len(evaluation_ids):
        raise HTTPException(
            status_code=400,
            detail="Duplicate evaluation IDs are not allowed."
        )

    comparisons = []

    for evaluation_id in evaluation_ids:

        evaluation = db.query(Evaluation).filter(
            Evaluation.id == evaluation_id
        ).first()

        if evaluation is None:
            raise HTTPException(
                status_code=404,
                detail=f"Evaluation {evaluation_id} not found."
            )

        if evaluation.status != "completed":
            raise HTTPException(
                status_code=400,
                detail=f"Evaluation {evaluation_id} is not completed."
            )

        result = db.query(EvaluationResult).filter(
            EvaluationResult.evaluation_id == evaluation_id
        ).first()

        if result is None:
            raise HTTPException(
                status_code=404,
                detail=f"Result for evaluation {evaluation_id} not found."
            )

        comparisons.append({
            "evaluation_id": evaluation.id,
            "model_name": evaluation.model_name,
            "domain": evaluation.domain,
            "question": evaluation.question,
            "accuracy": result.accuracy,
            "relevance": result.relevance,
            "completeness": result.completeness,
            "clarity": result.clarity,
            "overall_score": result.overall_score,
            "feedback": result.feedback
        })

    reference_question = comparisons[0]["question"]
    reference_domain = comparisons[0]["domain"]

    for item in comparisons:

        if (
            item["question"] != reference_question
            or item["domain"] != reference_domain
        ):
            raise HTTPException(
                status_code=400,
                detail=(
                    "All evaluations must have the same "
                    "question and domain."
                )
            )

    comparisons.sort(
        key=lambda item: item["overall_score"],
        reverse=True
    )

    for rank, item in enumerate(comparisons, start=1):
        item["rank"] = rank

    return {
        "question": reference_question,
        "domain": reference_domain,
        "models_compared": len(comparisons),
        "winner": comparisons[0]["model_name"],
        "comparisons": comparisons
    }


# ==========================================
# GET SINGLE EVALUATION
# ==========================================

@router.get("/{evaluation_id}")
def get_evaluation(
    evaluation_id: int,
    db: Session = Depends(get_db)
):

    evaluation = db.query(Evaluation).filter(
        Evaluation.id == evaluation_id
    ).first()

    if evaluation is None:
        raise HTTPException(
            status_code=404,
            detail="Evaluation not found"
        )

    result = db.query(EvaluationResult).filter(
        EvaluationResult.evaluation_id == evaluation_id
    ).first()

    return {
        "evaluation_id": evaluation.id,
        "domain": evaluation.domain,
        "model_name": evaluation.model_name,
        "question": evaluation.question,
        "response": evaluation.response,
        "status": evaluation.status,
        "result": result
    }
