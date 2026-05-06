# VoxThera POC - 프로젝트 TODO

## 디자인 시스템 & 기초 구축
- [x] 에디토리얼 미니멀 디자인 시스템 정의 (색상, 타이포그래피, 간격)
- [x] Didone 세리프 헤드라인 폰트 추가 (Google Fonts)
- [x] 글로벌 스타일 및 CSS 변수 설정 (index.css)
- [x] 공통 컴포넌트 상태 정의 (loading/empty/error/success)

## 공통 컴포넌트 & 레이아웃
- [x] DashboardLayout 커스터마이징 (치료사용 사이드바 네비게이션)
- [x] 헤더 컴포넌트 (로고, 사용자 정보, 로그아웃)
- [x] 에러 바운더리 및 에러 상태 UI (error.code / error.message)
- [x] 로딩 스켈레톤 컴포넌트
- [x] 빈 상태 UI 컴포넌트
- [x] 토스트 알림 시스템

## 치료사 대시보드
- [x] 대시보드 메인 화면 레이아웃
- [x] 환자 목록 카드 (최근 환자 요약)
- [x] 최근 세션 요약 카드
- [x] 최근 보호자 이벤트 요약 카드
- [x] 대시보드 데이터 페칭 (tRPC 연동)

## 환자 관리
- [x] 환자 등록 폼 (POST /api/patients)
- [x] 환자 목록 테이블 (GET /api/patients)
- [x] 환자 상세 조회 (GET /api/patients/{patient_id})
- [x] 환자 목록 페이지 UI
- [x] 환자 등록 모달/페이지 UI

## 환자 상세 화면 - 세션 탭
- [x] 세션 탭 레이아웃
- [x] 세션 목록 테이블 (GET /api/patients/{patient_id}/sessions)
- [x] 세션 기록 작성 폼 (POST /api/patients/{patient_id}/sessions)
- [x] 세션 상세 조회 (GET /api/sessions/{session_id})
- [x] 세션 데이터 페칭 및 상태 관리

## 환자 상세 화면 - 가이드 탭
- [x] 가이드 탭 레이아웃
- [x] 가이드 목록 (GET /api/patients/{patient_id}/guides)
- [x] 가이드 작성 폼 (POST /api/patients/{patient_id}/guides)
- [x] 가이드 상세 조회 UI
- [x] 가이드 데이터 페칭 및 상태 관리

## 환자 상세 화면 - 음성분석 탭
- [x] 음성분석 탭 레이아웃
- [x] 음성분석 요청 폼 (POST /api/patients/{patient_id}/voice-analyses)
- [x] 음성분석 결과 조회 (GET /api/voice-analyses/{analysis_id})
- [x] 음성분석 결과 표시 (전사 텍스트 + 타임스탬프 세그먼트)
- [x] 음성분석 데이터 페칭 및 상태 관리

## 가이드 작성/승인/공유 플로우
- [x] 가이드 작성 화면 (AI 보조 기능 통합)
- [x] AI 보조 결과 표시 (task_type, output_text, warnings)
- [x] DRAFT 배지 강조 표시
- [x] 가이드 승인 플로우 (POST /api/guides/{guide_id}/approve)
- [x] 공유 링크 발급 (POST /api/guides/{guide_id}/share-link)
- [x] 가이드 상태 관리 (draft → approved → shared)

## AI 보조 결과 화면
- [x] AI 보조 결과 컴포넌트 (guardian-rewrite, structure-guide, risk-check, session-summary)
- [x] DRAFT 상태 강조 표시
- [x] 경고 메시지 표시 (warnings)
- [x] AI 결과 편집 UI
- [x] AI 결과 승인/거절 UI

## 보호자 공유 페이지
- [x] 공유 페이지 라우트 (/g/{share_token})
- [x] 공유 페이지 레이아웃 (모바일 우선)
- [x] 가이드 조회 (GET /g/{share_token})
- [x] 가이드 콘텐츠 표시
- [x] 이벤트 전송 UI (완료/어려움/질문)
- [x] 이벤트 전송 (POST /g/{share_token}/events)

## 이벤트 타임라인
- [x] 이벤트 타임라인 화면 레이아웃
- [x] 이벤트 목록 조회 (GET /api/guides/{guide_id}/events)
- [x] 이벤트 필터 (COMPLETED/DIFFICULT/QUESTION)
- [x] 이벤트 타임스탬프 표시
- [x] 이벤트 데이터 페칭 및 상태 관리

