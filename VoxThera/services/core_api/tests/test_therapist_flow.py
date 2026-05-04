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


def test_voice_analysis_request_and_response_shape():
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
