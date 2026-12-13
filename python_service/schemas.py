"""JSON contract shared by the CV analysis and text rewrite endpoints."""

from typing import Annotated, Literal

from pydantic import AliasChoices, BaseModel, ConfigDict, Field, StringConstraints, model_validator

Language = Literal["vi", "en", "ja", "zh"]
Text = Annotated[str, StringConstraints(strip_whitespace=True, max_length=12000)]
ShortText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)]
NonEmptyText = Annotated[Text, Field(min_length=1)]
EntryValue = Text | int | float | bool | list[Text] | None
Entry = Text | dict[ShortText, EntryValue]
Section = Annotated[list[Entry], Field(max_length=50)]

CONTENT_SECTIONS = (
    "experience", "education", "skills", "certifications", "projects",
    "activities", "awards", "hobbies", "references", "languages",
)
ContactField = Literal["fullName", "email", "phone", "address", "linkedin"]
JobDescription = Annotated[str, StringConstraints(strip_whitespace=True, max_length=6000)]


def has_content(value):
    """Ignore empty editor rows and bookkeeping IDs when checking for content."""
    if isinstance(value, str):
        return bool(value.strip())
    if isinstance(value, list):
        return any(has_content(item) for item in value)
    if isinstance(value, dict):
        return any(has_content(item) for key, item in value.items()
                   if key not in {"id", "enabled", "visible"})
    return False


class RequestModel(BaseModel):
    # The editor may send template, layout, avatar and history alongside content.
    # They do not belong in an AI prompt and are deliberately ignored.
    model_config = ConfigDict(extra="ignore", strict=True, allow_inf_nan=False)


class CVData(RequestModel):
    fullName: ShortText = ""
    email: ShortText = ""
    phone: ShortText = ""
    address: ShortText = ""
    linkedin: ShortText = ""
    targetRole: ShortText = ""
    language: Language = "vi"
    summary: Text = ""
    experience: Section = Field(default_factory=list)
    education: Section = Field(default_factory=list)
    skills: Section = Field(default_factory=list)
    certifications: Section = Field(default_factory=list)
    projects: Section = Field(default_factory=list)
    activities: Section = Field(default_factory=list)
    awards: Section = Field(default_factory=list)
    hobbies: Section = Field(default_factory=list, validation_alias=AliasChoices("hobbies", "interests"))
    references: Section = Field(default_factory=list)
    languages: Section = Field(default_factory=list)

    @model_validator(mode="before")
    @classmethod
    def normalize_editor_document(cls, value):
        """Accept both the original flat API and the Studio's {data, settings}."""
        if not isinstance(value, dict) or "data" not in value:
            return value
        data = value["data"]
        settings = value.get("settings", {})
        if not isinstance(data, dict) or not isinstance(settings, dict):
            raise ValueError("data và settings phải là JSON object.")
        personal = data.get("personal", {})
        visible = settings.get("visibleSections", {})
        if not isinstance(personal, dict) or not isinstance(visible, dict):
            raise ValueError("personal và visibleSections phải là JSON object.")
        if any(not isinstance(flag, bool) for flag in visible.values()):
            raise ValueError("visibleSections chỉ nhận giá trị boolean.")
        normalized = dict(data)
        for field in ("fullName", "email", "phone", "address", "linkedin"):
            if field in personal:
                normalized[field] = personal[field]
        if "targetRole" not in normalized and "title" in personal:
            normalized["targetRole"] = personal["title"]
        if "cvLanguage" in settings:
            normalized["language"] = settings["cvLanguage"]
        for section in ("summary", *CONTENT_SECTIONS):
            visibility_key = "interests" if section == "hobbies" else section
            if visible.get(visibility_key, visible.get(section, True)) is False:
                normalized[section] = "" if section == "summary" else []
        return normalized

    @model_validator(mode="after")
    def require_content(self):
        if not self.summary and not any(has_content(getattr(self, key))
                                        for key in CONTENT_SECTIONS):
            raise ValueError("CV cần có nội dung ở ít nhất một mục để phân tích.")
        return self

    def analysis_content(self):
        content = self.model_dump(exclude={
            "fullName", "email", "phone", "address", "linkedin", "references",
            "jobDescription", "contactPresence", "referencesPresent",
        })
        # Presence suffices to review completeness; no need to send contact PII.
        content["contact_present"] = {
            key: bool(getattr(self, key))
            for key in ("fullName", "email", "phone", "address", "linkedin")
        }
        content["references_present"] = has_content(self.references)
        return content


