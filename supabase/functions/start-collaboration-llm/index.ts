Deno.serve(async (req) => {
    // UUID格式验证函数
    function isValidUUID(str) {
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        return uuidRegex.test(str);
    }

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

        if (!requirement) {
            return new Response(JSON.stringify({ 
                error: '缺少必要参数：requirement' 
            }), {
                status: 400,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        // 生成或验证项目ID（确保是UUID格式）
        let validProjectId;
        if (projectId && isValidUUID(projectId)) {
            validProjectId = projectId;
        } else {
            validProjectId = crypto.randomUUID();
            console.log(`生成新的项目ID: ${validProjectId}`);
        }

        // 使用技术键作为监督者标识，避免前端显示错乱
        const selectedSupervisors = supervisors || ['product_manager', 'project_manager', 'tech_manager'];
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !supabaseKey) {
            return new Response(JSON.stringify({ error: 'Supabase配置缺失' }), {
                status: 500,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        console.log('开始LLM监督者评估动态升级循环...');
        const maxIter = 3;

        // V1版本生成
        const version1 = await generateVersionPure(requirement, 1, supabaseUrl, supabaseKey, validProjectId);
        
        let allVersions = [version1];
        let allMessages = [];
        let currentIter = 1;

        allMessages.push({
            role: 'product_specialist',
            content: `我已完成需求分析，生成了第一个版本。\n\n项目概述：${version1.content.summary}\n\n主要任务：${version1.content.tasks?.length || 0}个任务。`
        });

        // LLM监督者动态升级循环
        while (currentIter <= maxIter) {
            console.log(`=== 第${currentIter}轮LLM评估开始 ===`);
            
            // 使用LLM进行监督者评估
            const evaluations = await evaluateWithLLMSupervisorsPure(
                version1, 
                selectedSupervisors, 
                currentIter,
                requirement
            );

            console.log('LLM监督者评估结果:', evaluations);

            // 保存评估反馈
            await saveEvaluations(evaluations, version1.id, supabaseUrl, supabaseKey);

            // 将本轮 LLM 监督者评估映射到版本内容（仅用于前端展示，来源均为 LLM 原始输出）
            try {
                const evalMap = Object.fromEntries(
                    evaluations.map((e) => [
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
                try { version1.content = { ...(version1.content || {}), supervisor_evaluations: evalMap }; } catch (_) {}
            } catch (_) {}

            // 生成监督者反馈消息 + 打印原始LLM回复
            evaluations.forEach(evaluation => {
                allMessages.push({
                    role: evaluation.supervisor_type,
                    content: `我已经完成第${currentIter}轮评估。\n\n评分：${evaluation.score}分\n\n反馈：${evaluation.feedback}\n\n改进建议：${evaluation.improvements.join(', ')}`
                });
                if (evaluation.raw_response) {
                    allMessages.push({
                        role: evaluation.supervisor_type,
                        content: `LLM原始回复（第${currentIter}轮）：\n\n${evaluation.raw_response}`
                    });
                }
            });

            // 检查是否所有监督者都通过
            const allApproved = evaluations.every(e => e.is_approved);

            if (allApproved) {
                console.log(`✅ 所有监督者在第${currentIter}轮都通过评估！`);
                break;
            }

            if (currentIter >= maxIter) {
                console.log(`⚠️ 已达到最大迭代次数${maxIter}，使用当前版本`);
                break;
            }

            // 生成新版本
            const nextVersion = await generateVersionPure(
                requirement, 
                currentIter + 1, 
                supabaseUrl, 
                supabaseKey, 
                validProjectId,
                evaluations
            );

            allVersions.push(nextVersion);
            currentIter++;

            allMessages.push({
                role: 'product_specialist',
                content: `基于${evaluations.length}位监督者的反馈，我已生成第${currentIter}个版本。主要改进：解决评估中发现的问题，提升整体质量。`
            });
        }

        return new Response(JSON.stringify({
            success: true,
            sessionId: 'llm-dynamic-session-' + Date.now(),
            messages: allMessages,
            versions: allVersions,
            iterationSummary: {
                total_iterations: currentIter,
                evaluation_method: 'LLM_REAL_EVALUATION',
                improvements_made: allVersions.length > 1,
                all_supervisors_approved: currentIter <= maxIter
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('LLM动态升级过程错误:', error);
        return new Response(JSON.stringify({ 
            error: `LLM动态升级过程出现错误: ${error.message}` 
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});

// 使用LLM进行监督者评估
async function evaluateWithLLMSupervisors(version, supervisors, iteration, requirement) {
    // 强制走纯 LLM 评估路径，避免任何默认评分
    return await evaluateWithLLMSupervisorsPure(version, supervisors, iteration, requirement);
    const evaluations = [];
    
    for (const supervisor of supervisors) {
        try {
            const evaluation = await evaluateWithSingleLLMSupervisor(
                version, 
                supervisor, 
                iteration, 
                requirement
            );
            evaluations.push(evaluation);
        } catch (error) {
            console.error(`监督者${supervisor}评估失败:`, error);
            // 如果某个监督者评估失败，使用默认评估
            evaluations.push({
                supervisor_type: supervisor,
                score: 7.0,
                feedback: '系统评估暂时不可用，使用默认评分',
                improvements: ['需要人工审核'],
                reasoning: `监督者${supervisor}评估失败，使用默认评分`,
                is_approved: false
            });
        }
    }
    
    return evaluations;
}

// 单个监督者LLM评估
async function evaluateWithSingleLLMSupervisor(version, supervisorType, iteration, requirement) {
    // 始终使用严格实现，不做兜底
    return await evaluateWithSingleLLMSupervisorStrict(version, supervisorType, iteration, requirement);
    const apiKey = Deno.env.get('ALIBABA_BAILIAN_API_KEY');
    if (!apiKey) {
        throw new Error('阿里云API密钥缺失');
    }

    const supervisorPrompts = {
        '产品经理': {
            role: '你是一位资深产品经理，具有10年互联网产品设计经验。',
            criteria: [
                '需求合理性和完整性',
                '用户体验设计考虑',
                '产品功能规划',
                '市场竞争力分析',
                '用户价值实现'
            ],
            evaluationFocus: '从产品角度评估这个项目规划，关注功能完整性、用户体验、需求合理性等'
        },
        '项目经理': {
            role: '你是一位资深项目经理，具有丰富的项目管理和团队协调经验。',
            criteria: [
                '项目时间安排合理性',
                '资源分配优化',
                '风险识别和控制',
                '里程碑设置',
                '团队协作安排'
            ],
            evaluationFocus: '从项目管理角度评估，关注时间规划、资源配置、风险控制、里程碑设置等'
        },
        '技术经理': {
            role: '你是一位资深技术经理，具有丰富的技术架构和开发团队管理经验。',
            criteria: [
                '技术架构可行性',
                '技术选型合理性',
                '系统性能考虑',
                '安全性设计',
                '可维护性分析'
            ],
            evaluationFocus: '从技术角度评估，关注架构设计、技术选型、性能、安全、维护等方面'
        },
        '财务经理': {
            role: '你是一位资深财务经理，具有丰富的项目成本控制和分析经验。',
            criteria: [
                '项目成本预算',
                '投资回报分析',
                '现金流安排',
                '风险财务影响',
                '经济效益评估'
            ],
            evaluationFocus: '从财务角度评估，关注成本控制、投资回报、资金安排、经济效益等'
        },
        '销售经理': {
            role: '你是一位资深销售经理，具有丰富的B2B和B2C销售经验。',
            criteria: [
                '市场销售潜力',
                '客户获取策略',
                '销售渠道规划',
                '定价策略',
                '销售目标设定'
            ],
            evaluationFocus: '从销售角度评估，关注市场机会、客户获取、渠道建设、销售策略等'
        },
        '营销经理': {
            role: '你是一位资深营销经理，具有丰富的品牌推广和营销活动经验。',
            criteria: [
                '品牌定位策略',
                '营销推广计划',
                '市场传播效果',
                '用户获取成本',
                '营销ROI分析'
            ],
            evaluationFocus: '从营销角度评估，关注品牌建设、推广策略、传播效果、营销效果等'
        },
        '法务经理': {
            role: '你是一位资深法务经理，具有丰富的合同管理和法律风险控制经验。',
            criteria: [
                '法律合规要求',
                '合同条款设计',
                '知识产权保护',
                '法律风险识别',
                '合规流程设计'
            ],
            evaluationFocus: '从法务角度评估，关注法律合规、合同设计、风险防控、知识产权等'
        },
        '合规经理': {
            role: '你是一位资深合规经理，具有丰富的行业合规和监管经验。',
            criteria: [
                '行业监管要求',
                '内控制度建设',
                '合规风险评估',
                '监管报告要求',
                '合规培训安排'
            ],
            evaluationFocus: '从合规角度评估，关注监管要求、内控建设、风险合规、报告义务等'
        }
    };

    const prompt = supervisorPrompts[supervisorType];
    if (!prompt) {
        throw new Error(`未知的监督者类型: ${supervisorType}`);
    }

    const assessmentPrompt = `
${prompt.role}

请作为${supervisorType}对以下项目方案进行专业评估：

**项目需求**：
${requirement}

**项目方案内容**：
${JSON.stringify(version.content, null, 2)}

**评估维度**：
${prompt.criteria.map(c => `- ${c}`).join('\n')}

**评估要求**：
${prompt.evaluationFocus}

请返回JSON格式的评估结果：
{
  "score": 评分(0-10分),
  "feedback": "具体反馈意见(100字以内)",
  "improvements": ["具体改进建议1", "具体改进建议2", "具体改进建议3"],
  "reasoning": "评估理由和依据(50字以内)"
}

评分标准：
- 9-10分：优秀，全面考虑，方案完善
- 7-8分：良好，基本合理，有小缺陷  
- 5-6分：一般，存在明显问题，需要改进
- 3-4分：较差，问题较多，需要大幅修改
- 1-2分：很差，方案存在重大问题
- 0分：无法执行

请确保评估结果为有效的JSON格式。
`;

    const response = await fetch('https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'X-DashScope-SSE': 'disable'
        },
        body: JSON.stringify({
            model: 'qwen-turbo',
            input: {
                messages: [
                    {
                        role: 'user',
                        content: assessmentPrompt
                    }
                ]
            },
            parameters: {
                max_tokens: 1000,
                temperature: 0.3
            }
        })
    });

    if (!response.ok) {
        throw new Error(`LLM API调用失败: ${response.status}`);
    }

    const result = await response.json();
    const content = result.output?.text;

    if (!content) {
        throw new Error('LLM响应内容为空');
    }

    // 解析JSON响应
    let parsedEvaluation;
    try {
        // 提取JSON部分
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            parsedEvaluation = JSON.parse(jsonMatch[0]);
        } else {
            throw new Error('无法找到JSON格式的评估结果');
        }
    } catch (parseError) {
        console.error('JSON解析错误:', parseError);
        console.error('原始响应:', content);
        
        // 如果JSON解析失败，提供默认评估
        parsedEvaluation = {
            score: 7.0,
            feedback: '评估结果格式异常，请人工审核',
            improvements: ['需要人工复核评估结果', '检查方案完整性'],
            reasoning: '系统评估结果解析失败'
        };
    }

    // 验证和标准化评估结果
    return {
        supervisor_type: supervisorType,
        score: Math.max(0, Math.min(10, parseFloat(parsedEvaluation.score) || 7.0)),
        feedback: String(parsedEvaluation.feedback || '需要进一步优化').substring(0, 200),
        improvements: Array.isArray(parsedEvaluation.improvements) ? 
            parsedEvaluation.improvements.slice(0, 5).map(String) : 
            ['需要专业优化', '建议进一步改进'],
        reasoning: String(parsedEvaluation.reasoning || '基于专业视角评估').substring(0, 100),
        is_approved: (parseFloat(parsedEvaluation.score) || 7.0) >= 8.0,
        iteration: iteration
    };
}

// 生成基于监督者反馈的fallback版本（不使用LLM但整合具体建议）
function generateFallbackVersion(requirement, versionNumber, improvements, feedback) {
    const tasks = [
        {
            title: "需求分析与规划（V" + versionNumber + "优化）",
            description: `详细分析项目需求，制定执行计划。整合${feedback?.length || 0}位监督者的专业建议`,
            priority: "high",
            estimated_days: 3,
            dependencies: []
        }
    ];

    const milestones = [
        {
            name: "需求分析与规划完成（V" + versionNumber + "）",
            description: `完成需求分析和任务规划，整合监督者反馈`,
            estimated_date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        }
    ];

    // 将每个改进建议转化为一个具体任务
    if (improvements && improvements.length > 0) {
        improvements.forEach((improvement, index) => {
            // 智能生成任务标题
            let taskTitle = improvement;
            if (improvement.includes('补充') || improvement.includes('增加') || improvement.includes('完善')) {
                taskTitle = improvement.replace(/^(补充|增加|完善)/, '') + '设计';
            } else if (improvement.includes('优化') || improvement.includes('改进')) {
                taskTitle = improvement.replace(/^(优化|改进)/, '') + '优化';
            } else if (improvement.includes('明确') || improvement.includes('制定')) {
                taskTitle = improvement.replace(/^(明确|制定)/, '') + '制定';
            } else if (improvement.includes('识别') || improvement.includes('分析')) {
                taskTitle = improvement.replace(/^(识别|分析)/, '') + '分析';
            } else if (improvement.includes('考虑')) {
                taskTitle = improvement.replace(/^考虑/, '') + '考虑设计';
            }

            // 生成任务描述
            const taskDescription = `基于监督者"${improvement}"建议，进行${taskTitle}相关工作。需要确保${improvement}的落实和执行。`;

            // 估算任务复杂度并确定优先级
            const isHighPriority = improvement.includes('设计') || improvement.includes('规划') || improvement.includes('架构') || improvement.includes('技术');
            const estimatedDays = taskTitle.length > 10 ? 5 : (isHighPriority ? 4 : 3);

            tasks.push({
                title: taskTitle,
                description: taskDescription,
                priority: isHighPriority ? "high" : "medium",
                estimated_days: estimatedDays,
                dependencies: index === 0 ? ["需求分析与规划（V" + versionNumber + "优化）"] : [tasks[tasks.length - 1].title]
            });
        });
    }

    // 添加系统级别的任务
    tasks.push({
        title: "系统架构设计（V" + versionNumber + "优化）",
        description: "设计系统整体架构和技术方案，整合所有监督者的技术建议",
        priority: "high",
        estimated_days: 5,
        dependencies: [tasks[tasks.length - 1].title]
    });

    tasks.push({
        title: "数据库设计（V" + versionNumber + "优化）",
        description: "设计数据库表结构和关系，确保系统扩展性",
        priority: "medium",
        estimated_days: 4,
        dependencies: ["系统架构设计（V" + versionNumber + "优化）"]
    });

    // 添加最终里程碑
    milestones.push({
        name: "技术方案确认（V" + versionNumber + "）",
        description: "完成系统架构和数据库设计，整合所有监督者建议",
        estimated_date: new Date(Date.now() + (3 + improvements.length * 4 + 9) * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    });

    return {
        tasks: tasks,
        milestones: milestones,
        improvement_summary: `V${versionNumber}基于${feedback?.length || 0}位监督者反馈（${improvements.length}项具体建议）进行优化生成`
    };
}

// 使用LLM生成基于监督者反馈的改进版本
async function generateImprovedVersionWithLLM(requirement, versionNumber, feedback) {
    const apiKey = Deno.env.get('ALIBABA_BAILIAN_API_KEY');
    if (!apiKey) {
        throw new Error('阿里云API密钥缺失');
    }

    // 整合所有监督者的改进建议
    let allImprovements = [];
    let feedbackSummary = '';
    
    if (feedback && feedback.length > 0) {
        feedback.forEach(item => {
            if (item.improvements && Array.isArray(item.improvements)) {
                allImprovements = allImprovements.concat(item.improvements);
            }
            feedbackSummary += `${item.supervisor_type}监督者(评分${item.score}/10): ${item.feedback}\n`;
        });
    }

    // 去重改进建议
    allImprovements = [...new Set(allImprovements)];

    const improvementPrompt = `
你是一位资深的项目执行专家，负责将监督者的专业反馈转化为具体可执行的任务。

**项目需求**：
${requirement}

**版本信息**：
- 当前版本：V${versionNumber}
- 基于监督者反馈进行优化

**监督者评估总结**：
${feedbackSummary}

**整合的改进建议**：
${allImprovements.map((imp, index) => `${index + 1}. ${imp}`).join('\n')}

**任务生成要求**：
1. 保留V1版本中合理的基础任务
2. 针对每个改进建议，生成对应的具体任务
3. 如果建议是"增加XX设计"，请生成"XX设计"相关任务
4. 如果建议是"优化XX"，请在相关任务描述中体现优化
5. 确保任务间有合理的依赖关系
6. 每个任务需要包含：title, description, priority, estimated_days, dependencies

请返回JSON格式的改进版本：
{
  "tasks": [
    {
      "title": "任务标题",
      "description": "详细描述，体现改进点",
      "priority": "high/medium/low",
      "estimated_days": 估算天数,
      "dependencies": ["依赖的任务标题"]
    }
  ],
  "milestones": [
    {
      "name": "里程碑名称",
      "description": "里程碑描述，体现改进",
      "estimated_date": "YYYY-MM-DD"
    }
  ],
  "improvement_summary": "改进总结，说明主要改进点"
}

请确保生成的任务真正解决了监督者提出的具体问题。
`;

    try {
        const response = await fetch('https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
                'X-DashScope-SSE': 'disable'
            },
            body: JSON.stringify({
                model: 'qwen-turbo',
                input: {
                    messages: [
                        {
                            role: 'user',
                            content: improvementPrompt
                        }
                    ]
                },
                parameters: {
                    max_tokens: 1500,
                    temperature: 0.3
                }
            })
        });

        if (!response.ok) {
            throw new Error(`LLM版本生成API调用失败: ${response.status}`);
        }

        const result = await response.json();
        const content = result.output?.text;

        if (!content) {
            throw new Error('LLM版本生成响应内容为空');
        }

        // 解析JSON响应
        let improvedContent;
        try {
            const jsonMatch = content.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                improvedContent = JSON.parse(jsonMatch[0]);
            } else {
                throw new Error('无法找到JSON格式的改进版本');
            }
        } catch (parseError) {
            console.error('JSON解析错误:', parseError);
            console.error('原始响应:', content);
            
            // 如果JSON解析失败，使用fallback生成真正基于反馈的版本
            improvedContent = generateFallbackVersion(requirement, versionNumber, allImprovements, feedback);
        }

        // 验证和改进内容
        return {
            tasks: Array.isArray(improvedContent.tasks) ? improvedContent.tasks : [],
            milestones: Array.isArray(improvedContent.milestones) ? improvedContent.milestones : [],
            improvement_summary: improvedContent.improvement_summary || `V${versionNumber}版本基于监督者反馈优化`
        };

    } catch (error) {
        console.error('LLM版本生成失败:', error);
        // 如果LLM生成失败，使用fallback生成真正基于反馈的版本
        const fallbackVersion = generateFallbackVersion(requirement, versionNumber, allImprovements, feedback);
        return {
            tasks: fallbackVersion.tasks,
            milestones: fallbackVersion.milestones,
            improvement_summary: fallbackVersion.improvement_summary
        };
    }
}

// 使用LLM生成基于具体需求的V1版本
async function generateV1VersionWithLLM(requirement) {
    const apiKey = Deno.env.get('ALIBABA_BAILIAN_API_KEY');
    if (!apiKey) {
        throw new Error('阿里云API密钥缺失');
    }

    const v1Prompt = `
你是一位资深的项目分析师，负责根据用户需求生成个性化的V1版本任务列表。

**项目需求**：
${requirement}

**任务生成要求**：
1. 基于用户具体需求生成个性化任务
2. 任务应该反映项目类型、规模和特点
3. 包含项目启动、需求分析、技术方案、核心功能等关键阶段
4. 每个任务需要明确标题、描述、优先级、估算天数和依赖关系
5. 确保任务逻辑清晰、层次分明

**输出格式**：
请返回JSON格式的V1版本：
{
  "tasks": [
    {
      "title": "任务标题",
      "description": "详细描述，体现项目特色",
      "priority": "high/medium/low",
      "estimated_days": 估算天数,
      "dependencies": ["依赖的任务标题"]
    }
  ],
  "milestones": [
    {
      "name": "里程碑名称",
      "description": "里程碑描述",
      "estimated_date": "YYYY-MM-DD"
    }
  ],
  "improvement_summary": "V1版本基于用户需求个性化生成"
}

请确保任务真正反映项目需求，而不是通用模板。
`;

    try {
        const response = await fetch('https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
                'X-DashScope-SSE': 'disable'
            },
            body: JSON.stringify({
                model: 'qwen-turbo',
                input: {
                    messages: [
                        {
                            role: 'user',
                            content: v1Prompt
                        }
                    ]
                },
                parameters: {
                    max_tokens: 1500,
                    temperature: 0.3
                }
            })
        });

        if (!response.ok) {
            throw new Error(`LLM V1版本生成API调用失败: ${response.status}`);
        }

        const result = await response.json();
        const content = result.output?.text;

        if (!content) {
            throw new Error('LLM V1版本生成响应内容为空');
        }

        // 解析JSON响应
        let v1Content;
        try {
            const jsonMatch = content.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                v1Content = JSON.parse(jsonMatch[0]);
            } else {
                throw new Error('无法找到JSON格式的V1版本');
            }
        } catch (parseError) {
            console.error('V1版本JSON解析错误:', parseError);
            console.error('原始响应:', content);
            
            // 如果JSON解析失败，生成基于项目需求的个性化fallback版本
            v1Content = generatePersonalizedV1Fallback(requirement);
        }

        // 验证内容
        return {
            tasks: Array.isArray(v1Content.tasks) ? v1Content.tasks : [],
            milestones: Array.isArray(v1Content.milestones) ? v1Content.milestones : [],
            improvement_summary: v1Content.improvement_summary || 'V1版本基于用户需求个性化生成'
        };

    } catch (error) {
        console.error('LLM V1版本生成失败:', error);
        // 如果LLM生成失败，使用默认基础版本
        return {
            tasks: [
                {
                    title: "需求分析与规划",
                    description: "详细分析项目需求，制定执行计划",
                    priority: "high",
                    estimated_days: 3,
                    dependencies: []
                },
                {
                    title: "系统架构设计",
                    description: "设计系统整体架构和技术方案",
                    priority: "high", 
                    estimated_days: 5,
                    dependencies: ["需求分析与规划"]
                },
                {
                    title: "数据库设计",
                    description: "设计数据库表结构和关系",
                    priority: "medium",
                    estimated_days: 4,
                    dependencies: ["系统架构设计"]
                }
            ],
            milestones: [
                {
                    name: "项目启动",
                    description: "完成需求分析和任务规划",
                    estimated_date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
                },
                {
                    name: "技术方案确认",
                    description: "完成系统架构和数据库设计",
                    estimated_date: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
                }
            ],
            improvement_summary: "V1基础版本（LLM生成失败，使用默认模板）"
        };
    }
}

// 基于项目需求生成个性化的V1 fallback版本
function generatePersonalizedV1Fallback(requirement) {
    const requirementLower = requirement.toLowerCase();
    
    // 检测项目类型关键词
    const projectTypes = {
        '教育': ['课程', '学员', '学习', '教学', '考试', '作业', '视频', '培训'],
        '电商': ['商品', '购物', '订单', '支付', '库存', '物流', '会员', '商品'],
        'ERP': ['财务', '采购', '库存', '销售', '生产', '人事', '客户', '管理'],
        '社交': ['用户', '消息', '好友', '聊天', '动态', '关注', '评论', '分享'],
        '医疗': ['患者', '医生', '病历', '预约', '诊断', '药品', '治疗', '健康'],
        '金融': ['银行', '理财', '支付', '贷款', '风控', '账户', '交易', '投资']
    };
    
    let detectedType = '通用';
    let typeTasks = [];
    
    // 识别项目类型
    for (const [type, keywords] of Object.entries(projectTypes)) {
        if (keywords.some(keyword => requirementLower.includes(keyword))) {
            detectedType = type;
            // 根据检测到的类型生成相应的任务
            typeTasks = generateTasksByType(type);
            break;
        }
    }
    
    // 基础任务（所有项目都需要）
    const baseTasks = [
        {
            title: "需求分析与规划",
            description: `详细分析项目需求，制定执行计划。项目类型：${detectedType}系统`,
            priority: "high",
            estimated_days: 3,
            dependencies: []
        },
        {
            title: "系统架构设计",
            description: "设计系统整体架构和技术方案",
            priority: "high", 
            estimated_days: 5,
            dependencies: ["需求分析与规划"]
        }
    ];
    
    // 根据项目类型添加特定任务
    const allTasks = [...baseTasks, ...typeTasks];
    
    // 基础里程碑
    const milestones = [
        {
            name: "项目启动",
            description: "完成需求分析和任务规划",
            estimated_date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        },
        {
            name: "技术方案确认",
            description: "完成系统架构和数据库设计",
            estimated_date: new Date(Date.now() + (3 + typeTasks.length * 4) * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        }
    ];
    
    return {
        tasks: allTasks,
        milestones: milestones,
        improvement_summary: `V1个性化基础版本（项目类型：${detectedType}，生成${typeTasks.length}个特定任务）`
    };
}

// 根据项目类型生成特定任务
function generateTasksByType(projectType) {
    const tasks = [];
    
    switch (projectType) {
        case '教育':
            tasks.push(
                {
                    title: "课程管理系统设计",
                    description: "设计课程创建、编辑、分类、搜索等核心功能模块",
                    priority: "high",
                    estimated_days: 6,
                    dependencies: ["系统架构设计"]
                },
                {
                    title: "用户学习模块开发",
                    description: "开发学员注册、学习进度跟踪、成绩管理等学习相关功能",
                    priority: "high",
                    estimated_days: 5,
                    dependencies: ["课程管理系统设计"]
                },
                {
                    title: "视频播放系统集成",
                    description: "集成视频播放器，支持多格式、进度记录、断点续播",
                    priority: "medium",
                    estimated_days: 4,
                    dependencies: ["用户学习模块开发"]
                }
            );
            break;
            
        case '电商':
            tasks.push(
                {
                    title: "商品管理系统",
                    description: "设计商品上架、分类、搜索、库存管理等电商核心功能",
                    priority: "high",
                    estimated_days: 6,
                    dependencies: ["系统架构设计"]
                },
                {
                    title: "购物车与订单系统",
                    description: "开发购物车、订单管理、支付流程等交易相关功能",
                    priority: "high",
                    estimated_days: 7,
                    dependencies: ["商品管理系统"]
                },
                {
                    title: "用户账户与支付集成",
                    description: "开发用户注册、登录、权限管理，集成支付接口",
                    priority: "high",
                    estimated_days: 5,
                    dependencies: ["购物车与订单系统"]
                }
            );
            break;
            
        case 'ERP':
            tasks.push(
                {
                    title: "财务模块设计",
                    description: "设计账务管理、成本核算、财务报表等财务功能",
                    priority: "high",
                    estimated_days: 6,
                    dependencies: ["系统架构设计"]
                },
                {
                    title: "采购与库存管理",
                    description: "开发供应商管理、采购计划、库存控制等供应链功能",
                    priority: "high",
                    estimated_days: 5,
                    dependencies: ["财务模块设计"]
                },
                {
                    title: "销售与客户管理",
                    description: "构建客户关系管理、销售订单、业绩分析等销售功能",
                    priority: "medium",
                    estimated_days: 4,
                    dependencies: ["采购与库存管理"]
                }
            );
            break;
            
        case '社交':
            tasks.push(
                {
                    title: "用户系统与关系链",
                    description: "开发用户注册、登录、好友关系、关注系统等核心功能",
                    priority: "high",
                    estimated_days: 6,
                    dependencies: ["系统架构设计"]
                },
                {
                    title: "消息与动态系统",
                    description: "实现即时消息、动态发布、评论点赞等互动功能",
                    priority: "high",
                    estimated_days: 7,
                    dependencies: ["用户系统与关系链"]
                },
                {
                    title: "内容推荐与搜索",
                    description: "开发内容推荐算法、搜索功能、用户画像等智能化功能",
                    priority: "medium",
                    estimated_days: 5,
                    dependencies: ["消息与动态系统"]
                }
            );
            break;
            
        case '医疗':
            tasks.push(
                {
                    title: "患者信息管理",
                    description: "设计患者档案、病历管理、预约系统等医疗核心功能",
                    priority: "high",
                    estimated_days: 6,
                    dependencies: ["系统架构设计"]
                },
                {
                    title: "医生工作站",
                    description: "开发医生工作台、诊断记录、治疗方案等医疗专业功能",
                    priority: "high",
                    estimated_days: 5,
                    dependencies: ["患者信息管理"]
                },
                {
                    title: "药品与收费管理",
                    description: "实现药品库存、收费管理、医保接口等医疗支撑功能",
                    priority: "medium",
                    estimated_days: 4,
                    dependencies: ["医生工作站"]
                }
            );
            break;
            
        case '金融':
            tasks.push(
                {
                    title: "账户与用户系统",
                    description: "开发用户开户、KYC认证、账户管理、权限控制等基础功能",
                    priority: "high",
                    estimated_days: 6,
                    dependencies: ["系统架构设计"]
                },
                {
                    title: "交易与风控系统",
                    description: "设计交易处理、风险控制、反欺诈等核心金融功能",
                    priority: "high",
                    estimated_days: 7,
                    dependencies: ["账户与用户系统"]
                },
                {
                    title: "支付与清算系统",
                    description: "实现支付接口、清算对账、监管报送等金融基础设施",
                    priority: "medium",
                    estimated_days: 5,
                    dependencies: ["交易与风控系统"]
                }
            );
            break;
            
        default:
            // 通用系统
            tasks.push(
                {
                    title: "数据库设计",
                    description: "设计数据库表结构和关系，确保系统扩展性",
                    priority: "medium",
                    estimated_days: 4,
                    dependencies: ["系统架构设计"]
                }
            );
    }
    
    return tasks;
}

// 生成版本
async function generateVersion(requirement, versionNumber, supabaseUrl, supabaseKey, projectId, feedback = null) {
    let tasks = [];
    let milestones = [];

    if (versionNumber === 1) {
        // V1版本：使用LLM基于具体需求生成个性化任务
        try {
            const v1Version = await generateV1VersionWithLLM(requirement);
            tasks = v1Version.tasks;
            milestones = v1Version.milestones;
        } catch (error) {
            console.log('V1 LLM生成失败，使用个性化fallback版本:', error.message);
            // 如果LLM生成失败，使用基于项目需求的个性化版本
            const fallbackVersion = generatePersonalizedV1Fallback(requirement);
            tasks = fallbackVersion.tasks;
            milestones = fallbackVersion.milestones;
        }
    } else {
        // V2+版本：使用LLM基于监督者反馈生成真正改进的版本
        const improvedVersion = await generateImprovedVersionWithLLM(
            requirement, 
            versionNumber, 
            feedback
        );
        tasks = improvedVersion.tasks;
        milestones = improvedVersion.milestones;
    }

    const versionData = {
        project_id: projectId,
        version_number: versionNumber,
        content: {
            summary: `项目需求分析：${requirement}`,
            tasks: tasks,
            milestones: milestones,
            version_type: versionNumber === 1 ? 'initial' : 'improved'
        },
        created_by: 'llm_system',
        status: 'completed',
        supervisor_feedbacks: feedback ? JSON.stringify(feedback) : null,
        iteration_state: versionNumber === 1 ? 'initial' : `iteration_${versionNumber}`,
        average_score: 8.0
    };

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

    if (!versionResponse.ok) {
        throw new Error(`保存版本失败: ${versionResponse.status}`);
    }

    const versions = await versionResponse.json();
    return versions[0];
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
                feedback_type: 'llm_supervisor_evaluation',
                supervisor_type: evaluation.supervisor_type,
                score: evaluation.score,
                content: JSON.stringify({
                    feedback: evaluation.feedback,
                    improvements: evaluation.improvements,
                    reasoning: evaluation.reasoning,
                    is_approved: evaluation.is_approved,
                    iteration: evaluation.iteration,
                    raw_response: evaluation.raw_response || null
                }),
                improvements: JSON.stringify(evaluation.improvements)
            })
        });
    }
}

// ====== Pure LLM scoring (no post-processing) ======
async function evaluateWithLLMSupervisorsPure(version, supervisors, iteration, requirement) {
    const evaluations = [];
    for (const supervisor of supervisors) {
        const evaluation = await evaluateWithSingleLLMSupervisorStrict(
            version,
            supervisor,
            iteration,
            requirement
        );
        evaluations.push(evaluation);
    }
    return evaluations;
}

// 使用技术键生成提示，确保前端角色识别一致；严格无兜底
async function evaluateWithSingleLLMSupervisorStrict(version, supervisorType, iteration, requirement) {
    const apiKey = Deno.env.get('ALIBABA_BAILIAN_API_KEY');
    if (!apiKey) {
        throw new Error('阿里百炼API密钥缺失');
    }

    const displayNameMap = {
        product_manager: '产品经理',
        project_manager: '项目经理',
        finance_manager: '财务经理',
        sales_manager: '销售经理',
        marketing_manager: '营销经理',
        tech_manager: '技术经理',
        legal_manager: '法律经理',
        compliance_manager: '合规经理'
    } as Record<string, string>;
    const displayRole = displayNameMap[supervisorType] || supervisorType;

    const assessmentPrompt = `你是一位${displayRole}角色的专业监督者。\n\n【项目需求】\n${requirement}\n\n【待评估版本内容】\n${JSON.stringify(version.content, null, 2)}\n\n请仅返回JSON：\n{\n  "score": 评分数值,\n  "feedback": "文字反馈",\n  "improvements": ["建议1", "建议2"],\n  "reasoning": "评分依据"\n}`;

    const response = await fetch('https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'X-DashScope-SSE': 'disable'
        },
        body: JSON.stringify({
            model: 'qwen-turbo',
            input: { messages: [{ role: 'user', content: assessmentPrompt }] },
            parameters: { max_tokens: 1000, temperature: 0.3 }
        })
    });

    if (!response.ok) {
        throw new Error(`LLM API调用失败: ${response.status}`);
    }

    const result = await response.json();
    const content = result.output?.text || '';
    try { console.log(`[${supervisorType}] 第${iteration}轮 LLM原始回复:`, content); } catch (_) {}

    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
        throw new Error('无法找到JSON格式的评估结果');
    }
    const parsed = JSON.parse(jsonMatch[0]);
    const rawScore = Number(parsed.score);
    if (!Number.isFinite(rawScore)) {
        throw new Error('LLM 返回的评分无效');
    }

    return {
        supervisor_type: supervisorType,
        score: rawScore,
        feedback: String(parsed.feedback ?? '').substring(0, 200),
        improvements: Array.isArray(parsed.improvements) ? parsed.improvements.slice(0, 5).map(String) : [],
        reasoning: String(parsed.reasoning ?? '').substring(0, 100),
        is_approved: rawScore >= 8.0,
        iteration,
        raw_response: content
    };
}

