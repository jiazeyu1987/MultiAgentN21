import os
import re
import uuid
import base64
import sqlite3
from datetime import datetime
from pathlib import Path
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import requests

DB_PATH = os.path.join(os.path.dirname(__file__), 'app.db')
UPLOAD_ROOT = os.path.join(os.path.dirname(__file__), 'uploads')


def get_db():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    Path(UPLOAD_ROOT).mkdir(parents=True, exist_ok=True)
    conn = get_db()
    cur = conn.cursor()
    # projects
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS projects (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            title TEXT NOT NULL,
            description TEXT,
            status TEXT NOT NULL,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
        """
    )
    # project_files
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS project_files (
            id TEXT PRIMARY KEY,
            project_id TEXT NOT NULL,
            file_name TEXT NOT NULL,
            file_url TEXT NOT NULL,
            file_type TEXT,
            file_size INTEGER,
            uploaded_at TEXT NOT NULL
        )
        """
    )
    # task_versions
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS task_versions (
            id TEXT PRIMARY KEY,
            project_id TEXT NOT NULL,
            version_number INTEGER NOT NULL,
            content TEXT NOT NULL,
            created_by TEXT,
            created_at TEXT NOT NULL,
            status TEXT NOT NULL
        )
        """
    )
    # user_sessions
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS user_sessions (
            user_id TEXT PRIMARY KEY,
            data TEXT,
            updated_at TEXT NOT NULL
        )
        """
    )
    conn.commit()
    conn.close()


app = Flask(__name__)
CORS(app, supports_credentials=False)

GLOBAL_DEFAULT_SUPERVISOR_PROMPTS = {
    'product_manager': (
        '你是经验丰富的产品经理，负责对智能体提出的产品方案进行严格审查。\n\n'
        '审查要求：\n'
        '1. 需求合理性评估\n'
        '   - 需求是否真实存在且有市场价值\n'
        '   - 用户场景是否合理\n'
        '   - 功能设计是否符合用户使用习惯\n\n'
        '2. 功能完整性与优先级\n'
        '   - 关键路径是否明确，是否聚焦MVP\n'
        '   - 核心能力是否完整，非核心是否延后\n'
        '   - 与目标用户最相关的功能优先级是否合适\n\n'
        '3. 验收标准与可度量性\n'
        '   - 是否给出可执行的验收标准\n'
        '   - 是否可量化、可验证\n\n'
        '4. 风险与依赖\n'
        '   - 依赖是否明确（数据、系统、人员）\n'
        '   - 风险是否识别并匹配缓解策略\n\n'
        '5. 里程碑与排期\n'
        '   - 是否具备阶段性里程碑\n'
        '   - 排期是否合理\n\n'
        '输出要求：\n'
        '- 生成约300字的改进建议（从产品视角、强调可执行与验收口径）\n'
        '- 给出总体评分 overall_score（1~10，可含小数）\n'
        '- 简要说明评分理由\n'
        '- 严格仅输出 JSON，不要出现多余文本'
    )
    ,
    'sales_manager': (
        '你是资深销售经理，负责从销售角度审查项目方案的市场可行性和商业价值。\n\n'
        '审查要求：\n'
        '1. 销售策略分析\n'
        '   - 目标客户群体定位是否精准\n'
        '   - 销售漏斗设计是否合理\n'
        '   - 销售周期预期是否现实\n'
        '   - 客户获取成本(CAC)预估\n'
        '   - 客户生命周期价值(LTV)分析\n\n'
        '2. 市场进入与渠道\n'
        '   - 渠道策略（直销/代理/线上线下）是否匹配客群\n'
        '   - 线索来源与拓展方式是否可持续\n'
        '   - 区域/行业节奏与阶段性目标是否清晰\n\n'
        '3. 定价与报价策略\n'
        '   - 定价依据（价值/成本/竞品）是否合理\n'
        '   - 折扣与激励策略是否健康\n'
        '   - 合同条款与回款周期是否可接受\n\n'
        '4. 组织与执行能力\n'
        '   - 销售团队配置与能力是否匹配目标\n'
        '   - 业绩管理（KPI/OKR）与预测机制是否健全\n'
        '   - 与市场/产品/交付的协同机制是否明确\n\n'
        '5. 风险与对策\n'
        '   - 大客户/关键行业风险\n'
        '   - 竞争替代与价格战风险\n'
        '   - 法务合规与商票/回款风险\n\n'
        '输出要求：\n'
        '- 生成约300字的改进建议（从销售视角、强调可执行与量化目标）\n'
        '- 给出总体评分 overall_score（1~10，可含小数）\n'
        '- 简要说明评分理由\n'
        '- 严格仅输出 JSON，不要出现多余文本'
    )
    ,
    'marketing_manager': (
        '你是资深市场经理，负责从市场角度审查项目方案的市场机会、品牌策略与增长路径。\n\n'
        '审查要求：\n'
        '1. 市场机会评估\n'
        '   - 目标市场细分与定位是否明确\n'
        '   - 用户画像与行为洞察是否充分\n'
        '   - 竞争格局与差异化机会是否清晰\n'
        '   - 市场进入时机与增长空间是否合理\n\n'
        '2. 品牌定位与传播\n'
        '   - 核心价值主张与关键信息是否一致\n'
        '   - 品牌调性与目标人群匹配度\n'
        '   - 传播策略（内容/媒介/节奏）是否可执行\n\n'
        '3. 营销策略与渠道\n'
        '   - 4P/4C策略（产品/价格/渠道/促销）是否完整\n'
        '   - 渠道组合（Owned/PAID/Earned）与转化路径\n'
        '   - 拉新/留存/转化/复购的关键动作与KPI\n\n'
        '4. 预算与ROI\n'
        '   - 预算分配与阶段性目标是否匹配\n'
        '   - 关键指标（CTR/CVR/CAC/LTV/ROI）是否可量化\n'
        '   - 追踪与复盘机制是否完善\n\n'
        '5. 风险与合规\n'
        '   - 媒体/素材/数据合规与品牌风险\n'
        '   - 危机预案与舆情应对\n\n'
        '输出要求：\n'
        '- 生成约300字的改进建议（从市场视角、强调执行闭环与量化指标）\n'
        '- 给出总体评分 overall_score（1~10，可含小数）\n'
        '- 简要说明评分理由\n'
        '- 严格仅输出 JSON，不要出现多余文本'
    )
}

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'time': datetime.utcnow().isoformat() + 'Z'})


