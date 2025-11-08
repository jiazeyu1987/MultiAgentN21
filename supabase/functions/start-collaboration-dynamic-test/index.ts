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
        const { projectId, requirement, supervisors } = await req.json();

        // 验证必要参数
        if (!projectId || !requirement) {
            return new Response(JSON.stringify({ 
                error: '缺少必要参数：projectId 和 requirement' 
            }), {
                status: 400,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        // 设置监督者列表
        const selectedSupervisors = supervisors || ['产品经理', '项目经理', '财务经理'];

        // 获取环境变量
        const apiKey = Deno.env.get('ALIBABA_BAILIAN_API_KEY');
        const apiBase = Deno.env.get('ALIBABA_BAILIAN_API_BASE_URL') || 'https://dashscope.aliyuncs.com/api/v1';
        const apiEndpoint = `${apiBase}/services/aigc/text-generation/generation`;
        
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!apiKey || !supabaseUrl || !supabaseKey) {
            return new Response(JSON.stringify({ 
                error: '未配置必要的环境变量' 
            }), {
                status: 500,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        console.log('开始简化版动态升级测试...');

        // 步骤1：生成初始版本
        const version1 = await generateInitialVersion(requirement, apiKey, apiEndpoint, supabaseUrl, supabaseKey, projectId);
        console.log('初始版本生成完成:', version1.id);

        // 步骤2：模拟单轮监督者评估（用于测试）
        const mockEvaluations = selectedSupervisors.map(supervisor => ({
            supervisor_type: supervisor,
            score: 7.5, // 模拟评分
            feedback: '版本质量良好，但需要一些细节优化',
            improvements: ['增加更多技术细节', '完善用户界面设计'],
            reasoning: '基于需求分析给出评分',
            is_approved: false
        }));

        console.log('监督者评估完成:', mockEvaluations.length);

        // 步骤3：生成改进版本
        const version2 = await generateNextVersion(version1, mockEvaluations, requirement, apiKey, apiEndpoint, supabaseUrl, supabaseKey, projectId, 2);
        console.log('改进版本生成完成:', version2.id);

        return new Response(JSON.stringify({
            success: true,
            sessionId: 'test-session-001',
            messages: [
                {
                    role: 'product_specialist',
                    content: `完成初始版本生成，评分：${mockEvaluations[0].score}/10分`
                },
                {
                    role: 'product_specialist', 
                    content: '基于监督者反馈生成改进版本'
                }
            ],
            versions: [version1, version2],
            iterationSummary: {
                total_iterations: 2,
                final_score: 7.5,
                improvements_made: true,
                all_supervisors_approved: false
            }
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

// 生成初始版本
async function generateInitialVersion(requirement, apiKey, apiEndpoint, supabaseUrl, supabaseKey, projectId) {
    const specialistPrompt = `你是一位专业的产品专员。请分析以下需求并生成详细的任务执行列表：

需求描述：${requirement}

请生成一份详细的任务执行列表，包括：
1. 项目概述
2. 详细任务列表（每个任务包含：标题、描述、优先级、预计工期）
3. 关键里程碑

请以JSON格式返回，格式如下：
{
  "summary": "项目概述",
  "tasks": [
    {
      "title": "任务标题",
      "description": "任务详细描述",
      "priority": "high/medium/low",
      "estimated_days": 数字,
      "dependencies": ["相关任务标题"]
    }
  ],
  "milestones": [
    {
      "name": "里程碑名称",
      "description": "里程碑描述",
      "estimated_date": "预计完成日期"
    }
  ]
}`;

    const response = await callLLM(specialistPrompt, apiKey, apiEndpoint);
    
    let content;
    try {
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            content = JSON.parse(jsonMatch[0]);
        } else {
            throw new Error('无法解析JSON');
        }
    } catch (e) {
        content = {
            summary: '基于需求分析生成的任务列表',
            tasks: [
                {
                    title: '需求分析与规划',
                    description: response.substring(0, 200) + '...',
                    priority: 'high',
                    estimated_days: 3,
                    dependencies: []
                }
            ],
            milestones: [
                {
                    name: '项目启动',
                    description: '完成需求分析和任务规划',
                    estimated_date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
                }
            ]
        };
    }

    // 保存到数据库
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
            content: content,
            created_by: 'product_specialist',
            status: 'pending'
        })
    });

    if (!versionResponse.ok) {
        throw new Error(`保存版本失败: ${versionResponse.status}`);
    }

    const versions = await versionResponse.json();
    return versions[0];
}

// 生成下一版本
async function generateNextVersion(currentVersion, evaluations, requirement, apiKey, apiEndpoint, supabaseUrl, supabaseKey, projectId, versionNumber) {
    // 汇总所有改进建议
    const allImprovements = evaluations.flatMap(e => e.improvements);
    const consolidatedImprovements = [...new Set(allImprovements)]; // 去重
    
    const upgradePrompt = `你是一位专业的产品执行智能体。

原始需求：${requirement}

当前版本：
${JSON.stringify(currentVersion.content, null, 2)}

监督者反馈汇总：
${evaluations.map(e => 
    `${e.supervisor_type}(评分:${e.score}/10): ${e.feedback} - 建议: ${e.improvements.join(', ')}`
).join('\n')}

整合后的改进建议：
${consolidatedImprovements.map((imp, i) => `${i+1}. ${imp}`).join('\n')}

请基于所有监督者的建议，生成一个改进的版本。要求：
1. 解决所有监督者提出的问题
2. 保持原有优点和核心功能
3. 提升整体质量和完整性
4. 返回格式与原版本一致

请以JSON格式返回优化后的内容。`;

    const response = await callLLM(upgradePrompt, apiKey, apiEndpoint);
    
    let content;
    try {
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            content = JSON.parse(jsonMatch[0]);
        } else {
            throw new Error('无法解析JSON');
        }
    } catch (e) {
        console.error('解析新版本失败:', e);
        content = currentVersion.content; // 使用原版本作为兜底
    }

    // 保存到数据库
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
            version_number: versionNumber,
            content: content,
            created_by: 'product_specialist',
            status: 'pending'
        })
    });

    if (!versionResponse.ok) {
        throw new Error(`保存版本失败: ${versionResponse.status}`);
    }

    const versions = await versionResponse.json();
    return versions[0];
}

// 通用LLM调用函数
async function callLLM(prompt, apiKey, apiEndpoint) {
    const requestBody = {
        model: 'qwen-plus',
        input: {
            messages: [
                {
                    role: 'user',
                    content: prompt
                }
            ]
        },
        parameters: {
            max_tokens: 2000,
            temperature: 0.7
        }
    };

    const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
        throw new Error(`LLM API调用失败: ${response.status}`);
    }

    const data = await response.json();
    return data.output?.text || '';
}