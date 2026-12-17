from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field

ModelChoice = Literal[
    "linear_regression",
    "ridge_regression",
    "decision_tree",
    "random_forest",
    "gradient_boosting",
    "compare",
]
ModeChoice = Literal["full", "early"]


class PredictRequest(BaseModel):
    model: ModelChoice = "compare"
    mode: ModeChoice = "full"
    student: Dict[str, Any] = Field(
        ..., description="Student input values matching the training features"
    )


class WhatIfRequest(BaseModel):
    mode: ModeChoice = "full"
    model: ModelChoice = "compare"
    baseline: Dict[str, Any] = Field(..., description="Baseline student profile")
    changes: Dict[str, Any] = Field(
        default_factory=dict, description="Modified feature overrides"
    )
    target_grade: Optional[float] = Field(
        default=14.0, ge=0.0, le=20.0, description="Target grade goal (0-20)"
    )


class BatchPredictRequest(BaseModel):
    mode: ModeChoice = "full"
    model: ModelChoice = "random_forest"
    students: List[Dict[str, Any]] = Field(
        ..., min_length=1, max_length=500, description="List of student records"
    )
