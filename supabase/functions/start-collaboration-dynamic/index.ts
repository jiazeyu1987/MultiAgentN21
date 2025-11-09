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
        const { projectId, requirement, fileUrls, supervisors, supervisorPrompts } = await req.json();

        // 验证必要参数
        if (!projectId || !requirement) {
            return new Response(JSON.stringify({ 
                error: '缺少必要参数：projectId 和 requirement' 
            }), {
                status: 400,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        // 设置监督者列表（使用技术键，避免前端角色显示错误）
        const selectedSupervisors = supervisors || ['product_manager', 'project_manager', 'finance_manager', 'sales_manager', 'marketing_manager', 'tech_manager', 'legal_manager', 'compliance_manager'];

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

        // 创建协作会话
        const sessionData = {
            project_id: projectId,
            status: 'active',
            current_step: 'initializing',
            current_version: 1
        };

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

        if (!sessionResponse.ok) {
            throw new Error(`创建协作会话失败: ${sessionResponse.status}`);
        }

        const sessions = await sessionResponse.json();
        const session = sessions[0];

        // 初始化版本历史
        let allVersions = [];
        let allMessages = [];
        let currentIteration = 0;
        const maxIterations = 10;
        const minScoreThreshold = 8.0;

        console.log('开始动态升级循环...');

        // V1版本生成
        const version1 = await generateInitialVersion(requirement, fileUrls, apiKey, apiEndpoint, supabaseUrl, supabaseKey, projectId);
        allVersions.push(version1);
        currentIteration = 1;

        allMessages.push({
            role: 'product_specialist',
            content: `我已完成需求分析，生成了第一个版本。\n\n项目概述：${version1.content.summary}\n\n主要任务：${version1.content.tasks?.length || 0}个任务。`
        });

        // 动态升级循环
        while (currentIteration <= maxIterations) {
            console.log(`=== 第${currentIteration}轮迭代开始 ===`);
            
            // 步骤1：所有监督者并行评分
            const evaluations = await evaluateWithAllSupervisorsPure(
                version1,
                selectedSupervisors,
                supervisorPrompts,
                apiKey,
                apiEndpoint,
                currentIteration,
                allVersions
            );

            console.log('所有监督者评估结果:', evaluations);

            // 保存评估反馈
            await saveEvaluations(evaluations, version1.id, supabaseUrl, supabaseKey);

            // 将 LLM 监督者评估映射到版本内容，供前端版本历史展示
            try {
                const evalMap = Object.fromEntries(
                    evaluations.map((e: any) => [
                        e.supervisor_type,
                        {
                            approved: e.is_approved,
                            feedback: e.feedback,
                            overall_score: e.score,
                            improvements_noted: Array.isArray(e.improvements) ? e.improvements.join(', ') : String(e.improvements || ''),
                            strict_feedback: e.reasoning,
                            raw_response: e.raw_response || null
                        }
                    ])
                );
                // 不影响数据库，仅用于本次返回
                // @ts-ignore
                version1.content = { ...(version1.content || {}), supervisor_evaluations: evalMap };
            } catch (_) {}

            // 生成监督者反馈消息 + 打印LLM原始回复
            evaluations.forEach(evaluation => {
                allMessages.push({
                    role: evaluation.supervisor_type,
                    content: `我已经完成第${currentIteration}轮评估。\n\n评分：${evaluation.score}分\n\n反馈：${evaluation.feedback}\n\n改进建议：${evaluation.improvements.join(', ')}`
                });
                if (evaluation.raw_response) {
                    allMessages.push({
                        role: evaluation.supervisor_type,
                        content: `LLM原始回复（第${currentIteration}轮）：\n\n${evaluation.raw_response}`
                    });
                }
            });

            // 检查是否所有监督者都通过
            const allApproved = evaluations.every(e => e.is_approved);
            const minScore = Math.min(...evaluations.map(e => e.score));

            if (allApproved) {
                console.log(`✅ 所有监督者在第${currentIteration}轮都通过评估！`);
                break;
            }

            if (currentIteration >= maxIterations) {
                console.log(`⚠️ 已达到最大迭代次数${maxIterations}，使用当前版本`);
                break;
            }

            // 步骤2：执行智能体基于所有反馈生成新版本
            const nextVersion = await generateNextVersionPure(
                version1,
                evaluations,
                requirement,
                apiKey,
                apiEndpoint,
                supabaseUrl,
                supabaseKey,
                projectId,
                currentIteration + 1
            );

            allVersions.push(nextVersion);
            currentIteration++;

            allMessages.push({
                role: 'product_specialist',
                content: `基于${evaluations.length}位监督者的反馈，我已生成第${currentIteration}个版本。主要改进：解决评估中发现的问题，提升整体质量。`
            });

            version1 = nextVersion;
        }

        // 保存最终版本状态
        await fetch(`${supabaseUrl}/rest/v1/task_versions?id=eq.${version1.id}`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${supabaseKey}`,
                'apikey': supabaseKey,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                status: 'completed'
            })
        });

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
                current_version: currentIteration
            })
        });

        return new Response(JSON.stringify({
            success: true,
            sessionId: session.id,
            messages: allMessages,
            versions: allVersions,
            iterationSummary: {
                total_iterations: currentIteration,
                improvements_made: currentIteration > 1,
                all_supervisors_approved: allVersions.length > 1
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('动态升级过程错误:', error);
        return new Response(JSON.stringify({ 
            error: `动态升级过程出现错误: ${error.message}` 
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});

// 生成初始版本
async function generateInitialVersion(requirement, fileUrls, apiKey, apiEndpoint, supabaseUrl, supabaseKey, projectId) {
    const specialistPrompt = `你是一位专业的产品专员。请分析以下需求并生成详细的任务执行列表：

需求描述：${requirement}

${fileUrls && fileUrls.length > 0 ? `参考文件：${fileUrls.join(', ')}` : ''}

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

    const versions = await versionResponse.json();
    return versions[0];
}

// 并行评估所有监督者
async function evaluateWithAllSupervisors(version, supervisors, supervisorPrompts, apiKey, apiEndpoint, iteration, allVersions) {
    console.log('开始并行评估，监督者数量:', supervisors.length);
    
    const evaluations = await Promise.all(
        supervisors.map(async (supervisorType) => {
            try {
                return await evaluateSingleSupervisor(
                    version, 
                    supervisorType, 
                    supervisorPrompts[supervisorType] || '',
                    apiKey, 
                    apiEndpoint,
                    iteration,
                    allVersions
                );
            } catch (error) {
                console.error(`监督者${supervisorType}评估失败:`, error);
                // 返回默认评估结果
                return {
                    supervisor_type: supervisorType,
                    score: 5.0,
                    feedback: '评估失败，使用默认反馈',
                    improvements: ['需要重新评估'],
                    reasoning: 'API调用失败',
                    is_approved: false
                };
            }
        })
    );

    return evaluations;
}

// 单个监督者评估
async function evaluateSingleSupervisor(version, supervisorType, customPrompt, apiKey, apiEndpoint, iteration, allVersions) {
    const basePrompt = getBaseSupervisorPrompt(supervisorType);
    const prompt = `${basePrompt}

当前版本内容：
${JSON.stringify(version.content, null, 2)}

监督者自定义提示词：
${customPrompt || '无'}

这是第${iteration}轮评估。请从0-10分进行评分，并给出具体的改进建议。

要求：
1. 评分必须是一个数字（0-10之间）
2. 提供详细的反馈意见
3. 给出具体可操作的改进建议
4. 说明评分理由

请以JSON格式返回：
{
  "score": 数字评分,
  "feedback": "详细反馈",
  "improvements": ["建议1", "建议2"],
  "reasoning": "评分理由"
}`;

    const response = await callLLM(prompt, apiKey, apiEndpoint);
    
    try {
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            return {
                supervisor_type: supervisorType,
                score: Math.max(0, Math.min(10, parseFloat(parsed.score) || 5.0)),
                feedback: parsed.feedback || response,
                improvements: Array.isArray(parsed.improvements) ? parsed.improvements : [parsed.improvements || ''],
                reasoning: parsed.reasoning || '基于监督者评估',
                is_approved: (parseFloat(parsed.score) || 5.0) >= 8.0
            };
        }
    } catch (e) {
        console.error(`解析${supervisorType}评估结果失败:`, e);
    }

    // 解析失败时的兜底处理
    return {
        supervisor_type: supervisorType,
        score: 5.0,
        feedback: '评估结果解析失败',
        improvements: ['需要重新评估'],
        reasoning: '解析失败',
        is_approved: false
    };
}

// 获取监督者基础提示词
function getBaseSupervisorPrompt(supervisorType) {
    const prompts = {
        product_manager: '你是一位经验丰富的产品经理，专注于用户体验、产品功能和市场定位。',
        tech_manager: '你是一位资深技术总监，专注于技术架构、安全性和系统性能。',
        project_manager: '你是一位PMP认证的项目经理，专注于项目计划、资源配置和风险管理。',
        finance_manager: '你是一位注册会计师，专注于成本控制、预算管理和ROI分析。',
        sales_manager: '你是一位资深销售总监，专注于销售策略、客户获取和业绩管理。',
        marketing_manager: '你是一位资深营销总监，专注于市场分析、品牌策划和获客增长。',
        legal_manager: '你是一位资深法务总监，专注于法律合规、风险防控和合同管理。',
        compliance_manager: '你是一位合规专家，专注于监管合规、内控体系和风险控制。'
    };
    
    return prompts[supervisorType] || '你是一位专业顾问，专注于相关领域。';
}

// 保存评估结果
async function saveEvaluations(evaluations, versionId, supabaseUrl, supabaseKey) {
    for (const evaluation of evaluations) {
        await fetch(`${supabaseUrl}/rest/v1/feedback_records`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${supabaseKey}`,
                'apikey': supabaseKey,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                task_version_id: versionId,
                feedback_type: 'supervisor_evaluation',
                supervisor_type: evaluation.supervisor_type,
                score: evaluation.score,
                content: JSON.stringify({
                    feedback: evaluation.feedback,
                    improvements: evaluation.improvements,
                    reasoning: evaluation.reasoning,
                    raw_response: evaluation.raw_response || null
                }),
                improvements: JSON.stringify(evaluation.improvements)
            })
        });
    }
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

// ====== Pure LLM next-version generation (no fallback) ======
async function generateNextVersionPure(currentVersion, evaluations, requirement, apiKey, apiEndpoint, supabaseUrl, supabaseKey, projectId, versionNumber) {
    const allImprovements = evaluations.flatMap(e => e.improvements);
    const consolidatedImprovements = [...new Set(allImprovements)];

    const upgradePrompt = `你是一位专业的产品执行官。

原始需求：
${requirement}

当前版本：
${JSON.stringify(currentVersion.content, null, 2)}

监督者反馈：
${evaluations.map(e => `${e.supervisor_type}(评分:${e.score}): ${e.feedback} - 建议: ${Array.isArray(e.improvements)?e.improvements.join(', '):e.improvements}`).join('\n')}

请严格返回改进后的JSON：`;

    const response = await callLLM(upgradePrompt, apiKey, apiEndpoint);
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
        throw new Error('无法解析改进版本的JSON');
    }
    const content = JSON.parse(jsonMatch[0]);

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
        throw new Error(`创建版本失败: ${versionResponse.status}`);
    }

    const versions = await versionResponse.json();
    return versions[0];
}

// ====== Pure LLM scoring (no post-processing) ======
async function evaluateWithAllSupervisorsPure(version, supervisors, supervisorPrompts, apiKey, apiEndpoint, iteration, allVersions) {
    console.log('开始并行评估（纯LLM评分），监督者数量:', supervisors.length);
    const evaluations = await Promise.all(
        supervisors.map((supervisorType) =>
            evaluateSingleSupervisorPure(
                version,
                supervisorType,
                supervisorPrompts?.[supervisorType] || '',
                apiKey,
                apiEndpoint,
                iteration,
                allVersions
            )
        )
    );
    return evaluations;
}

async function evaluateSingleSupervisorPure(version, supervisorType, customPrompt, apiKey, apiEndpoint, iteration, allVersions) {
    const basePrompt = getBaseSupervisorPrompt ? getBaseSupervisorPrompt(supervisorType) : '';
    const prompt = `${basePrompt}

当前版本数据:
${JSON.stringify(version.content, null, 2)}

监督者自定义提示词:
${customPrompt || '无'}

这是第${iteration}轮评估，请给出0-10分的评分，并给出改进建议。

请严格返回JSON：
{
  "score": 数字评分,
  "feedback": "文字反馈",
  "improvements": ["建议1", "建议2"],
  "reasoning": "评分依据"
}`;

    const response = await callLLM(prompt, apiKey, apiEndpoint);
    // 打印并返回LLM原始完整回复
    try { console.log(`[${supervisorType}] 第${iteration}轮 LLM原始回复:`, response); } catch (_) {}
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
        throw new Error('无法找到JSON评估结果');
    }
    const parsed = JSON.parse(jsonMatch[0]);
    const rawScore = Number(parsed.score);
    if (!Number.isFinite(rawScore)) {
        throw new Error('LLM 返回的评分无效');
    }
    return {
        supervisor_type: supervisorType,
        score: rawScore,
        feedback: parsed.feedback ?? response,
        improvements: Array.isArray(parsed.improvements) ? parsed.improvements : [parsed.improvements].filter(Boolean),
        reasoning: parsed.reasoning ?? '基于监督者评估',
        is_approved: rawScore >= 8.0,
        raw_response: response
    };
}
