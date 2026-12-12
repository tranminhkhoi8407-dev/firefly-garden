from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Scan(StrictModel):
    species: str
    color: str | None
    confidence: float = Field(ge=0, le=1)
    reason: str
    ambiguous_color: bool
    bbox: list[float] = Field(description="Normalized [left, top, right, bottom], or [] for unknown")


class Appearance(StrictModel):
    species: Literal["rabbit", "cat", "dog", "duck", "turtle", "unknown"]
    dominant_color: Literal["white", "black", "brown", "orange", "yellow"] | None
    features: list[str] = Field(description="Only visible distinguishing details, e.g. red nose, folded ears")
    uncertainty: str = Field(description="Occluded or ambiguous details; never invent unseen anatomy")


class Segment(StrictModel):
    id: str
    speaker: str = Field(description="narrator or one of the two canonical character IDs")
    text: str


class Page(StrictModel):
    number: int
    part: Literal["beginning", "problem", "solution", "happy_ending"]
    area_id: str
    move_reason: str
    skill_used_by: list[str]
    segments: list[Segment] = Field(min_length=1, max_length=2)
    illustration_prompt: str
    pose: str
    expression: str

    @property
    def text(self) -> str:
        return " ".join(s.text for s in self.segments)


class Story(StrictModel):
    title: str
    language: str
    main_id: str
    supporting_id: str
    species: str
    color: str
    pages: list[Page] = Field(min_length=8, max_length=8)


class OutlinePage(StrictModel):
    number: int
    part: Literal["beginning", "problem", "solution", "happy_ending"]
    area_id: str
    move_reason: str
    beat: str
    skill_used_by: list[str]


class Outline(StrictModel):
    title: str
    pages: list[OutlinePage] = Field(min_length=8, max_length=8)


class Issue(StrictModel):
    code: str
    page: int
    detail: str
    group: str


class Review(StrictModel):
    passed: bool
    issues: list[Issue]
    notes: str


class SkillEvidence(StrictModel):
    character_id: str
    page: int
    segment_id: str
    effect: str


class MoveEvidence(StrictModel):
    page: int
    source_page: int
    segment_id: str
    reason_is_explicit: bool


class StoryReview(Review):
    skill_evidence: list[SkillEvidence]
    move_evidence: list[MoveEvidence]


class BackTranslation(StrictModel):
    language: str
    pages: list[str] = Field(min_length=8, max_length=8)
    differences: list[Issue]


class IdentityCheck(StrictModel):
    passed: bool
    species_matches: bool
    color_matches: bool
    frame_count: int
    consistent_features: bool
    poses_match_context: bool
    notes: str


class CharacterCheck(IdentityCheck):
    accessories_match: bool
    style_matches: bool


class SpriteCheck(CharacterCheck):
    single_row: bool


class SceneCheck(StrictModel):
    passed: bool
    main_identity: bool
    supporting_identity: bool
    only_allowed_cast: bool
    action_matches: bool
    style_matches: bool
    safe: bool
    notes: str


class WordTiming(StrictModel):
    word: str
    start: float
    end: float
    index: int


class AudioPage(StrictModel):
    page: int
    language: str
    text: str
    spoken_text: str
    file: str
    duration: float
    voices: list[str]
    words: list[WordTiming]
    timing_source: str
    alignment_coverage: float
    transcript_similarity: float | None = None
    valid: bool


class AudioManifest(StrictModel):
    mode: str
    provider: str
    pages: list[AudioPage]
