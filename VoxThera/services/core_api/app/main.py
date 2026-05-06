from datetime import date, datetime, timezone
from enum import Enum
from hashlib import sha256
from pathlib import Path
from typing import Any
from uuid import uuid4

from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

# POC 핵심 API 서버 초기화
app = FastAPI(title="VoxThera Core API", version="0.1.0")
REPO_ROOT = Path(__file__).resolve().parents[3]
PROMPT_TEMPLATE_FILES = {
    "GUARDIAN_REWRITE": REPO_ROOT / "prompts" / "guardian_rewrite_v1.md",
    "RISK_CHECK": REPO_ROOT / "prompts" / "risk_check_v1.md",
}


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    # 모든 명시적 HTTP 오류는 동일한 error 객체 구조로 반환한다.
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": {"code": f"HTTP_{exc.status_code}", "message": exc.detail}},
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    # 입력 검증 오류도 클라이언트가 같은 방식으로 처리할 수 있게 맞춘다.
    return JSONResponse(
        status_code=422,
        content={"error": {"code": "VALIDATION_ERROR", "message": "request validation failed"}},
    )


class GuideStatus(str, Enum):
    DRAFT = "DRAFT"
    APPROVED = "APPROVED"


class GuideEventType(str, Enum):
    OPENED = "OPENED"
    COMPLETED = "COMPLETED"
    DIFFICULT = "DIFFICULT"
    QUESTION = "QUESTION"


# POC 단계에서는 인메모리 저장소를 사용한다.
patients: dict[str, dict[str, Any]] = {}
sessions: dict[str, dict[str, Any]] = {}
guides: dict[str, dict[str, Any]] = {}
guide_events: list[dict[str, Any]] = []
voice_analyses: dict[str, dict[str, Any]] = {}
ai_generations: list[dict[str, Any]] = []


class PatientCreate(BaseModel):
    alias: str
    age_group: str
    goal: str
    caution: str
    guardian_contact: str


class SessionCreate(BaseModel):
    session_date: date
    goal: str
    activity: str
    response: str
    next_plan: str
    guardian_note: str


class GuideCreate(BaseModel):
    title: str
    goal: str
    steps: list[str] = Field(min_length=1)
    duration_minutes: int = Field(gt=0)
    frequency: str
    materials: str
    caution: str
    completion_criteria: str
    session_id: str | None = None


class GuardianEventCreate(BaseModel):
    event_type: GuideEventType


class AiTaskInput(BaseModel):
    therapist_id: str = "demo-therapist"
    patient_id: str | None = None
    source_type: str
    source_id: str | None = None
    input_text: str


class VoiceAnalysisCreate(BaseModel):
    file_url: str


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def random_token() -> str:
    # 보호자 공유 링크 토큰은 추측이 어려운 랜덤 문자열로 생성한다.
    return uuid4().hex + uuid4().hex[:8]


def risk_check_text(text: str) -> list[str]:
    # POC 금지 문구(치료효과 단정/진단성 표현) 탐지 규칙
    banned = [
        "반드시 좋아집니다",
        "완치됩니다",
        "가장 적합합니다",
        "진단됩니다",
        "치료 효과가 보장됩니다",
    ]
    return [phrase for phrase in banned if phrase in text]


def ensure_no_prohibited_clinical_claims(*texts: str):
    # 진단/치료 효과 단정 문구가 직접 입력되는 것을 공통 가드로 막는다.
    warnings = [warning for text in texts for warning in risk_check_text(text)]
    if warnings:
        raise HTTPException(
            status_code=422,
            detail=f"prohibited clinical claim detected: {', '.join(sorted(set(warnings)))}",
        )


def find_approved_guide_by_token(share_token: str) -> dict[str, Any] | None:
    # 보호자 공유 토큰으로 승인된 가이드만 찾는다.
    return next(
        (
            g
            for g in guides.values()
            if g["share_token"] == share_token and g["status"] == GuideStatus.APPROVED.value
        ),
        None,
    )


def load_prompt_template(task_type: str) -> tuple[str, str | None]:
    # 작업 유형에 연결된 프롬프트 템플릿을 읽어 AI 결과 메타데이터로 남긴다.
    prompt_path = PROMPT_TEMPLATE_FILES.get(task_type)
    if not prompt_path:
        return "poc-v1", None
    return prompt_path.stem, prompt_path.read_text(encoding="utf-8")


@app.post("/api/patients", status_code=201)
def create_patient(body: PatientCreate, x_therapist_id: str = Header(default="demo-therapist")):
    patient_id = str(uuid4())
    data = {
        "id": patient_id,
        "therapist_id": x_therapist_id,
        **body.model_dump(),
        "created_at": now_iso(),
        "updated_at": now_iso(),
    }
    patients[patient_id] = data
    return data


