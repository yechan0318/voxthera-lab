from pathlib import Path
import sys

from fastapi.testclient import TestClient

sys.path.append(str(Path(__file__).resolve().parents[1]))

from app.main import app


client = TestClient(app)
THERAPIST_HEADER = {"x-therapist-id": "therapist-a"}


def create_approved_guide():
    # 보호자 공유 흐름 테스트에서 재사용할 승인 가이드를 준비한다.
    patient_res = client.post(
        "/api/patients",
        json={
            "alias": "P-guardian",
            "age_group": "child",
            "goal": "home practice",
            "caution": "stop when tired",
            "guardian_contact": "guardian@example.com",
        },
        headers=THERAPIST_HEADER,
    )
    patient_id = patient_res.json()["id"]

    guide_res = client.post(
        f"/api/patients/{patient_id}/guides",
        json={
            "title": "daily humming",
            "goal": "practice steady tone",
            "steps": ["warm up", "hum softly", "rest"],
            "duration_minutes": 8,
            "frequency": "daily",
            "materials": "timer",
            "caution": "keep volume comfortable",
            "completion_criteria": "finish without throat discomfort",
            "session_id": None,
        },
        headers=THERAPIST_HEADER,
    )
    guide_id = guide_res.json()["id"]
    client.post(f"/api/guides/{guide_id}/approve", headers=THERAPIST_HEADER)

    share_res = client.post(f"/api/guides/{guide_id}/share-link", headers=THERAPIST_HEADER)
    return guide_id, share_res.json()["share_token"]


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


def test_guardian_can_view_approved_guide():
    # 승인된 공유 링크로 보호자가 가이드 내용을 조회할 수 있어야 한다.
    _, share_token = create_approved_guide()

    view_res = client.get(f"/g/{share_token}")

    assert view_res.status_code == 200
    payload = view_res.json()
    assert payload["title"] == "daily humming"
    assert payload["steps"] == ["warm up", "hum softly", "rest"]


def test_guardian_events_are_saved_and_listed_for_therapist():
    # 보호자가 보낸 완료/어려움/질문 이벤트는 치료사가 조회할 수 있어야 한다.
    guide_id, share_token = create_approved_guide()

    for event_type in ["COMPLETED", "DIFFICULT", "QUESTION"]:
        event_res = client.post(
            f"/g/{share_token}/events",
            json={"event_type": event_type},
            headers={"user-agent": "guardian-test-client"},
        )
        assert event_res.status_code == 201
        event_payload = event_res.json()
        assert event_payload["guide_id"] == guide_id
        assert event_payload["event_type"] == event_type
        assert event_payload["ip_hash"]

    list_res = client.get(f"/api/guides/{guide_id}/events", headers=THERAPIST_HEADER)

    assert list_res.status_code == 200
    event_types = [item["event_type"] for item in list_res.json()]
    assert event_types[-3:] == ["COMPLETED", "DIFFICULT", "QUESTION"]


def test_other_therapist_cannot_list_guardian_events():
    # 다른 치료사는 해당 가이드의 보호자 이벤트를 조회할 수 없어야 한다.
    guide_id, share_token = create_approved_guide()
    client.post(f"/g/{share_token}/events", json={"event_type": "COMPLETED"})

    list_res = client.get(
        f"/api/guides/{guide_id}/events",
        headers={"x-therapist-id": "therapist-b"},
    )

    assert list_res.status_code == 404


def ai_payload(input_text: str):
    # AI 테스트 요청 본문을 일관된 형태로 만든다.
    return {
        "therapist_id": "therapist-a",
        "patient_id": None,
        "source_type": "SESSION_NOTE",
        "source_id": None,
        "input_text": input_text,
    }


def assert_ai_draft(payload):
    # 모든 AI 결과는 치료사 승인 전 Draft 상태로만 저장되어야 한다.
    assert payload["status"] == "DRAFT"
    assert payload["approved_at"] is None
    assert payload["model_name"] == "stub-model"


def test_ai_guardian_rewrite_uses_prompt_template_and_stores_draft():
    # 보호자 문구 변환은 연결된 프롬프트 버전과 Draft 상태를 함께 반환한다.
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
    # 위험 문구 체크는 금지 표현 목록과 프롬프트 템플릿 버전을 함께 검증한다.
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
    # 구조화와 세션 요약 결과도 예외 없이 Draft로 저장되어야 한다.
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


def test_voice_analysis_request_and_response_shape():
    # Core API의 음성 분석 요청/조회 응답은 Audio API 계약과 맞는 필드를 반환해야 한다.
    patient_res = client.post(
        "/api/patients",
        json={
            "alias": "P-voice",
            "age_group": "child",
            "goal": "pitch stability",
            "caution": "avoid strain",
            "guardian_contact": "voice@example.com",
        },
        headers=THERAPIST_HEADER,
    )
    patient_id = patient_res.json()["id"]

    create_res = client.post(
        f"/api/patients/{patient_id}/voice-analyses",
        json={"file_url": "s3://voxce-therapy/session.wav"},
        headers=THERAPIST_HEADER,
    )

    assert create_res.status_code == 201
    payload = create_res.json()
    assert payload["status"] == "COMPLETED"
    assert payload["file_url"] == "s3://voxce-therapy/session.wav"
    assert payload["min_pitch"] == 180.2
    assert payload["max_pitch"] == 320.5
    assert payload["avg_pitch"] == 240.1
    assert payload["stable_range_candidate"] == {"min": 205.0, "max": 285.0}
    assert payload["result_json"]["warnings"][0]["type"] == "LOW_CONFIDENCE_SEGMENT"

    get_res = client.get(f"/api/voice-analyses/{payload['id']}", headers=THERAPIST_HEADER)
    assert get_res.status_code == 200
    assert get_res.json()["id"] == payload["id"]
