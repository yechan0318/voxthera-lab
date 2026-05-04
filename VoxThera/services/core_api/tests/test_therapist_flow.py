from pathlib import Path
import sys

from fastapi.testclient import TestClient

sys.path.append(str(Path(__file__).resolve().parents[1]))

from app.main import app


client = TestClient(app)
THERAPIST_HEADER = {"x-therapist-id": "therapist-a"}


def create_approved_guide():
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
    _, share_token = create_approved_guide()

    view_res = client.get(f"/g/{share_token}")

    assert view_res.status_code == 200
    payload = view_res.json()
    assert payload["title"] == "daily humming"
    assert payload["steps"] == ["warm up", "hum softly", "rest"]


def test_guardian_events_are_saved_and_listed_for_therapist():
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
    guide_id, share_token = create_approved_guide()
    client.post(f"/g/{share_token}/events", json={"event_type": "COMPLETED"})

    list_res = client.get(
        f"/api/guides/{guide_id}/events",
        headers={"x-therapist-id": "therapist-b"},
    )

    assert list_res.status_code == 404
