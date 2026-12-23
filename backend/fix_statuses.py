
from app.database import SessionLocal
from app.models import Evaluation, EvaluationResult

db = SessionLocal()

try:
    evaluations = db.query(Evaluation).filter(
        Evaluation.status == "pending"
    ).all()

    fixed = 0

    for evaluation in evaluations:
        result = db.query(EvaluationResult).filter(
            EvaluationResult.evaluation_id == evaluation.id
        ).first()

        if result:
            evaluation.status = "completed"
            fixed += 1

    db.commit()

    print(f"Fixed {fixed} evaluation statuses.")

except Exception as error:
    db.rollback()
    print(f"Error: {error}")

finally:
    db.close()
