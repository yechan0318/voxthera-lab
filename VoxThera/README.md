# VoxThera — Music Therapy Assistant POC

이 저장소는 `Music Therapy Digital Assistant` POC를 바로 구현 시작할 수 있도록 최소 스캐폴드를 제공합니다.

## POC 범위

- 치료사: 환자 등록/조회, 세션 기록, 가이드 작성/승인, 보호자 링크 생성
- 보호자: 공유 링크 조회, 완료/어려움/질문 이벤트 전송
- AI 보조: 문구 변환, 구조화, 위험 문구 체크, 세션 요약(Draft)
- 음성 분석: 업로드 메타 입력, 피치 요약 결과 스텁

## 디렉터리

- `db/migrations`: POC 데이터 모델 SQL
- `docs/api/openapi.yaml`: API 계약 초안
- `docs/audio_integration.md`: core_api와 audio_api 연동 포인트 정리
- `docs/commit_message_template.md`: 한글 커밋 메시지 템플릿
- `services/core_api`: 핵심 도메인 API(FastAPI)
- `services/audio_api`: 음성 분석 API(FastAPI)
- `prompts`: AI 보조 작업용 프롬프트 템플릿

## 빠른 시작(로컬)

1. Python 3.11+ 설치
2. 각 서비스별 의존성 설치
3. 서버 실행

```bash
cd services/core_api
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

```bash
cd services/audio_api
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8001
```

## 주의

- 현재 구현은 POC용 인메모리 저장소/스텁이 포함되어 있습니다.
- 치료 판단/진단/치료 효과 예측 기능은 포함하지 않습니다.
- AI 결과는 항상 Draft로 저장/취급해야 합니다.

## 구현 진행 체크리스트 (Feature-based)

### 1) 치료사 기능

- [x] 환자 등록 API 구현
- [x] 환자 조회 API 구현
- [x] 세션 기록 생성 API 구현
- [x] 세션 기록 조회 API 구현
- [x] 가이드 작성 API 구현
- [x] 가이드 승인 API 구현
- [x] 보호자 공유 링크 생성 API 구현
- [x] 치료사 기능 기본 검증 테스트

### 2) 보호자 기능

- [x] 공유 링크 기반 가이드 조회 API 구현
- [x] 완료 이벤트 전송 API 구현
- [x] 어려움 이벤트 전송 API 구현
- [x] 질문 이벤트 전송 API 구현
- [x] 보호자 이벤트 저장/조회 기본 검증
- [x] 보호자 기능 기본 검증 테스트

### 3) AI 보조 기능

- [x] 보호자 문구 변환(Rewrite) 엔드포인트 구현
- [x] 세션 내용 구조화 엔드포인트 구현
- [x] 위험 문구 체크 엔드포인트 구현
- [x] 세션 요약 Draft 생성 엔드포인트 구현
- [x] AI 결과 Draft 강제 저장/표시 처리
- [x] 프롬프트 템플릿 연동(guardian_rewrite_v1, risk_check_v1)

### 4) 음성 분석 기능

- [x] 업로드 메타 입력 API 구현
- [x] 피치 요약 결과 반환 API 구현(스텁 -> 실동작 단계 구분)
- [x] audio_api <-> core_api 연동 포인트 정리
- [x] 음성 분석 요청/응답 형식 검증 테스트

### 5) POC 공통 품질/제약

- [x] 인메모리 저장소 동작 일관성 점검
- [x] OpenAPI 문서와 실제 응답 스키마 일치화
- [x] 치료 판단/진단/효과 예측 미포함 가드 처리
- [x] 에러 응답 포맷 통일
- [x] 최소 E2E 시나리오 테스트(치료사 -> 보호자 -> AI -> 음성)
