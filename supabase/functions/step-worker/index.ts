// Step worker: executes a single step with retries and heartbeats
// POST { stepId }

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
  'Access-Control-Max-Age': '86400',
  'Access-Control-Allow-Credentials': 'false'
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders });
  try {
    const { stepId } = await req.json();
    if (!stepId) return json({ error: 'missing stepId' }, 400);

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !supabaseKey) return json({ error: 'missing supabase env' }, 500);

    // Load step
    const stepRes = await fetch(`${supabaseUrl}/rest/v1/agent_steps?id=eq.${stepId}`, { headers: baseHeaders(supabaseKey) });
    if (!stepRes.ok) return json({ error: 'fetch step failed', details: await stepRes.text() }, 500);
    const [step] = await stepRes.json();
    if (!step) return json({ error: 'step not found' }, 404);

    // Mark in_progress + heartbeat
    await patchStep(supabaseUrl, supabaseKey, step.id, { status: 'in_progress', started_at: new Date().toISOString(), heartbeat_at: new Date().toISOString(), attempt: (step.attempt ?? 0) + 1, error: null });

    // Heartbeat loop
    const hb = setInterval(async () => {
      try { await patchStep(supabaseUrl, supabaseKey, step.id, { heartbeat_at: new Date().toISOString() }); } catch (_) {}
    }, 10_000);

    try {
      // Execute by name (simple stubs). In real deployment, dispatch to LLM toolchains.
      let result: any = null;
      switch (step.name) {
        case 'analyze-requirement':
          result = await analyzeRequirement(step.input);
          break;
        case 'generate-plan':
          result = await generatePlan(step.input);
          break;
        case 'produce-artifacts':
          result = await produceArtifacts(step.input);
          break;
        default:
          result = { note: 'no-op', name: step.name };
      }

      await patchStep(supabaseUrl, supabaseKey, step.id, { status: 'completed', finished_at: new Date().toISOString(), output: result });
      return json({ success: true, output: result });
    } catch (err) {
      console.error('step execution error', err);
      const msg = String(err?.message || err);
      await patchStep(supabaseUrl, supabaseKey, step.id, { status: 'failed', finished_at: new Date().toISOString(), error: msg });
      return json({ error: msg }, 500);
    } finally {
      clearInterval(hb);
    }
  } catch (e) {
    return json({ error: String(e?.message || e) }, 500);
  }
});

function baseHeaders(key: string) {
  return { Authorization: `Bearer ${key}`, apikey: key } as Record<string,string>;
}

async function patchStep(url: string, key: string, id: string, body: any) {
  const res = await fetch(`${url}/rest/v1/agent_steps?id=eq.${id}`, {
    method: 'PATCH',
    headers: { ...baseHeaders(key), 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(`patch step failed: ${res.status}`);
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
}

// --- Step executors (stubs) ---
async function analyzeRequirement(input: any) {
  // TODO: call LLM. For now, return extracted constraints.
  const req = String(input?.requirement ?? '').slice(0, 2000);
  return { summary: req ? req.substring(0, 200) : 'n/a', keys: ['goals','constraints','artifacts'] };
}

async function generatePlan(input: any) {
  // TODO: call LLM using previous analysis, produce DAG plan
  return { tasks: [ { id: 'T1', title: 'Setup workspace' }, { id: 'T2', title: 'Implement core logic' } ] };
}

async function produceArtifacts(input: any) {
  // TODO: orchestrate code generation and patch persistence
  return { files: [], notes: 'stub artifacts' };
}
