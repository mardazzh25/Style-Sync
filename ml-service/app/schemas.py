
from typing import Optional

from pydantic import BaseModel, Field


class WardrobeItemInput(BaseModel):

    item_id: str

    image_path: str

    category: str

    color: Optional[str] = None

    style: Optional[str] = None


class UserPreferencesInput(BaseModel):

    styles: list[str] = Field(
        default_factory=list
    )

    colors: list[str] = Field(
        default_factory=list
    )

    activity: Optional[str] = None


class RecommendationRequest(BaseModel):

    user_id: str

    wardrobe: list[WardrobeItemInput]

    preferences: UserPreferencesInput = Field(
        default_factory=UserPreferencesInput
    )

    top_k: int = Field(
        default=5,
        ge=1,
        le=20
    )


class RecommendedItem(BaseModel):

    item_id: str

    category: str

    color: Optional[str] = None


class OutfitResult(BaseModel):

    outfit_id: str

    compatibility_score: float

    items: list[RecommendedItem]


class RecommendationResponse(BaseModel):

    user_id: str

    total_candidates: int

    recommendations: list[OutfitResult]
