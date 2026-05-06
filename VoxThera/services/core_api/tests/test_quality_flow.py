from pathlib import Path
import sys

from fastapi.testclient import TestClient

sys.path.append(str(Path(__file__).resolve().parents[1]))

from app.main import app


client = TestClient(app)
THERAPIST_HEADER = {"x-therapist-id": "quality-therapist"}


def create_patient(alias: str = "P-quality"):
    # 공통 품질 테스트에서 재사용할 환자를 생성한다.
    res = client.post(
        "/api/patients",
        json={
            "alias": alias,
            "age_group": "child",
            "goal": "stable participation",
            "caution": "stop when tired",
            "guardian_contact": f"{alias}@example.com",
        },
        headers=THERAPIST_HEADER,
    )
    return res.json()


def create_share_token(patient_id: str):
    # 치료사 승인까지 마친 보호자 공유 토큰을 준비한다.
    guide_res = client.post(
        f"/api/patients/{patient_id}/guides",
        json={
            "title": "home rhythm practice",
            "goal": "practice a steady rhythm",
            "steps": ["tap slowly", "hum softly"],
            "duration_minutes": 10,
            "frequency": "daily",
            "materials": "timer",
            "caution": "keep the volume comfortable",
            "completion_criteria": "finish both steps comfortably",
            "session_id": None,
        },
        headers=THERAPIST_HEADER,
    )
    guide_id = guide_res.json()["id"]
    client.post(f"/api/guides/{guide_id}/approve", headers=THERAPIST_HEADER)
    share_res = client.post(f"/api/guides/{guide_id}/share-link", headers=THERAPIST_HEADER)
    return guide_id, share_res.json()["share_token"]


def test_in_memory_store_is_scoped_by_therapist():
    # 인메모리 저장소에서도 치료사별 환자 조회가 섞이지 않아야 한다.
    patient = create_patient("P-isolation")

    own_res = client.get("/api/patients", headers=THERAPIST_HEADER)
    other_res = client.get("/api/patients", headers={"x-therapist-id": "other-therapist"})

    assert patient["id"] in [item["id"] for item in own_res.json()]
    assert patient["id"] not in [item["id"] for item in other_res.json()]


def test_error_response_uses_common_shape():
    # 오류 응답은 status별 detail 문자열 대신 공통 error 객체를 사용한다.
    res = client.get("/api/patients/missing", headers=THERAPIST_HEADER)

    assert res.status_code == 404
    assert res.json() == {"error": {"code": "HTTP_404", "message": "patient not found"}}


def test_prohibited_clinical_claims_are_rejected():
    # 치료 효과 단정 문구는 가이드 생성 단계에서 차단한다.
    patient = create_patient("P-guard")

    res = client.post(
        f"/api/patients/{patient['id']}/guides",
        json={
            "title": "unsafe guide",
            "goal": "치료 효과가 보장됩니다",
            "steps": ["practice"],
            "duration_minutes": 5,
            "frequency": "daily",
            "materials": "timer",
            "caution": "none",
            "completion_criteria": "finish",
            "session_id": None,
        },
        headers=THERAPIST_HEADER,
    )

    assert res.status_code == 422
    assert res.json()["error"]["code"] == "HTTP_422"


def test_openapi_document_lists_runtime_paths():
    # 수동 OpenAPI 초안에 실제 런타임에서 쓰는 핵심 경로가 누락되지 않았는지 확인한다.
    openapi_text = (Path(__file__).resolve().parents[3] / "docs" / "api" / "openapi.yaml").read_text(
        encoding="utf-8"
    )

    for path in [
        "/api/patients",
        "/g/{shareToken}",
        "/g/{shareToken}/events",
        "/api/guides/{guideId}/events",
        "/api/ai/guardian-rewrite",
        "/api/patients/{patientId}/voice-analyses",
    ]:
        assert path in openapi_text


def test_minimum_e2e_therapist_guardian_ai_audio_flow():
    # 치료사 생성부터 보호자 이벤트, AI Draft, 음성 분석까지 최소 POC 흐름을 검증한다.
    patient = create_patient("P-e2e")
    guide_id, share_token = create_share_token(patient["id"])

    guardian_res = client.get(f"/g/{share_token}")
    event_res = client.post(f"/g/{share_token}/events", json={"event_type": "COMPLETED"})
    events_res = client.get(f"/api/guides/{guide_id}/events", headers=THERAPIST_HEADER)
    ai_res = client.post(
        "/api/ai/session-summary",
        json={
            "therapist_id": "quality-therapist",
            "patient_id": patient["id"],
            "source_type": "GUIDE",
            "source_id": guide_id,
            "input_text": "The child completed the rhythm practice comfortably.",
        },
    )
    audio_res = client.post(
        f"/api/patients/{patient['id']}/voice-analyses",
        json={"file_url": "s3://voxce-therapy/e2e.wav"},
        headers=THERAPIST_HEADER,
    )

    assert guardian_res.status_code == 200
    assert event_res.status_code == 201
    assert events_res.json()[-1]["event_type"] == "COMPLETED"
    assert ai_res.json()["status"] == "DRAFT"
    assert audio_res.json()["status"] == "COMPLETED"
