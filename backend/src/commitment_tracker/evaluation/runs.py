"""This is runs module for the commitment tracker evaluation.
It defines the data models for run items, evaluation runs, and run statuses.
"""

from typing import Literal

from pydantic import BaseModel

from commitment_tracker.evaluation.audio_eval import AudioScores
from commitment_tracker.evaluation.dataset import ExpectedSpan
from commitment_tracker.evaluation.metrics import Scores
from commitment_tracker.evaluation.report import (
    PredictedSpan,
    ProvenanceScore,
    RunInfo,
    TwoStageScores,
)


class RunTurn(BaseModel):
    speaker: str
    text: str


class RunItem(BaseModel):
    id: str
    tags: list[str]
    provenance: str | None
    call_date: str | None
    note: str | None
    turns: list[RunTurn] | None
    expected: list[ExpectedSpan] | None
    expected_labels: list[str]
    predicted: list[PredictedSpan] | None
    predicted_labels: list[str]
    correct: bool | None
    error: str | None
    cached: bool
    latency_ms: int | None
    cost_usd: float | None
    dropped_quotes: int | None
    flagged_turns: list[int] | None


class EvalRun(BaseModel):
    id: str
    set: str
    configuration: str  # the configuration's name, or the model id for runs without one
    legacy: bool
    audio: bool
    run: RunInfo
    scores: Scores
    by_provenance: dict[str, ProvenanceScore]
    two_stage: TwoStageScores | None
    audio_scores: AudioScores | None
    items: list[RunItem]


class EvalRunStatus(BaseModel):
    run_id: str
    status: Literal["queued", "running", "done", "failed"]
    items_done: int
    items_total: int
    cost_usd: float | None  # spent so far
    error_code: Literal["cache_miss", "eval_budget_exceeded"] | None
    report: EvalRun | None  # when done: the same shape as src/data/evals/runs/*.json


class EvalRunRequest(BaseModel):
    set: str
    configuration: str
    offline: bool = True