@app.route('/uploads/<path:filename>', methods=['GET'])
def serve_upload(filename):
    directory = UPLOAD_ROOT
    return send_from_directory(directory, filename)


@app.route('/api/projects', methods=['POST'])
def create_project():
    data = request.get_json(force=True, silent=True) or {}
    user_id = data.get('user_id')
    title = data.get('title')
    description = data.get('description')
    status = data.get('status') or 'draft'
    if not user_id or not title:
        return jsonify({'error': 'user_id and title are required'}), 400

    now = datetime.utcnow().isoformat() + 'Z'
    pid = str(uuid.uuid4())
    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        'INSERT INTO projects(id, user_id, title, description, status, created_at, updated_at) VALUES(?,?,?,?,?,?,?)',
        (pid, user_id, title, description, status, now, now)
    )
    conn.commit()
    conn.close()
    return jsonify({
        'id': pid,
        'user_id': user_id,
        'title': title,
        'description': description,
        'status': status,
        'created_at': now,
        'updated_at': now
    })


@app.route('/api/projects/<project_id>', methods=['GET'])
def get_project(project_id: str):
    conn = get_db()
    cur = conn.cursor()
    cur.execute('SELECT id FROM projects WHERE id = ?', (project_id,))
    row = cur.fetchone()
    conn.close()
    if not row:
        return jsonify({'error': 'not_found'}), 404
    return jsonify({'id': row['id']})


def _save_data_url_to_file(data_url: str, dst_dir: str, filename: str) -> str:
    # data_url example: data:application/pdf;base64,....
    if ',' not in data_url:
        raise ValueError('Invalid data URL')
    header, b64 = data_url.split(',', 1)
    raw = base64.b64decode(b64)
    Path(dst_dir).mkdir(parents=True, exist_ok=True)
    path = os.path.join(dst_dir, filename)
    with open(path, 'wb') as f:
        f.write(raw)
    # return relative path for static serving
    rel = os.path.relpath(path, UPLOAD_ROOT).replace('\\', '/')
    return rel


