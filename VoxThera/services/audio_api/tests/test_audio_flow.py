from pathlib import Path
import importlib.util

from fastapi.testclient import TestClient

app_path = Path(__file__).resolve().parents[1] / "app" / "main.py"
spec = importlib.util.spec_from_file_location("audio_api_main", app_path)
audio_api_main = importlib.util.module_from_spec(spec)
assert spec.loader is not None
spec.loader.exec_module(audio_api_main)


client = TestClient(audio_api_main.app)


def test_analyze_voice_returns_pitch_summary_stub():
    res = client.post(
        "/analyze",
        json={"file_url": "s3://voxce-therapy/demo.wav", "extractor": "pyin"},
    )

    assert res.status_code == 201
    payload = res.json()
    assert payload["status"] == "COMPLETED"
    assert payload["extractor"] == "pyin"
    assert payload["summary"] == {
        "minPitch": 180.2,
        "maxPitch": 320.5,
        "avgPitch": 240.1,
        "stableRangeCandidate": {"min": 205.0, "max": 285.0},
    }
    assert payload["warnings"][0]["type"] == "LOW_CONFIDENCE_SEGMENT"


def test_get_analysis_returns_saved_result_and_404_for_missing_id():
    create_res = client.post("/analyze", json={"file_url": "s3://voxce-therapy/demo.wav"})
    analysis_id = create_res.json()["id"]

    get_res = client.get(f"/analyze/{analysis_id}")
    missing_res = client.get("/analyze/missing")

    assert get_res.status_code == 200
    assert get_res.json()["id"] == analysis_id
    assert missing_res.status_code == 404