class AdvancedCVData(CVData):
    jobDescription: JobDescription = ""
    contactPresence: dict[ContactField, bool] = Field(default_factory=dict)
    referencesPresent: bool | None = None

    @model_validator(mode="before")
    @classmethod
    def normalize_editor_document(cls, value):
        normalized = super().normalize_editor_document(value)
        if isinstance(value, dict) and "data" in value:
            normalized.update({field: value[field] for field in
                               ("jobDescription", "contactPresence", "referencesPresent") if field in value})
            if value.get("settings", {}).get("visibleSections", {}).get("references") is False:
                normalized["referencesPresent"] = False
        return normalized

    def analysis_content(self):
        content = super().analysis_content()
        content["contact_present"].update(self.contactPresence)
        if self.referencesPresent is not None:
            content["references_present"] = self.referencesPresent
        return content


DraftNote = Annotated[str, StringConstraints(strip_whitespace=True, max_length=1800)]


class CVDraftRequest(RequestModel):
    targetRole: ShortText = ""
    language: Language = "vi"
    jobDescription: JobDescription = ""
    summaryNotes: DraftNote = ""
    experienceNotes: DraftNote = ""
    projectNotes: DraftNote = ""
    educationNotes: DraftNote = ""

    @model_validator(mode="after")
    def require_notes(self):
        if not any((self.summaryNotes, self.experienceNotes, self.projectNotes, self.educationNotes)):
            raise ValueError("Cần nhập thông tin thực tế cho ít nhất một mục.")
        return self


class RewriteRequest(RequestModel):
    text: NonEmptyText
    context: Annotated[ShortText, Field(min_length=1)]
    targetRole: ShortText = ""
    tone: Annotated[ShortText, Field(min_length=1)] = "professional"
    # None preserves the input language for the two-field request in the plan.
    language: Language | None = None


class AIResult(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        strict=True,
        json_schema_extra=lambda s: (s.pop("additionalProperties", None), None)[1],
    )


class ContentSuggestion(AIResult):
    section: Annotated[ShortText, Field(min_length=1)]
    suggestion: NonEmptyText


class MissingSkill(AIResult):
    skill: Annotated[ShortText, Field(min_length=1)]
    importance: Literal["Cao", "Trung bình", "Thấp"]
    reason: NonEmptyText


class AnalysisResult(AIResult):
    cv_score: int = Field(ge=0, le=100)
    improved_summary: Text
    content_suggestions: list[ContentSuggestion] = Field(max_length=12)
    missing_skills: list[MissingSkill] = Field(max_length=12)
    strengths: list[NonEmptyText] = Field(max_length=12)
    overall_feedback: NonEmptyText


class CVFitRequirement(AIResult):
    requirement: Annotated[ShortText, Field(min_length=1)]
    status: Literal["supported", "partial", "not_evidenced"]
    evidence: ShortText
    action: Annotated[ShortText, Field(min_length=1)]


class CVJobFit(AIResult):
    requirements: list[CVFitRequirement] = Field(max_length=12)
    overall_feedback: NonEmptyText


class CVFitAnalysisResult(AnalysisResult):
    job_fit: CVJobFit


class CVDraftResult(AIResult):
    summary: ShortText
    experience_bullets: list[Annotated[ShortText, Field(min_length=1)]] = Field(max_length=6)
    project_bullets: list[Annotated[ShortText, Field(min_length=1)]] = Field(max_length=6)
    education_bullets: list[Annotated[ShortText, Field(min_length=1)]] = Field(max_length=6)


