Deno.serve(async (req) => {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
        'Access-Control-Max-Age': '86400',
        'Access-Control-Allow-Credentials': 'false'
    };

    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 200, headers: corsHeaders });
    }

    try {
        const apiKey = Deno.env.get('ALIBABA_BAILIAN_API_KEY');
        const apiBase = Deno.env.get('ALIBABA_BAILIAN_API_BASE_URL');
        
        return new Response(JSON.stringify({
            success: true,
            environment: {
                hasApiKey: !!apiKey,
                apiKeyLength: apiKey ? apiKey.length : 0,
                apiKeyPrefix: apiKey ? apiKey.substring(0, 10) + '...' : 'missing',
                apiBase: apiBase || 'not set',
                supabaseUrl: Deno.env.get('SUPABASE_URL') ? 'set' : 'missing',
                supabaseKey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ? 'set' : 'missing'
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        return new Response(JSON.stringify({ 
            error: `环境检查错误: ${error.message}` 
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});