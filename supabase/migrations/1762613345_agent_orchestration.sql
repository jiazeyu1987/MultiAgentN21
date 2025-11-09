-- Agent orchestration tables for resumable execution
create table if not exists agent_jobs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete set null,
  session_id uuid references collaboration_sessions(id) on delete set null,
  spec jsonb not null default '{}'::jsonb,
  status text not null default 'queued', -- queued|in_progress|completed|failed|canceled
  priority int not null default 100,
  retries int not null default 0,
  max_retries int not null default 3,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists agent_steps (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references agent_jobs(id) on delete cascade,
  name text not null,
  input jsonb not null default '{}'::jsonb,
  output jsonb,
  checkpoint jsonb, -- arbitrary state for resumption
  status text not null default 'queued', -- queued|in_progress|completed|failed|canceled|stalled
  attempt int not null default 0,
  error text,
  started_at timestamptz,
  finished_at timestamptz,
  heartbeat_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists agent_events (
  id bigserial primary key,
  step_id uuid references agent_steps(id) on delete cascade,
  job_id uuid references agent_jobs(id) on delete cascade,
  type text not null, -- log|retry|heartbeat|checkpoint|error|transition
  data jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_agent_steps_job on agent_steps(job_id);
create index if not exists idx_agent_steps_status on agent_steps(status);
create index if not exists idx_agent_jobs_status on agent_jobs(status);

-- Triggers to keep updated_at current
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger agent_jobs_set_updated
before update on agent_jobs
for each row execute function set_updated_at();

create trigger agent_steps_set_updated
before update on agent_steps
for each row execute function set_updated_at();
