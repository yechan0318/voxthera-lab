# 음성 분석 API 연동 정리

## POC 경계

- `core_api`는 환자 권한 확인과 음성 분석 요청/결과 저장을 담당한다.
- `audio_api`는 피치 추출과 표준화된 분석 결과 반환을 담당한다.
- 현재 POC에서는 실제 HTTP 연동 전 단계로 계약을 고정한다. `core_api`의 음성 분석 응답은 `audio_api`의 `/analyze` 응답 요약 필드와 같은 의미를 가진다.

## 계약 매핑

| audio_api 필드 | core_api 필드 |
| --- | --- |
| `id` | `id` |
| `status` | `status` |
| `summary.minPitch` | `min_pitch` |
| `summary.maxPitch` | `max_pitch` |
| `summary.avgPitch` | `avg_pitch` |
| `summary.stableRangeCandidate` | `stable_range_candidate` |
| `warnings` | `result_json.warnings` |

## 다음 연동 단계

서비스 발견 방식과 재시도 정책이 정해지면 `POST /api/patients/{patient_id}/voice-analyses`의 인라인 스텁을 `audio_api` HTTP 호출로 교체한다.