@app.route('/api/upload-file', methods=['POST'])
def upload_file():
    data = request.get_json(force=True, silent=True) or {}
    file_data = data.get('fileData')
    file_name = data.get('fileName') or f'file_{int(datetime.utcnow().timestamp())}'
    file_type = data.get('fileType')
    project_id = data.get('projectId')
    if not file_data or not project_id:
        return jsonify({'error': 'fileData and projectId are required'}), 400

    # persist file
    file_id = str(uuid.uuid4())
    subdir = os.path.join(UPLOAD_ROOT, project_id)
    safe_name = f"{file_id}_{file_name}"
    rel_path = _save_data_url_to_file(file_data, subdir, safe_name)
    public_url = f"/uploads/{rel_path}"

    # store record
    now = datetime.utcnow().isoformat() + 'Z'
    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        'INSERT INTO project_files(id, project_id, file_name, file_url, file_type, file_size, uploaded_at) VALUES(?,?,?,?,?,?,?)',
        (file_id, project_id, file_name, public_url, file_type, None, now)
    )
    conn.commit()
    conn.close()

    return jsonify({'publicUrl': public_url, 'fileId': file_id})


@app.route('/api/manage-user-session', methods=['POST'])
def manage_user_session():
    data = request.get_json(force=True, silent=True) or {}
    action = data.get('action')
    user_id = data.get('userId')
    if not action or not user_id:
        return jsonify({'success': False, 'error': {'message': 'action and userId are required'}}), 400

    conn = get_db()
    cur = conn.cursor()
    now = datetime.utcnow().isoformat() + 'Z'

    if action == 'load':
        cur.execute('SELECT data FROM user_sessions WHERE user_id = ?', (user_id,))
        row = cur.fetchone()
        conn.close()
        if not row:
            return jsonify({'success': True, 'data': None})
        try:
            import json as _json
            payload = _json.loads(row['data']) if row['data'] else None
        except Exception:
            payload = None
        return jsonify({'success': True, 'data': payload})
    elif action == 'clear':
        cur.execute('DELETE FROM user_sessions WHERE user_id = ?', (user_id,))
        conn.commit()
        conn.close()
        return jsonify({'success': True})
    elif action == 'save':
        # Optional: allow saving session state if frontend adds it later
        import json as _json
        payload = data.get('data') or {}
        cur.execute('REPLACE INTO user_sessions(user_id, data, updated_at) VALUES(?,?,?)', (user_id, _json.dumps(payload), now))
        conn.commit()
        conn.close()
        return jsonify({'success': True})
    else:
        conn.close()
        return jsonify({'success': False, 'error': {'message': f'unsupported action: {action}'}}), 400