## 서버 API 연동
- [x] tRPC 프로시저 정의 (환자, 세션, 가이드, 음성분석, 이벤트)
- [x] API 에러 처리 (error.code / error.message)
- [x] x-therapist-id 헤더 처리
- [x] 외부 API 호출 (http://localhost:8000)

## 환경 설정 분리
- [x] Core/Audio API Base URL을 프론트 설정 파일로 분리 (`client/src/config/apiConfig.ts`)
- [x] `.env.example` 추가 및 운영/로컬 주소 전환 가이드 반영

## 테스트 & 검증
- [x] 치료사 로그인 및 대시보드 표시
- [x] 환자 등록 및 조회 플로우 (vitest)
- [x] 세션 기록 작성 및 조회 플로우 (vitest)
- [x] 가이드 작성/승인/공유 플로우 (vitest)
- [x] 보호자 공유 페이지 접근 및 이벤트 전송 (vitest)
- [x] 음성분석 요청 및 결과 조회 (vitest)
- [x] 에러 상태 처리 및 UI 표시
- [x] 모바일 반응형 테스트

## 최종 배포
- [x] 프로젝트 최종 검토
- [x] 성능 최적화
- [x] 접근성 검증
- [x] 체크포인트 생성 및 배포


## UI/UX 전문 디자인 업그레이드

### 디자인 시스템 고도화
- [x] 프리미엄 색상 팔레트 재정의 (메인, 서브, 강조, 상태 색상)
- [x] 타이포그래피 계층 구조 개선 (h1-h6, body, caption)
- [x] 그림자 및 깊이감 시스템 추가 (elevation levels)
- [x] 간격 시스템 정밀화 (8px 그리드 기반)
- [x] 아이콘 일관성 강화 (크기, 스타일, 색상)

### 대시보드 UI 재설계
- [x] 카드 레이아웃 고급화 (보더, 배경, 호버 효과)
- [x] 통계 위젯 시각화 개선 (차트, 수치 강조)
- [x] 빠른 작업 버튼 UX 개선 (아이콘 추가, 상태 피드백)
- [x] 네비게이션 개선 (사이드바 디자인, 활성 상태 표시)

### 환자 관리 화면 고도화
- [x] 테이블 디자인 프리미엄화 (헤더, 행 호버, 정렬 표시)
- [x] 환자 카드 정보 구조 개선 (시각적 계층)
- [x] 검색/필터 UI 개선 (입력 필드, 태그, 상태 필터)
- [x] 환자 상세 탭 디자인 (탭 스타일, 콘텐츠 영역)

### 가이드 플로우 디자인 개선
- [x] 탭 네비게이션 고급화 (진행 표시, 완료 상태)
- [x] 폼 입력 필드 UX 개선 (레이블, 도움말, 에러 메시지)
- [x] AI 결과 카드 시각적 강조 (배경, 테두리, 배지)
- [x] 승인/거절 버튼 상태 피드백 추가

### 보호자 공유 페이지 UX 최적화
- [x] 모바일 우선 레이아웃 개선 (터치 타겟 크기)
- [x] 이벤트 버튼 시각적 구분 (색상, 아이콘, 크기)
- [x] 피드백 메시지 UI 개선 (토스트, 모달 스타일)
- [x] 가이드 콘텐츠 가독성 개선 (줄 높이, 폰트 크기)

### 이벤트 타임라인 디자인
- [x] 타임라인 시각화 개선 (라인, 아이콘, 색상 구분)
- [x] 필터 버튼 UX 개선 (토글 스타일, 선택 상태)
- [x] 이벤트 카드 정보 구조 개선 (타임스탐프, 메모, 사용자)
- [x] 요약 통계 시각화 추가 (카운트, 차트)

### 공통 컴포넌트 고급화
- [x] 버튼 스타일 다양화 (primary, secondary, tertiary, danger)
- [x] 입력 필드 UX 개선 (포커스 상태, 검증 피드백)
- [x] 모달/다이얼로그 디자인 고도화
- [x] 로딩 애니메이션 추가 (스피너, 스켈레톤)
- [x] 토스트 알림 스타일 개선

### 인터랙션 및 애니메이션
- [x] 페이지 전환 애니메이션 추가
- [x] 호버 효과 일관성 강화
- [x] 클릭 피드백 (ripple, scale 효과)
- [x] 로딩 상태 전환 애니메이션
- [x] 에러 상태 시각적 피드백

### 모바일 반응형 최적화
- [x] 모바일 네비게이션 개선 (하단 탭 또는 드로어)
- [x] 터치 타겟 크기 최적화 (최소 44px)
- [x] 모바일 폼 입력 UX 개선
- [x] 모바일 테이블 레이아웃 변환 (카드 뷰)
- [x] 모바일 모달/다이얼로그 풀스크린 처리

### 접근성 및 사용성
- [x] 색상 대비 검증 (WCAG AA 기준)
- [x] 포커스 표시 개선 (키보드 네비게이션)
- [x] 폼 라벨 및 에러 메시지 명확화
- [x] 스크린 리더 지원 (aria 속성)
- [x] 키보드 단축키 추가 (선택사항)
