// Orchestrator: creates a durable job + steps and queues first step
// POST { projectId, requirement, steps?: [{name,input}], sessionId? }

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
  'Access-Control-Max-Age': '86400',
  'Access-Control-Allow-Credentials': 'false'
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { projectId, requirement, steps, sessionId, priority } = await req.json();

    if (!projectId || !requirement) {
      return json({ error: 'missing projectId or requirement' }, 400);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !supabaseKey) return json({ error: 'missing supabase env' }, 500);

    // 1) Create job
    const jobRes = await fetch(`${supabaseUrl}/rest/v1/agent_jobs`, {
      method: 'POST',
      headers: baseHeaders(supabaseKey, true),
      body: JSON.stringify({
        project_id: projectId,
        session_id: sessionId ?? null,
        spec: { requirement },
        status: 'queued',
        priority: Number.isFinite(priority) ? priority : 100
      })
    });
    if (!jobRes.ok) return json({ error: 'create job failed', details: await jobRes.text() }, 500);
    const [job] = await jobRes.json();

    // 2) Build steps: either provided, or a default 3-phase plan
    const defaultSteps = [
      { name: 'analyze-requirement', input: { requirement } },
      { name: 'generate-plan', input: { requirement } },
      { name: 'produce-artifacts', input: { requirement } }
    ];
    const planned = Array.isArray(steps) && steps.length ? steps : defaultSteps;

    const stepsPayload = planned.map((s: any, i: number) => ({
      job_id: job.id,
      name: s.name,
      input: s.input ?? {},
      status: i === 0 ? 'queued' : 'queued'
    }));

    const stepRes = await fetch(`${supabaseUrl}/rest/v1/agent_steps`, {
      method: 'POST',
      headers: baseHeaders(supabaseKey, true),
      body: JSON.stringify(stepsPayload)
    });
    if (!stepRes.ok) return json({ error: 'create steps failed', details: await stepRes.text() }, 500);
    const createdSteps = await stepRes.json();

    return json({ success: true, jobId: job.id, stepIds: createdSteps.map((s: any) => s.id) }, 200);
  } catch (e) {
    console.error('orchestrator error', e);
    return json({ error: String(e?.message || e) }, 500);
  }
});

function baseHeaders(key: string, rep = false) {
  const h: Record<string,string> = {
    Authorization: `Bearer ${key}`,
    apikey: key,
    'Content-Type': 'application/json'
  };
  if (rep) h['Prefer'] = 'return=representation';
  return h;
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
}
