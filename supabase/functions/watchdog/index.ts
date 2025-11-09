// Watchdog: finds stalled/in-progress steps without recent heartbeat and re-queues them
// GET or POST; optional query: thresholdSec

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
    const url = new URL(req.url);
    const thresholdSec = Number(url.searchParams.get('thresholdSec') ?? '60');

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !supabaseKey) return json({ error: 'missing supabase env' }, 500);

    // Fetch steps marked in_progress where heartbeat older than threshold
    const since = new Date(Date.now() - thresholdSec * 1000).toISOString();
    const res = await fetch(`${supabaseUrl}/rest/v1/agent_steps?status=eq.in_progress&heartbeat_at=lt.${since}`, { headers: baseHeaders(supabaseKey) });
    if (!res.ok) return json({ error: 'fetch stale steps failed', details: await res.text() }, 500);
    const stale = await res.json();

    const requeued: string[] = [];
    for (const s of stale) {
      // Increment attempt only on worker run; watchdog just marks stalled -> queued
      const p = await fetch(`${supabaseUrl}/rest/v1/agent_steps?id=eq.${s.id}`, {
        method: 'PATCH',
        headers: { ...baseHeaders(supabaseKey), 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'queued', heartbeat_at: null, started_at: null })
      });
      if (p.ok) requeued.push(s.id);
    }

    return json({ success: true, requeued, thresholdSec });
  } catch (e) {
    console.error('watchdog error', e);
    return json({ error: String(e?.message || e) }, 500);
  }
});

function baseHeaders(key: string) {
  return { Authorization: `Bearer ${key}`, apikey: key } as Record<string,string>;
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
}
