
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine
from app.models import Evaluation, EvaluationResult

from app.routes.evaluations import router as evaluation_router
from app.routes.evaluation_results import router as result_router


Base.metadata.create_all(bind=engine)


app = FastAPI(
    title="EvalAI",
    description="Universal AI Quality Evaluation Platform",
    version="1.0.0"
)


# Allow React frontend to communicate with FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(evaluation_router)
app.include_router(result_router)


@app.get("/")
def home():
    return {
        "message": "Welcome to EvalAI",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }
