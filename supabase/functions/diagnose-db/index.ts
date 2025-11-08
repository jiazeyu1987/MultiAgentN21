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
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !supabaseKey) {
            return new Response(JSON.stringify({ 
                error: '未配置Supabase环境变量',
                supabaseUrl: !!supabaseUrl,
                supabaseKey: !!supabaseKey
            }), {
                status: 500,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        // 测试数据库连接
        const testResponse = await fetch(`${supabaseUrl}/rest/v1/projects?select=count`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${supabaseKey}`,
                'apikey': supabaseKey,
                'Content-Type': 'application/json'
            }
        });

        const projectsCount = testResponse.ok ? await testResponse.json() : null;

        // 尝试插入测试数据
        const testInsert = await fetch(`${supabaseUrl}/rest/v1/collaboration_sessions`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${supabaseKey}`,
                'apikey': supabaseKey,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify({
                project_id: 'test-project-id',
                status: 'active',
                current_round: 1,
                max_rounds: 5
            })
        });

        const insertResult = testInsert.ok ? await testInsert.json() : null;
        const insertError = !testInsert.ok ? await testInsert.text() : null;

        // 清理测试数据
        if (testInsert.ok && insertResult && insertResult.length > 0) {
            await fetch(`${supabaseUrl}/rest/v1/collaboration_sessions?id=eq.${insertResult[0].id}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${supabaseKey}`,
                    'apikey': supabaseKey
                }
            });
        }

        return new Response(JSON.stringify({
            success: true,
            database: {
                connection: testResponse.ok,
                projectsCount: projectsCount ? projectsCount.length : 0
            },
            insert: {
                success: testInsert.ok,
                result: insertResult,
                error: insertError
            },
            environment: {
                hasSupabaseUrl: !!supabaseUrl,
                hasSupabaseKey: !!supabaseKey,
                supabaseUrl: supabaseUrl
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        return new Response(JSON.stringify({ 
            error: `诊断过程出现错误: ${error.message}`,
            stack: error.stack
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});