async function evaluateWithSingleLLMSupervisorPure(version, supervisorType, iteration, requirement) {
    const apiKey = Deno.env.get('ALIBABA_BAILIAN_API_KEY');
    if (!apiKey) {
        throw new Error('阿里百炼API密钥缺失');
    }

    const assessmentPrompt = `你是一位${supervisorType}角色的专业监督者。

【项目需求】
${requirement}

【待评估版本内容】
${JSON.stringify(version.content, null, 2)}

请仅返回JSON：
{
  "score": 数字评分,
  "feedback": "文字反馈",
  "improvements": ["建议1", "建议2"],
  "reasoning": "评分依据"
}`;

    const response = await fetch('https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'X-DashScope-SSE': 'disable'
        },
        body: JSON.stringify({
            model: 'qwen-turbo',
            input: { messages: [{ role: 'user', content: assessmentPrompt }] },
            parameters: { max_tokens: 1000, temperature: 0.3 }
        })
    });

    if (!response.ok) {
        throw new Error(`LLM API调用失败: ${response.status}`);
    }
    const result = await response.json();
    const content = result.output?.text || '';
    try { console.log(`[${supervisorType}] 第${iteration}轮 LLM原始回复:`, content); } catch (_) {}

    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
        throw new Error('无法找到JSON格式的评估结果');
    }
    const parsed = JSON.parse(jsonMatch[0]);
    const rawScore = Number(parsed.score);
    if (!Number.isFinite(rawScore)) {
        throw new Error('LLM 返回的评分无效');
    }

    return {
        supervisor_type: supervisorType,
        score: rawScore,
        feedback: String(parsed.feedback ?? '').substring(0, 200),
        improvements: Array.isArray(parsed.improvements) ? parsed.improvements.slice(0, 5).map(String) : [],
        reasoning: String(parsed.reasoning ?? '').substring(0, 100),
        is_approved: rawScore >= 8.0,
        iteration,
        raw_response: content
    };
}

// ====== Pure LLM version generation (no fallback) ======
async function generateVersionPure(requirement, versionNumber, supabaseUrl, supabaseKey, projectId, feedback = null) {
    let tasks = [];
    let milestones = [];

    if (versionNumber === 1) {
        const v1 = await generateV1VersionWithLLMPure(requirement);
        tasks = v1.tasks;
        milestones = v1.milestones;
    } else {
        const improved = await generateImprovedVersionWithLLMPure(requirement, versionNumber, feedback);
        tasks = improved.tasks;
        milestones = improved.milestones;
    }

    const versionData = {
        project_id: projectId,
        version_number: versionNumber,
        content: {
            summary: `项目需求：${requirement}`,
            tasks,
            milestones,
            version_type: versionNumber === 1 ? 'initial' : 'improved'
        },
        created_by: 'llm_system',
        status: 'completed',
        supervisor_feedbacks: feedback ? JSON.stringify(feedback) : null,
        iteration_state: versionNumber === 1 ? 'initial' : `iteration_${versionNumber}`
    };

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

    if (!versionResponse.ok) {
        throw new Error(`创建版本失败: ${versionResponse.status}`);
    }

    const versions = await versionResponse.json();
    return versions[0];
}

// 无兜底的 V1 生成
async function generateV1VersionWithLLMPure(requirement) {
    const apiKey = Deno.env.get('ALIBABA_BAILIAN_API_KEY');
    if (!apiKey) throw new Error('阿里百炼API密钥缺失');

    const v1Prompt = `你是一位资深项目架构师，请基于需求输出可执行的V1版本（JSON）。\n\n需求:\n${requirement}\n`;
    const response = await fetch('https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'X-DashScope-SSE': 'disable'
        },
        body: JSON.stringify({
            model: 'qwen-turbo',
            input: { messages: [{ role: 'user', content: v1Prompt }] },
            parameters: { max_tokens: 1500, temperature: 0.3 }
        })
    });
    if (!response.ok) throw new Error(`LLM V1 生成失败: ${response.status}`);
    const result = await response.json();
    const content = result.output?.text || '';
    const match = content.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('无法找到V1 JSON');
    const parsed = JSON.parse(match[0]);
    return {
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
        milestones: Array.isArray(parsed.milestones) ? parsed.milestones : [],
        improvement_summary: parsed.improvement_summary || 'V1 版本（LLM）'
    };
}

// 无兜底的改进版本生成
async function generateImprovedVersionWithLLMPure(requirement, versionNumber, feedback) {
    const apiKey = Deno.env.get('ALIBABA_BAILIAN_API_KEY');
    if (!apiKey) throw new Error('阿里百炼API密钥缺失');

    let allImprovements = [];
    let feedbackSummary = '';
    if (feedback && feedback.length) {
        feedback.forEach(item => {
            if (Array.isArray(item.improvements)) allImprovements = allImprovements.concat(item.improvements);
            feedbackSummary += `${item.supervisor_type}(评分${item.score}): ${item.feedback}\n`;
        });
        allImprovements = [...new Set(allImprovements)];
    }

    const prompt = `你是一位资深项目执行官。\n\n需求:\n${requirement}\n\n版本: V${versionNumber}\n监督者反馈汇总:\n${feedbackSummary}\n\n综合改进建议:\n${allImprovements.map((i,idx)=>`${idx+1}. ${i}`).join('\n')}\n\n请输出JSON：{ tasks: Task[], milestones: Milestone[], improvement_summary: string }`;
    const response = await fetch('https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'X-DashScope-SSE': 'disable'
        },
        body: JSON.stringify({
            model: 'qwen-turbo',
            input: { messages: [{ role: 'user', content: prompt }] },
            parameters: { max_tokens: 1500, temperature: 0.3 }
        })
    });
    if (!response.ok) throw new Error(`LLM 改进版生成失败: ${response.status}`);
    const result = await response.json();
    const content = result.output?.text || '';
    const match = content.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('无法找到改进版JSON');
    const parsed = JSON.parse(match[0]);
    return {
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
        milestones: Array.isArray(parsed.milestones) ? parsed.milestones : [],
        improvement_summary: parsed.improvement_summary || `V${versionNumber} 改进版（LLM）`
    };
}
