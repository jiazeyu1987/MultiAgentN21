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
        const { projectId, requirement } = await req.json();

        if (!projectId || !requirement) {
            return new Response(JSON.stringify({ 
                error: '缺少必要参数' 
            }), {
                status: 400,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        // 创建协作会话
        const sessionResponse = await fetch(`${supabaseUrl}/rest/v1/collaboration_sessions`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${supabaseKey}`,
                'apikey': supabaseKey,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify({
                project_id: projectId,
                status: 'active',
                current_step: 'initializing',
                current_version: 1
            })
        });

        if (!sessionResponse.ok) {
            const errorText = await sessionResponse.text();
            throw new Error(`创建协作会话失败: ${errorText}`);
        }

        const sessions = await sessionResponse.json();
        const session = sessions[0];

        // 模拟任务内容
        const mockContent = {
            summary: `基于需求"${requirement}"生成的任务列表`,
            tasks: [
                {
                    title: '需求分析',
                    description: '分析用户需求和功能要求',
                    priority: 'high',
                    estimated_days: 2,
                    dependencies: []
                },
                {
                    title: '原型设计',
                    description: '设计用户界面原型',
                    priority: 'high',
                    estimated_days: 3,
                    dependencies: ['需求分析']
                }
            ],
            milestones: [
                {
                    name: '需求确认',
                    description: '完成需求分析和确认',
                    estimated_date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
                }
            ]
        };

        // 保存版本
        const versionResponse = await fetch(`${supabaseUrl}/rest/v1/task_versions`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${supabaseKey}`,
                'apikey': supabaseKey,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify({
                project_id: projectId,
                version_number: 1,
                content: mockContent,
                created_by: 'specialist',
                status: 'pending'
            })
        });

        if (!versionResponse.ok) {
            const errorText = await versionResponse.text();
            throw new Error(`保存版本失败: ${errorText}`);
        }

        const versions = await versionResponse.json();
        const version = versions[0];

        // 更新会话状态
        await fetch(`${supabaseUrl}/rest/v1/collaboration_sessions?id=eq.${session.id}`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${supabaseKey}`,
                'apikey': supabaseKey,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                status: 'completed',
                current_step: 'completed',
                current_version: 1
            })
        });

        return new Response(JSON.stringify({
            success: true,
            sessionId: session.id,
            messages: [
                {
                    role: 'specialist',
                    content: `我已经完成了需求分析，生成了详细的任务执行列表。\n\n项目概述：${mockContent.summary}\n\n主要任务：${mockContent.tasks.length}个任务，预计${mockContent.tasks.reduce((sum, task) => sum + task.estimated_days, 0)}天完成。`
                },
                {
                    role: 'manager',
                    content: `我已经完成了任务列表的评估。\n\n评估结果：✅ 通过\n\n评分：8/10分\n\n反馈：任务列表整体合理，可以开始执行。`
                }
            ],
            finalVersion: {
                id: version.id,
                version_number: 1,
                content: mockContent,
                status: 'approved',
                created_at: version.created_at
            },
            approved: true
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        return new Response(JSON.stringify({ 
            error: `测试过程出现错误: ${error.message}` 
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});