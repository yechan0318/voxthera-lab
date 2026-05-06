# 생성 파일 기록 (Generated Files Log)

앞으로 파일이 생성될 때마다 이 문서에 생성 목적과 위치를 기록합니다.

## 2026-05-04

1. `README.md`
- 목적: VoxThera POC 범위/실행 방법/구조 안내

2. `db/migrations/001_init.sql`
- 목적: POC 핵심 도메인 DB 스키마 초기 마이그레이션

3. `docs/api/openapi.yaml`
- 목적: POC API 계약 초안 정의

4. `services/core_api/requirements.txt`
- 목적: Core API 실행 의존성 정의

5. `services/core_api/app/main.py`
- 목적: 치료사/보호자/AI/음성분석 요청 흐름 API 스텁 구현

6. `services/audio_api/requirements.txt`
- 목적: Audio API 실행 의존성 정의

7. `services/audio_api/app/main.py`
- 목적: 음성 분석 결과 형식 검증용 스텁 API 구현

8. `prompts/guardian_rewrite_v1.md`
- 목적: 보호자 문구 변환 프롬프트 규칙 정의

9. `prompts/risk_check_v1.md`
- 목적: 위험 문구 체크 프롬프트 규칙 정의

10. `.gitignore`
- 목적: 가상환경/파이썬 캐시 파일 버전관리 제외

11. `docs/audio_integration.md`
- 목적: `core_api`와 `audio_api`의 음성 분석 계약/연동 포인트 정리

12. `services/audio_api/tests/test_audio_flow.py`
- 목적: 음성 분석 API 요청/응답 형식과 조회 실패 응답 검증 테스트

13. `services/core_api/tests/test_quality_flow.py`
- 목적: 공통 품질, 에러 포맷, 금지 문구 가드, 최소 E2E 흐름 검증 테스트

14. `docs/commit_message_template.md`
- 목적: 한글 커밋 메시지 작성 템플릿과 규칙 정의
