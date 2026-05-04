from pathlib import Path
import sys

from fastapi.testclient import TestClient

sys.path.append(str(Path(__file__).resolve().parents[1]))

from app.main import app


client = TestClient(app)
THERAPIST_HEADER = {"x-therapist-id": "therapist-a"}


def test_patient_create_and_list():
    create_res = client.post(
        "/api/patients",
        json={
            "alias": "P-001",
            "age_group": "child",
            "goal": "increase vocal stability",
            "caution": "avoid high volume",
            "guardian_contact": "guardian@example.com",
        },
        headers=THERAPIST_HEADER,
    )
    assert create_res.status_code == 201
    patient = create_res.json()
    assert patient["therapist_id"] == "therapist-a"

    list_res = client.get("/api/patients", headers=THERAPIST_HEADER)
    assert list_res.status_code == 200
    patient_ids = [item["id"] for item in list_res.json()]
    assert patient["id"] in patient_ids


def test_guide_approve_and_share_link():
    patient_res = client.post(
        "/api/patients",
        json={
            "alias": "P-002",
            "age_group": "child",
            "goal": "participation",
            "caution": "short sessions",
            "guardian_contact": "guardian2@example.com",
        },
        headers=THERAPIST_HEADER,
    )
    patient_id = patient_res.json()["id"]

    guide_res = client.post(
        f"/api/patients/{patient_id}/guides",
        json={
            "title": "rhythm training",
            "goal": "keep tempo",
            "steps": ["clap", "hum"],
            "duration_minutes": 10,
            "frequency": "daily",
            "materials": "metronome",
            "caution": "rest when tired",
            "completion_criteria": "finish both steps",
            "session_id": None,
        },
        headers=THERAPIST_HEADER,
    )
    guide_id = guide_res.json()["id"]

    not_approved_share = client.post(f"/api/guides/{guide_id}/share-link", headers=THERAPIST_HEADER)
    assert not_approved_share.status_code == 409

    approve_res = client.post(f"/api/guides/{guide_id}/approve", headers=THERAPIST_HEADER)
    assert approve_res.status_code == 200
    assert approve_res.json()["status"] == "APPROVED"

    share_res = client.post(f"/api/guides/{guide_id}/share-link", headers=THERAPIST_HEADER)
    assert share_res.status_code == 200
    payload = share_res.json()
    assert payload["guide_id"] == guide_id
    assert payload["share_url"].startswith("/g/")


def ai_payload(input_text: str):
    return {
        "therapist_id": "therapist-a",
        "patient_id": None,
        "source_type": "SESSION_NOTE",
        "source_id": None,
        "input_text": input_text,
    }


def assert_ai_draft(payload):
    assert payload["status"] == "DRAFT"
    assert payload["approved_at"] is None
    assert payload["model_name"] == "stub-model"


def test_ai_guardian_rewrite_uses_prompt_template_and_stores_draft():
    res = client.post(
        "/api/ai/guardian-rewrite",
        json=ai_payload("오늘은 소리를 짧게 내는 연습을 했습니다."),
    )

    assert res.status_code == 200
    payload = res.json()
    assert payload["task_type"] == "GUARDIAN_REWRITE"
    assert payload["prompt_version"] == "guardian_rewrite_v1"
    assert "치료사가 작성한 텍스트" in payload["prompt_template"]
    assert "보호자가 이해하기 쉬운 표현" in payload["output_text"]
    assert_ai_draft(payload)


def test_ai_risk_check_detects_banned_claims_with_template_version():
    res = client.post(
        "/api/ai/risk-check",
        json=ai_payload("이 연습을 하면 반드시 좋아집니다. 치료 효과가 보장됩니다."),
    )

    assert res.status_code == 200
    payload = res.json()
    assert payload["task_type"] == "RISK_CHECK"
    assert payload["prompt_version"] == "risk_check_v1"
    assert "다음 금지 표현을 감지한다" in payload["prompt_template"]
    assert payload["warnings"] == ["반드시 좋아집니다", "치료 효과가 보장됩니다"]
    assert_ai_draft(payload)


def test_ai_structure_and_session_summary_are_saved_as_drafts():
    structure_res = client.post(
        "/api/ai/structure-guide",
        json=ai_payload("보호자와 함께 하루 10분 허밍을 연습합니다."),
    )
    summary_res = client.post(
        "/api/ai/session-summary",
        json=ai_payload("짧은 발성은 안정적이었고 다음에는 리듬 활동을 이어갑니다."),
    )

    assert structure_res.status_code == 200
    assert summary_res.status_code == 200
    assert structure_res.json()["task_type"] == "STRUCTURE_GUIDE"
    assert "목표:" in structure_res.json()["output_text"]
    assert summary_res.json()["task_type"] == "SESSION_SUMMARY"
    assert summary_res.json()["warnings"] == ["내부 민감 메모 포함 여부를 치료사가 검토하세요."]
    assert_ai_draft(structure_res.json())
    assert_ai_draft(summary_res.json())
