from pathlib import Path
import importlib.util

from fastapi.testclient import TestClient

app_path = Path(__file__).resolve().parents[1] / "app" / "main.py"
# Core API와 같은 패키지명 충돌을 피하려고 파일 경로로 Audio 앱을 불러온다.
spec = importlib.util.spec_from_file_location("audio_api_main", app_path)
audio_api_main = importlib.util.module_from_spec(spec)
assert spec.loader is not None
spec.loader.exec_module(audio_api_main)


client = TestClient(audio_api_main.app)


def test_analyze_voice_returns_pitch_summary_stub():
    # 분석 생성 API는 POC 피치 요약 스텁을 고정된 계약으로 반환해야 한다.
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
    # 저장된 분석은 다시 조회되고, 없는 분석 ID는 404로 응답해야 한다.
    create_res = client.post("/analyze", json={"file_url": "s3://voxce-therapy/demo.wav"})
    analysis_id = create_res.json()["id"]

    get_res = client.get(f"/analyze/{analysis_id}")
    missing_res = client.get("/analyze/missing")

    assert get_res.status_code == 200
    assert get_res.json()["id"] == analysis_id
    assert missing_res.status_code == 404