class RewriteResult(AIResult):
    improved_text: NonEmptyText
    suggestions: list[NonEmptyText] = Field(max_length=8)
    keywords_added: list[Annotated[ShortText, Field(min_length=1)]] = Field(max_length=12)
    explanation: NonEmptyText


CriterionId = Annotated[ShortText, Field(min_length=1, max_length=60)] | Annotated[int, Field(ge=1)]
MAX_REVIEW_CRITERIA = 128
MatchStrength = Literal["exact", "equivalent", "related", "none"]


class ReviewCriterion(RequestModel):
    id: CriterionId
    label: Annotated[ShortText, Field(min_length=1)]
    priority: Literal["required", "preferred"]
    category: Literal["required_skill", "experience", "preferred_skill", "industry", "other"] | None = None


class ReviewJobContext(RequestModel):
    title: ShortText = ""
    description: JobDescription = ""
    industry: ShortText = ""


class ReviewExtractInput(RequestModel):
    redactions: list[ShortText] = Field(default_factory=list, max_length=12)


class ReviewInput(ReviewExtractInput):
    criteria: list[ReviewCriterion] = Field(min_length=1, max_length=MAX_REVIEW_CRITERIA)
    job_context: ReviewJobContext = Field(default_factory=ReviewJobContext)

    @model_validator(mode="after")
    def unique_criteria(self):
        if len({str(item.id) for item in self.criteria}) != len(self.criteria):
            raise ValueError("Mỗi tiêu chí cần mã riêng.")
        return self


class EvidenceResult(AIResult):
    # Provider returns only a sequential index. Use the original criterion id,
    # label and priority when assembling the API response.
    index: int = Field(ge=1, le=MAX_REVIEW_CRITERIA)
    status: Literal["evidence", "not_found", "verify"]
    quote: Annotated[ShortText, Field(max_length=200)]
    strength: MatchStrength = "none"
    rationale: Annotated[ShortText, Field(max_length=300)] = ""


class ReviewResult(AIResult):
    criteria: list[EvidenceResult] = Field(min_length=1, max_length=MAX_REVIEW_CRITERIA)


class GroupedReviewItem(ReviewResult):
    applicant_index: int = Field(ge=1, le=5)


class GroupedReviewResult(AIResult):
    applicants: list[GroupedReviewItem] = Field(min_length=1, max_length=5)


# Career tools use bounded, structured payloads and never require contact data.
class QuizQuestion(RequestModel):
    id: Annotated[ShortText, Field(min_length=1)]
    text: NonEmptyText
    options: list[Annotated[ShortText, Field(min_length=1)]] = Field(min_length=4, max_length=4)
    correctIndex: int = Field(ge=0, le=3)
    explanation: NonEmptyText
    dimension: Literal["Lý thuyết cốt lõi", "Kỹ năng thực chiến", "Xử lý tình huống"]


class MatchingJob(RequestModel):
    id: int = Field(gt=0)
    title: ShortText
    company: ShortText = ""
    category: ShortText = ""
    level: ShortText = ""
    skills: list[ShortText] = Field(default_factory=list, max_length=40)
    preferredSkills: list[ShortText] = Field(default_factory=list, max_length=40)
    responsibilities: Text = ""
    requirements: Text = ""
    benefits: Text = ""
    location: ShortText = ""
    salary: ShortText = ""
    workForm: ShortText = ""
    jobType: ShortText = ""


Specialty = Literal[
    "frontend", "backend", "ai", "data", "devops", "cybersecurity",
    "seo", "performance", "brand", "uiux", "product",
    "accounting", "fpa", "audit", "sales", "ecommerce",
    "supplychain", "operations",
]


class GenerateSkillQuizRequest(RequestModel):
    specialty: Specialty
    count: int = Field(default=10, ge=6, le=20)


