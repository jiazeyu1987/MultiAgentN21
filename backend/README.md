Backend (Flask + SQLite)

How to run
- Python 3.10+
- Install deps: `pip install -r backend/requirements.txt`
- Start server: `python backend/app.py`
- API base: `http://localhost:5000`

LLM configuration (required for non-mock flow)
- Set provider and API key in environment variables:
  - `LLM_PROVIDER=qwen` and `QWEN_API_KEY=...` (DashScope Qwen)
  - or `LLM_PROVIDER=openai` and `OPENAI_API_KEY=...`
- Optional: `LLM_MODEL` (defaults: `qwen-plus` or `gpt-4o-mini`)

Endpoints
- POST `/api/projects` { user_id, title, description?, status? } -> created project
- GET `/api/projects/<id>` -> { id }
- POST `/api/upload-file` { fileData(dataURL), fileName, fileType?, projectId } -> { publicUrl }
- POST `/api/manage-user-session` { action: 'load'|'clear'|'save', userId, data? } -> { success, data? }
- POST `/api/start-collaboration-llm` { projectId, requirement, fileUrls?, supervisors, supervisorPrompts } -> { messages, versions, iterationSummary, llm_status }
- POST `/api/parse-content-chart` { version_id, version_content } -> { success, data }

Static files
- Uploaded files served under `/uploads/...`.

Notes
- This backend mirrors the minimal surface used by the frontend. It stores projects/files/versions in `backend/app.db`.
- CORS is enabled for local development.
