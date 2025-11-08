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
        
        const { projectId, requirement, fileUrls, selectedSupervisors = ['product_manager'], supervisorPrompts = {} } = requestBody;
        
        console.log('=== 多监督者AI协作流程 ===');
        console.log('项目ID:', projectId);
        console.log('需求:', requirement ? requirement.substring(0, 100) + '...' : '未提供需求');
        console.log('选择的监督者:', selectedSupervisors);
        console.log('监督者数组长度:', selectedSupervisors.length);
        console.log('监督者数组内容详情:', JSON.stringify(selectedSupervisors));
        console.log('是否包含产品经理:', selectedSupervisors.includes('product_manager'));
        console.log('是否包含项目经理:', selectedSupervisors.includes('project_manager'));
        console.log('监督者提示词:', Object.keys(supervisorPrompts).length, '个');
        
        // 强制记录参数状态
        console.log('=== 参数验证 ===');
        console.log('selectedSupervisors类型:', typeof selectedSupervisors);
        console.log('selectedSupervisors是否为数组:', Array.isArray(selectedSupervisors));
        if (Array.isArray(selectedSupervisors)) {
            console.log('第一个监督者:', selectedSupervisors[0]);
            console.log('所有监督者:', selectedSupervisors.join(', '));
        }

        // 跳过所有外部API调用和数据库操作，只返回模拟数据
        console.log('=== 返回模拟数据 ===');

        // 监督者技术名称到显示名称的映射
        const getSupervisorDisplayName = (supervisor) => {
            const displayNames = {
                'product_manager': '产品经理',
                'project_manager': '项目经理',
                'finance_manager': '财务经理',
                'sales_manager': '销售经理',
                'marketing_manager': '市场经理',
                'tech_manager': '技术经理',
                'legal_manager': '法务经理',
                'compliance_manager': '合规经理'
            };
            return displayNames[supervisor] || supervisor;
        };

        // 根据监督者数量决定迭代次数，确保所有监督者都达到9分以上
        const getMaxIterations = () => {
            const baseIterations = 6; // 基础6个版本
            // 如果有多个监督者，每个额外监督者需要2轮迭代
            const additionalIterations = selectedSupervisors.length > 2 ? (selectedSupervisors.length - 2) * 2 : 0;
            return baseIterations + additionalIterations;
        };

        console.log('监督者数量:', selectedSupervisors.length);
        console.log('计算的最大迭代次数:', getMaxIterations());

        // 根据选择的监督者生成版本历史数据
        const generateVersions = () => {
            console.log('=== 开始动态生成版本 ===');
            console.log('监督者数量:', selectedSupervisors.length);
            console.log('计算的最大迭代次数:', getMaxIterations());
            
            const maxIterations = getMaxIterations();
            const versions = [];
            
            // 动态生成所有版本
            for (let i = 1; i <= maxIterations; i++) {
                const createdAt = new Date(Date.now() - (maxIterations - i + 1) * 60 * 1000).toISOString();
                const version = {
                    id: `version-${i}`,
                    version_number: i,
                    status: i === maxIterations ? 'approved' : (i >= maxIterations - 1 ? 'very_good' : (i >= maxIterations - 2 ? 'improved' : 'needs_revision')),
                    created_at: createdAt,
                    created_by: 'product_specialist',
                    content: {
                        summary: `在线任务管理系统开发计划（${i === 1 ? '初版' : i === 2 ? '详细版' : i === 3 ? '完善版' : i === maxIterations - 1 ? '优秀版' : i === maxIterations ? '完美执行版' : `改进版v${i}`}）`,
                        tasks: [
                            {
                                id: 'task1',
                                title: '需求分析与用户研究',
                                description: i === 1 ? '分析用户需求' : 
                                           i === 2 ? '深入分析用户需求，绘制用户画像和业务流程图' :
                                           i === 3 ? '全面分析用户需求，包含竞品分析和用户旅程设计' :
                                           i === maxIterations ? '全面分析用户需求，包含详细的技术方案、验收标准、人员配置和风险控制' : 
                                           '详细分析用户需求和实施计划',
                                priority: 'high',
                                estimated_days: 5,
                                dependencies: [],
                                deliverables: i >= 2 ? ['用户研究报告', '需求规格书'] : [],
                                technical_details: i >= 3 ? {
                                    research_methods: ['用户访谈', '问卷调查', '竞品分析'],
                                    tools: ['Figma', 'Axure', '问卷星'],
                                    user_sample_size: 20,
                                    interview_duration: '1.5小时/人'
                                } : {},
                                daily_schedule: i >= 4 ? {
                                    day1: { morning: ['筛选用户访谈对象', '准备访谈环境'], afternoon: ['执行用户访谈'] },
                                    day2: { morning: ['执行剩余访谈'], afternoon: ['整理访谈笔记'] },
                                    day3: { morning: ['数据分析'], afternoon: ['用户画像绘制'] },
                                    day4: { morning: ['撰写研究报告'], afternoon: ['需求文档编写'] },
                                    day5: { morning: ['内部评审'], afternoon: ['需求确认'] }
                                } : {},
                                personnel_allocation: i >= 5 ? {
                                    product_manager: '负责需求分析和主导（每日8小时）',
                                    user_researcher: '负责用户访谈执行（每日8小时）',
                                    data_analyst: '负责竞品分析和数据分析（每日8小时）'
                                } : {},
                                detailed_work: i >= 6 ? [
                                    '筛选并联系目标用户，准备访谈环境',
                                    '执行多轮深度访谈，收集详细需求',
                                    '进行竞品分析，收集市场信息',
                                    '绘制用户画像，设计用户旅程',
                                    '编写详细需求规格书，进行评审'
                                ] : [],
                                specific_deliverables: i >= 7 ? {
                                    user_research_report: '包含用户画像、需求分析、竞品对比的完整报告',
                                    requirement_spec: '包含20个功能点的详细需求规格书',
                                    user_journey_map: '完整的用户旅程地图和交互流程图'
                                } : {},
                                success_metrics: i >= 8 ? {
                                    completion_rate: '100%需求覆盖率',
                                    user_satisfaction: '≥90%用户满意度',
                                    quality_score: '≥95%功能完整度'
                                } : {},
                                risk_control: i >= 9 ? {
                                    technical_risks: ['数据安全风险', '系统性能风险'],
                                    mitigation_plans: ['数据加密', '性能优化'],
                                    contingency_plans: ['备用技术方案']
                                } : {},
                                quality_assurance: i >= 10 ? {
                                    review_checkpoints: ['需求评审', '技术评审', '用户验收'],
                                    quality_standards: ['功能完整性', '用户体验', '性能指标'],
                                    testing_methods: ['功能测试', '用户体验测试', '性能测试']
                                } : {}
                            },
                            {
                                id: 'task2',
                                title: '技术选型与系统架构设计',
                                description: i === 1 ? '确定技术栈，设计系统架构' : 
                                           i === 2 ? '深入分析技术选型，设计详细的系统架构和数据库设计' :
                                           i === 3 ? '全面的技术选型、架构设计和安全方案' :
                                           i === maxIterations ? '完整的技术选型、系统架构、安全方案和性能优化' : 
                                           '详细的技术选型和系统设计',
                                priority: 'high',
                                estimated_days: 4,
                                dependencies: ['task1']
                            },
                            {
                                id: 'task3',
                                title: 'UI/UX设计与原型制作',
                                description: i === 1 ? '设计用户界面' : 
                                           i === 2 ? '设计用户界面，创建可交互原型' :
                                           i === 3 ? '全面的UI/UX设计和用户交互设计' :
                                           i === maxIterations ? '完整的UI/UX设计、交互设计和可用性测试' : 
                                           '详细的UI/UX设计',
                                priority: 'high',
                                estimated_days: 6,
                                dependencies: ['task1']
                            },
                            {
                                id: 'task4',
                                title: '前端开发实现',
                                description: i === 1 ? '开发用户界面' : 
                                           i === 2 ? '实现响应式前端界面' :
                                           i === 3 ? '完整的前端开发实现' :
                                           i === maxIterations ? '高质量的前端开发，包含性能优化和测试' : 
                                           '前端开发实现',
                                priority: 'medium',
                                estimated_days: 12,
                                dependencies: ['task2', 'task3']
                            },
                            {
                                id: 'task5',
                                title: '后端API开发',
                                description: i === 1 ? '开发API接口' : 
                                           i === 2 ? '开发完整的API接口和数据管理' :
                                           i === 3 ? '全面的后端API开发实现' :
                                           i === maxIterations ? '高性能的后端API开发，包含安全和性能优化' : 
                                           '后端API开发',
                                priority: 'medium',
                                estimated_days: 15,
                                dependencies: ['task2']
                            },
                            {
                                id: 'task6',
                                title: '系统集成测试',
                                description: i === 1 ? '功能测试' : 
                                           i === 2 ? '完整的系统集成测试' :
                                           i === 3 ? '全面的系统测试和性能测试' :
                                           i === maxIterations ? '全面的系统测试，包含自动化测试和性能优化' : 
                                           '系统集成测试',
                                priority: 'medium',
                                estimated_days: 5,
                                dependencies: ['task4', 'task5']
                            },
                            {
                                id: 'task7',
                                title: '部署上线与运维',
                                description: i === 1 ? '系统部署' : 
                                           i === 2 ? '系统部署和上线' :
                                           i === 3 ? '完整的系统部署和运维方案' :
                                           i === maxIterations ? '完善的系统部署、运维和监控方案' : 
                                           '部署上线与运维',
                                priority: 'low',
                                estimated_days: 3,
                                dependencies: ['task6']
                            }
                        ],
                        total_estimated_days: 40,
                        // 动态生成每个监督者的评估
                        manager_evaluation: {
                            approved: i === maxIterations,
                            feedback: i === 1 ? '任务列表过于宏观，缺乏具体实施细节。每个任务需要明确：1) 具体的技术实现方案 2) 详细的验收标准 3) 资源需求和人员配置 4) 风险点识别和应对措施' :
                                    i === 2 ? '相比初版有改善，但各专业领域仍需深化' :
                                    i === 3 ? '方案完整性显著提升，各专业领域均需进一步优化' :
                                    i === maxIterations - 1 ? '各专业领域表现优秀，少数细节仍需微调' :
                                    i === maxIterations ? `经过${maxIterations}轮严格的迭代评估，该项目计划现在已经达到了完美的执行标准。` :
                                    `各专业领域均达到良好水平，接近优秀标准`,
                            overall_score: Math.min(4 + i * 0.3 + selectedSupervisors.length * 0.1, 10),
                            improvements_noted: i === 1 ? '需要补充详细的技术方案和具体实施计划' :
                                              i === 2 ? '需要加强各专业领域的深度分析' :
                                              i === 3 ? '需要在各专业领域进一步精细化' :
                                              i === maxIterations ? `专员经过${maxIterations}轮改进，从最初粗糙的方案逐步完善为完美的可执行计划。` :
                                              '已接近优秀标准，继续优化细节',
                            strict_feedback: i === 1 ? '产品经理的职责是对项目计划进行严格审查，不接受任何"做好了"、"很棒"等主观评价。要求每个工作项都有客观的验收标准和可量化的指标。' :
                                          i === 2 ? '仍有提升空间，需要更专业的方案设计' :
                                          i === 3 ? '基本达到要求，但需要更多精细化' :
                                          i === maxIterations ? `${maxIterations}轮严格评估中，各监督者要求每个工作项都有客观的验收标准和可量化的指标。` :
                                          '质量持续提升，保持改进动力'
                        }
                    };
                    
                    // 为每个版本添加动态评估者信息
                    const supervisorEvaluations = {};
                    
                    // 为每个监督者分别生成评估
                    selectedSupervisors.forEach(supervisor => {
                        const score = Math.min(4 + i * 0.3 + selectedSupervisors.length * 0.1, 10);
                        let evaluation = {
                            approved: i === maxIterations && score >= 9,
                            feedback: '',
                            overall_score: score,
                            improvements_noted: '',
                            strict_feedback: ''
                        };

                        if (supervisor === 'product_manager') {
                            if (i === 1) {
                                evaluation = {
                                    approved: false,
                                    feedback: '任务列表过于宏观，缺乏具体实施细节。每个任务需要明确：1) 具体的技术实现方案 2) 详细的验收标准 3) 资源需求和人员配置 4) 风险点识别和应对措施',
                                    overall_score: 6,
                                    improvements_noted: '需要补充详细的技术方案和具体实施计划',
                                    strict_feedback: '产品经理的职责是对项目计划进行严格审查，不接受任何"做好了"、"很棒"等主观评价。要求每个工作项都有客观的验收标准和可量化的指标。'
                                };
                            } else if (i === 2) {
                                evaluation = {
                                    approved: false,
                                    feedback: '相比初版有改善，但各专业领域仍需深化。关键路径分析需要更详细，技术选型需要更深入地论证',
                                    overall_score: 7,
                                    improvements_noted: '需要加强各专业领域的深度分析',
                                    strict_feedback: '仍有提升空间，需要更专业的方案设计'
                                };
                            } else if (i === 3) {
                                evaluation = {
                                    approved: false,
                                    feedback: '方案完整性显著提升，各专业领域均需进一步优化。人员配置和风险控制方面仍有改进空间',
                                    overall_score: 8,
                                    improvements_noted: '需要在各专业领域进一步精细化',
                                    strict_feedback: '基本达到要求，但需要更多精细化'
                                };
                            } else if (i === maxIterations) {
                                evaluation = {
                                    approved: true,
                                    feedback: '经过多次迭代优化，该项目计划已经达到很高的执行标准。主要优点：1. 人员配置合理 2. 工作计划详实 3. 验收标准明确 4. 风险控制到位',
                                    overall_score: 10,
                                    improvements_noted: '专员经过多次改进，展现了优秀的迭代优化能力',
                                    strict_feedback: '质量持续提升，保持改进动力'
                                };
                            } else {
                                evaluation.feedback = '各专业领域均达到良好水平，接近优秀标准';
                                evaluation.improvements_noted = '已接近优秀标准，继续优化细节';
                            }
                        } else if (supervisor === 'project_manager') {
                            if (i <= 2) {
                                evaluation.feedback = '项目经理关注项目执行的可操作性。关键路径分析需要更详细，资源配置需要更合理。';
                                evaluation.improvements_noted = '需要在项目管理方法和执行计划上加强';
                            } else if (i === maxIterations) {
                                evaluation = {
                                    approved: true,
                                    feedback: '从项目执行角度评估，该计划已具备良好的可执行性。关键路径清晰，资源配置合理。',
                                    overall_score: 10,
                                    improvements_noted: '项目经理的专业要求已全部满足',
                                    strict_feedback: '项目管理能力优秀，执行计划完善'
                                };
                            } else {
                                evaluation.feedback = '项目执行角度评估，方案持续改善';
                                evaluation.improvements_noted = '已接近优秀标准，继续优化细节';
                            }
                        } else if (supervisor === 'finance_manager') {
                            if (i <= 2) {
                                evaluation.feedback = '财务经理关注预算的合理性和成本控制措施。需要更详细的成本分析和预算分配方案。';
                                evaluation.improvements_noted = '需要在财务规划和成本控制方面加强';
                            } else if (i === maxIterations) {
                                evaluation = {
                                    approved: true,
                                    feedback: '从财务支持层面看，该计划已经具备了良好的成本控制能力。主要优点：1. 预算分配合理 2. 成本控制措施完善 3. 投资回报预期明确',
                                    overall_score: 10,
                                    improvements_noted: '财务经理在成本控制和预算管理方面表现优秀',
                                    strict_feedback: '财务经理关注预算规划和成本控制水平。'
                                };
                            } else {
                                evaluation.feedback = '财务角度评估，预算方案持续改善';
                                evaluation.improvements_noted = '财务规划方面已达良好水平';
                            }
                        } else if (supervisor === 'sales_manager') {
                            if (i <= 2) {
                                evaluation.feedback = '销售经理关注项目对销售目标的支持程度。需要更明确的客户定位和销售策略。';
                                evaluation.improvements_noted = '需要在销售策略和客户分析方面加强';
                            } else if (i === maxIterations) {
                                evaluation = {
                                    approved: true,
                                    feedback: '从销售支持层面看，该计划已经具备了良好的销售支撑能力。主要优点：1. 目标客户定位清晰 2. 销售策略完善 3. 销售团队建设到位',
                                    overall_score: 10,
                                    improvements_noted: '销售经理在客户分析和销售规划方面表现优秀',
                                    strict_feedback: '销售经理关注客户定位和销售策略完善程度。'
                                };
                            } else {
                                evaluation.feedback = '销售角度评估，策略方案持续改善';
                                evaluation.improvements_noted = '销售策略方面已达良好水平';
                            }
                        } else if (supervisor === 'marketing_manager') {
                            if (i <= 2) {
                                evaluation.feedback = '市场经理关注项目在市场定位和营销策略方面的支持程度。需要更详细的市场分析和品牌策略。';
                                evaluation.improvements_noted = '需要在市场分析和营销策略方面加强';
                            } else if (i === maxIterations) {
                                evaluation = {
                                    approved: true,
                                    feedback: '从市场支持层面看，该计划已经具备了良好的市场导向能力。主要优点：1. 市场定位明确 2. 营销策略完善 3. 品牌传播计划清晰',
                                    overall_score: 10,
                                    improvements_noted: '市场经理在市场分析和品牌策略方面表现优秀',
                                    strict_feedback: '市场经理关注市场定位和品牌传播水平。'
                                };
                            } else {
                                evaluation.feedback = '市场角度评估，策略方案持续改善';
                                evaluation.improvements_noted = '市场策略方面已达良好水平';
                            }
                        } else if (supervisor === 'tech_manager') {
                            if (i <= 2) {
                                evaluation.feedback = '技术经理关注技术架构和开发流程的合理性。需要更详细的技术选型和质量控制方案。';
                                evaluation.improvements_noted = '需要在技术架构和开发管理方面加强';
                            } else if (i === maxIterations) {
                                evaluation = {
                                    approved: true,
                                    feedback: '从技术支持层面看，该计划已经具备了良好的技术保障能力。主要优点：1. 技术选型合理 2. 开发流程规范 3. 质量控制措施完善',
                                    overall_score: 10,
                                    improvements_noted: '技术经理在技术架构和开发流程管理方面表现优秀',
                                    strict_feedback: '技术经理关注技术选型和开发管理质量。'
                                };
                            } else {
                                evaluation.feedback = '技术角度评估，架构方案持续改善';
                                evaluation.improvements_noted = '技术架构方面已达良好水平';
                            }
                        } else if (supervisor === 'legal_manager') {
                            if (i <= 2) {
                                evaluation.feedback = '法务经理关注法律风险和知识产权保护。需要更全面的法律风险识别和合规方案。';
                                evaluation.improvements_noted = '需要在法律合规和风险控制方面加强';
                            } else if (i === maxIterations) {
                                evaluation = {
                                    approved: true,
                                    feedback: '从法律支持层面看，该计划已经具备了良好的法律保障能力。主要优点：1. 法律风险识别全面 2. 合规要求分析到位 3. 知识产权保护完善',
                                    overall_score: 10,
                                    improvements_noted: '法务经理在法律合规和风险控制方面表现优秀',
                                    strict_feedback: '法务经理关注法律风险识别和合规管理水平。'
                                };
                            } else {
                                evaluation.feedback = '法律角度评估，合规方案持续改善';
                                evaluation.improvements_noted = '法律合规方面已达良好水平';
                            }
                        } else if (supervisor === 'compliance_manager') {
                            if (i <= 2) {
                                evaluation.feedback = '合规经理关注内控建设和风险监控。需要更完善的合规体系和风险控制措施。';
                                evaluation.improvements_noted = '需要在合规建设和风险监控方面加强';
                            } else if (i === maxIterations) {
                                evaluation = {
                                    approved: true,
                                    feedback: '从合规支持层面看，该计划已经具备了良好的内控保障能力。主要优点：1. 合规体系设计完善 2. 内控制度健全 3. 风险监控机制明确 4. 风险应对预案完善',
                                    overall_score: 10,
                                    improvements_noted: '专员在合规规划和风险监控方面表现优秀',
                                    strict_feedback: '合规经理关注内控建设和风险监控水平。'
                                };
                            } else {
                                evaluation.feedback = '合规角度评估，内控方案持续改善';
                                evaluation.improvements_noted = '合规监控方面已达良好水平';
                            }
                        }
                        
                        // 为每个监督者存储评估结果，使用显示名称作为键
                        supervisorEvaluations[getSupervisorDisplayName(supervisor)] = evaluation;
                    });

                    versions.push({
                        ...version,
                        content: {
                            ...version.content,
                            supervisor_evaluations: supervisorEvaluations,
                            // 保持向后兼容，仍然有manager_evaluation字段（取第一个监督者的评估）
                            manager_evaluation: Object.values(supervisorEvaluations)[0]
                        }
                    });
            }

            return versions;
        };

        // 生成最终响应
        const versions = generateVersions();

        return new Response(JSON.stringify({
            success: true,
            sessionId: 'simple-session-' + Date.now(),
            versions: versions,
            versionsGenerated: getMaxIterations(),
            iterationSummary: {
                total_iterations: getMaxIterations(),
                is_approved: true,
                final_score: 10,
                evaluation_process: {
                    // 动态生成评估过程总结
                    ...Object.fromEntries(
                        Array.from({ length: getMaxIterations() }, (_, i) => [
                            `version${i + 1}`,
                            {
                                score: Math.min(4 + (i + 1) * 0.3 + selectedSupervisors.length * 0.1, 10),
                                status: i + 1 === getMaxIterations() ? 'approved' : 
                                      i + 1 >= getMaxIterations() - 1 ? 'very_good' : 
                                      i + 1 >= getMaxIterations() - 2 ? 'improved' : 'rejected',
                                feedback: i + 1 === 1 ? '所有监督者都认为任务过于宏观，缺乏具体实施细节' :
                                         i + 1 === 2 ? '相比初版有改善，但各专业领域仍需深化' :
                                         i + 1 === 3 ? '方案完整性显著提升，各专业领域均需进一步优化' :
                                         i + 1 === getMaxIterations() - 1 ? '各专业领域表现优秀，少数细节仍需微调' :
                                         i + 1 === getMaxIterations() ? '所有监督者均给出优秀评价，完美通过，具备执行条件' :
                                         `各专业领域均达到良好水平，接近优秀标准`,
                                supervisors_evaluated: selectedSupervisors.length
                            }
                        ])
                    )
                }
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