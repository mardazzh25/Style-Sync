
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException

from app.schemas import (
    RecommendationRequest,
    RecommendationResponse,
    OutfitResult
)

from app.recommendation_engine import RecommendationEngine


ROOT_DIR = Path(__file__).resolve().parents[1]

CHECKPOINT_PATH = (
    ROOT_DIR
    / "models"
    / "pairwise"
    / "best_pairwise_mlp.pt"
)

engine = None


@asynccontextmanager
async def lifespan(app: FastAPI):

    global engine

    print("Starting StyleSync ML Service...")

    if not CHECKPOINT_PATH.exists():
        raise FileNotFoundError(
            f"Model checkpoint not found: {CHECKPOINT_PATH}"
        )

    engine = RecommendationEngine(
        checkpoint_path=CHECKPOINT_PATH
    )

    yield

    print("Stopping StyleSync ML Service...")

    engine = None


app = FastAPI(
    title="StyleSync ML Recommendation Service",
    description=(
        "AI outfit recommendation service "
        "using CLIP ViT-B/32 and Pairwise Ranking MLP."
    ),
    version="1.0.0",
    lifespan=lifespan
)


@app.get("/")
def root():

    return {
        "service": "StyleSync ML Recommendation Service",
        "status": "running"
    }


@app.get("/health")
def health():

    return {
        "status": "healthy" if engine is not None else "starting",
        "model_loaded": engine is not None
    }


@app.get("/model-info")
def model_info():

    if engine is None:
        raise HTTPException(
            status_code=503,
            detail="Model belum dimuat."
        )

    return {
        "model": "Pairwise Ranking MLP",
        "feature_extractor": "CLIP ViT-B/32",
        "embedding_dimension": 512,
        "input_dimension": 1024,
        "best_epoch": engine.best_epoch,
        "device": engine.device
    }


@app.post(
    "/recommend",
    response_model=RecommendationResponse
)
def recommend(
    request: RecommendationRequest
):

    if engine is None:
        raise HTTPException(
            status_code=503,
            detail="Recommendation engine belum siap."
        )

    if not request.wardrobe:
        raise HTTPException(
            status_code=400,
            detail="Wardrobe tidak boleh kosong."
        )

    try:

        result = engine.recommend(
            wardrobe=request.wardrobe,
            preferences=request.preferences,
            top_k=request.top_k
        )

        return RecommendationResponse(
            user_id=request.user_id,
            total_candidates=result["total_candidates"],
            recommendations=[
                OutfitResult(**item)
                for item in result["recommendations"]
            ]
        )

    except ValueError as error:

        raise HTTPException(
            status_code=422,
            detail=str(error)
        )

    except Exception as error:

        print("Recommendation error:", str(error))

        raise HTTPException(
            status_code=500,
            detail="Terjadi kesalahan saat menghasilkan rekomendasi."
        )