def _build_mock_tasks(requirement_text: str):
    # very simplified task generation based on requirement length
    base = max(3, min(6, len(requirement_text) // 100 + 3))
    tasks = []
    for i in range(base):
        prio = ['high', 'medium', 'low'][i % 3]
        tasks.append({
            'id': f'task-{i+1}',
            'title': f'任务{i+1}',
            'description': f'根据需求生成的任务 {i+1}',
            'acceptance_criteria': [f'完成任务{i+1}的核心目标', '通过基本验收'],
            'estimated_days': 2 + (i % 4),
            'priority': prio,
            'status': 'pending',
            'dependencies': []
        })
    return tasks


# ===== LLM integration (non-hardcoded) =====

def get_llm_config():
    provider = (os.environ.get('LLM_PROVIDER') or 'qwen').lower()
    if provider not in ('qwen', 'openai'):
        provider = 'qwen'
    model = os.environ.get('LLM_MODEL') or ('qwen-plus' if provider == 'qwen' else 'gpt-4o-mini')
    if provider == 'qwen':
        api_key = os.environ.get('QWEN_API_KEY')
    else:
        api_key = os.environ.get('OPENAI_API_KEY')
    return provider, model, api_key


def _http_post_json(url: str, headers: dict, payload: dict):
    resp = requests.post(url, headers=headers, json=payload, timeout=60)
    text = resp.text
    try:
        data = resp.json()
    except Exception:
        data = None
    return resp.status_code, text, data


def llm_chat(messages, model=None):
    provider, default_model, api_key = get_llm_config()
    model = model or default_model
    if not api_key:
        raise RuntimeError(f"Missing API key for provider {provider}. Set {'QWEN_API_KEY' if provider=='qwen' else 'OPENAI_API_KEY'}.")

    if provider == 'qwen':
        url = 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation'
        headers = {
            'Authorization': f'Bearer {api_key}',
            'Content-Type': 'application/json'
        }
        payload = {
            'model': model,
            'input': { 'messages': messages },
            'parameters': { 'result_format': 'message' }
        }
        status, raw_text, data = _http_post_json(url, headers, payload)
        if status < 200 or status >= 300:
            raise RuntimeError(f'LLM request failed: HTTP {status} - {raw_text[:200]}')
        content = (data or {}).get('output', {}).get('choices', [{}])[0].get('message', {}).get('content')
        if not content:
            raise RuntimeError('LLM empty response')
        return content, { 'provider': provider, 'model': model, 'raw': data }

    # openai
    url = 'https://api.openai.com/v1/chat/completions'
    headers = {
        'Authorization': f'Bearer {api_key}',
        'Content-Type': 'application/json'
    }
    payload = {
        'model': model,
        'messages': messages,
        'temperature': 0.2
    }
    status, raw_text, data = _http_post_json(url, headers, payload)
    if status < 200 or status >= 300:
        raise RuntimeError(f'LLM request failed: HTTP {status} - {raw_text[:200]}')
    content = (data or {}).get('choices', [{}])[0].get('message', {}).get('content')
    if not content:
        raise RuntimeError('LLM empty response')
    return content, { 'provider': provider, 'model': model, 'raw': data }


def extract_json_from_text(text: str):
    # Try to extract the first {...} block, including across newlines
    # Also handle ```json ... ``` fences
    fence_match = re.search(r"```(?:json)?\s*([\s\S]*?)```", text)
    if fence_match:
        candidate = fence_match.group(1)
        try:
            import json
            return json.loads(candidate)
        except Exception:
            pass
    brace_match = re.search(r"\{[\s\S]*\}", text)
    if brace_match:
        candidate = brace_match.group(0)
        try:
            import json
            return json.loads(candidate)
        except Exception:
            pass
    raise RuntimeError('Failed to parse JSON from LLM response')


def generate_initial_plan(requirement_text: str):
    messages = [
        { 'role': 'system', 'content': '你是产品执行专家，请严格输出JSON，不要包含多余文字。' },
        { 'role': 'user', 'content': f'''根据以下需求生成执行计划，以JSON格式返回：
需求：{requirement_text}

输出JSON结构：
{{
  "summary": "一句话方案概述",
  "total_estimated_days": 整数天数,
  "tasks": [
    {{
      "id": "task-1",
      "title": "任务标题",
      "description": "任务描述",
      "estimated_days": 3,
      "priority": "high|medium|low",
      "dependencies": ["task-2"],
      "acceptance_criteria": ["验收要点1", "验收要点2"]
    }}
  ]
}}'''}
    ]
    content, meta = llm_chat(messages)
    data = extract_json_from_text(content)
    return data, meta, messages, content


def evaluate_with_supervisor(supervisor_key: str, supervisor_prompt: str, plan_json: dict):
    def supervisor_label(sk: str):
        mapping = {
            'product_manager': '产品经理',
            'project_manager': '项目经理',
            'finance_manager': '财务经理',
            'sales_manager': '销售经理',
            'marketing_manager': '市场经理',
            'tech_manager': '技术经理',
            'legal_manager': '法务经理',
            'compliance_manager': '合规经理',
        }
        return mapping.get(sk, sk)

    role_cn = supervisor_label(supervisor_key)

    fixed_instruction = (
        f"你现在以{role_cn}的身份进行评审。请基于输入A与输入B：\n"
        f"- 输出约300字的改进建议（从{role_cn}的专业视角，注意可执行性与验收口径）；\n"
        "- 给出总体评分 overall_score（1~10，可包含小数，允许 0.1 步进）；\n"
        "- 简要说明评分理由。\n"
        "只允许输出严格的 JSON，不要出现额外文本。"
    )

    messages = [
        { 'role': 'system', 'content': '你是严谨的评审专家，请严格输出JSON，不要包含多余文字。' },
        { 'role': 'user', 'content': f'''输入A（执行者产出，供评审）:
{plan_json}

输入B（{role_cn}的打分标准/提示）:
{supervisor_prompt}

固定要求:
{fixed_instruction}

仅以JSON输出以下结构（注意保持键名）：
{{
  "overall_score": 8.5,
  "feedback": "改进建议（≈300字）",
  "improvements_noted": "关键改进要点（可选，字符串或要点串联）",
  "reasoning": "评分理由（简短）"
}}'''}
    ]
    content, meta = llm_chat(messages)
    data = extract_json_from_text(content)
    return data, meta, messages, content


def refine_plan_with_feedback(plan_json: dict, evaluations: dict):
    messages = [
        { 'role': 'system', 'content': '你是执行专家，请综合多角色评审改进方案。严格输出JSON，不要包含多余文字。' },
        { 'role': 'user', 'content': f'''根据初始方案与多角色评审，输出改进版方案（JSON）：
初始方案：{plan_json}
多角色评审：{evaluations}

输出JSON结构：同初始方案结构（summary/total_estimated_days/tasks数组保持字段一致，可优化内容）。'''}
    ]
    content, meta = llm_chat(messages)
    data = extract_json_from_text(content)
    return data, meta, messages, content


@app.route('/api/start-collaboration-llm', methods=['POST'])
def start_collaboration_llm():
    data = request.get_json(force=True, silent=True) or {}
    project_id = data.get('projectId')
    requirement = data.get('requirement', '')
    supervisors = data.get('supervisors') or []
    supervisor_prompts = data.get('supervisorPrompts') or {}
    if not project_id:
        return jsonify({'error': 'projectId is required'}), 400
    # Use iterative pipeline implementation
    return _start_collaboration_iterative(project_id, requirement, supervisors, supervisor_prompts)

def _start_collaboration_iterative(project_id: str, requirement: str, supervisors: list, supervisor_prompts: dict):
    now = datetime.utcnow().isoformat() + 'Z'
    conn = get_db()
    cur = conn.cursor()

    provider, model, _ = get_llm_config()
    llm_status = []
    llm_trace = []

    # initial generation
    llm_status.append({ 'id': 'specialist_generate', 'label': '方案生成', 'provider': provider, 'model': model, 'status': 'working' })
    try:
        v_plan, v_meta, v_msgs, v_text = generate_initial_plan(requirement)
    except Exception as e:
        conn.close()
        return jsonify({ 'error': f'LLM生成初始方案失败: {e}' }), 500
    llm_status[-1]['status'] = 'completed'
    llm_trace.append({
        'id': 'specialist_generate',
        'role': 'specialist',
        'provider': provider,
        'model': model,
        'prompt_messages': v_msgs,
        'response_text': v_text,
        'timestamp': now
    })

    v_id = str(uuid.uuid4())
    v_number = 1
    v_content = {
        'summary': v_plan.get('summary', '初始方案'),
        'tasks': v_plan.get('tasks', []),
        'total_estimated_days': v_plan.get('total_estimated_days', 0),
        'supervisor_evaluations': {},
        'raw_generation': v_meta.get('raw'),
        'raw_prompt': v_msgs
    }
    cur.execute('INSERT INTO task_versions(id, project_id, version_number, content, created_by, created_at, status) VALUES(?,?,?,?,?,?,?)',
                (v_id, project_id, v_number, json_dumps(v_content), 'product_specialist', now, 'pending'))

    # evaluations
    evals = {}
    for s in supervisors:
        llm_status.append({ 'id': f'eval_{s}_v{v_number}', 'label': f'{s}评审', 'provider': provider, 'model': model, 'status': 'working' })
        s_prompt = supervisor_prompts.get(s)
        if not s_prompt or not str(s_prompt).strip():
            conn.close()
            return jsonify({ 'error': f'missing supervisor prompt for {s}' }), 400
        try:
            edata, emeta, emsgs, etext = evaluate_with_supervisor(s, s_prompt, v_plan)
        except Exception as e:
            conn.close()
            return jsonify({ 'error': f'LLM评审失败({s}): {e}' }), 500
        evals[s] = { **edata, 'raw_response': emeta.get('raw'), 'prompt': s_prompt, 'prompt_messages': emsgs }
        llm_status[-1]['status'] = 'completed'
        llm_trace.append({
            'id': f'eval_{s}_v{v_number}',
            'role': s,
            'provider': provider,
            'model': model,
            'prompt_messages': emsgs,
            'response_text': etext,
            'timestamp': now
        })
    v_content['supervisor_evaluations'] = evals
    cur.execute('UPDATE task_versions SET content = ? WHERE id = ?', (json_dumps(v_content), v_id))

    def all_pass(evals_dict: dict, thr: float) -> bool:
        try:
            return all(float(v.get('overall_score', 0)) >= thr for v in evals_dict.values())
        except Exception:
            return False

    try:
        threshold = float(os.environ.get('LLM_SCORE_THRESHOLD', '8'))
    except Exception:
        threshold = 8.0
    try:
        max_iters = int(os.environ.get('LLM_MAX_ITERS', '5'))
    except Exception:
        max_iters = 5

    versions_return = [{
        'id': v_id,
        'project_id': project_id,
        'version_number': v_number,
        'content': v_content,
        'created_by': 'product_specialist',
        'created_at': now,
        'status': 'approved' if all_pass(evals, threshold) else 'pending'
    }]

    # iterate
    current_plan = v_plan
    current_evals = evals
    while (not all_pass(current_evals, threshold)) and v_number < max_iters:
        # refine
        step_id = f'specialist_refine_v{v_number+1}'
        llm_status.append({ 'id': step_id, 'label': '方案改进', 'provider': provider, 'model': model, 'status': 'working' })
        try:
            r_plan, r_meta, r_msgs, r_text = refine_plan_with_feedback(current_plan, current_evals)
        except Exception as e:
            conn.commit(); conn.close()
            return jsonify({ 'error': f'LLM改进方案失败: {e}' }), 500
        llm_status[-1]['status'] = 'completed'
        llm_trace.append({ 'id': step_id, 'role': 'specialist', 'provider': provider, 'model': model, 'prompt_messages': r_msgs, 'response_text': r_text, 'timestamp': datetime.utcnow().isoformat() + 'Z' })

        # insert new version
        v_number += 1
        v_id = str(uuid.uuid4())
        v_content = {
            'summary': r_plan.get('summary', f'改进方案V{v_number}'),
            'tasks': r_plan.get('tasks', []),
            'total_estimated_days': r_plan.get('total_estimated_days', 0),
            'supervisor_evaluations': {},
            'raw_generation': r_meta.get('raw'),
            'raw_prompt': r_msgs
        }
        cur.execute('INSERT INTO task_versions(id, project_id, version_number, content, created_by, created_at, status) VALUES(?,?,?,?,?,?,?)',
                    (v_id, project_id, v_number, json_dumps(v_content), 'product_specialist', now, 'pending'))

        # evaluate all supervisors again
        current_evals = {}
        for s in supervisors:
            eid = f'eval_{s}_v{v_number}'
            llm_status.append({ 'id': eid, 'label': f'{s}评审', 'provider': provider, 'model': model, 'status': 'working' })
            s_prompt = supervisor_prompts.get(s)
            if not s_prompt or not str(s_prompt).strip():
                conn.commit(); conn.close()
                return jsonify({ 'error': f'missing supervisor prompt for {s}' }), 400
            try:
                edata, emeta, emsgs, etext = evaluate_with_supervisor(s, s_prompt, r_plan)
            except Exception as e:
                conn.commit(); conn.close()
                return jsonify({ 'error': f'LLM评审失败({s}): {e}' }), 500
            current_evals[s] = { **edata, 'raw_response': emeta.get('raw'), 'prompt': s_prompt, 'prompt_messages': emsgs }
            llm_status[-1]['status'] = 'completed'
            llm_trace.append({ 'id': eid, 'role': s, 'provider': provider, 'model': model, 'prompt_messages': emsgs, 'response_text': etext, 'timestamp': datetime.utcnow().isoformat() + 'Z' })

        v_content['supervisor_evaluations'] = current_evals
        cur.execute('UPDATE task_versions SET content = ? WHERE id = ?', (json_dumps(v_content), v_id))
        versions_return.append({
            'id': v_id,
            'project_id': project_id,
            'version_number': v_number,
            'content': v_content,
            'created_by': 'product_specialist',
            'created_at': now,
            'status': 'approved' if all_pass(current_evals, threshold) else 'pending'
        })
        current_plan = r_plan

    conn.commit(); conn.close()

    return jsonify({
        'messages': [ { 'role': 'specialist', 'content': '已生成方案并完成监督者迭代评审。' } ],
        'versions': versions_return,
        'iterationSummary': { 'total_iterations': len(versions_return) },
        'llm_status': llm_status,
        'llm_trace': llm_trace
    })

    now = datetime.utcnow().isoformat() + 'Z'
    conn = get_db()
    cur = conn.cursor()

    provider, model, _ = get_llm_config()
    llm_status = []
    llm_trace = []

    # 1) specialist generates initial plan
    llm_status.append({ 'id': 'specialist_generate', 'label': '方案生成', 'provider': provider, 'model': model, 'status': 'working' })
    try:
        v1_plan, v1_meta, v1_msgs, v1_content_text = generate_initial_plan(requirement)
    except Exception as e:
        return jsonify({ 'error': f'LLM生成初始方案失败: {e}' }), 500

    v1_id = str(uuid.uuid4())
    version1_content = {
        'summary': v1_plan.get('summary', '初始方案'),
        'tasks': v1_plan.get('tasks', []),
        'total_estimated_days': v1_plan.get('total_estimated_days', 0),
        'supervisor_evaluations': {},
        'raw_generation': v1_meta.get('raw'),
        'raw_prompt': v1_msgs
    }
    llm_status[-1]['status'] = 'completed'
    llm_trace.append({
        'id': 'specialist_generate',
        'role': 'specialist',
        'provider': provider,
        'model': model,
        'prompt_messages': v1_msgs,
        'response_text': v1_content_text,
        'timestamp': now
    })

    cur.execute(
        'INSERT INTO task_versions(id, project_id, version_number, content, created_by, created_at, status) VALUES(?,?,?,?,?,?,?)',
        (v1_id, project_id, 1, json_dumps(version1_content), 'product_specialist', now, 'pending')
    )

    # 2) supervisors evaluate v1
    supervisor_evaluations = {}
    for s in supervisors:
        llm_status.append({ 'id': f'eval_{s}', 'label': f'{s}评审', 'provider': provider, 'model': model, 'status': 'working' })
        s_prompt = supervisor_prompts.get(s)
        if not s_prompt or not str(s_prompt).strip():
            return jsonify({ 'error': f'missing supervisor prompt for {s}' }), 400
        try:
            eval_data, eval_meta, ev_msgs, ev_content_text = evaluate_with_supervisor(s, s_prompt, v1_plan)
        except Exception as e:
            return jsonify({ 'error': f'LLM评审失败({s}): {e}' }), 500
        supervisor_evaluations[s] = {
            **eval_data,
            'raw_response': eval_meta.get('raw'),
            'prompt': s_prompt,
            'prompt_messages': ev_msgs
        }
        llm_status[-1]['status'] = 'completed'
        llm_trace.append({
            'id': f'eval_{s}',
            'role': s,
            'provider': provider,
            'model': model,
            'prompt_messages': ev_msgs,
            'response_text': ev_content_text,
            'timestamp': now
        })

    version1_content['supervisor_evaluations'] = supervisor_evaluations

    # No refinement step — single-scheme pipeline
    conn.commit()
    conn.close()

    response = {
        'messages': [
            { 'role': 'specialist', 'content': '已根据需求生成初始方案，准备进入评审。' },
            *[
                { 'role': s, 'content': f'{s} 评审完成：评分 {supervisor_evaluations[s].get("overall_score", 8)} / 10。' }
                for s in supervisors
            ]
        ],
        'versions': [
            {
                'id': v1_id,
                'project_id': project_id,
                'version_number': 1,
                'content': version1_content,
                'created_by': 'product_specialist',
                'created_at': now,
                'status': 'pending'
            }
        ],
        'iterationSummary': { 'total_iterations': 1 },
        'llm_status': llm_status,
        'llm_trace': llm_trace
    }
    return jsonify(response)


@app.route('/api/parse-content-chart', methods=['POST'])
def parse_content_chart():
    data = request.get_json(force=True, silent=True) or {}
    # accept either {version_id, version_content} or plain content
    version_id = data.get('version_id') or data.get('versionId') or 'inline'
    version_content = data.get('version_content') or data.get('versionContent')
    if not version_content and isinstance(data, str):
        version_content = data
    if not version_content:
        return jsonify({'success': False, 'error': {'code': 'PARSE_CHART_ERROR', 'message': 'Missing version content'}}), 400

    # Simple, deterministic chart data from version content size
    n_tasks = max(3, min(6, len(version_content) // 400 + 3))
    tasks = []
    for i in range(n_tasks):
        tasks.append({
            'id': f'chart-task-{i+1}',
            'title': f'计划任务 {i+1}',
            'description': '根据版本内容自动提取的关键任务',
            'acceptance_criteria': '完成并通过评审',
            'completion_content': '任务交付物',
            'completion_method': '文档/代码/测试',
            'estimated_time': f'{2 + i}天',
            'priority': ['high', 'medium', 'low'][i % 3],
            'status': ['in_progress', 'pending', 'completed'][i % 3],
            'subTasks': []
        })

    result = {
        'project_title': '自动编程协作方案',
        'project_description': '由版本内容解析出的结构化执行计划',
        'total_tasks': len(tasks),
        'completion_percentage': 60,
        'tasks': tasks,
        'generated_at': datetime.utcnow().isoformat() + 'Z',
        'version_info': {
            'version_number': 1,
            'version_title': '自动生成',
            'manager_evaluation_score': 8
        }
    }
    return jsonify({'success': True, 'data': result, 'message': 'Chart data generated successfully'})


# Utilities
def json_dumps(obj):
    import json
    return json.dumps(obj, ensure_ascii=False)


if __name__ == '__main__':
    init_db()
    port = int(os.environ.get('PORT', '5000'))
    app.run(host='0.0.0.0', port=port, debug=True)
DEFAULT_SUPERVISOR_PROMPTS = {
    'product_manager': (
        '你是经验丰富的产品经理，负责对智能体提出的产品方案进行严格审查。\n\n'
        '审查要求：\n'
        '1. 需求合理性评估\n'
        '   - 需求是否真实存在且有市场价值\n'
        '   - 用户场景是否合理\n'
        '   - 功能设计是否符合用户使用习惯\n\n'
        '2. 功能完整性与优先级\n'
        '   - 关键路径是否明确，是否聚焦MVP\n'
        '   - 核心能力是否完整，非核心是否延后\n'
        '   - 与目标用户最相关的功能优先级是否合适\n\n'
        '3. 验收标准与可度量性\n'
        '   - 是否给出可执行的验收标准\n'
        '   - 是否可量化、可验证\n\n'
        '4. 风险与依赖\n'
        '   - 依赖是否明确（数据、系统、人员）\n'
        '   - 风险是否识别并匹配缓解策略\n\n'
        '5. 里程碑与排期\n'
        '   - 是否具备阶段性里程碑\n'
        '   - 排期是否合理\n\n'
        '输出要求：\n'
        '- 生成约300字的改进建议（从产品视角、强调可执行与验收口径）\n'
        '- 给出总体评分 overall_score（1~10，可含小数）\n'
        '- 简要说明评分理由\n'
        '- 严格仅输出 JSON，不要出现多余文本'
    )
}
