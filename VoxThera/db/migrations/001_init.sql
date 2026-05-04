CREATE TABLE users (
  id UUID PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('THERAPIST', 'ADMIN')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE patients (
  id UUID PRIMARY KEY,
  therapist_id UUID NOT NULL REFERENCES users(id),
  alias TEXT NOT NULL,
  age_group TEXT NOT NULL,
  goal TEXT NOT NULL,
  caution TEXT NOT NULL,
  guardian_contact TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE sessions (
  id UUID PRIMARY KEY,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  therapist_id UUID NOT NULL REFERENCES users(id),
  session_date DATE NOT NULL,
  goal TEXT NOT NULL,
  activity TEXT NOT NULL,
  response TEXT NOT NULL,
  next_plan TEXT NOT NULL,
  guardian_note TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE guides (
  id UUID PRIMARY KEY,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  session_id UUID REFERENCES sessions(id) ON DELETE SET NULL,
  therapist_id UUID NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  goal TEXT NOT NULL,
  steps JSONB NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  frequency TEXT NOT NULL,
  materials TEXT NOT NULL,
  caution TEXT NOT NULL,
  completion_criteria TEXT NOT NULL,
  share_token TEXT UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('DRAFT', 'APPROVED')),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE guide_events (
  id UUID PRIMARY KEY,
  guide_id UUID NOT NULL REFERENCES guides(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN ('OPENED', 'COMPLETED', 'DIFFICULT', 'QUESTION')),
  user_agent TEXT,
  ip_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE voice_analyses (
  id UUID PRIMARY KEY,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  therapist_id UUID NOT NULL REFERENCES users(id),
  file_url TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('PENDING', 'COMPLETED', 'FAILED')),
  min_pitch DOUBLE PRECISION,
  max_pitch DOUBLE PRECISION,
  avg_pitch DOUBLE PRECISION,
  stable_range_candidate JSONB,
  result_json JSONB,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE ai_generations (
  id UUID PRIMARY KEY,
  therapist_id UUID NOT NULL REFERENCES users(id),
  patient_id UUID REFERENCES patients(id) ON DELETE SET NULL,
  source_type TEXT NOT NULL,
  source_id UUID,
  task_type TEXT NOT NULL CHECK (task_type IN ('GUARDIAN_REWRITE', 'STRUCTURE_GUIDE', 'RISK_CHECK', 'SESSION_SUMMARY')),
  input_text TEXT NOT NULL,
  output_text TEXT NOT NULL,
  warnings JSONB NOT NULL DEFAULT '[]'::jsonb,
  prompt_version TEXT NOT NULL,
  model_name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('DRAFT', 'APPROVED')),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_patients_therapist ON patients(therapist_id);
CREATE INDEX idx_sessions_patient ON sessions(patient_id);
CREATE INDEX idx_guides_patient ON guides(patient_id);
CREATE INDEX idx_guide_events_guide ON guide_events(guide_id);
CREATE INDEX idx_voice_analyses_patient ON voice_analyses(patient_id);
CREATE INDEX idx_ai_generations_patient ON ai_generations(patient_id);
