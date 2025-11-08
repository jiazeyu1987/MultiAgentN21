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
        const { projectId, requirement, fileUrls } = await req.json();

        // 验证必要参数
        if (!projectId || !requirement) {
            return new Response(JSON.stringify({ 
                error: '缺少必要参数：projectId 和 requirement' 
            }), {
                status: 400,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        // 获取环境变量
        const apiKey = Deno.env.get('ALIBABA_BAILIAN_API_KEY');
        const apiBase = Deno.env.get('ALIBABA_BAILIAN_API_BASE_URL') || 'https://dashscope.aliyuncs.com/api/v1';
        const apiEndpoint = `${apiBase}/services/aigc/text-generation/generation`;
        
        console.log('API配置:', { 
            hasApiKey: !!apiKey, 
            apiBase,
            apiEndpoint,
            apiKeyPrefix: apiKey ? apiKey.substring(0, 10) + '...' : 'missing'
        });

        if (!apiKey) {
            return new Response(JSON.stringify({ 
                error: '未配置阿里百炼API密钥' 
            }), {
                status: 500,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        // 创建协作会话记录
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !supabaseKey) {
            return new Response(JSON.stringify({ 
                error: '未配置Supabase环境变量' 
            }), {
                status: 500,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        // 创建协作会话
        console.log('开始创建协作会话...');
        const sessionData = {
            project_id: projectId,
            status: 'active',
            current_step: 'initializing',
            current_version: 1
        };
        console.log('会话数据:', sessionData);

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
            console.error('创建协作会话失败:', errorText);
            throw new Error(`创建协作会话失败: ${sessionResponse.status} - ${errorText}`);
        }

        const sessions = await sessionResponse.json();
        console.log('会话创建成功:', sessions);
        const session = sessions[0];

        // 产品专员分析阶段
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

        const specialistRequestBody = {
            model: 'qwen-plus',
            input: {
                messages: [
                    {
                        role: 'user',
                        content: specialistPrompt
                    }
                ]
            },
            parameters: {
                max_tokens: 2000,
                temperature: 0.7
            }
        };
        
        console.log('调用阿里百炼API:', { apiBase, apiKey: apiKey ? '***' + apiKey.slice(-4) : 'missing' });
        console.log('请求体:', JSON.stringify(specialistRequestBody, null, 2));

        const specialistResponse = await fetch(apiEndpoint, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(specialistRequestBody)
        });

        console.log('API响应状态:', specialistResponse.status);
        
        if (!specialistResponse.ok) {
            const errorText = await specialistResponse.text();
            console.error('阿里百炼API错误:', errorText);
            throw new Error(`产品专员分析失败: ${specialistResponse.status} - ${errorText}`);
        }

        const specialistData = await specialistResponse.json();
        const specialistResult = specialistData.output?.text || '';

        // 解析专员结果
        let specialistContent;
        try {
            // 尝试解析JSON
            const jsonMatch = specialistResult.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                specialistContent = JSON.parse(jsonMatch[0]);
            } else {
                throw new Error('无法解析JSON');
            }
        } catch (e) {
            // 如果解析失败，创建基本结构
            specialistContent = {
                summary: '基于需求分析生成的任务列表',
                tasks: [
                    {
                        title: '需求分析与规划',
                        description: specialistResult.substring(0, 200) + '...',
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

        // 保存第一个版本
        const version1Response = await fetch(`${supabaseUrl}/rest/v1/task_versions`, {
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
                content: specialistContent,
                created_by: 'specialist',
                status: 'pending'
            })
        });

        if (!version1Response.ok) {
            throw new Error('保存版本1失败');
        }

        const versions = await version1Response.json();
        const version1 = versions[0];

        // 产品经理评估阶段 - 严格评估以触发迭代
        const managerPrompt = `你是一位经验丰富且严格的产品经理。请对以下任务执行列表进行严格评估：

需求：${requirement}

任务列表：
${JSON.stringify(specialistContent, null, 2)}

**严格评估标准**：
- 只有当任务列表质量极高（≥9分）且几乎没有改进空间时才批准
- 评分<9分或存在任何问题 → "approved": false
- 即使任务列表整体不错，也应该指出可以改进的地方以促进迭代优化
- 重点关注：任务分解的深度、依赖关系的合理性、交付物的具体性

请返回评估结果，格式如下：
{
  "approved": true/false,
  "feedback": "详细反馈意见",
  "suggestions": [
    {
      "task_title": "需要修改的任务标题",
      "suggestion": "具体建议"
    }
  ],
  "overall_score": 1-10分的评分
}`;

        const managerResponse = await fetch(apiEndpoint, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'qwen-plus',
                input: {
                    messages: [
                        {
                            role: 'user',
                            content: managerPrompt
                        }
                    ]
                },
                parameters: {
                    max_tokens: 1500,
                    temperature: 0.5
                }
            })
        });

        if (!managerResponse.ok) {
            throw new Error('产品经理评估失败');
        }

        const managerData = await managerResponse.json();
        const managerResult = managerData.output?.text || '';

        // 解析经理评估结果
        let managerContent;
        try {
            const jsonMatch = managerResult.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                managerContent = JSON.parse(jsonMatch[0]);
                console.log('成功解析经理评估JSON:', JSON.stringify(managerContent, null, 2));
            } else {
                throw new Error('无法解析JSON');
            }
        } catch (e) {
            console.error('解析经理评估JSON失败:', e);
            console.log('原始AI返回内容:', managerResult);
            // 解析失败时默认设置为不通过，以触发迭代优化
            managerContent = {
                approved: false,
                feedback: '评估结果解析失败，需要重新评估。',
                suggestions: [
                    {
                        task_title: "任务分解",
                        suggestion: "需要重新评估任务分解的合理性"
                    }
                ],
                overall_score: 6
            };
        }

        // 保存反馈记录
        await fetch(`${supabaseUrl}/rest/v1/feedback_records`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${supabaseKey}`,
                'apikey': supabaseKey,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                task_version_id: version1.id,
                feedback_type: 'manager_review',
                content: JSON.stringify(managerContent)
            })
        });

        // 调试日志：打印产品经理评估结果
        console.log('=== 产品经理评估结果调试 ===');
        console.log('managerContent:', JSON.stringify(managerContent, null, 2));
        console.log('approved:', managerContent.approved);
        console.log('overall_score:', managerContent.overall_score);
        console.log('feedback:', managerContent.feedback);

        // 如果产品经理不满意，进入迭代优化阶段
        let finalVersion = version1;
        let finalContent = specialistContent;
        let finalMessages = [
            {
                role: 'specialist',
                content: `我已经完成了需求分析，生成了详细的任务执行列表。\n\n项目概述：${specialistContent.summary}\n\n主要任务：${specialistContent.tasks.length}个任务，预计${specialistContent.tasks.reduce((sum, task) => sum + (task.estimated_days || 1), 0)}天完成。`
            },
            {
                role: 'manager', 
                content: `我已经完成了任务列表的评估。\n\n评估结果：${managerContent.approved ? '✅ 通过' : '❌ 需要修改'}\n\n评分：${managerContent.overall_score}/10分\n\n反馈：${managerContent.feedback}`
            }
        ];

        let currentVersion = 1;
        let isApproved = managerContent.approved;

        // 调试日志：迭代循环条件
        console.log('=== 迭代循环条件调试 ===');
        console.log('currentVersion:', currentVersion);
        console.log('isApproved:', isApproved);
        console.log('while条件 (!isApproved && currentVersion < 5):', !isApproved && currentVersion < 5);

        // 迭代优化循环：最多迭代5次，但优化性能
        console.log('=== 开始迭代循环 ===');
        console.log('初始条件: currentVersion=', currentVersion, 'isApproved=', isApproved);
        
        // 优化版本：减少不必要的AI调用
        while (!isApproved && currentVersion < 5) {
            console.log('=== 迭代循环第', currentVersion, '次 ===');
            console.log('进入循环，currentVersion:', currentVersion, 'isApproved:', isApproved);
            
            currentVersion++;
            
            // 产品专员基于反馈进行优化
            const revisionPrompt = `你是一位专业的产品专员。刚才你生成的任务执行列表需要根据产品经理的反馈进行优化。

原始需求：${requirement}

你之前生成的任务列表：
${JSON.stringify(specialistContent, null, 2)}

产品经理的反馈：
${JSON.stringify(managerContent, null, 2)}

请基于反馈重新优化任务列表，确保：
1. 解决产品经理提出的所有问题
2. 完善任务分解和优先级设置
3. 优化任务依赖关系
4. 调整工期预估
5. 补充可能遗漏的重要环节

请返回优化后的任务列表，格式保持一致：
{
  "summary": "项目概述",
  "tasks": [
    {
      "id": "任务ID",
      "title": "任务标题",
      "description": "任务描述",
      "priority": "high/medium/low",
      "estimated_days": 预估天数,
      "dependencies": ["依赖的任务ID"],
      "deliverables": ["交付物"]
    }
  ],
  "total_estimated_days": 总天数,
  "key_milestones": ["关键里程碑"]
}`;

            const revisionResponse = await fetch(apiEndpoint, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: 'qwen-plus',
                    input: {
                        messages: [
                            {
                                role: 'user',
                                content: revisionPrompt
                            }
                        ]
                    },
                    parameters: {
                        max_tokens: 2000,
                        temperature: 0.3
                    }
                })
            });

            if (!revisionResponse.ok) {
                throw new Error('产品专员优化失败');
            }

            const revisionData = await revisionResponse.json();
            const revisionResult = revisionData.output?.text || '';

            // 解析优化结果
            let optimizedContent;
            try {
                const jsonMatch = revisionResult.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    optimizedContent = JSON.parse(jsonMatch[0]);
                } else {
                    throw new Error('无法解析优化结果JSON');
                }
            } catch (e) {
                console.error('解析优化结果失败:', e);
                break;
            }

            // 保存优化版本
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
                    version_number: currentVersion,
                    content: optimizedContent,
                    created_by: 'specialist',
                    status: 'pending'
                })
            });

            if (!versionResponse.ok) {
                throw new Error(`保存版本${currentVersion}失败`);
            }

            const versions = await versionResponse.json();
            const newVersion = versions[0];

            // 产品经理再次评估优化版本 - 继续严格评估
            const reEvaluationPrompt = `你是一位经验丰富且严格的产品经理。请重新评估以下优化后的任务执行列表：

原始需求：${requirement}

优化后的任务列表：
${JSON.stringify(optimizedContent, null, 2)}

之前的反馈：
${JSON.stringify(managerContent, null, 2)}

**继续严格评估标准**：
- 只有当优化效果卓越（≥9分）且完全满意时才批准
- 评分<9分或仍有问题 → "approved": false
- 即使有改进，也要指出还可以进一步优化的地方
- 重点检查：是否真正解决了所有问题，是否还有遗漏

请返回评估结果，格式如下：
{
  "approved": true/false,
  "feedback": "详细反馈意见",
  "improvements_noted": "具体改进了哪些方面",
  "remaining_issues": "仍存在的问题（如有）",
  "overall_score": 1-10分的评分
}`;

            const reEvalResponse = await fetch(apiEndpoint, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: 'qwen-plus',
                    input: {
                        messages: [
                            {
                                role: 'user',
                                content: reEvaluationPrompt
                            }
                        ]
                    },
                    parameters: {
                        max_tokens: 1500,
                        temperature: 0.5
                    }
                })
            });

            if (!reEvalResponse.ok) {
                throw new Error('产品经理重新评估失败');
            }

            const reEvalData = await reEvalResponse.json();
            const reEvalResult = reEvalData.output?.text || '';

            // 解析重新评估结果
            let reEvalContent;
            try {
                const jsonMatch = reEvalResult.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    reEvalContent = JSON.parse(jsonMatch[0]);
                    console.log('成功解析重新评估JSON:', JSON.stringify(reEvalContent, null, 2));
                } else {
                    throw new Error('无法解析重新评估JSON');
                }
            } catch (e) {
                console.error('解析重新评估JSON失败:', e);
                console.log('原始AI返回内容:', reEvalResult);
                // 解析失败时默认设置为不通过，以继续迭代优化
                reEvalContent = {
                    approved: false,
                    feedback: '重新评估结果解析失败，需要进一步优化。',
                    improvements_noted: '需要重新评估优化效果',
                    remaining_issues: ["评估结果解析失败"],
                    overall_score: 6
                };
            }

            // 保存重新评估的反馈
            await fetch(`${supabaseUrl}/rest/v1/feedback_records`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${supabaseKey}`,
                    'apikey': supabaseKey,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    task_version_id: newVersion.id,
                    feedback_type: 'manager_re_evaluation',
                    content: JSON.stringify(reEvalContent)
                })
            });

            // 更新版本状态
            await fetch(`${supabaseUrl}/rest/v1/task_versions?id=eq.${newVersion.id}`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${supabaseKey}`,
                    'apikey': supabaseKey,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    status: reEvalContent.approved ? 'approved' : 'needs_revision'
                })
            });

            // 添加到消息历史
            finalMessages.push({
                role: 'specialist',
                content: `基于反馈，我已对任务列表进行了第${currentVersion - 1}次优化。主要改进：${reEvalContent.improvements_noted || '优化了任务结构和优先级'}`
            });
            finalMessages.push({
                role: 'manager',
                content: `重新评估优化版本：${reEvalContent.approved ? '✅ 满意' : '❌ 仍需改进'}\n\n评分：${reEvalContent.overall_score}/10分\n\n反馈：${reEvalContent.feedback}`
            });

            // 更新变量用于下一轮迭代
            finalVersion = newVersion;
            finalContent = optimizedContent;
            specialistContent = optimizedContent;
            managerContent = reEvalContent;
            isApproved = reEvalContent.approved;
            
            console.log('=== 迭代循环结束检查 ===');
            console.log('currentVersion:', currentVersion);
            console.log('isApproved:', isApproved);
            console.log('while条件 (currentVersion < 3):', currentVersion < 3);
        }
        
        console.log('=== 迭代循环结束 ===');
        console.log('结束原因: currentVersion =', currentVersion, 'isApproved =', isApproved);
        if (isApproved) {
            console.log('✅ 产品经理满意，迭代结束');
        } else {
            console.log('❌ 已达到最大迭代次数(5次)，停止迭代');
        }

        // 更新最终版本状态和会话状态
        await fetch(`${supabaseUrl}/rest/v1/task_versions?id=eq.${finalVersion.id}`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${supabaseKey}`,
                'apikey': supabaseKey,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                status: isApproved ? 'approved' : 'needs_revision'
            })
        });

        await fetch(`${supabaseUrl}/rest/v1/collaboration_sessions?id=eq.${session.id}`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${supabaseKey}`,
                'apikey': supabaseKey,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                status: isApproved ? 'completed' : 'iterating',
                current_step: isApproved ? 'completed' : 'evaluating',
                current_version: currentVersion
            })
        });

        return new Response(JSON.stringify({
            success: true,
            sessionId: session.id,
            messages: finalMessages,
            finalVersion: {
                id: finalVersion.id,
                version_number: currentVersion,
                content: finalContent,
                status: isApproved ? 'approved' : 'needs_revision',
                feedback: managerContent,
                created_at: finalVersion.created_at,
                iteration_count: currentVersion - 1
            },
            approved: isApproved,
            iterationSummary: {
                total_iterations: currentVersion - 1,
                final_score: managerContent.overall_score || 0,
                improvements_made: currentVersion > 1
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('协作过程错误:', error);
        return new Response(JSON.stringify({ 
            error: `协作过程出现错误: ${error.message}` 
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});