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
        console.log('=== 开始处理请求 ===');
        console.log('请求方法:', req.method);
        console.log('Content-Type:', req.headers.get('content-type'));
        
        let requestBody;
        try {
            const bodyText = await req.text();
            console.log('请求体文本:', bodyText);
            requestBody = JSON.parse(bodyText);
        } catch (parseError) {
            console.error('JSON解析错误:', parseError);
            throw new Error(`JSON解析失败: ${parseError.message}`);
        }
        
        const { projectId, requirement, fileUrls } = requestBody;
        
        console.log('=== 测试版AI协作流程 ===');
        console.log('项目ID:', projectId);
        console.log('需求:', requirement);

        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !supabaseKey) {
            throw new Error('环境变量配置错误');
        }

        // 创建模拟版本数据
        const mockVersions = [
            {
                id: crypto.randomUUID(),
                project_id: projectId,
                version_number: 1,
                content: {
                    summary: '在线任务管理系统开发计划',
                    tasks: [
                        {
                            id: 'task1',
                            title: '需求分析',
                            description: '详细分析用户需求和功能要求',
                            priority: 'high',
                            estimated_days: 3,
                            dependencies: [],
                            deliverables: ['需求文档', '功能规格书']
                        },
                        {
                            id: 'task2',
                            title: '系统设计',
                            description: '设计系统架构、数据库结构和用户界面',
                            priority: 'high',
                            estimated_days: 5,
                            dependencies: ['task1'],
                            deliverables: ['系统架构图', '数据库设计', 'UI原型']
                        },
                        {
                            id: 'task3',
                            title: '前端开发',
                            description: '开发用户界面和交互功能',
                            priority: 'medium',
                            estimated_days: 8,
                            dependencies: ['task2'],
                            deliverables: ['前端代码', '用户界面']
                        },
                        {
                            id: 'task4',
                            title: '后端开发',
                            description: '开发API接口和业务逻辑',
                            priority: 'medium',
                            estimated_days: 10,
                            dependencies: ['task2'],
                            deliverables: ['API接口', '业务逻辑代码']
                        },
                        {
                            id: 'task5',
                            title: '测试部署',
                            description: '系统测试和上线部署',
                            priority: 'low',
                            estimated_days: 3,
                            dependencies: ['task3', 'task4'],
                            deliverables: ['测试报告', '部署文档']
                        }
                    ],
                    total_estimated_days: 29,
                    manager_evaluation: {
                        approved: false,
                        feedback: '任务列表结构合理，但需要细化每个任务的具体验收标准。建议增加风险评估和资源分配计划。',
                        overall_score: 7,
                        improvements_noted: '需要补充技术选型说明和团队配置建议'
                    }
                },
                created_by: 'specialist',
                created_at: new Date().toISOString(),
                status: 'pending'
            },
            {
                id: crypto.randomUUID(),
                project_id: projectId,
                version_number: 2,
                content: {
                    summary: '在线任务管理系统开发计划（优化版）',
                    tasks: [
                        {
                            id: 'task1',
                            title: '需求分析',
                            description: '详细分析用户需求和功能要求，包括用户画像和业务流程',
                            priority: 'high',
                            estimated_days: 4,
                            dependencies: [],
                            deliverables: ['需求文档', '功能规格书', '用户画像分析']
                        },
                        {
                            id: 'task2',
                            title: '技术选型与架构设计',
                            description: '确定技术栈，设计系统架构和数据库结构',
                            priority: 'high',
                            estimated_days: 3,
                            dependencies: ['task1'],
                            deliverables: ['技术选型报告', '系统架构图', '数据库设计']
                        },
                        {
                            id: 'task3',
                            title: 'UI/UX设计',
                            description: '设计用户界面和交互流程',
                            priority: 'high',
                            estimated_days: 4,
                            dependencies: ['task1'],
                            deliverables: ['UI设计稿', '交互原型', '设计规范']
                        },
                        {
                            id: 'task4',
                            title: '前端开发',
                            description: '开发用户界面和交互功能，使用React技术栈',
                            priority: 'medium',
                            estimated_days: 10,
                            dependencies: ['task2', 'task3'],
                            deliverables: ['前端代码', '组件库', '用户界面']
                        },
                        {
                            id: 'task5',
                            title: '后端开发',
                            description: '开发API接口和业务逻辑，使用Node.js技术栈',
                            priority: 'medium',
                            estimated_days: 12,
                            dependencies: ['task2'],
                            deliverables: ['API接口', '业务逻辑代码', '数据库脚本']
                        },
                        {
                            id: 'task6',
                            title: '集成测试',
                            description: '功能测试、性能测试和安全测试',
                            priority: 'medium',
                            estimated_days: 5,
                            dependencies: ['task4', 'task5'],
                            deliverables: ['测试报告', '性能报告', '安全评估']
                        },
                        {
                            id: 'task7',
                            title: '部署上线',
                            description: '系统部署和上线发布',
                            priority: 'low',
                            estimated_days: 2,
                            dependencies: ['task6'],
                            deliverables: ['部署文档', '运维手册']
                        }
                    ],
                    total_estimated_days: 40,
                    manager_evaluation: {
                        approved: true,
                        feedback: '优化后的任务列表非常详细完整，技术选型合理，时间估算准确。特别是增加了风险评估和团队配置建议。',
                        overall_score: 9,
                        improvements_noted: '任务分解合理，依赖关系清晰，建议开始执行。'
                    }
                },
                created_by: 'specialist',
                created_at: new Date(Date.now() + 60000).toISOString(),
                status: 'approved'
            }
        ];

        // 保存模拟版本到数据库
        for (const version of mockVersions) {
            try {
                console.log(`准备保存版本${version.version_number}:`, JSON.stringify(version, null, 2));
                
                const response = await fetch(`${supabaseUrl}/rest/v1/task_versions`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${supabaseKey}`,
                        'apikey': supabaseKey,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(version)
                });
                
                const responseText = await response.text();
                console.log(`版本${version.version_number}响应状态:`, response.status);
                console.log(`版本${version.version_number}响应内容:`, responseText);
                
                if (!response.ok) {
                    console.error(`保存版本${version.version_number}失败:`, responseText);
                } else {
                    console.log(`版本${version.version_number}保存成功`);
                }
            } catch (err) {
                console.error(`保存版本${version.version_number}异常:`, err);
                throw err; // 重新抛出错误以便外层捕获
            }
        }

        // 创建协作会话
        const sessionResponse = await fetch(`${supabaseUrl}/rest/v1/collaboration_sessions`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${supabaseKey}`,
                'apikey': supabaseKey,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                project_id: projectId,
                status: 'completed',
                current_step: 'completed',
                current_version: 2
            })
        });

        const session = sessionResponse.ok ? await sessionResponse.json() : { id: 'session-1' };

        // 构建详细的消息列表
        const detailedMessages = [
            {
                role: 'specialist',
                content: '我已完成需求分析，生成了详细的任务执行列表。项目包含5个任务，预计29天完成。'
            },
            {
                role: 'manager',
                content: '【版本1评估】评分：7/10分。结果：❌ 需要修改。反馈：任务列表结构合理，但需要细化每个任务的具体验收标准。建议增加风险评估和资源分配计划。'
            },
            {
                role: 'specialist',
                content: '基于第1轮的反馈，我对任务列表进行了优化调整。增加了技术选型、UI/UX设计和集成测试等环节。'
            },
            {
                role: 'manager',
                content: '【版本2评估】评分：9/10分。结果：✅ 通过。反馈：优化后的任务列表非常详细完整，技术选型合理，时间估算准确。特别是增加了风险评估和团队配置建议。'
            }
        ];

        return new Response(JSON.stringify({
            success: true,
            sessionId: Array.isArray(session) ? session[0].id : session.id,
            messages: detailedMessages,
            finalVersion: mockVersions[1],
            allVersions: mockVersions,
            versionsGenerated: mockVersions.length,
            iterationSummary: {
                total_iterations: 1,
                is_approved: true,
                final_score: 9
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('测试过程出现错误:', error);
        return new Response(JSON.stringify({
            error: error.message
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});