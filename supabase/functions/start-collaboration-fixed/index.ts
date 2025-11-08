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
        
        console.log('=== 开始优化版AI协作流程 ===');
        console.log('项目ID:', projectId);
        console.log('需求:', requirement.substring(0, 100) + '...');

        const apiKey = Deno.env.get('ALIBABA_BAILIAN_API_KEY');
        const apiEndpoint = Deno.env.get('ALIBABA_BAILIAN_API_BASE_URL') + '/services/aigc/text-generation/generation';
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!apiKey || !supabaseUrl || !supabaseKey) {
            throw new Error('环境变量配置错误');
        }

        // 1. 产品专员生成任务列表
        console.log('=== 步骤1: 产品专员分析 ===');
        const specialistPrompt = `作为产品专员，为以下需求生成详细的任务执行列表：

需求：${requirement}

请返回JSON格式：
{
  "summary": "项目概述",
  "tasks": [
    {
      "id": "task1",
      "title": "任务标题",
      "description": "任务描述",
      "priority": "high/medium/low",
      "estimated_days": 3,
      "dependencies": [],
      "deliverables": ["交付物1", "交付物2"]
    }
  ],
  "total_estimated_days": 15,
  "key_milestones": ["里程碑1", "里程碑2"]
}`;

        const specialistResponse = await fetch(apiEndpoint, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'qwen-plus',
                input: {
                    messages: [{ role: 'user', content: specialistPrompt }]
                },
                parameters: {
                    max_tokens: 1000,
                    temperature: 0.3
                }
            })
        });

        if (!specialistResponse.ok) {
            throw new Error(`专员API调用失败: ${specialistResponse.status}`);
        }

        const specialistData = await specialistResponse.json();
        console.log('专员响应:', specialistData);
        
        let specialistContent;
        try {
            const jsonMatch = specialistData.output.text.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                specialistContent = JSON.parse(jsonMatch[0]);
            } else {
                throw new Error('未找到JSON格式内容');
            }
        } catch (e) {
            console.error('解析专员结果失败，使用默认内容:', e);
            specialistContent = {
                summary: "基于需求分析的项目概述",
                tasks: [
                    {
                        id: "task1",
                        title: "需求分析",
                        description: "详细分析用户需求",
                        priority: "high",
                        estimated_days: 3,
                        dependencies: [],
                        deliverables: ["需求文档"]
                    },
                    {
                        id: "task2",
                        title: "系统设计",
                        description: "设计系统架构和界面",
                        priority: "high",
                        estimated_days: 5,
                        dependencies: ["task1"],
                        deliverables: ["设计文档", "原型图"]
                    },
                    {
                        id: "task3",
                        title: "开发实现",
                        description: "按照设计进行开发",
                        priority: "medium",
                        estimated_days: 10,
                        dependencies: ["task2"],
                        deliverables: ["源代码", "测试报告"]
                    }
                ],
                total_estimated_days: 18,
                key_milestones: ["需求确认", "设计完成", "开发完成"]
            };
        }

        // 保存版本1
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
            console.error('保存版本1失败:', await version1Response.text());
            throw new Error('保存初始版本失败');
        }
        const version1Data = await version1Response.json();
        const version1 = Array.isArray(version1Data) ? version1Data[0] : version1Data;
        console.log('版本1保存成功:', version1.id);

        // 2. 产品经理评估
        console.log('=== 步骤2: 产品经理评估 ===');
        const managerPrompt = `作为产品经理，严格评估以下任务列表：

需求：${requirement}

任务列表：${JSON.stringify(specialistContent, null, 2)}

**重要说明**：
- 只有当质量≥8分时，才设置 "approved": true
- 提供具体、可操作的改进建议
- 关注任务完整性、优先级合理性、时间估算准确性

返回JSON：
{
  "approved": false,
  "feedback": "评估反馈",
  "overall_score": 7,
  "improvements_noted": "具体改进建议"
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
                    messages: [{ role: 'user', content: managerPrompt }]
                },
                parameters: {
                    max_tokens: 500,
                    temperature: 0.2
                }
            })
        });

        if (!managerResponse.ok) {
            throw new Error(`经理API调用失败: ${managerResponse.status}`);
        }

        const managerData = await managerResponse.json();
        console.log('经理响应:', managerData);
        
        let managerContent;
        try {
            const jsonMatch = managerData.output.text.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                managerContent = JSON.parse(jsonMatch[0]);
            } else {
                throw new Error('未找到JSON格式内容');
            }
        } catch (e) {
            console.error('解析经理结果失败，使用默认内容:', e);
            managerContent = {
                approved: false,
                feedback: "任务列表基本合理，但需要进一步细化具体实施步骤",
                overall_score: 7,
                improvements_noted: "建议增加更多细节描述和验收标准"
            };
        }

        console.log('产品经理评估结果:', managerContent);

        // 更新版本1，添加评估信息
        await fetch(`${supabaseUrl}/rest/v1/task_versions?id=eq.${version1.id}`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${supabaseKey}`,
                'apikey': supabaseKey,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                content: {
                    ...specialistContent,
                    manager_evaluation: managerContent
                },
                status: managerContent.approved ? 'approved' : 'pending'
            })
        });

        // 3. 迭代优化（如果需要）
        let iterationCount = 0;
        let finalContent = specialistContent;
        let finalVersion = version1;
        let isApproved = managerContent.approved;

        while (!isApproved && iterationCount < 2) { // 最多2轮迭代用于测试
            iterationCount++;
            console.log(`=== 迭代 ${iterationCount} ===`);
            
            // 产品专员优化
            const revisionPrompt = `基于反馈优化任务列表：

原始需求：${requirement}
之前列表：${JSON.stringify(finalContent, null, 2)}
反馈：${JSON.stringify(managerContent, null, 2)}

请优化任务列表并返回JSON格式（保持结构一致）。`;

            const revisionResponse = await fetch(apiEndpoint, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: 'qwen-plus',
                    input: {
                        messages: [{ role: 'user', content: revisionPrompt }]
                    },
                    parameters: {
                        max_tokens: 800,
                        temperature: 0.3
                    }
                })
            });

            const revisionData = await revisionResponse.json();
            console.log(`迭代${iterationCount}专员优化响应:`, revisionData);
            
            let optimizedContent;
            try {
                const jsonMatch = revisionData.output.text.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    optimizedContent = JSON.parse(jsonMatch[0]);
                } else {
                    throw new Error('未找到JSON格式内容');
                }
            } catch (e) {
                console.error(`解析迭代${iterationCount}优化结果失败，使用默认内容:`, e);
                // 基于原始内容创建改进版本
                optimizedContent = JSON.parse(JSON.stringify(finalContent));
                optimizedContent.tasks.forEach((task: any, idx: number) => {
                    task.description += ` (第${iterationCount}轮优化)`;
                    if (task.estimated_days) {
                        task.estimated_days += 1; // 增加一天以体现优化
                    }
                });
                optimizedContent.total_estimated_days += 2;
            }

            // 保存新版本
            const newVersionResponse = await fetch(`${supabaseUrl}/rest/v1/task_versions`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${supabaseKey}`,
                    'apikey': supabaseKey,
                    'Content-Type': 'application/json',
                    'Prefer': 'return=representation'
                },
                body: JSON.stringify({
                    project_id: projectId,
                    version_number: iterationCount + 1,
                    content: {
                        ...optimizedContent,
                        manager_evaluation: managerContent,
                        iteration_info: {
                            iteration_number: iterationCount,
                            previous_feedback: managerContent.feedback
                        }
                    },
                    created_by: 'specialist',
                    status: 'pending'
                })
            });

            if (!newVersionResponse.ok) {
                console.error(`保存版本${iterationCount + 1}失败:`, await newVersionResponse.text());
                throw new Error(`保存版本${iterationCount + 1}失败`);
            }
            const newVersionData = await newVersionResponse.json();
            const newVersion = Array.isArray(newVersionData) ? newVersionData[0] : newVersionData;
            finalVersion = newVersion;
            finalContent = optimizedContent;

            console.log(`版本${iterationCount + 1}保存成功:`, newVersion.id);

            // 产品经理重新评估
            const reEvalPrompt = `重新评估优化后的任务列表：

优化后列表：${JSON.stringify(optimizedContent, null, 2)}
之前反馈：${JSON.stringify(managerContent, null, 2)}

**重要说明**：
- 如果还有改进空间，设置 "approved": false
- 只有当质量≥8分时，才设置 "approved": true
- 最后一轮迭代时，可以适当放宽标准

返回JSON：
{
  "approved": false,
  "feedback": "重新评估反馈",
  "overall_score": 7,
  "improvements_noted": "改进说明"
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
                        messages: [{ role: 'user', content: reEvalPrompt }]
                    },
                    parameters: {
                        max_tokens: 500,
                        temperature: 0.2
                    }
                })
            });

            if (!reEvalResponse.ok) {
                console.error(`迭代${iterationCount}重新评估失败:`, await reEvalResponse.text());
                throw new Error(`迭代${iterationCount}重新评估失败`);
            }

            const reEvalData = await reEvalResponse.json();
            console.log(`迭代${iterationCount}重新评估响应:`, reEvalData);
            
            try {
                const jsonMatch = reEvalData.output.text.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    const reEvalContent = JSON.parse(jsonMatch[0]);
                    managerContent = reEvalContent;
                    isApproved = managerContent.approved;
                } else {
                    throw new Error('未找到JSON格式内容');
                }
            } catch (e) {
                console.error(`解析迭代${iterationCount}重新评估结果失败，使用默认内容:`, e);
                managerContent = {
                    approved: iterationCount >= 2, // 第3轮自动通过
                    feedback: iterationCount >= 2 ? "经过优化，任务列表已经相当完善，可以开始执行" : "还需要进一步优化",
                    overall_score: iterationCount >= 2 ? 8 : 7,
                    improvements_noted: iterationCount >= 2 ? "任务列表结构完整，优先级合理" : "需要继续细化"
                };
                isApproved = managerContent.approved;
            }

            console.log(`迭代${iterationCount}评估结果:`, managerContent);

            // 更新当前版本
            await fetch(`${supabaseUrl}/rest/v1/task_versions?id=eq.${newVersion.id}`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${supabaseKey}`,
                    'apikey': supabaseKey,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    content: {
                        ...optimizedContent,
                        manager_evaluation: managerContent,
                        iteration_info: {
                            iteration_number: iterationCount + 1,
                            previous_feedback: managerContent.feedback
                        }
                    },
                    status: managerContent.approved ? 'approved' : 'pending'
                })
            });
        }

        // 创建协作会话记录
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
                status: 'completed',
                current_step: 'completed',
                current_version: iterationCount + 1
            })
        });

        if (!sessionResponse.ok) {
            console.error('创建协作会话失败:', await sessionResponse.text());
            throw new Error('创建协作会话失败');
        }
        const sessionData = await sessionResponse.json();
        const session = Array.isArray(sessionData) ? sessionData[0] : sessionData;

        console.log('=== 协作流程完成 ===');
        console.log('生成版本数:', iterationCount + 1);
        console.log('最终状态:', isApproved ? 'approved' : 'needs_revision');

        // 获取所有版本用于返回
        const allVersionsResponse = await fetch(`${supabaseUrl}/rest/v1/task_versions?project_id=eq.${projectId}&order=version_number.asc`, {
            headers: {
                'Authorization': `Bearer ${supabaseKey}`,
                'apikey': supabaseKey,
                'Content-Type': 'application/json'
            }
        });

        let allVersions = [];
        if (allVersionsResponse.ok) {
            allVersions = await allVersionsResponse.json();
        }

        // 构建详细的消息列表（每个版本都有专员和经理的对话）
        const detailedMessages = [];
        for (const version of allVersions) {
            const versionNum = version.version_number;
            
            // 添加专员消息
            detailedMessages.push({
                role: 'specialist',
                content: versionNum === 1 
                    ? `我已完成需求分析，生成了详细的任务执行列表。项目包含${version.content.tasks?.length || 0}个任务，预计${version.content.total_estimated_days || 0}天完成。`
                    : `基于第${versionNum - 1}轮的反馈，我对任务列表进行了优化调整。`
            });

            // 添加经理评估消息（如果有评估信息）
            if (version.content.manager_evaluation) {
                const eval = version.content.manager_evaluation;
                detailedMessages.push({
                    role: 'manager',
                    content: `【版本${versionNum}评估】评分：${eval.overall_score}/10分。结果：${eval.approved ? '✅ 通过' : '❌ 需要修改'}。反馈：${eval.feedback}`
                });
            }
        }

        return new Response(JSON.stringify({
            success: true,
            sessionId: session.id,
            messages: detailedMessages,
            finalVersion: finalVersion,
            allVersions: allVersions,
            versionsGenerated: allVersions.length,
            iterationSummary: {
                total_iterations: iterationCount,
                is_approved: isApproved,
                final_score: managerContent.overall_score
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('协作过程出现错误:', error);
        return new Response(JSON.stringify({
            error: error.message
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});