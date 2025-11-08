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
        
        console.log('测试迭代优化逻辑');
        console.log('项目ID:', projectId);
        console.log('需求:', requirement);

        // 模拟产品专员第一版
        const version1 = {
            summary: "在线协作文档平台开发项目",
            tasks: [
                {
                    id: "task1",
                    title: "需求分析",
                    description: "分析用户需求和功能规格",
                    priority: "high",
                    estimated_days: 3,
                    dependencies: [],
                    deliverables: ["需求文档", "功能规格书"]
                },
                {
                    id: "task2", 
                    title: "技术选型",
                    description: "选择合适的技术栈",
                    priority: "high",
                    estimated_days: 2,
                    dependencies: ["task1"],
                    deliverables: ["技术方案文档"]
                }
            ],
            total_estimated_days: 10,
            key_milestones: ["需求确认", "技术方案", "开发完成"]
        };

        // 模拟产品经理不满意反馈
        const managerFeedback1 = {
            approved: false,
            feedback: "任务分解不够详细，缺少前端UI设计和后端API设计环节，工期预估偏乐观",
            suggestions: [
                {
                    task_title: "需求分析",
                    suggestion: "需要更详细的用户故事和用例分析"
                }
            ],
            overall_score: 6
        };

        console.log('第一版反馈:', managerFeedback1);

        // 模拟产品专员优化第二版
        const version2 = {
            summary: "在线协作文档平台开发项目（优化版）",
            tasks: [
                {
                    id: "task1",
                    title: "需求分析和用户研究",
                    description: "深入分析用户需求，编写详细用户故事和用例，定义功能规格",
                    priority: "high",
                    estimated_days: 5,
                    dependencies: [],
                    deliverables: ["用户研究报告", "需求文档", "功能规格书", "用户故事地图"]
                },
                {
                    id: "task2",
                    title: "UI/UX设计",
                    description: "设计用户界面和交互流程，包括原型设计和视觉设计",
                    priority: "high", 
                    estimated_days: 7,
                    dependencies: ["task1"],
                    deliverables: ["UI原型图", "交互设计文档", "视觉设计稿"]
                },
                {
                    id: "task3",
                    title: "技术架构设计",
                    description: "设计系统架构，选择技术栈，设计数据库和API接口",
                    priority: "high",
                    estimated_days: 4,
                    dependencies: ["task1"],
                    deliverables: ["技术架构文档", "数据库设计", "API接口文档"]
                },
                {
                    id: "task4",
                    title: "后端开发",
                    description: "开发后端API服务，包括用户认证、文档管理、实时协作等功能",
                    priority: "medium",
                    estimated_days: 15,
                    dependencies: ["task3"],
                    deliverables: ["后端服务", "API接口", "数据库"]
                },
                {
                    id: "task5",
                    title: "前端开发",
                    description: "开发前端界面，实现文档编辑、协作、版本管理等功能",
                    priority: "medium",
                    estimated_days: 12,
                    dependencies: ["task2", "task3"],
                    deliverables: ["前端应用", "用户界面", "交互功能"]
                },
                {
                    id: "task6",
                    title: "集成测试和部署",
                    description: "系统集成测试，性能优化，生产环境部署",
                    priority: "low",
                    estimated_days: 5,
                    dependencies: ["task4", "task5"],
                    deliverables: ["测试报告", "部署文档", "生产环境"]
                }
            ],
            total_estimated_days: 48,
            key_milestones: ["需求确认", "设计完成", "开发完成", "测试完成", "上线部署"]
        };

        // 模拟产品经理重新评估
        const managerFeedback2 = {
            approved: true,
            feedback: "任务分解更加详细和合理，覆盖了完整的产品开发流程，工期预估更加现实",
            improvements_noted: "增加了UI/UX设计环节，细化了开发任务，调整了工期预估",
            remaining_issues: [],
            overall_score: 9
        };

        console.log('第二版反馈:', managerFeedback2);

        // 构建迭代历史
        const iterationHistory = [
            {
                version: 1,
                content: version1,
                feedback: managerFeedback1,
                improvements: []
            },
            {
                version: 2,
                content: version2,
                feedback: managerFeedback2,
                improvements: ["增加了UI/UX设计环节", "细化了开发任务", "调整了工期预估"]
            }
        ];

        const result = {
            success: true,
            projectId,
            requirement,
            iterationSummary: {
                total_iterations: 1,
                final_score: 9,
                improvements_made: true,
                final_approved: true
            },
            iterationHistory,
            finalVersion: {
                version_number: 2,
                content: version2,
                status: 'approved',
                feedback: managerFeedback2
            },
            messages: [
                {
                    role: 'specialist',
                    content: '我已经完成了需求分析，生成了详细的任务执行列表。项目概述：在线协作文档平台开发项目。主要任务：2个任务，预计10天完成。'
                },
                {
                    role: 'manager',
                    content: '我已经完成了任务列表的评估。评估结果：❌ 需要修改。评分：6/10分。反馈：任务分解不够详细，缺少前端UI设计和后端API设计环节，工期预估偏乐观'
                },
                {
                    role: 'specialist',
                    content: '基于反馈，我已对任务列表进行了第1次优化。主要改进：增加了UI/UX设计环节，细化了开发任务，调整了工期预估'
                },
                {
                    role: 'manager',
                    content: '重新评估优化版本：✅ 满意。评分：9/10分。反馈：任务分解更加详细和合理，覆盖了完整的产品开发流程，工期预估更加现实'
                }
            ]
        };

        console.log('迭代优化测试完成');
        console.log('最终结果:', JSON.stringify(result, null, 2));

        return new Response(JSON.stringify(result), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('测试错误:', error);
        return new Response(JSON.stringify({ 
            error: `测试过程出现错误: ${error.message}` 
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});