@app.get("/api/patients")
def list_patients(x_therapist_id: str = Header(default="demo-therapist")):
    return [p for p in patients.values() if p["therapist_id"] == x_therapist_id]


@app.get("/api/patients/{patient_id}")
def get_patient(patient_id: str, x_therapist_id: str = Header(default="demo-therapist")):
    patient = patients.get(patient_id)
    if not patient or patient["therapist_id"] != x_therapist_id:
        raise HTTPException(status_code=404, detail="patient not found")
    return patient


@app.post("/api/patients/{patient_id}/sessions", status_code=201)
def create_session(patient_id: str, body: SessionCreate, x_therapist_id: str = Header(default="demo-therapist")):
    if patient_id not in patients or patients[patient_id]["therapist_id"] != x_therapist_id:
        raise HTTPException(status_code=404, detail="patient not found")
    session_id = str(uuid4())
    data = {
        "id": session_id,
        "patient_id": patient_id,
        "therapist_id": x_therapist_id,
        **body.model_dump(),
        "created_at": now_iso(),
        "updated_at": now_iso(),
    }
    sessions[session_id] = data
    return data


@app.get("/api/patients/{patient_id}/sessions")
def list_sessions(patient_id: str, x_therapist_id: str = Header(default="demo-therapist")):
    return [
        s
        for s in sessions.values()
        if s["patient_id"] == patient_id and s["therapist_id"] == x_therapist_id
    ]


@app.get("/api/sessions/{session_id}")
def get_session(session_id: str, x_therapist_id: str = Header(default="demo-therapist")):
    session = sessions.get(session_id)
    if not session or session["therapist_id"] != x_therapist_id:
        raise HTTPException(status_code=404, detail="session not found")
    return session


@app.post("/api/patients/{patient_id}/guides", status_code=201)
def create_guide(patient_id: str, body: GuideCreate, x_therapist_id: str = Header(default="demo-therapist")):
    if patient_id not in patients or patients[patient_id]["therapist_id"] != x_therapist_id:
        raise HTTPException(status_code=404, detail="patient not found")
    ensure_no_prohibited_clinical_claims(body.title, body.goal, body.caution, body.completion_criteria, *body.steps)
    guide_id = str(uuid4())
    data = {
        "id": guide_id,
        "patient_id": patient_id,
        "therapist_id": x_therapist_id,
        "status": GuideStatus.DRAFT.value,
        "share_token": None,
        "approved_at": None,
        **body.model_dump(),
        "created_at": now_iso(),
        "updated_at": now_iso(),
    }
    guides[guide_id] = data
    return data


@app.get("/api/patients/{patient_id}/guides")
def list_guides(patient_id: str, x_therapist_id: str = Header(default="demo-therapist")):
    return [
        g
        for g in guides.values()
        if g["patient_id"] == patient_id and g["therapist_id"] == x_therapist_id
    ]


@app.post("/api/guides/{guide_id}/approve")
def approve_guide(guide_id: str, x_therapist_id: str = Header(default="demo-therapist")):
    guide = guides.get(guide_id)
    if not guide or guide["therapist_id"] != x_therapist_id:
        raise HTTPException(status_code=404, detail="guide not found")
    guide["status"] = GuideStatus.APPROVED.value
    guide["approved_at"] = now_iso()
    guide["share_token"] = guide["share_token"] or random_token()
    guide["updated_at"] = now_iso()
    return guide


@app.post("/api/guides/{guide_id}/share-link")
def issue_guide_share_link(guide_id: str, x_therapist_id: str = Header(default="demo-therapist")):
    guide = guides.get(guide_id)
    if not guide or guide["therapist_id"] != x_therapist_id:
        raise HTTPException(status_code=404, detail="guide not found")
    if guide["status"] != GuideStatus.APPROVED.value:
        raise HTTPException(status_code=409, detail="guide is not approved")
    guide["share_token"] = guide["share_token"] or random_token()
    guide["updated_at"] = now_iso()
    return {"guide_id": guide_id, "share_token": guide["share_token"], "share_url": f"/g/{guide['share_token']}"}


@app.get("/g/{share_token}")
def guardian_view(share_token: str):
    # 승인된 가이드만 보호자에게 노출한다.
    guide = find_approved_guide_by_token(share_token)
    if not guide:
        raise HTTPException(status_code=404, detail="guide not found")
    return {
        "title": guide["title"],
        "goal": guide["goal"],
        "steps": guide["steps"],
        "duration_minutes": guide["duration_minutes"],
        "frequency": guide["frequency"],
        "materials": guide["materials"],
        "caution": guide["caution"],
        "completion_criteria": guide["completion_criteria"],
    }


