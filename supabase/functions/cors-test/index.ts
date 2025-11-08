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
        console.log('CORS测试函数被调用');
        console.log('请求方法:', req.method);
        console.log('请求头:', Object.fromEntries(req.headers.entries()));

        const result = {
            success: true,
            message: 'CORS测试成功',
            timestamp: new Date().toISOString(),
            method: req.method,
            headers: Object.fromEntries(req.headers.entries())
        };

        return new Response(JSON.stringify(result), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('CORS测试错误:', error);
        return new Response(JSON.stringify({ 
            error: `测试失败: ${error.message}` 
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});