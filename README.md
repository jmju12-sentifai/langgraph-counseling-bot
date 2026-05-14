# Mindflow — LangGraph 심리 상담 챗봇

LangGraph 다이아몬드 4-에이전트 구조 기반의 AI 심리 상담 챗봇입니다.

## 아키텍처

```
                    START
                      │
                      ▼
            ┌─────────────────┐
            │   Agent 1       │
            │  의도 파악       │
            │  (intent)       │
            └────────┬────────┘
                     │
          ┌──────────┴──────────┐
          │ "joke"              │ "counsel"
          ▼                     ▼
┌──────────────────┐  ┌──────────────────┐
│    Agent 2       │  │    Agent 3       │
│  농담 에이전트    │  │  상담 에이전트    │
│  (유머 응답)     │  │  (공감 + 질문)   │
└────────┬─────────┘  └────────┬─────────┘
         │                     │
         └──────────┬──────────┘
                    ▼
          ┌──────────────────┐
          │    Agent 4       │
          │  공감 에이전트    │
          │ (따뜻한 마무리)  │
          └────────┬─────────┘
                   │
                  END
```

## 기술 스택

| 레이어 | 기술 |
|--------|------|
| 프론트엔드 | Next.js 14 (App Router), Tailwind CSS, TypeScript |
| 백엔드 | FastAPI, LangGraph, Python 3.11+ |
| LLM | Google Gemini (gemini-1.5-flash) |
| 데이터베이스 | Supabase (PostgreSQL) |

## 로컬 실행 방법

### 백엔드

```bash
cd backend

# 가상환경 생성 및 활성화
python -m venv venv
source venv/bin/activate       # macOS/Linux
# venv\Scripts\activate.bat   # Windows

# 패키지 설치
pip install -r requirements.txt

# 환경변수 설정
cp .env.example .env
# .env 파일을 열어 실제 값 입력

# 서버 실행
uvicorn main:app --reload --port 8000
```

백엔드 서버: http://localhost:8000
API 문서: http://localhost:8000/docs

### 프론트엔드

```bash
cd frontend

# 패키지 설치
npm install

# 환경변수 설정
cp .env.local.example .env.local
# 필요 시 .env.local 수정 (기본값: http://localhost:8000)

# 개발 서버 실행
npm run dev
```

프론트엔드: http://localhost:3000

## Supabase 설정

### 1. Supabase 프로젝트 생성

[supabase.com](https://supabase.com) 에서 새 프로젝트를 생성합니다.

### 2. 테이블 생성

Supabase 대시보드 → SQL Editor 에서 아래 SQL을 실행합니다:

```sql
-- sessions 테이블
create table sessions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamp with time zone default now()
);

-- messages 테이블
create table messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references sessions(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  intent text check (intent in ('joke', 'counsel')),
  created_at timestamp with time zone default now()
);

-- 인덱스
create index on messages(session_id, created_at);
```

### 3. API 키 확인

Supabase 대시보드 → Settings → API 에서 확인:
- **Project URL** → `SUPABASE_URL`
- **anon public key** → `SUPABASE_ANON_KEY`

## 환경변수 설정

### 백엔드 (`backend/.env`)

| 변수명 | 설명 | 획득 방법 |
|--------|------|-----------|
| `GOOGLE_API_KEY` | Gemini API 키 | [Google AI Studio](https://aistudio.google.com/app/apikey) |
| `SUPABASE_URL` | Supabase 프로젝트 URL | Supabase 대시보드 → Settings → API |
| `SUPABASE_ANON_KEY` | Supabase 익명 키 | Supabase 대시보드 → Settings → API |

### 프론트엔드 (`frontend/.env.local`)

| 변수명 | 설명 | 기본값 |
|--------|------|--------|
| `NEXT_PUBLIC_API_URL` | 백엔드 API URL | `http://localhost:8000` |

## 에이전트 설명

| 에이전트 | 역할 | 시스템 프롬프트 핵심 |
|----------|------|---------------------|
| Agent 1 (Intent Classifier) | 사용자 의도를 `joke` / `counsel` 로 분류 | JSON 응답 강제 |
| Agent 2 (Joke Agent) | 가볍고 유머러스한 응답 | 친근하고 위트 있는 친구 |
| Agent 3 (Counsel Agent) | 감정 반영 + 개방형 질문 | 공감 능력이 뛰어난 심리 상담사 |
| Agent 4 (Empathy Agent) | 어느 경로든 따뜻한 마무리 추가 | 공감 레이어 덧붙이기 |