class GeneratedSkillQuiz(AIResult):
    questions: list[QuizQuestion] = Field(min_length=6, max_length=20)

    @model_validator(mode="after")
    def unique_questions(self):
        if len({q.id for q in self.questions}) != len(self.questions):
            raise ValueError("Question IDs must be unique")
        if len({q.text for q in self.questions}) != len(self.questions):
            raise ValueError("Question texts must be unique")
        return self


class SkillQuizEvaluationRequest(GenerateSkillQuizRequest):
    questions: list[QuizQuestion] = Field(min_length=6, max_length=20)
    answers: dict[ShortText, int | None]
    jobs: list[MatchingJob] = Field(default_factory=list, max_length=200)

    @model_validator(mode="after")
    def validate_exam(self):
        ids = {q.id for q in self.questions}
        if len(self.questions) != self.count or len(ids) != self.count:
            raise ValueError("Question count or IDs are invalid")
        if any(key not in ids or (value is not None and not 0 <= value <= 3)
               for key, value in self.answers.items()):
            raise ValueError("Answers must belong to this exam")
        return self


class JobMatch(AIResult):
    id: int = Field(ge=1)
    score: int = Field(ge=0, le=100)
    reason: NonEmptyText


class LearningStep(AIResult):
    title: ShortText
    description: NonEmptyText


class QuestionFeedback(AIResult):
    id: ShortText
    feedback: NonEmptyText


class SkillQuizEvaluationResponse(AIResult):
    summary: NonEmptyText
    strengths: list[NonEmptyText] = Field(max_length=8)
    improvements: list[NonEmptyText] = Field(max_length=8)
    roadmap: list[LearningStep] = Field(min_length=1, max_length=6)
    jobMatches: list[JobMatch] = Field(max_length=5)
    questionFeedback: list[QuestionFeedback] = Field(default_factory=list, max_length=20)


class CareerAnswer(RequestModel):
    questionId: ShortText
    text: Annotated[ShortText, Field(min_length=1)]
    code: Literal["R", "I", "A", "S", "E", "C"] | None = None


class CareerQuestionRequest(RequestModel):
    text: ShortText
    quickReplies: list[ShortText] = Field(min_length=1, max_length=6)


class CareerChatRequest(RequestModel):
    answers: list[CareerAnswer] = Field(default_factory=list, max_length=12)
    nextQuestion: CareerQuestionRequest | None = None
    jobs: list[MatchingJob] = Field(default_factory=list, max_length=200)

    @model_validator(mode="after")
    def validate_steps(self):
        if [a.questionId for a in self.answers] != [f"career-{i + 1}" for i in range(len(self.answers))]:
            raise ValueError("Answers must be in sequence")
        if len(self.answers) < 12 and self.nextQuestion is None:
            raise ValueError("nextQuestion is required before completion")
        return self


class CareerChatQuestion(AIResult):
    message: NonEmptyText


class SupportTurn(RequestModel):
    role: Literal["user", "ai"]
    content: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1500)]


class SupportPackage(RequestModel):
    name: ShortText
    price: float | None
    durationDays: int | None
    description: Text


class SupportChatRequest(RequestModel):
    audience: Literal["Employer", "JobSeeker", "Guest"]
    message: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=4000)]
    history: list[SupportTurn] = Field(max_length=8)
    packages: list[SupportPackage] = Field(max_length=32)


class SupportReply(AIResult):
    message: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=3000)]
    cvExample: Annotated[str, StringConstraints(strip_whitespace=True, max_length=600)] = ""


class RiasecScores(AIResult):
    R: int = Field(ge=0, le=100)
    I: int = Field(ge=0, le=100)
    A: int = Field(ge=0, le=100)
    S: int = Field(ge=0, le=100)
    E: int = Field(ge=0, le=100)
    C: int = Field(ge=0, le=100)


class CareerRecommendation(AIResult):
    name: ShortText
    specialty: Specialty
    score: int = Field(ge=0, le=100)
    reason: NonEmptyText


class CareerFitResponse(SkillQuizEvaluationResponse):
    riasec: RiasecScores
    careers: list[CareerRecommendation] = Field(min_length=3, max_length=5)
