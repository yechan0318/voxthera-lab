from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

# 음성 분석 POC API 서버
app = FastAPI(title="VoxThera Audio API", version="0.1.0")

# 분석 결과 임시 저장소(POC)
analyses: dict[str, dict[str, Any]] = {}


class AnalyzeRequest(BaseModel):
    file_url: str
    extractor: str = "pyin"


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


@app.post("/analyze", status_code=201)
def analyze_voice(body: AnalyzeRequest):
    # 실제 모델 연동 전까지는 기준 응답 형태를 유지하는 스텁을 반환한다.
    analysis_id = str(uuid4())
    result = {
        "id": analysis_id,
        "status": "COMPLETED",
        "extractor": body.extractor,
        "summary": {
            "minPitch": 180.2,
            "maxPitch": 320.5,
            "avgPitch": 240.1,
            "stableRangeCandidate": {"min": 205.0, "max": 285.0},
        },
        "warnings": [
            {
                "type": "LOW_CONFIDENCE_SEGMENT",
                "message": "일부 구간의 신뢰도가 낮아 분석에서 제외되었습니다.",
            }
        ],
        "created_at": now_iso(),
        "completed_at": now_iso(),
    }
    analyses[analysis_id] = result
    return result


@app.get("/analyze/{analysis_id}")
def get_analysis(analysis_id: str):
    # 없는 분석 ID는 명확한 404 응답으로 반환한다.
    analysis = analyses.get(analysis_id)
    if not analysis:
        raise HTTPException(status_code=404, detail="analysis not found")
    return analysis