@app.post("/g/{share_token}/events", status_code=201)
def create_guardian_event(
    share_token: str,
    body: GuardianEventCreate,
    request: Request,
    user_agent: str | None = Header(default=None),
):
    # 이벤트 저장 시 IP 원문 대신 해시를 저장해 개인정보 노출을 줄인다.
    guide = find_approved_guide_by_token(share_token)
    if not guide:
        raise HTTPException(status_code=404, detail="guide not found")
    client_ip = request.client.host if request.client else "unknown"
    evt = {
        "id": str(uuid4()),
        "guide_id": guide["id"],
        "event_type": body.event_type.value,
        "user_agent": user_agent,
        "ip_hash": sha256(client_ip.encode()).hexdigest(),
        "created_at": now_iso(),
    }
    guide_events.append(evt)
    return evt


@app.get("/api/guides/{guide_id}/events")
def list_guide_events(guide_id: str, x_therapist_id: str = Header(default="demo-therapist")):
    guide = guides.get(guide_id)
    if not guide or guide["therapist_id"] != x_therapist_id:
        raise HTTPException(status_code=404, detail="guide not found")
    return [evt for evt in guide_events if evt["guide_id"] == guide_id]


def save_ai_generation(task_type: str, body: AiTaskInput, output_text: str, warnings: list[str]):
    # AI 결과는 항상 DRAFT 상태로 저장한다(치료사 승인 전 공유 금지).
    prompt_version, prompt_template = load_prompt_template(task_type)
    data = {
        "id": str(uuid4()),
        "therapist_id": body.therapist_id,
        "patient_id": body.patient_id,
        "source_type": body.source_type,
        "source_id": body.source_id,
        "task_type": task_type,
        "input_text": body.input_text,
        "output_text": output_text,
        "warnings": warnings,
        "prompt_version": prompt_version,
        "prompt_template": prompt_template,
        "model_name": "stub-model",
        "status": "DRAFT",
        "approved_at": None,
        "created_at": now_iso(),
    }
    ai_generations.append(data)
    return data


@app.post("/api/ai/guardian-rewrite")
def ai_guardian_rewrite(body: AiTaskInput):
    output = f"보호자가 이해하기 쉬운 표현: {body.input_text}"
    return save_ai_generation("GUARDIAN_REWRITE", body, output, [])


@app.post("/api/ai/structure-guide")
def ai_structure_guide(body: AiTaskInput):
    output = (
        "목표:\n- \n활동 단계:\n- \n수행 시간:\n- \n빈도:\n- \n준비물:\n- \n주의사항:\n- \n완료 기준:\n- "
    )
    return save_ai_generation("STRUCTURE_GUIDE", body, output, [])


@app.post("/api/ai/risk-check")
def ai_risk_check(body: AiTaskInput):
    warnings = risk_check_text(body.input_text)
    output = "위험 문구 없음" if not warnings else "위험 문구 감지"
    return save_ai_generation("RISK_CHECK", body, output, warnings)


@app.post("/api/ai/session-summary")
def ai_session_summary(body: AiTaskInput):
    output = f"보호자용 세션 요약 초안: {body.input_text}"
    warnings = ["내부 민감 메모 포함 여부를 치료사가 검토하세요."]
    return save_ai_generation("SESSION_SUMMARY", body, output, warnings)


@app.post("/api/patients/{patient_id}/voice-analyses", status_code=201)
def create_voice_analysis(patient_id: str, body: VoiceAnalysisCreate, x_therapist_id: str = Header(default="demo-therapist")):
    if patient_id not in patients or patients[patient_id]["therapist_id"] != x_therapist_id:
        raise HTTPException(status_code=404, detail="patient not found")
    analysis_id = str(uuid4())
    # 현재는 데모용 분석 결과를 즉시 반환한다.
    data = {
        "id": analysis_id,
        "patient_id": patient_id,
        "therapist_id": x_therapist_id,
        "file_url": body.file_url,
        "status": "COMPLETED",
        "min_pitch": 180.2,
        "max_pitch": 320.5,
        "avg_pitch": 240.1,
        "stable_range_candidate": {"min": 205.0, "max": 285.0},
        "result_json": {
            "warnings": [{"type": "LOW_CONFIDENCE_SEGMENT", "message": "일부 구간의 신뢰도가 낮아 제외되었습니다."}]
        },
        "error_message": None,
        "created_at": now_iso(),
        "completed_at": now_iso(),
    }
    voice_analyses[analysis_id] = data
    return data


@app.get("/api/voice-analyses/{analysis_id}")
def get_voice_analysis(analysis_id: str, x_therapist_id: str = Header(default="demo-therapist")):
    analysis = voice_analyses.get(analysis_id)
    if not analysis or analysis["therapist_id"] != x_therapist_id:
        raise HTTPException(status_code=404, detail="analysis not found")
    return analysis
