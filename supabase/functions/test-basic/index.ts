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
        console.log('开始处理请求...');
        
        const requestData = await req.json();
        console.log('请求数据:', requestData);
        
        const { projectId, requirement } = requestData;

        if (!projectId || !requirement) {
            console.log('参数验证失败');
            return new Response(JSON.stringify({ 
                error: '缺少必要参数' 
            }), {
                status: 400,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        console.log('参数验证通过');
        console.log('项目ID:', projectId);
        console.log('需求:', requirement);

        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !supabaseKey) {
            console.log('Supabase配置缺失');
            return new Response(JSON.stringify({ 
                error: 'Supabase配置缺失' 
            }), {
                status: 500,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        console.log('Supabase配置正常');

        // 测试创建协作会话
        const sessionData = {
            project_id: projectId,
            status: 'active',
            current_step: 'initializing',
            current_version: 1
        };

        console.log('准备创建协作会话...');
        const sessionResponse = await fetch(`${supabaseUrl}/rest/v1/collaboration_sessions`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${supabaseKey}`,
                'apikey': supabaseKey,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify(sessionData)
        });

        console.log('会话响应状态:', sessionResponse.status);

        if (!sessionResponse.ok) {
            const errorText = await sessionResponse.text();
            console.log('会话创建错误:', errorText);
            throw new Error(`创建协作会话失败: ${sessionResponse.status} - ${errorText}`);
        }

        const sessions = await sessionResponse.json();
        const session = sessions[0];
        console.log('协作会话创建成功:', session.id);

        // 测试保存版本
        const versionData = {
            project_id: projectId,
            version_number: 1,
            content: {
                summary: `项目：${requirement}`,
                tasks: [
                    {
                        title: "需求分析",
                        description: "完成项目需求分析",
                        priority: "high",
                        estimated_days: 3,
                        dependencies: []
                    }
                ],
                milestones: [
                    {
                        name: "项目启动",
                        description: "完成需求分析和项目规划",
                        estimated_date: new Date().toISOString().split('T')[0]
                    }
                ]
            },
            created_by: 'product_specialist',
            status: 'pending'
        };

        console.log('准备保存版本...');
        const versionResponse = await fetch(`${supabaseUrl}/rest/v1/task_versions`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${supabaseKey}`,
                'apikey': supabaseKey,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify(versionData)
        });

        console.log('版本保存响应状态:', versionResponse.status);

        if (!versionResponse.ok) {
            const errorText = await versionResponse.text();
            console.log('版本保存错误:', errorText);
            throw new Error(`保存版本失败: ${versionResponse.status} - ${errorText}`);
        }

        const versions = await versionResponse.json();
        const version = versions[0];
        console.log('版本保存成功:', version.id);

        console.log('所有操作完成，返回结果');

        return new Response(JSON.stringify({
            success: true,
            sessionId: session.id,
            versionId: version.id,
            message: '基础功能测试通过'
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('测试过程错误:', error);
        return new Response(JSON.stringify({ 
            error: `测试过程出现错误: ${error.message}` 
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});