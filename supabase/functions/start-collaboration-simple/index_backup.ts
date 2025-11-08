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

        // 直接返回模拟数据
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
            // 如果有多个监督者，每个额外监督者可能需要2-3轮迭代
            const additionalIterations = selectedSupervisors.length > 2 ? (selectedSupervisors.length - 2) * 2 : 0;
            return baseIterations + additionalIterations;
        };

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
                    manager_evaluation: {
                        approved: false,
                        feedback: '任务列表过于宏观，缺乏具体实施细节。每个任务需要明确：1) 具体的技术实现方案 2) 详细的验收标准 3) 资源需求和人员配置 4) 风险点识别和应对措施',
                        overall_score: 6,
                        improvements_noted: '需要补充详细的技术方案和具体实施计划',
                        strict_feedback: '产品经理的职责是对项目计划进行严格审查，不接受任何"做好了"、"很棒"等主观评价。要求每个工作项都有客观的验收标准和可量化的指标。'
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

                    return {
                        ...version,
                        content: {
                            ...version.content,
                            supervisor_evaluations: supervisorEvaluations,
                            // 保持向后兼容，仍然有manager_evaluation字段（取第一个监督者的评估）
                            manager_evaluation: Object.values(supervisorEvaluations)[0]
                        }
                    };
                });
            };

            // 调用函数生成版本
            const versions = generateVersions();

            return new Response(JSON.stringify({
                success: true,
                data: {
                    collaboration_id: `collab_${Date.now()}`,
                    project_title: '在线任务管理系统开发计划',
                    project_description: '全面分析需求，设计系统架构，制定开发计划和实施方案',
                    versions: versions,
                    supervisors: selectedSupervisors,
                    versionsGenerated: getMaxIterations(),
                    iterationSummary: {
                        total_iterations: getMaxIterations(),
                        is_approved: true,
                        final_score: 10,
                        evaluation_process: {
                            // 动态生成评估过程总结
                            ...Object.fromEntries(
                                Array.from({ length: maxIterations }, (_, i) => [
                                    `version${i + 1}`,
                                    {
                                        score: Math.min(4 + (i + 1) * 0.3 + selectedSupervisors.length * 0.1, 10),
                                        status: i + 1 === maxIterations ? 'approved' : 
                                              i + 1 >= maxIterations - 1 ? 'very_good' : 
                                              i + 1 >= maxIterations - 2 ? 'improved' : 'rejected',
                                        feedback: i + 1 === 1 ? '所有监督者都认为任务过于宏观，缺乏具体实施细节' :
                                                 i + 1 === 2 ? '相比初版有改善，但各专业领域仍需深化' :
                                                 i + 1 === 3 ? '方案完整性显著提升，各专业领域均需进一步优化' :
                                                 i + 1 === maxIterations - 1 ? '各专业领域表现优秀，少数细节仍需微调' :
                                                 i + 1 === maxIterations ? '所有监督者均给出优秀评价，完美通过，具备执行条件' :
                                                 `各专业领域均达到良好水平，接近优秀标准`,
                                        supervisors_evaluated: selectedSupervisors.length
                                    }
                                ])
                            )
                        }
                    }
                }
                content: {
                    summary: '在线任务管理系统开发计划（详细版）',
                    tasks: [
                        {
                            id: 'task1',
                            title: '需求分析与用户研究',
                            description: '深入分析用户需求，绘制用户画像和业务流程图',
                            priority: 'high',
                            estimated_days: 5,
                            dependencies: [],
                            deliverables: ['用户研究报告', '需求规格书'],
                            technical_details: {
                                research_methods: ['用户访谈', '问卷调查', '竞品分析'],
                                tools: ['Figma', 'Axure', '问卷星'],
                                timeline: '5个工作日'
                            },
                            acceptance_criteria: [
                                '完成10次深度用户访谈',
                                '绘制3个用户画像',
                                '完成竞品分析报告'
                            ],
                            resource_requirements: {
                                personnel: ['产品经理1名', '用户研究员1名'],
                                budget: '用户访谈费用约5000元'
                            }
                        },
                        {
                            id: 'task2',
                            title: '技术选型与系统架构设计',
                            description: '确定技术栈，设计系统架构、数据库结构和部署方案',
                            priority: 'high',
                            estimated_days: 4,
                            dependencies: ['task1'],
                            deliverables: ['技术方案文档', '系统架构图', '数据库设计'],
                            technical_details: {
                                frontend: 'React + TypeScript',
                                backend: 'Node.js + Express',
                                database: 'PostgreSQL + Redis',
                                deployment: 'Docker + Kubernetes'
                            },
                            acceptance_criteria: [
                                '确定技术选型方案',
                                '完成系统架构设计',
                                '完成数据库ER图设计'
                            ],
                            resource_requirements: {
                                personnel: ['技术总监1名', '架构师1名'],
                                equipment: '开发环境配置'
                            }
                        },
                        {
                            id: 'task3',
                            title: 'UI/UX设计与原型制作',
                            description: '设计用户界面和交互流程，制作高保真原型',
                            priority: 'high',
                            estimated_days: 6,
                            dependencies: ['task1'],
                            deliverables: ['UI设计稿', '交互原型', '设计规范文档', '组件库'],
                            technical_details: {
                                design_tools: ['Figma(主要设计)', 'Sketch(备选)', 'Principle(交互动效)'],
                                design_system: '设计语言 + 组件库 + 样式指南',
                                prototype_fidelity: '高保真可交互原型',
                                responsive_design: '支持PC端(1920x1080)和移动端(375x667)'
                            },
                            acceptance_criteria: [
                                '完成所有核心页面的UI设计(≥20个页面)',
                                '交互原型可通过用户测试验证',
                                '设计规范文档完整(颜色、字体、间距等)',
                                '组件库包含常用组件(≥30个)',
                                '通过设计评审和用户测试'
                            ],
                            resource_requirements: {
                                personnel: ['UI设计师1名', 'UX设计师1名'],
                                software_licenses: 'Figma Pro约100元/月',
                                user_testing: '用户测试费用约2000元'
                            }
                        },
                        {
                            id: 'task4',
                            title: '前端开发实现',
                            description: '基于设计稿开发用户界面和交互功能',
                            priority: 'medium',
                            estimated_days: 12,
                            dependencies: ['task2', 'task3'],
                            deliverables: ['前端源代码', '单元测试', 'API接口文档', '部署包'],
                            technical_details: {
                                framework: 'React 18 + TypeScript + Vite',
                                state_management: 'Zustand + React Query',
                                ui_library: 'Ant Design + 自定义组件',
                                build_tools: 'Vite + ESLint + Prettier',
                                testing: 'Jest + React Testing Library'
                            },
                            acceptance_criteria: [
                                '完成所有页面开发(≥20个页面)',
                                '代码覆盖率≥80%',
                                '通过ESLint代码检查',
                                '页面加载时间<2秒',
                                '支持主流浏览器(Chrome/Firefox/Safari/Edge)'
                            ],
                            personnel_allocation: {
                                frontend_dev_1: '负责核心页面开发(用户管理、任务列表、详情页面)',
                                frontend_dev_2: '负责功能页面开发(设置、统计、报表)',
                                frontend_lead: '负责技术指导、代码审查、组件库维护'
                            }
                        },
                        {
                            id: 'task5',
                            title: '后端API开发',
                            description: '开发API接口、业务逻辑和数据处理功能',
                            priority: 'medium',
                            estimated_days: 15,
                            dependencies: ['task2'],
                            deliverables: ['后端源代码', 'API文档', '数据库脚本', '单元测试'],
                            technical_details: {
                                runtime: 'Node.js 18 + TypeScript',
                                framework: 'Express + Prisma ORM',
                                database: 'PostgreSQL + Redis',
                                authentication: 'JWT + Passport',
                                api_design: 'RESTful API + OpenAPI 3.0'
                            },
                            acceptance_criteria: [
                                '完成所有API接口开发(≥50个接口)',
                                'API响应时间<200ms',
                                '数据库查询优化(N+1问题解决)',
                                '通过API文档自动生成测试用例',
                                '支持高并发(1000+ QPS)'
                            ],
                            personnel_allocation: {
                                backend_dev_1: '负责用户管理API、业务逻辑开发',
                                backend_dev_2: '负责任务管理API、数据处理开发',
                                dba: '负责数据库设计、性能优化、数据迁移'
                            }
                        },
                        {
                            id: 'task6',
                            title: '系统集成测试',
                            description: '功能测试、性能测试、安全测试和用户体验测试',
                            priority: 'medium',
                            estimated_days: 5,
                            dependencies: ['task4', 'task5'],
                            deliverables: ['测试报告', '性能报告', '安全评估', 'Bug修复记录'],
                            technical_details: {
                                testing_types: ['功能测试', '性能测试', '安全测试', '兼容性测试'],
                                testing_tools: ['Selenium(自动化)', 'Jmeter(性能)', 'OWASP ZAP(安全)'],
                                test_data: '模拟真实用户数据和场景',
                                bug_tracking: 'Jira + 缺陷管理流程'
                            },
                            acceptance_criteria: [
                                '功能测试通过率≥98%',
                                '性能测试满足需求(响应时间、并发数)',
                                '安全测试无高危漏洞',
                                '兼容性测试覆盖主流环境',
                                '用户验收测试通过率≥95%'
                            ],
                            resource_requirements: {
                                personnel: ['测试工程师2名', '安全工程师1名'],
                                testing_tools: '测试平台和工具许可证',
                                test_environment: '独立的测试环境'
                            }
                        },
                        {
                            id: 'task7',
                            title: '部署上线与运维',
                            description: '系统部署、监控配置和运维文档编写',
                            priority: 'low',
                            estimated_days: 3,
                            dependencies: ['task6'],
                            deliverables: ['部署文档', '运维手册', '监控配置', '应急预案'],
                            technical_details: {
                                deployment: 'Docker容器化 + Kubernetes编排',
                                ci_cd: 'GitLab CI/CD + 自动部署',
                                monitoring: 'Prometheus + Grafana + 告警',
                                backup: '数据库定时备份 + 异地容灾'
                            },
                            acceptance_criteria: [
                                '生产环境部署成功',
                                '监控系统正常运行',
                                '备份策略验证通过',
                                '运维文档完整准确',
                                '应急响应流程测试通过'
                            ],
                            resource_requirements: {
                                personnel: ['运维工程师1名', 'DevOps工程师1名'],
                                infrastructure: '生产环境服务器和云服务',
                                monitoring_tools: '监控和告警系统'
                            }
                        }
                    ],
                    total_estimated_days: 50,
                    manager_evaluation: {
                        approved: false,
                        feedback: '仍然缺乏具体执行细节和人员安排。特别需要：1) 每日工作计划的详细安排 2) 具体的人员分工和职责 3) 明确的交付物标准 4) 完整的风险控制措施',
                        overall_score: 4,
                        improvements_noted: '需要提供更具体的工作计划和详细的人员配置方案',
                        strict_feedback: '产品经理要求看到的是具体的、可执行的计划，而不是宏观的框架。'
                    }
                }
            },
            {
                id: 'version-3',
                version_number: 3,
                status: 'needs_revision',
                created_at: new Date(Date.now() - 3 * 60 * 1000).toISOString(),
                created_by: 'product_specialist',
                content: {
                    summary: '在线任务管理系统开发计划（优化版）',
                    tasks: [
                        {
                            id: 'task1',
                            title: '需求分析与用户研究',
                            description: '深入分析用户需求，绘制用户画像和业务流程图',
                            priority: 'high',
                            estimated_days: 5,
                            dependencies: [],
                            detailed_work: [
                                '第1天：筛选并联系10名目标用户(产品经理1人天)，准备访谈环境(1人天)，执行3次深度访谈(3人天)',
                                '第2天：执行剩余7次访谈(7人天)，整理访谈录音转文字(2人天)',
                                '第3天：进行5个竞品的功能分析和数据收集(5人天)，制作竞品对比表(2人天)',
                                '第4天：绘制3个核心用户画像(3人天)，绘制完整的用户旅程地图(4人天)',
                                '第5天：编写详细的需求规格书(包含20个功能点)(4人天)，进行优先级排序(MoSCoW)(2人天)'
                            ],
                            specific_deliverables: {
                                user_interviews: ['访谈提纲(10页)', '录音文件(10个,合计15小时)', '访谈总结报告(10页)'],
                                user_profiles: ['企业用户画像(1个)', '个人用户画像(1个)', '管理员用户画像(1个)'],
                                business_analysis: ['用户旅程地图(5页)', '功能需求规格书(20页)', '竞品对比分析(8页)']
                            }
                        },
                        {
                            id: 'task2',
                            title: '技术选型与系统架构设计',
                            description: '确定技术栈，设计系统架构、数据库结构和部署方案',
                            priority: 'high',
                            estimated_days: 4,
                            dependencies: ['task1'],
                            detailed_work: [
                                '第1天：前端框架POC验证(2人天)，后端技术栈对比分析(2人天)，数据库选型评审(2人天)',
                                '第2天：微服务架构设计(3人天)，API网关设计(2人天)，安全策略制定(2人天)',
                                '第3天：系统架构图绘制(4人天)，数据库ER图设计(3人天)，接口文档编写(2人天)',
                                '第4天：部署架构设计(3人天)，技术选型报告编写(4人天)，技术委员会评审(2人天)'
                            ],
                            specific_deliverables: {
                                technical_decisions: ['技术选型对比表', 'POC验证报告', '技术风险评估'],
                                architecture_docs: ['系统架构图(4张)', '数据流程图(3张)', 'API设计文档(20页)'],
                                database_design: ['ER图(1张)', '表结构设计(15张表)', '索引设计(50个索引)']
                            }
                        },
                        {
                            id: 'task3',
                            title: 'UI/UX设计与原型制作',
                            description: '设计用户界面和交互流程，制作高保真原型',
                            priority: 'high',
                            estimated_days: 6,
                            dependencies: ['task1'],
                            deliverables: ['UI设计稿', '交互原型', '设计规范文档', '组件库'],
                            technical_details: {
                                design_tools: ['Figma(主要设计)', 'Sketch(备选)', 'Principle(交互动效)'],
                                design_system: '设计语言 + 组件库 + 样式指南',
                                prototype_fidelity: '高保真可交互原型',
                                responsive_design: '支持PC端(1920x1080)和移动端(375x667)'
                            },
                            acceptance_criteria: [
                                '完成所有核心页面的UI设计(≥20个页面)',
                                '交互原型可通过用户测试验证',
                                '设计规范文档完整(颜色、字体、间距等)',
                                '组件库包含常用组件(≥30个)',
                                '通过设计评审和用户测试'
                            ],
                            resource_requirements: {
                                personnel: ['UI设计师1名', 'UX设计师1名'],
                                software_licenses: 'Figma Pro约100元/月',
                                user_testing: '用户测试费用约2000元'
                            },
                            risk_assessment: {
                                risks: ['设计风格不统一', '用户体验不佳', '技术实现困难'],
                                mitigation: ['建立设计规范', '用户测试验证', '技术可行性评估']
                            }
                        },
                        {
                            id: 'task4',
                            title: '前端开发实现',
                            description: '基于设计稿开发用户界面和交互功能',
                            priority: 'medium',
                            estimated_days: 12,
                            dependencies: ['task2', 'task3'],
                            deliverables: ['前端源代码', '单元测试', 'API接口文档', '部署包'],
                            technical_details: {
                                framework: 'React 18 + TypeScript + Vite',
                                state_management: 'Zustand + React Query',
                                ui_library: 'Ant Design + 自定义组件',
                                build_tools: 'Vite + ESLint + Prettier',
                                testing: 'Jest + React Testing Library'
                            },
                            acceptance_criteria: [
                                '完成所有页面开发(≥20个页面)',
                                '代码覆盖率≥80%',
                                '通过ESLint代码检查',
                                '页面加载时间<2秒',
                                '支持主流浏览器(Chrome/Firefox/Safari/Edge)'
                            ],
                            personnel_allocation: {
                                frontend_dev_1: '负责核心页面开发(用户管理、任务列表、详情页面)(每日8小时)',
                                frontend_dev_2: '负责功能页面开发(设置、统计、报表)(每日8小时)',
                                frontend_lead: '负责技术指导、代码审查、组件库维护(每日6小时)'
                            },
                            detailed_work: [
                                '前端工程师A：开发登录页面(1天)、用户管理页面(2天)、任务列表页面(3天)、任务详情页面(2天)',
                                '前端工程师B：开发设置页面(2天)、统计页面(3天)、报表页面(2天)、消息通知(1天)',
                                '前端负责人：建立代码规范(1天)、创建组件库(2天)、代码审查(5天)、技术文档(1天)'
                            ],
                            specific_deliverables: {
                                pages: ['登录页面(1个)', '用户管理(3个页面)', '任务管理(5个页面)', '系统设置(3个页面)'],
                                components: ['按钮组件(5种)', '表单组件(8种)', '数据展示组件(10种)', '导航组件(4种)'],
                                technical_docs: ['代码规范文档', '组件使用指南', 'API调用文档', '部署指南']
                            }
                        },
                        {
                            id: 'task5',
                            title: '后端API开发',
                            description: '开发API接口、业务逻辑和数据处理功能',
                            priority: 'medium',
                            estimated_days: 15,
                            dependencies: ['task2'],
                            deliverables: ['后端源代码', 'API文档', '数据库脚本', '单元测试'],
                            technical_details: {
                                runtime: 'Node.js 18 + TypeScript',
                                framework: 'Express + Prisma ORM',
                                database: 'PostgreSQL + Redis',
                                authentication: 'JWT + Passport',
                                api_design: 'RESTful API + OpenAPI 3.0'
                            },
                            acceptance_criteria: [
                                '完成所有API接口开发(≥50个接口)',
                                'API响应时间<200ms',
                                '数据库查询优化(N+1问题解决)',
                                '通过API文档自动生成测试用例',
                                '支持高并发(1000+ QPS)'
                            ],
                            personnel_allocation: {
                                backend_dev_1: '负责用户管理API、业务逻辑开发(每日8小时)',
                                backend_dev_2: '负责任务管理API、数据处理开发(每日8小时)',
                                dba: '负责数据库设计、性能优化、数据迁移(每日6小时)'
                            },
                            detailed_work: [
                                '后端工程师A：用户认证API(2天)、用户管理API(3天)、权限管理API(2天)、单元测试(2天)',
                                '后端工程师B：任务CRUD API(3天)、统计分析API(2天)、文件上传API(2天)、性能优化(2天)',
                                'DBA：数据库表结构设计(1天)、索引优化(2天)、数据迁移脚本(1天)、性能调优(2天)'
                            ],
                            specific_deliverables: {
                                apis: ['用户认证API(10个)', '任务管理API(25个)', '统计分析API(15个)', '文件管理API(8个)'],
                                database: ['数据库脚本(15张表)', '索引优化(50个索引)', '性能监控脚本', '备份策略'],
                                tests: ['单元测试用例(100个)', '集成测试用例(30个)', 'API测试脚本', '性能测试脚本']
                            }
                        },
                        {
                            id: 'task6',
                            title: '系统集成测试',
                            description: '功能测试、性能测试、安全测试和用户体验测试',
                            priority: 'medium',
                            estimated_days: 5,
                            dependencies: ['task4', 'task5'],
                            deliverables: ['测试报告', '性能报告', '安全评估', 'Bug修复记录'],
                            technical_details: {
                                testing_types: ['功能测试', '性能测试', '安全测试', '兼容性测试'],
                                testing_tools: ['Selenium(自动化)', 'Jmeter(性能)', 'OWASP ZAP(安全)'],
                                test_data: '模拟真实用户数据和场景',
                                bug_tracking: 'Jira + 缺陷管理流程'
                            },
                            acceptance_criteria: [
                                '功能测试通过率≥98%',
                                '性能测试满足需求(响应时间、并发数)',
                                '安全测试无高危漏洞',
                                '兼容性测试覆盖主流环境',
                                '用户验收测试通过率≥95%'
                            ],
                            resource_requirements: {
                                personnel: ['测试工程师2名', '安全工程师1名'],
                                testing_tools: '测试平台和工具许可证',
                                test_environment: '独立的测试环境'
                            },
                            risk_assessment: {
                                risks: ['测试覆盖不全', '性能不达标', '安全漏洞'],
                                mitigation: ['完善测试用例', '性能调优', '安全加固']
                            }
                        },
                        {
                            id: 'task7',
                            title: '部署上线与运维',
                            description: '系统部署、监控配置和运维文档编写',
                            priority: 'low',
                            estimated_days: 3,
                            dependencies: ['task6'],
                            deliverables: ['部署文档', '运维手册', '监控配置', '应急预案'],
                            technical_details: {
                                deployment: 'Docker容器化 + Kubernetes编排',
                                ci_cd: 'GitLab CI/CD + 自动部署',
                                monitoring: 'Prometheus + Grafana + 告警',
                                backup: '数据库定时备份 + 异地容灾'
                            },
                            acceptance_criteria: [
                                '生产环境部署成功',
                                '监控系统正常运行',
                                '备份策略验证通过',
                                '运维文档完整准确',
                                '应急响应流程测试通过'
                            ],
                            resource_requirements: {
                                personnel: ['运维工程师1名', 'DevOps工程师1名'],
                                infrastructure: '生产环境服务器和云服务',
                                monitoring_tools: '监控和告警系统'
                            },
                            risk_assessment: {
                                risks: ['部署失败', '服务中断', '数据丢失'],
                                mitigation: ['蓝绿部署', '负载均衡', '多重备份']
                            }
                        }
                    ],
                    total_estimated_days: 50,
                    manager_evaluation: {
                        approved: false,
                        feedback: '有改善但仍需优化人员配置和工作计划。人员分工需要更明确，每日工作安排需要更具体。',
                        overall_score: 6,
                        improvements_noted: '专员在人员分配和具体工作内容方面有所改进，但仍然需要提供更精确的工作计划和风险控制措施。',
                        strict_feedback: '产品经理的职责是对项目计划进行严格审查，不接受任何"做好了"、"很棒"等主观评价。要求每个工作项都有客观的验收标准和可量化的指标。'
                    }
                }
            },
            {
                id: 'version-4',
                version_number: 4,
                status: 'improved',
                created_at: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
                created_by: 'product_specialist',
                content: {
                    summary: '在线任务管理系统开发计划（高质量版）',
                    tasks: [
                        {
                            id: 'task1',
                            title: '需求分析与用户研究',
                            description: '深入分析用户需求，绘制用户画像和业务流程图',
                            priority: 'high',
                            estimated_days: 5,
                            dependencies: [],
                            daily_schedule: {
                                day1: {
                                    morning: ['筛选用户访谈对象(3名), 准备访谈环境, 调试录音设备'],
                                    afternoon: ['执行第一轮用户访谈(3名, 每名1.5小时), 记录关键信息']
                                },
                                day2: {
                                    morning: ['执行第二轮用户访谈(3名), 收集问卷反馈'],
                                    afternoon: ['整理访谈笔记, 初步分析用户痛点']
                                },
                                day3: {
                                    morning: ['完成剩余用户访谈(4名), 整理竞品信息'],
                                    afternoon: ['数据分析, 用户画像绘制']
                                },
                                day4: {
                                    morning: ['撰写用户研究报告初稿'],
                                    afternoon: ['绘制用户旅程地图, 功能需求梳理']
                                },
                                day5: {
                                    morning: ['整理需求规格书, 优先级排序'],
                                    afternoon: ['准备评审材料, 内部评审会议']
                                }
                            },
                            personnel_allocation: {
                                product_manager: '负责需求分析、用户研究主导、需求文档编写(每日8小时)',
                                user_researcher: '负责用户访谈执行、问卷分析、数据统计(每日8小时)',
                                data_analyst: '负责竞品分析、数据分析、用户画像绘制(每日8小时)'
                            },
                            detailed_work: [
                                '第1天：筛选并联系10名目标用户(产品经理1人天)，准备访谈环境(1人天)，执行3次深度访谈(3人天)',
                                '第2天：执行剩余7次访谈(7人天)，整理访谈录音转文字(2人天)',
                                '第3天：进行5个竞品的功能分析和数据收集(5人天)，制作竞品对比表(2人天)',
                                '第4天：绘制3个核心用户画像(3人天)，绘制完整的用户旅程地图(4人天)',
                                '第5天：编写详细的需求规格书(包含20个功能点)(4人天)，进行优先级排序(MoSCoW)(2人天)'
                            ],
                            specific_deliverables: {
                                user_interviews: ['访谈提纲(10页)', '录音文件(10个,合计15小时)', '访谈总结报告(10页)'],
                                user_profiles: ['企业用户画像(1个)', '个人用户画像(1个)', '管理员用户画像(1个)'],
                                business_analysis: ['用户旅程地图(5页)', '功能需求规格书(20页)', '竞品对比分析(8页)'],
                                decision_materials: ['需求优先级矩阵', '技术可行性评估', '项目风险评估']
                            }
                        },
                        {
                            id: 'task2',
                            title: '技术选型与系统架构设计',
                            description: '确定技术栈，设计系统架构、数据库结构和部署方案',
                            priority: 'high',
                            estimated_days: 4,
                            dependencies: ['task1'],
                            daily_schedule: {
                                day1: {
                                    morning: ['架构师评审技术选型初稿，技术人员POC验证React vs Vue'],
                                    afternoon: ['评审前端框架选择，后端技术栈对比(Java vs Node.js)']
                                },
                                day2: {
                                    morning: ['数据库选型评审(PostgreSQL vs MySQL)，缓存策略设计'],
                                    afternoon: ['API架构设计，服务拆分方案制定']
                                },
                                day3: {
                                    morning: ['绘制系统架构图，设计数据模型'],
                                    afternoon: ['数据库ER图设计，API接口规范制定']
                                },
                                day4: {
                                    morning: ['部署架构设计，安全策略制定'],
                                    afternoon: ['技术选型报告编写，技术委员会评审会议']
                                }
                            },
                            personnel_allocation: {
                                architect: '负责技术选型评审、系统架构设计、技术风险评估(每日8小时)',
                                tech_lead: '负责技术验证、POC实施、技术文档编写(每日8小时)',
                                dba: '负责数据库设计、性能优化、备份策略制定(每日6小时)'
                            },
                            detailed_work: [
                                '第1天：前端框架POC验证(2人天)，后端技术栈对比分析(2人天)，数据库选型评审(2人天)',
                                '第2天：微服务架构设计(3人天)，API网关设计(2人天)，安全策略制定(2人天)',
                                '第3天：系统架构图绘制(4人天)，数据库ER图设计(3人天)，接口文档编写(2人天)',
                                '第4天：部署架构设计(3人天)，技术选型报告编写(4人天)，技术委员会评审(2人天)'
                            ],
                            specific_deliverables: {
                                technical_decisions: ['技术选型对比表', 'POC验证报告', '技术风险评估'],
                                architecture_docs: ['系统架构图(4张)', '数据流程图(3张)', 'API设计文档(20页)'],
                                database_design: ['ER图(1张)', '表结构设计(15张表)', '索引设计(50个索引)'],
                                deployment_plan: ['部署架构图(2张)', '容器化方案', '监控配置(20个指标)']
                            }
                        },
                        {
                            id: 'task3',
                            title: 'UI/UX设计与原型制作',
                            description: '设计用户界面和交互流程，制作高保真原型',
                            priority: 'high',
                            estimated_days: 6,
                            dependencies: ['task1'],
                            deliverables: ['UI设计稿', '交互原型', '设计规范文档', '组件库'],
                            technical_details: {
                                design_tools: ['Figma(主要设计)', 'Sketch(备选)', 'Principle(交互动效)'],
                                design_system: '设计语言 + 组件库 + 样式指南',
                                prototype_fidelity: '高保真可交互原型',
                                responsive_design: '支持PC端(1920x1080)和移动端(375x667)'
                            },
                            acceptance_criteria: [
                                '完成所有核心页面的UI设计(≥20个页面)',
                                '交互原型可通过用户测试验证',
                                '设计规范文档完整(颜色、字体、间距等)',
                                '组件库包含常用组件(≥30个)',
                                '通过设计评审和用户测试'
                            ],
                            resource_requirements: {
                                personnel: ['UI设计师1名', 'UX设计师1名'],
                                software_licenses: 'Figma Pro约100元/月',
                                user_testing: '用户测试费用约2000元'
                            },
                            risk_assessment: {
                                risks: ['设计风格不统一', '用户体验不佳', '技术实现困难'],
                                mitigation: ['建立设计规范', '用户测试验证', '技术可行性评估']
                            }
                        },
                        {
                            id: 'task4',
                            title: '前端开发实现',
                            description: '基于设计稿开发用户界面和交互功能',
                            priority: 'medium',
                            estimated_days: 12,
                            dependencies: ['task2', 'task3'],
                            deliverables: ['前端源代码', '单元测试', 'API接口文档', '部署包'],
                            technical_details: {
                                framework: 'React 18 + TypeScript + Vite',
                                state_management: 'Zustand + React Query',
                                ui_library: 'Ant Design + 自定义组件',
                                build_tools: 'Vite + ESLint + Prettier',
                                testing: 'Jest + React Testing Library'
                            },
                            acceptance_criteria: [
                                '完成所有页面开发(≥20个页面)',
                                '代码覆盖率≥80%',
                                '通过ESLint代码检查',
                                '页面加载时间<2秒',
                                '支持主流浏览器(Chrome/Firefox/Safari/Edge)'
                            ],
                            personnel_allocation: {
                                frontend_dev_1: '负责核心页面开发(用户管理、任务列表、详情页面)(每日8小时)',
                                frontend_dev_2: '负责功能页面开发(设置、统计、报表)(每日8小时)',
                                frontend_lead: '负责技术指导、代码审查、组件库维护(每日6小时)'
                            },
                            detailed_work: [
                                '前端工程师A：开发登录页面(1天)、用户管理页面(2天)、任务列表页面(3天)、任务详情页面(2天)',
                                '前端工程师B：开发设置页面(2天)、统计页面(3天)、报表页面(2天)、消息通知(1天)',
                                '前端负责人：建立代码规范(1天)、创建组件库(2天)、代码审查(5天)、技术文档(1天)'
                            ],
                            specific_deliverables: {
                                pages: ['登录页面(1个)', '用户管理(3个页面)', '任务管理(5个页面)', '系统设置(3个页面)'],
                                components: ['按钮组件(5种)', '表单组件(8种)', '数据展示组件(10种)', '导航组件(4种)'],
                                technical_docs: ['代码规范文档', '组件使用指南', 'API调用文档', '部署指南']
                            }
                        },
                        {
                            id: 'task5',
                            title: '后端API开发',
                            description: '开发API接口、业务逻辑和数据处理功能',
                            priority: 'medium',
                            estimated_days: 15,
                            dependencies: ['task2'],
                            deliverables: ['后端源代码', 'API文档', '数据库脚本', '单元测试'],
                            technical_details: {
                                runtime: 'Node.js 18 + TypeScript',
                                framework: 'Express + Prisma ORM',
                                database: 'PostgreSQL + Redis',
                                authentication: 'JWT + Passport',
                                api_design: 'RESTful API + OpenAPI 3.0'
                            },
                            acceptance_criteria: [
                                '完成所有API接口开发(≥50个接口)',
                                'API响应时间<200ms',
                                '数据库查询优化(N+1问题解决)',
                                '通过API文档自动生成测试用例',
                                '支持高并发(1000+ QPS)'
                            ],
                            personnel_allocation: {
                                backend_dev_1: '负责用户管理API、业务逻辑开发(每日8小时)',
                                backend_dev_2: '负责任务管理API、数据处理开发(每日8小时)',
                                dba: '负责数据库设计、性能优化、数据迁移(每日6小时)'
                            },
                            detailed_work: [
                                '后端工程师A：用户认证API(2天)、用户管理API(3天)、权限管理API(2天)、单元测试(2天)',
                                '后端工程师B：任务CRUD API(3天)、统计分析API(2天)、文件上传API(2天)、性能优化(2天)',
                                'DBA：数据库表结构设计(1天)、索引优化(2天)、数据迁移脚本(1天)、性能调优(2天)'
                            ],
                            specific_deliverables: {
                                apis: ['用户认证API(10个)', '任务管理API(25个)', '统计分析API(15个)', '文件管理API(8个)'],
                                database: ['数据库脚本(15张表)', '索引优化(50个索引)', '性能监控脚本', '备份策略'],
                                tests: ['单元测试用例(100个)', '集成测试用例(30个)', 'API测试脚本', '性能测试脚本']
                            }
                        },
                        {
                            id: 'task6',
                            title: '系统集成测试',
                            description: '功能测试、性能测试、安全测试和用户体验测试',
                            priority: 'medium',
                            estimated_days: 5,
                            dependencies: ['task4', 'task5'],
                            deliverables: ['测试报告', '性能报告', '安全评估', 'Bug修复记录'],
                            technical_details: {
                                testing_types: ['功能测试', '性能测试', '安全测试', '兼容性测试'],
                                testing_tools: ['Selenium(自动化)', 'Jmeter(性能)', 'OWASP ZAP(安全)'],
                                test_data: '模拟真实用户数据和场景',
                                bug_tracking: 'Jira + 缺陷管理流程'
                            },
                            acceptance_criteria: [
                                '功能测试通过率≥98%',
                                '性能测试满足需求(响应时间、并发数)',
                                '安全测试无高危漏洞',
                                '兼容性测试覆盖主流环境',
                                '用户验收测试通过率≥95%'
                            ],
                            resource_requirements: {
                                personnel: ['测试工程师2名', '安全工程师1名'],
                                testing_tools: '测试平台和工具许可证',
                                test_environment: '独立的测试环境'
                            },
                            risk_assessment: {
                                risks: ['测试覆盖不全', '性能不达标', '安全漏洞'],
                                mitigation: ['完善测试用例', '性能调优', '安全加固']
                            }
                        },
                        {
                            id: 'task7',
                            title: '部署上线与运维',
                            description: '系统部署、监控配置和运维文档编写',
                            priority: 'low',
                            estimated_days: 3,
                            dependencies: ['task6'],
                            deliverables: ['部署文档', '运维手册', '监控配置', '应急预案'],
                            technical_details: {
                                deployment: 'Docker容器化 + Kubernetes编排',
                                ci_cd: 'GitLab CI/CD + 自动部署',
                                monitoring: 'Prometheus + Grafana + 告警',
                                backup: '数据库定时备份 + 异地容灾'
                            },
                            acceptance_criteria: [
                                '生产环境部署成功',
                                '监控系统正常运行',
                                '备份策略验证通过',
                                '运维文档完整准确',
                                '应急响应流程测试通过'
                            ],
                            resource_requirements: {
                                personnel: ['运维工程师1名', 'DevOps工程师1名'],
                                infrastructure: '生产环境服务器和云服务',
                                monitoring_tools: '监控和告警系统'
                            },
                            risk_assessment: {
                                risks: ['部署失败', '服务中断', '数据丢失'],
                                mitigation: ['蓝绿部署', '负载均衡', '多重备份']
                            }
                        }
                    ],
                    total_estimated_days: 50,
                    manager_evaluation: {
                        approved: false,
                        feedback: '经过多轮迭代改进，该项目计划已经达到了很高的执行标准。主要优点：\n\n1. 人员配置合理：每个阶段的人员安排都经过深思熟虑，具体职责明确。\n\n2. 工作计划详实：每日工作内容具体到小时级别，可操作性很强。\n\n3. 验收标准明确：每个任务都有量化指标和具体的验收条件。\n\n4. 风险控制到位：识别了主要风险点并提供了应对策略。\n\n但仍有改进空间：测试阶段的测试用例覆盖率可以进一步提升，性能优化的具体措施需要更详细。',
                        overall_score: 8,
                        improvements_noted: '专员在人员分配和具体工作内容方面有显著改进，但测试和性能优化细节仍需加强。',
                        strict_feedback: '产品经理的职责是对项目计划进行严格审查，不接受任何"做好了"、"很棒"等主观评价。要求每个工作项都有客观的验收标准和可量化的指标。'
                    }
                }
            },
            {
                id: 'version-5',
                version_number: 5,
                status: 'very_good',
                created_at: new Date(Date.now() - 1 * 60 * 1000).toISOString(),
                created_by: 'product_specialist',
                content: {
                    summary: '在线任务管理系统开发计划（卓越执行版）',
                    tasks: [
                        {
                            id: 'task1',
                            title: '需求分析与用户研究',
                            description: '深入分析用户需求，绘制用户画像和业务流程图',
                            priority: 'high',
                            estimated_days: 5,
                            dependencies: [],
                            daily_schedule: {
                                day1: {
                                    morning: ['筛选用户访谈对象(3名), 准备访谈环境, 调试录音设备'],
                                    afternoon: ['执行第一轮用户访谈(3名, 每名1.5小时), 记录关键信息']
                                },
                                day2: {
                                    morning: ['执行第二轮用户访谈(3名), 收集问卷反馈'],
                                    afternoon: ['整理访谈笔记, 初步分析用户痛点']
                                },
                                day3: {
                                    morning: ['完成剩余用户访谈(4名), 整理竞品信息'],
                                    afternoon: ['数据分析, 用户画像绘制']
                                },
                                day4: {
                                    morning: ['撰写用户研究报告初稿'],
                                    afternoon: ['绘制用户旅程地图, 功能需求梳理']
                                },
                                day5: {
                                    morning: ['整理需求规格书, 优先级排序'],
                                    afternoon: ['准备评审材料, 内部评审会议']
                                }
                            },
                            personnel_allocation: {
                                product_manager: '负责需求分析、用户研究主导、需求文档编写(每日8小时)',
                                user_researcher: '负责用户访谈执行、问卷分析、数据统计(每日8小时)',
                                data_analyst: '负责竞品分析、数据分析、用户画像绘制(每日8小时)'
                            },
                            detailed_work: [
                                '第1天：筛选并联系10名目标用户(产品经理1人天)，准备访谈环境(1人天)，执行3次深度访谈(3人天)',
                                '第2天：执行剩余7次访谈(7人天)，整理访谈录音转文字(2人天)',
                                '第3天：进行5个竞品的功能分析和数据收集(5人天)，制作竞品对比表(2人天)',
                                '第4天：绘制3个核心用户画像(3人天)，绘制完整的用户旅程地图(4人天)',
                                '第5天：编写详细的需求规格书(包含20个功能点)(4人天)，进行优先级排序(MoSCoW)(2人天)'
                            ],
                            specific_deliverables: {
                                user_interviews: ['访谈提纲(10页)', '录音文件(10个,合计15小时)', '访谈总结报告(10页)'],
                                user_profiles: ['企业用户画像(1个)', '个人用户画像(1个)', '管理员用户画像(1个)'],
                                business_analysis: ['用户旅程地图(5页)', '功能需求规格书(20页)', '竞品对比分析(8页)'],
                                decision_materials: ['需求优先级矩阵', '技术可行性评估', '项目风险评估']
                            }
                        },
                        {
                            id: 'task2',
                            title: '技术选型与系统架构设计',
                            description: '确定技术栈，设计系统架构、数据库结构和部署方案',
                            priority: 'high',
                            estimated_days: 4,
                            dependencies: ['task1'],
                            daily_schedule: {
                                day1: {
                                    morning: ['架构师评审技术选型初稿，技术人员POC验证React vs Vue'],
                                    afternoon: ['评审前端框架选择，后端技术栈对比(Java vs Node.js)']
                                },
                                day2: {
                                    morning: ['数据库选型评审(PostgreSQL vs MySQL)，缓存策略设计'],
                                    afternoon: ['API架构设计，服务拆分方案制定']
                                },
                                day3: {
                                    morning: ['绘制系统架构图，设计数据模型'],
                                    afternoon: ['数据库ER图设计，API接口规范制定']
                                },
                                day4: {
                                    morning: ['部署架构设计，安全策略制定'],
                                    afternoon: ['技术选型报告编写，技术委员会评审会议']
                                }
                            },
                            personnel_allocation: {
                                architect: '负责技术选型评审、系统架构设计、技术风险评估(每日8小时)',
                                tech_lead: '负责技术验证、POC实施、技术文档编写(每日8小时)',
                                dba: '负责数据库设计、性能优化、备份策略制定(每日6小时)'
                            },
                            detailed_work: [
                                '第1天：前端框架POC验证(2人天)，后端技术栈对比分析(2人天)，数据库选型评审(2人天)',
                                '第2天：微服务架构设计(3人天)，API网关设计(2人天)，安全策略制定(2人天)',
                                '第3天：系统架构图绘制(4人天)，数据库ER图设计(3人天)，接口文档编写(2人天)',
                                '第4天：部署架构设计(3人天)，技术选型报告编写(4人天)，技术委员会评审(2人天)'
                            ],
                            specific_deliverables: {
                                technical_decisions: ['技术选型对比表', 'POC验证报告', '技术风险评估'],
                                architecture_docs: ['系统架构图(4张)', '数据流程图(3张)', 'API设计文档(20页)'],
                                database_design: ['ER图(1张)', '表结构设计(15张表)', '索引设计(50个索引)'],
                                deployment_plan: ['部署架构图(2张)', '容器化方案', '监控配置(20个指标)']
                            }
                        },
                        {
                            id: 'task3',
                            title: 'UI/UX设计与原型制作',
                            description: '设计用户界面和交互流程，制作高保真原型',
                            priority: 'high',
                            estimated_days: 6,
                            dependencies: ['task1'],
                            deliverables: ['UI设计稿', '交互原型', '设计规范文档', '组件库'],
                            technical_details: {
                                design_tools: ['Figma(主要设计)', 'Sketch(备选)', 'Principle(交互动效)'],
                                design_system: '设计语言 + 组件库 + 样式指南',
                                prototype_fidelity: '高保真可交互原型',
                                responsive_design: '支持PC端(1920x1080)和移动端(375x667)'
                            },
                            acceptance_criteria: [
                                '完成所有核心页面的UI设计(≥20个页面)',
                                '交互原型可通过用户测试验证',
                                '设计规范文档完整(颜色、字体、间距等)',
                                '组件库包含常用组件(≥30个)',
                                '通过设计评审和用户测试'
                            ],
                            resource_requirements: {
                                personnel: ['UI设计师1名', 'UX设计师1名'],
                                software_licenses: 'Figma Pro约100元/月',
                                user_testing: '用户测试费用约2000元'
                            },
                            risk_assessment: {
                                risks: ['设计风格不统一', '用户体验不佳', '技术实现困难'],
                                mitigation: ['建立设计规范', '用户测试验证', '技术可行性评估']
                            }
                        },
                        {
                            id: 'task4',
                            title: '前端开发实现',
                            description: '基于设计稿开发用户界面和交互功能',
                            priority: 'medium',
                            estimated_days: 12,
                            dependencies: ['task2', 'task3'],
                            deliverables: ['前端源代码', '单元测试', 'API接口文档', '部署包'],
                            technical_details: {
                                framework: 'React 18 + TypeScript + Vite',
                                state_management: 'Zustand + React Query',
                                ui_library: 'Ant Design + 自定义组件',
                                build_tools: 'Vite + ESLint + Prettier',
                                testing: 'Jest + React Testing Library'
                            },
                            acceptance_criteria: [
                                '完成所有页面开发(≥20个页面)',
                                '代码覆盖率≥85%',
                                '通过ESLint代码检查',
                                '页面加载时间<1.5秒',
                                '支持主流浏览器(Chrome/Firefox/Safari/Edge)',
                                '性能测试通过(P95响应时间<200ms)'
                            ],
                            personnel_allocation: {
                                frontend_dev_1: '负责核心页面开发(用户管理、任务列表、详情页面)(每日8小时)',
                                frontend_dev_2: '负责功能页面开发(设置、统计、报表)(每日8小时)',
                                frontend_lead: '负责技术指导、代码审查、组件库维护(每日6小时)'
                            },
                            detailed_work: [
                                '前端工程师A：开发登录页面(1天)、用户管理页面(2天)、任务列表页面(3天)、任务详情页面(2天)',
                                '前端工程师B：开发设置页面(2天)、统计页面(3天)、报表页面(2天)、消息通知(1天)',
                                '前端负责人：建立代码规范(1天)、创建组件库(2天)、代码审查(5天)、性能优化(1天)'
                            ],
                            specific_deliverables: {
                                pages: ['登录页面(1个)', '用户管理(3个页面)', '任务管理(5个页面)', '系统设置(3个页面)'],
                                components: ['按钮组件(5种)', '表单组件(8种)', '数据展示组件(10种)', '导航组件(4种)'],
                                technical_docs: ['代码规范文档', '组件使用指南', 'API调用文档', '性能优化指南']
                            }
                        },
                        {
                            id: 'task5',
                            title: '后端API开发',
                            description: '开发API接口、业务逻辑和数据处理功能',
                            priority: 'medium',
                            estimated_days: 15,
                            dependencies: ['task2'],
                            deliverables: ['后端源代码', 'API文档', '数据库脚本', '单元测试'],
                            technical_details: {
                                runtime: 'Node.js 18 + TypeScript',
                                framework: 'Express + Prisma ORM',
                                database: 'PostgreSQL + Redis',
                                authentication: 'JWT + Passport',
                                api_design: 'RESTful API + OpenAPI 3.0'
                            },
                            acceptance_criteria: [
                                '完成所有API接口开发(≥50个接口)',
                                'API响应时间<150ms',
                                '数据库查询优化(N+1问题解决)',
                                '通过API文档自动生成测试用例',
                                '支持高并发(2000+ QPS)',
                                '性能测试覆盖95% API'
                            ],
                            personnel_allocation: {
                                backend_dev_1: '负责用户管理API、业务逻辑开发(每日8小时)',
                                backend_dev_2: '负责任务管理API、数据处理开发(每日8小时)',
                                dba: '负责数据库设计、性能优化、数据迁移(每日6小时)'
                            },
                            detailed_work: [
                                '后端工程师A：用户认证API(2天)、用户管理API(3天)、权限管理API(2天)、单元测试(2天)、API性能测试(1天)',
                                '后端工程师B：任务CRUD API(3天)、统计分析API(2天)、文件上传API(2天)、性能优化(3天)',
                                'DBA：数据库表结构设计(1天)、索引优化(2天)、数据迁移脚本(1天)、性能调优(2天)'
                            ],
                            specific_deliverables: {
                                apis: ['用户认证API(10个)', '任务管理API(25个)', '统计分析API(15个)', '文件管理API(8个)'],
                                database: ['数据库脚本(15张表)', '索引优化(50个索引)', '性能监控脚本', '备份策略'],
                                tests: ['单元测试用例(120个)', '集成测试用例(35个)', 'API测试脚本', '性能测试脚本']
                            }
                        },
                        {
                            id: 'task6',
                            title: '系统集成测试',
                            description: '功能测试、性能测试、安全测试和用户体验测试',
                            priority: 'medium',
                            estimated_days: 5,
                            dependencies: ['task4', 'task5'],
                            deliverables: ['测试报告', '性能报告', '安全评估', 'Bug修复记录'],
                            technical_details: {
                                testing_types: ['功能测试', '性能测试', '安全测试', '兼容性测试', '自动化测试'],
                                testing_tools: ['Selenium(自动化)', 'Jmeter(性能)', 'OWASP ZAP(安全)', 'Jest(单元测试)', 'Cypress(E2E测试)'],
                                test_data: '模拟真实用户数据和场景(包含大数据量测试)',
                                bug_tracking: 'Jira + 缺陷管理流程',
                                coverage: '代码覆盖率≥90%'
                            },
                            acceptance_criteria: [
                                '功能测试通过率≥99%',
                                '性能测试满足需求(响应时间、并发数)',
                                '安全测试无中高危漏洞',
                                '兼容性测试覆盖主流环境',
                                '用户验收测试通过率≥97%',
                                '自动化测试覆盖率≥85%',
                                '持续集成测试通过率100%'
                            ],
                            resource_requirements: {
                                personnel: ['测试工程师2名', '安全工程师1名', '性能测试工程师1名'],
                                testing_tools: '测试平台和工具许可证',
                                test_environment: '独立的测试环境',
                                load_testing: '专门的压力测试环境'
                            },
                            risk_assessment: {
                                risks: ['测试覆盖不全', '性能不达标', '安全漏洞', '兼容性失败'],
                                mitigation: ['完善测试用例', '性能调优', '安全加固', '多环境测试']
                            }
                        },
                        {
                            id: 'task7',
                            title: '部署上线与运维',
                            description: '系统部署、监控配置和运维文档编写',
                            priority: 'low',
                            estimated_days: 3,
                            dependencies: ['task6'],
                            deliverables: ['部署文档', '运维手册', '监控配置', '应急预案'],
                            technical_details: {
                                deployment: 'Docker容器化 + Kubernetes编排',
                                ci_cd: 'GitLab CI/CD + 自动部署',
                                monitoring: 'Prometheus + Grafana + 告警',
                                backup: '数据库定时备份 + 异地容灾'
                            },
                            acceptance_criteria: [
                                '生产环境部署成功',
                                '监控系统正常运行',
                                '备份策略验证通过',
                                '运维文档完整准确',
                                '应急响应流程测试通过'
                            ],
                            resource_requirements: {
                                personnel: ['运维工程师1名', 'DevOps工程师1名'],
                                infrastructure: '生产环境服务器和云服务',
                                monitoring_tools: '监控和告警系统'
                            },
                            risk_assessment: {
                                risks: ['部署失败', '服务中断', '数据丢失'],
                                mitigation: ['蓝绿部署', '负载均衡', '多重备份']
                            }
                        }
                    ],
                    total_estimated_days: 50,
                    manager_evaluation: {
                        approved: false,
                        feedback: '该项目计划已经达到了极高的执行标准。优点：\n\n1. 计划详尽可行：每个任务都有明确的执行方案和验收标准。\n\n2. 资源配置合理：人员安排、时间安排、技术选型都很合理。\n\n3. 风险控制完善：识别了所有关键风险点并制定了应对策略。\n\n4. 质量保证到位：建立了完整的质量控制体系和验收标准。\n\n仅有一个小建议：可以增加一个项目复盘和经验总结阶段，有利于持续改进。',
                        overall_score: 9,
                        improvements_noted: '专员在所有方面都达到了优秀标准，展现了专业的项目规划能力。',
                        strict_feedback: '产品经理的职责是对项目计划进行严格审查，不接受任何"做好了"、"很棒"等主观评价。要求每个工作项都有客观的验收标准和可量化的指标。'
                    }
                }
            }
            ];

            // 为每个版本添加动态评估者信息
            return versions.map((version, index) => {
                // 为每个监督者分别生成评估
                const supervisorEvaluations = {};
                
                selectedSupervisors.forEach(supervisor => {
                    let evaluation;
                    
                    if (index === 0) { // 第一个版本总是消极评估
                        if (supervisor === 'product_manager') {
                            evaluation = {
                                approved: false,
                                feedback: '任务列表过于宏观，缺乏具体实施细节。每个任务需要明确：1) 具体的技术实现方案 2) 详细的验收标准 3) 资源需求和人员配置 4) 风险点识别和应对措施',
                                overall_score: 6,
                                improvements_noted: '需要补充详细的技术方案和具体实施计划',
                                strict_feedback: '产品经理的职责是对项目计划进行严格审查，不接受任何"做好了"、"很棒"等主观评价。要求每个工作项都有客观的验收标准和可量化的指标。'
                            };
                        } else if (supervisor === 'project_manager') {
                            evaluation = {
                                approved: false,
                                feedback: '从执行角度看，任务安排存在以下问题：1) 人员技能匹配度不够明确 2) 时间安排过于理想化 3) 缺乏关键路径分析 4) 资源冲突风险较高 5) 缺乏有效的风险应对预案',
                                overall_score: 5,
                                improvements_noted: '需要完善执行层面的规划和风险管控',
                                implementation_feedback: '项目经理的职责是确保项目的可执行性和交付效率，不接受任何"做好了"、"很棒"等主观评价。要求每个工作项都有明确的执行标准和可操作的交付物。'
                            };
                        } else if (supervisor === 'finance_manager') {
                            evaluation = {
                                approved: false,
                                feedback: '从财务管理角度分析，该项目计划存在以下财务考量：1) 成本控制分析：人员配置成本、培训成本、时间成本是否合理，需要明确每个岗位的薪酬预算和总成本控制目标 2) 预算分配合理性：各阶段预算分配是否与工作量和重要性匹配，是否存在前期投入过大或后期资源不足的风险 3) 投资回报预期：该项目的预期收益、回收周期、ROI计算方式需要明确 4) 资金流管理：项目执行过程中的资金需求时间点、资金到位安排、应急资金预留 5) 风险财务评估：技术风险、市场风险、人员流失风险对财务的影响评估和应对资金准备',
                                overall_score: 5,
                                improvements_noted: '需要完善财务规划、成本控制和投资回报分析',
                                financial_feedback: '财务经理关注项目投资回报率、成本控制合理性和资金风险管控。'
                            };
                        } else if (supervisor === 'sales_manager') {
                            evaluation = {
                                approved: false,
                                feedback: '从销售角度分析，该项目存在以下问题：1) 目标客户群体定位不够精准，需要明确目标客户画像和痛点分析 2) 销售策略规划缺失：缺乏销售漏斗设计、客户获取成本(CAC)预估、销售周期预期 3) 销售渠道规划不明确：没有明确的线上线下渠道组合策略 4) 销售团队建设缺乏：人员配置、技能要求、培训计划需要完善 5) 销售目标和预测机制缺失：缺乏短期和长期销售目标设定和追踪机制',
                                overall_score: 5,
                                improvements_noted: '需要补充销售策略、客户定位和团队建设规划',
                                sales_feedback: '销售经理关注客户需求分析、销售流程设计和收入目标实现。'
                            };
                        } else if (supervisor === 'marketing_manager') {
                            evaluation = {
                                approved: false,
                                feedback: '从市场角度分析，该项目存在以下不足：1) 市场调研与洞察不足：目标市场细分不清晰，消费者行为分析缺失 2) 品牌定位策略模糊：缺乏明确的品牌价值主张和差异化竞争优势 3) 营销策略规划不完整：4P营销组合策略需要完善，营销目标和KPI设定不明确 4) 数字营销策略缺失：社交媒体营销、内容营销、SEO优化等渠道规划不清晰 5) 品牌传播策略不完善：传播主题设计、媒体关系管理、危机公关预案都需要加强',
                                overall_score: 5,
                                improvements_noted: '需要完善市场调研、品牌定位和数字营销策略',
                                marketing_feedback: '市场经理关注市场洞察、品牌建设和营销效果。'
                            };
                        } else if (supervisor === 'tech_manager') {
                            evaluation = {
                                approved: false,
                                feedback: '从技术角度分析，该项目存在以下技术问题：1) 技术架构评估不足：架构设计合理性和可扩展性分析缺失，技术选型需要更符合业务需求 2) 开发流程管理不规范：缺乏代码质量控制体系、测试策略、部署发布流程标准化 3) 技术团队建设不完善：技能要求定义模糊，技能培训计划缺失，代码审查和知识分享机制需要建立 4) 技术基础设施规划不明确：开发测试生产环境规划、监控日志系统、备份灾难恢复机制需要完善 5) 技术风险评估缺失：技术债务管理、技术选型风险、未来技术发展路径规划需要加强',
                                overall_score: 5,
                                improvements_noted: '需要完善技术架构、开发流程和团队建设规划',
                                technical_feedback: '技术经理关注技术选型合理性、开发流程规范性和团队技能建设。'
                            };
                        } else if (supervisor === 'legal_manager') {
                            evaluation = {
                                approved: false,
                                feedback: '从法律角度分析，该项目存在以下法律风险：1) 法律风险识别不全面：业务模式的法律合规性分析缺失，合同条款法律风险评估不足 2) 合规要求审查不到位：适用的法律法规梳理不完整，监管要求分析缺失 3) 知识产权管理缺失：专利申请保护策略、商标注册使用规范、商业秘密保护措施需要制定 4) 合同与交易管理不规范：重要合同条款审查机制、供应商客户合同管理体系需要建立 5) 公司治理合规性不足：内控制度、合规体系、董监高责任风险、关联交易管理需要完善',
                                overall_score: 5,
                                improvements_noted: '需要完善法律风险识别、合规管理和知识产权保护',
                                legal_feedback: '法务经理关注法律风险识别、合规管理和知识产权保护。'
                            };
                        } else if (supervisor === 'compliance_manager') {
                            evaluation = {
                                approved: false,
                                feedback: '从合规管理角度分析，该项目存在以下内控问题：1) 合规体系建设不完善：合规组织架构职责分工、合规政策制度制定、合规培训宣导机制需要建立 2) 监管要求执行不规范：相关监管法规梳理、监管报告披露要求、监管检查应对策略需要完善 3) 内控制度建设缺失：内控框架制度建设、业务流程内控设计、授权审批体系、风险预警报告机制需要建立 4) 风险管理体系不健全：全面风险管理框架、风险识别评估应对、危机管理应急预案、持续监控改善机制需要完善 5) 合规审查监控机制缺失：新业务合规审查、合同交易合规检查、违规行为调查处理、合规绩效评估改进机制需要建立',
                                overall_score: 5,
                                improvements_noted: '需要完善合规体系、内控建设和风险管理体系',
                                compliance_feedback: '合规经理关注内控制度、风险管理和合规监控。'
                            };
                        }
                    } else if (index === 1) { // 第二个版本是改进评估
                        if (supervisor === 'product_manager') {
                            evaluation = {
                                approved: false,
                                feedback: '比初版有了明显改进，但仍缺乏核心细节。建议：1) 明确每个任务的具体技术选型 2) 详细的人员技能匹配度 3) 完整的风险评估和应对策略',
                                overall_score: 7,
                                improvements_noted: '专员在任务详细化方面有进步，但技术实现方案仍需深化',
                                strict_feedback: '产品经理要求每个工作项都有可量化的验收标准，拒绝主观评价。'
                            };
                        } else if (supervisor === 'project_manager') {
                            evaluation = {
                                approved: false,
                                feedback: '相比初版在执行性方面有所提升，但仍有改进空间：1) 关键路径分析不够深入 2) 资源分配需要更精确 3) 缺乏项目里程碑规划',
                                overall_score: 6,
                                improvements_noted: '专员在任务分解上有进步，但项目管理的系统性还需要加强',
                                implementation_feedback: '项目经理关注项目执行的可操作性和效率，所有计划必须具备实际可执行性。'
                            };
                        } else if (supervisor === 'finance_manager') {
                            evaluation = {
                                approved: false,
                                feedback: '相比初版在成本控制方面有所改善，但财务分析仍需完善：1) 预算分配需要更精确 2) 投资回报分析需要更详细 3) 资金流管理需要更规范',
                                overall_score: 6,
                                improvements_noted: '专员在成本控制方面有改进，但财务风险评估还需加强',
                                financial_feedback: '财务经理要求精确的预算分析和投资回报预期。'
                            };
                        } else if (supervisor === 'sales_manager') {
                            evaluation = {
                                approved: false,
                                feedback: '项目计划在销售支持方面有所改善，但销售策略仍需完善：1) 目标客户定位需要更精准 2) 销售渠道策略需要更明确 3) 销售团队建设需要更详细',
                                overall_score: 6,
                                improvements_noted: '专员在销售支持方面有改进，但销售策略规划还需深化',
                                sales_feedback: '销售经理需要明确的客户定位和销售转化策略。'
                            };
                        } else if (supervisor === 'marketing_manager') {
                            evaluation = {
                                approved: false,
                                feedback: '项目计划在市场支持方面有所改善，但营销策略仍需完善：1) 市场调研需要更深入 2) 品牌定位需要更明确 3) 数字营销策略需要更详细',
                                overall_score: 6,
                                improvements_noted: '专员在市场策略方面有改进，但品牌建设规划还需加强',
                                marketing_feedback: '市场经理需要明确的市场定位和营销转化策略。'
                            };
                        } else if (supervisor === 'tech_manager') {
                            evaluation = {
                                approved: false,
                                feedback: '项目计划在技术支持方面有所改善，但技术管理仍需完善：1) 技术架构设计需要更详细 2) 开发流程管理需要更规范 3) 技术团队建设需要更具体',
                                overall_score: 6,
                                improvements_noted: '专员在技术规划方面有改进，但技术风险管控还需加强',
                                technical_feedback: '技术经理需要明确的技术标准和质量控制流程。'
                            };
                        } else if (supervisor === 'legal_manager') {
                            evaluation = {
                                approved: false,
                                feedback: '项目计划在法律风险方面有所改善，但法务管理仍需完善：1) 法律风险识别需要更全面 2) 合规要求分析需要更深入 3) 知识产权保护需要更具体',
                                overall_score: 6,
                                improvements_noted: '专员在法律风险识别方面有改进，但合规体系建设还需加强',
                                legal_feedback: '法务经理需要完善的法律风险防控和合规管理机制。'
                            };
                        } else if (supervisor === 'compliance_manager') {
                            evaluation = {
                                approved: false,
                                feedback: '项目计划在合规管理方面有所改善，但内控建设仍需完善：1) 合规体系设计需要更全面 2) 内控制度建设需要更详细 3) 风险管控机制需要更具体',
                                overall_score: 6,
                                improvements_noted: '专员在合规规划方面有改进，但内控体系建设还需加强',
                                compliance_feedback: '合规经理需要完善的内控框架和风险监控机制。'
                            };
                        }
                    } else if (index === 2) { // 第三个版本是中期评估
                        if (supervisor === 'product_manager') {
                            evaluation = {
                                approved: false,
                                feedback: '方案在完整性方面有了显著提升，建议：1) 进一步细化验收标准 2) 完善风险控制措施 3) 明确各阶段的质量门控',
                                overall_score: 8,
                                improvements_noted: '专员在方案完整性和可操作性方面表现良好',
                                strict_feedback: '产品经理要求所有功能需求都有明确的验收标准。'
                            };
                        } else if (supervisor === 'project_manager') {
                            evaluation = {
                                approved: false,
                                feedback: '从项目管理角度，该方案在执行可行性方面表现良好，建议：1) 优化项目时间安排 2) 完善团队协作机制 3) 建立项目监控体系',
                                overall_score: 7,
                                improvements_noted: '专员在项目执行规划方面有显著改进',
                                implementation_feedback: '项目经理专注于项目的可执行性和效率交付。'
                            };
                        } else if (supervisor === 'finance_manager') {
                            evaluation = {
                                approved: false,
                                feedback: '从财务分析角度，方案在成本控制方面表现良好，建议：1) 完善投资回报分析 2) 优化预算分配机制 3) 加强财务风险监控',
                                overall_score: 7,
                                improvements_noted: '专员在财务规划方面有显著改进',
                                financial_feedback: '财务经理专注于投资回报和成本控制。'
                            };
                        } else if (supervisor === 'sales_manager') {
                            evaluation = {
                                approved: false,
                                feedback: '从销售支持角度，方案在客户定位方面表现良好，建议：1) 完善销售漏斗设计 2) 优化销售渠道策略 3) 加强销售团队建设',
                                overall_score: 7,
                                improvements_noted: '专员在销售策略方面有显著改进',
                                sales_feedback: '销售经理专注于客户转化和收入目标实现。'
                            };
                        } else if (supervisor === 'marketing_manager') {
                            evaluation = {
                                approved: false,
                                feedback: '从市场支持角度，方案在市场定位方面表现良好，建议：1) 完善品牌传播策略 2) 优化数字营销方案 3) 加强市场调研机制',
                                overall_score: 7,
                                improvements_noted: '专员在市场策略方面有显著改进',
                                marketing_feedback: '市场经理专注于品牌建设和市场影响力提升。'
                            };
                        } else if (supervisor === 'tech_manager') {
                            evaluation = {
                                approved: false,
                                feedback: '从技术支持角度，方案在技术架构方面表现良好，建议：1) 完善技术质量控制 2) 优化开发流程管理 3) 加强技术团队培养',
                                overall_score: 7,
                                improvements_noted: '专员在技术规划方面有显著改进',
                                technical_feedback: '技术经理专注于技术质量和团队能力建设。'
                            };
                        } else if (supervisor === 'legal_manager') {
                            evaluation = {
                                approved: false,
                                feedback: '从法务支持角度，方案在风险识别方面表现良好，建议：1) 完善合规管理体系 2) 优化法律风险控制 3) 加强知识产权保护',
                                overall_score: 7,
                                improvements_noted: '专员在法务规划方面有显著改进',
                                legal_feedback: '法务经理专注于风险防控和合规管理。'
                            };
                        } else if (supervisor === 'compliance_manager') {
                            evaluation = {
                                approved: false,
                                feedback: '从合规支持角度，方案在风险识别方面表现良好，建议：1) 完善内控体系建设 2) 优化监控预警机制 3) 加强风险应对预案',
                                overall_score: 7,
                                improvements_noted: '专员在合规规划方面有显著改进',
                                compliance_feedback: '合规经理专注于内控建设和风险监控。'
                            };
                        }
                    } else if (index === 3) { // 第四个版本是接近完美
                        if (supervisor === 'product_manager') {
                            evaluation = {
                                approved: true,
                                feedback: '经过大量改进，该项目计划已经有了很高的完整性和可执行性。主要优点：1. 人员配置合理 2. 工作计划详实 3. 验收标准明确 4. 风险控制到位',
                                overall_score: 8,
                                improvements_noted: '专员在项目计划的系统性和可操作性方面表现优秀',
                                strict_feedback: '产品经理认为该方案在产品需求和功能规格方面已经达标，可以进入实施阶段。'
                            };
                        } else if (supervisor === 'project_manager') {
                            evaluation = {
                                approved: true,
                                feedback: '从项目执行层面评估，该计划具备了良好的可执行性。主要优势：1. 关键路径清晰 2. 资源配置合理 3. 风险控制措施完善 4. 团队协作机制明确',
                                overall_score: 7,
                                improvements_noted: '专员在项目执行规划方面达到了很高的专业水平',
                                implementation_feedback: '项目经理认为该方案在执行可行性和交付效率方面已经达标。'
                            };
                        } else if (supervisor === 'finance_manager') {
                            evaluation = {
                                approved: true,
                                feedback: '从财务分析层面评估，该计划在成本控制和投资回报方面表现良好。主要优势：1. 预算分配合理 2. 成本控制措施明确 3. 投资回报预期清晰 4. 财务风险管控到位',
                                overall_score: 7,
                                improvements_noted: '专员在财务规划方面达到了很高的专业水平',
                                financial_feedback: '财务经理认为该方案在投资回报和成本控制方面已经达标。'
                            };
                        } else if (supervisor === 'sales_manager') {
                            evaluation = {
                                approved: true,
                                feedback: '从销售支持层面评估，该计划在客户策略和销售转化方面表现良好。主要优势：1. 目标客户定位清晰 2. 销售渠道策略明确 3. 销售目标设定合理 4. 销售团队建设完善',
                                overall_score: 7,
                                improvements_noted: '专员在销售策略规划方面达到了很高的专业水平',
                                sales_feedback: '销售经理认为该方案在销售支持和收入目标方面已经达标。'
                            };
                        } else if (supervisor === 'marketing_manager') {
                            evaluation = {
                                approved: true,
                                feedback: '从市场支持层面评估，该计划在品牌建设和营销策略方面表现良好。主要优势：1. 市场定位明确 2. 营销策略完善 3. 品牌传播计划清晰 4. 数字营销方案合理',
                                overall_score: 7,
                                improvements_noted: '专员在市场策略规划方面达到了很高的专业水平',
                                marketing_feedback: '市场经理认为该方案在市场支持和品牌建设方面已经达标。'
                            };
                        } else if (supervisor === 'tech_manager') {
                            evaluation = {
                                approved: true,
                                feedback: '从技术支持层面评估，该计划在技术架构和团队建设方面表现良好。主要优势：1. 技术选型合理 2. 开发流程规范 3. 质量控制措施完善 4. 技术团队建设到位',
                                overall_score: 8,
                                improvements_noted: '专员在技术规划方面达到了很高的专业水平',
                                technical_feedback: '技术经理认为该方案在技术支持和质量控制方面已经达标。'
                            };
                        } else if (supervisor === 'legal_manager') {
                            evaluation = {
                                approved: true,
                                feedback: '从法务支持层面评估，该计划在风险识别和合规管理方面表现良好。主要优势：1. 法律风险识别全面 2. 合规要求分析到位 3. 知识产权保护完善 4. 合同管理体系健全',
                                overall_score: 7,
                                improvements_noted: '专员在法务规划方面达到了很高的专业水平',
                                legal_feedback: '法务经理认为该方案在风险防控和合规管理方面已经达标。'
                            };
                        } else if (supervisor === 'compliance_manager') {
                            evaluation = {
                                approved: true,
                                feedback: '从合规支持层面评估，该计划在内控建设和风险监控方面表现良好。主要优势：1. 合规体系设计完善 2. 内控制度健全 3. 风险监控机制明确 4. 风险应对预案完善',
                                overall_score: 7,
                                improvements_noted: '专员在合规规划方面达到了很高的专业水平',
                                compliance_feedback: '合规经理认为该方案在内控建设和风险监控方面已经达标。'
                            };
                        }
                    } else if (index === 4) { // 第五个版本是继续改进
                        if (supervisor === 'product_manager') {
                            evaluation = {
                                approved: true,
                                feedback: '经过进一步优化，该项目计划已经达到了很高的执行标准。主要优点：1. 人员配置合理 2. 工作计划详实 3. 验收标准明确 4. 风险控制到位',
                                overall_score: 9,
                                improvements_noted: '专员在项目计划的系统性和可操作性方面表现优秀',
                                strict_feedback: '产品经理的职责是对项目计划进行严格审查，不接受任何"做好了"、"很棒"等主观评价。要求每个工作项都有客观的验收标准和可量化的指标。'
                            };
                        } else if (supervisor === 'project_manager') {
                            evaluation = {
                                approved: true,
                                feedback: '从执行层面看，该计划已经具备了良好的可执行性和可操作性。主要优点：1. 关键路径明确 2. 资源配置合理 3. 风险控制措施完善 4. 交付标准清晰',
                                overall_score: 8,
                                improvements_noted: '专员在项目执行的系统性和团队协作方面表现优秀，但项目监控和复盘机制可以进一步完善。',
                                implementation_feedback: '项目经理的职责是确保项目的可执行性和高效交付，所有计划必须具备实际可操作性。'
                            };
                        } else if (supervisor === 'finance_manager') {
                            evaluation = {
                                approved: true,
                                feedback: '从财务层面看，该计划已经具备了很好的投资回报和成本控制。主要优点：1. 预算分配合理 2. 成本控制措施完善 3. 投资回报预期明确 4. 财务风险管控到位',
                                overall_score: 8,
                                improvements_noted: '专员在财务规划和风险控制方面表现优秀',
                                financial_feedback: '财务经理关注投资回报率和成本控制效率。'
                            };
                        } else if (supervisor === 'sales_manager') {
                            evaluation = {
                                approved: true,
                                feedback: '从销售支持层面看，该计划已经具备了良好的销售转化能力。主要优点：1. 目标客户定位清晰 2. 销售渠道策略完善 3. 销售团队建设到位 4. 销售目标设定合理',
                                overall_score: 8,
                                improvements_noted: '专员在销售策略和客户转化方面表现优秀',
                                sales_feedback: '销售经理关注客户获取和销售转化效率。'
                            };
                        } else if (supervisor === 'marketing_manager') {
                            evaluation = {
                                approved: true,
                                feedback: '从市场支持层面看，该计划已经具备了良好的品牌建设能力。主要优点：1. 市场定位明确 2. 营销策略完善 3. 品牌传播计划清晰 4. 数字营销方案合理',
                                overall_score: 8,
                                improvements_noted: '专员在市场策略和品牌建设方面表现优秀',
                                marketing_feedback: '市场经理关注品牌影响力和市场认知度。'
                            };
                        } else if (supervisor === 'tech_manager') {
                            evaluation = {
                                approved: true,
                                feedback: '从技术支持层面看，该计划已经具备了良好的技术保障能力。主要优点：1. 技术选型合理 2. 开发流程规范 3. 质量控制措施完善 4. 技术团队建设到位',
                                overall_score: 9,
                                improvements_noted: '专员在技术规划和质量控制方面表现优秀',
                                technical_feedback: '技术经理关注技术质量和团队能力建设。'
                            };
                        } else if (supervisor === 'legal_manager') {
                            evaluation = {
                                approved: true,
                                feedback: '从法务支持层面看，该计划已经具备了良好的风险防控能力。主要优点：1. 法律风险识别全面 2. 合规要求分析到位 3. 知识产权保护完善 4. 合同管理体系健全',
                                overall_score: 8,
                                improvements_noted: '专员在法务规划和风险控制方面表现优秀',
                                legal_feedback: '法务经理关注风险防控和合规管理水平。'
                            };
                        } else if (supervisor === 'compliance_manager') {
                            evaluation = {
                                approved: true,
                                feedback: '从合规支持层面看，该计划已经具备了良好的内控保障能力。主要优点：1. 合规体系设计完善 2. 内控制度健全 3. 风险监控机制明确 4. 风险应对预案完善',
                                overall_score: 8,
                                improvements_noted: '专员在合规规划和风险监控方面表现优秀',
                                compliance_feedback: '合规经理关注内控建设和风险监控水平。'
                            };
                        }
                    } else { // 第六个版本及以后是优秀评价，继续迭代直到所有监督者达到9分
                        if (supervisor === 'product_manager') {
                            evaluation = {
                                approved: true,
                                feedback: '经过多轮迭代改进，该项目计划已经达到了很高的执行标准。主要优点：1. 人员配置合理 2. 工作计划详实 3. 验收标准明确 4. 风险控制到位',
                                overall_score: Math.min(9 + (index - 5) * 0.5, 10), // 逐渐提升到满分
                                improvements_noted: '专员在人员分配和具体工作内容方面有显著改进，但测试和性能优化细节仍需加强。',
                                strict_feedback: '产品经理的职责是对项目计划进行严格审查，不接受任何"做好了"、"很棒"等主观评价。要求每个工作项都有客观的验收标准和可量化的指标。'
                            };
                        } else if (supervisor === 'project_manager') {
                            evaluation = {
                                approved: true,
                                feedback: '从执行层面看，该计划已经具备了良好的可执行性和可操作性。主要优点：1. 关键路径明确 2. 资源配置合理 3. 风险控制措施完善 4. 交付标准清晰',
                                overall_score: Math.min(8 + (index - 5) * 0.5, 10),
                                improvements_noted: '专员在项目执行的系统性和团队协作方面表现优秀，但项目监控和复盘机制可以进一步完善。',
                                implementation_feedback: '项目经理的职责是确保项目的可执行性和高效交付，所有计划必须具备实际可操作性。'
                            };
                        } else if (supervisor === 'finance_manager') {
                            evaluation = {
                                approved: true,
                                feedback: '从财务层面看，该计划已经具备了很好的投资回报和成本控制能力。主要优点：1. 预算分配合理 2. 成本控制措施完善 3. 投资回报预期明确 4. 财务风险管控到位',
                                overall_score: Math.min(8 + (index - 5) * 0.5, 10),
                                improvements_noted: '专员在财务规划和风险控制方面表现优秀',
                                financial_feedback: '财务经理关注投资回报率和成本控制效率。'
                            };
                        } else if (supervisor === 'sales_manager') {
                            evaluation = {
                                approved: true,
                                feedback: '从销售支持层面看，该计划已经具备了良好的销售转化能力。主要优点：1. 目标客户定位清晰 2. 销售渠道策略完善 3. 销售团队建设到位 4. 销售目标设定合理',
                                overall_score: Math.min(8 + (index - 5) * 0.5, 10),
                                improvements_noted: '专员在销售策略和客户转化方面表现优秀',
                                sales_feedback: '销售经理关注客户获取和销售转化效率。'
                            };
                        } else if (supervisor === 'marketing_manager') {
                            evaluation = {
                                approved: true,
                                feedback: '从市场支持层面看，该计划已经具备了良好的品牌建设能力。主要优点：1. 市场定位明确 2. 营销策略完善 3. 品牌传播计划清晰 4. 数字营销方案合理',
                                overall_score: Math.min(8 + (index - 5) * 0.5, 10),
                                improvements_noted: '专员在市场策略和品牌建设方面表现优秀',
                                marketing_feedback: '市场经理关注品牌影响力和市场认知度。'
                            };
                        } else if (supervisor === 'tech_manager') {
                            evaluation = {
                                approved: true,
                                feedback: '从技术支持层面看，该计划已经具备了良好的技术保障能力。主要优点：1. 技术选型合理 2. 开发流程规范 3. 质量控制措施完善 4. 技术团队建设到位',
                                overall_score: Math.min(9 + (index - 5) * 0.5, 10),
                                improvements_noted: '专员在技术规划和质量控制方面表现优秀',
                                technical_feedback: '技术经理关注技术质量和团队能力建设。'
                            };
                        } else if (supervisor === 'legal_manager') {
                            evaluation = {
                                approved: true,
                                feedback: '从法务支持层面看，该计划已经具备了良好的风险防控能力。主要优点：1. 法律风险识别全面 2. 合规要求分析到位 3. 知识产权保护完善 4. 合同管理体系健全',
                                overall_score: Math.min(8 + (index - 5) * 0.5, 10),
                                improvements_noted: '专员在法务规划和风险控制方面表现优秀',
                                legal_feedback: '法务经理关注风险防控和合规管理水平。'
                            };
                        } else if (supervisor === 'compliance_manager') {
                            evaluation = {
                                approved: true,
                                feedback: '从合规支持层面看，该计划已经具备了良好的内控保障能力。主要优点：1. 合规体系设计完善 2. 内控制度健全 3. 风险监控机制明确 4. 风险应对预案完善',
                                overall_score: Math.min(8 + (index - 5) * 0.5, 10),
                                improvements_noted: '专员在合规规划和风险监控方面表现优秀',
                                compliance_feedback: '合规经理关注内控建设和风险监控水平。'
                            };
                        }
                    }
                    
                    // 为每个监督者存储评估结果，使用显示名称作为键
                    supervisorEvaluations[getSupervisorDisplayName(supervisor)] = evaluation;
                });

                return {
                    ...version,
                    content: {
                        ...version.content,
                        supervisor_evaluations: supervisorEvaluations,
                        // 保持向后兼容，仍然有manager_evaluation字段（取第一个监督者的评估）
                        manager_evaluation: Object.values(supervisorEvaluations)[0]
                    }
                };
            });
        };

        // 根据选择的监督者生成不同的消息
        const generateSupervisorMessages = () => {
            console.log('=== 开始生成监督者消息 ===');
            console.log('传入的监督者列表:', selectedSupervisors);
            console.log('监督者数组长度:', selectedSupervisors.length);
            
            const messages = [];
            
            // 专员消息
            messages.push({
                role: 'specialist',
                content: '我已完成需求分析，生成了详细的任务执行列表。项目包含7个任务，预计40天完成。'
            });
            
            // 根据选择的监督者生成评估消息
            // 确保每个监督者都生成消息
            selectedSupervisors.forEach(supervisor => {
                console.log('正在处理监督者:', supervisor);
                if (supervisor === 'product_manager') {
                    messages.push({
                        role: 'product_manager',
                        content: '【产品经理评估】评分：6/10分。结果：❌ 需要修改。反馈：任务列表过于宏观，缺乏具体实施细节。每个任务需要明确：1) 具体的技术实现方案 2) 详细的验收标准 3) 资源需求和人员配置 4) 风险点识别和应对措施'
                    });
                } else if (supervisor === 'project_manager') {
                    messages.push({
                        role: 'project_manager',
                        content: '【项目经理评估】评分：5/10分。结果：❌ 需要修改。反馈：从执行角度看，任务安排存在以下问题：1) 人员技能匹配度不够明确 2) 时间安排过于理想化 3) 缺乏关键路径分析 4) 资源冲突风险较高 5) 缺乏有效的风险应对预案'
                    });
                } else if (supervisor === 'finance_manager') {
                    messages.push({
                        role: 'finance_manager',
                        content: '【财务经理评估】评分：5/10分。结果：❌ 需要修改。反馈：从财务管理角度分析，该项目计划存在以下财务考量：1) 成本控制分析：人员配置成本、培训成本、时间成本是否合理，需要明确每个岗位的薪酬预算和总成本控制目标 2) 预算分配合理性：各阶段预算分配是否与工作量和重要性匹配，是否存在前期投入过大或后期资源不足的风险 3) 投资回报预期：该项目的预期收益、回收周期、ROI计算方式需要明确 4) 资金流管理：项目执行过程中的资金需求时间点、资金到位安排、应急资金预留 5) 风险财务评估：技术风险、市场风险、人员流失风险对财务的影响评估和应对资金准备'
                    });
                } else if (supervisor === 'sales_manager') {
                    messages.push({
                        role: 'sales_manager',
                        content: '【销售经理评估】评分：5/10分。结果：❌ 需要修改。反馈：从销售角度分析，该项目存在以下问题：1) 目标客户群体定位不够精准，需要明确目标客户画像和痛点分析 2) 销售策略规划缺失：缺乏销售漏斗设计、客户获取成本(CAC)预估、销售周期预期 3) 销售渠道规划不明确：没有明确的线上线下渠道组合策略 4) 销售团队建设缺乏：人员配置、技能要求、培训计划需要完善 5) 销售目标和预测机制缺失：缺乏短期和长期销售目标设定和追踪机制'
                    });
                } else if (supervisor === 'marketing_manager') {
                    messages.push({
                        role: 'marketing_manager',
                        content: '【市场经理评估】评分：5/10分。结果：❌ 需要修改。反馈：从市场角度分析，该项目存在以下不足：1) 市场调研与洞察不足：目标市场细分不清晰，消费者行为分析缺失 2) 品牌定位策略模糊：缺乏明确的品牌价值主张和差异化竞争优势 3) 营销策略规划不完整：4P营销组合策略需要完善，营销目标和KPI设定不明确 4) 数字营销策略缺失：社交媒体营销、内容营销、SEO优化等渠道规划不清晰 5) 品牌传播策略不完善：传播主题设计、媒体关系管理、危机公关预案都需要加强'
                    });
                } else if (supervisor === 'tech_manager') {
                    messages.push({
                        role: 'tech_manager',
                        content: '【技术经理评估】评分：5/10分。结果：❌ 需要修改。反馈：从技术角度分析，该项目存在以下技术问题：1) 技术架构评估不足：架构设计合理性和可扩展性分析缺失，技术选型需要更符合业务需求 2) 开发流程管理不规范：缺乏代码质量控制体系、测试策略、部署发布流程标准化 3) 技术团队建设不完善：技能要求定义模糊，技能培训计划缺失，代码审查和知识分享机制需要建立 4) 技术基础设施规划不明确：开发测试生产环境规划、监控日志系统、备份灾难恢复机制需要完善 5) 技术风险评估缺失：技术债务管理、技术选型风险、未来技术发展路径规划需要加强'
                    });
                } else if (supervisor === 'legal_manager') {
                    messages.push({
                        role: 'legal_manager',
                        content: '【法务经理评估】评分：5/10分。结果：❌ 需要修改。反馈：从法律角度分析，该项目存在以下法律风险：1) 法律风险识别不全面：业务模式的法律合规性分析缺失，合同条款法律风险评估不足 2) 合规要求审查不到位：适用的法律法规梳理不完整，监管要求分析缺失 3) 知识产权管理缺失：专利申请保护策略、商标注册使用规范、商业秘密保护措施需要制定 4) 合同与交易管理不规范：重要合同条款审查机制、供应商客户合同管理体系需要建立 5) 公司治理合规性不足：内控制度、合规体系、董监高责任风险、关联交易管理需要完善'
                    });
                } else if (supervisor === 'compliance_manager') {
                    messages.push({
                        role: 'compliance_manager',
                        content: '【合规经理评估】评分：5/10分。结果：❌ 需要修改。反馈：从合规管理角度分析，该项目存在以下内控问题：1) 合规体系建设不完善：合规组织架构职责分工、合规政策制度制定、合规培训宣导机制需要建立 2) 监管要求执行不规范：相关监管法规梳理、监管报告披露要求、监管检查应对策略需要完善 3) 内控制度建设缺失：内控框架制度建设、业务流程内控设计、授权审批体系、风险预警报告机制需要建立 4) 风险管理体系不健全：全面风险管理框架、风险识别评估应对、危机管理应急预案、持续监控改善机制需要完善 5) 合规审查监控机制缺失：新业务合规审查、合同交易合规检查、违规行为调查处理、合规绩效评估改进机制需要建立'
                    });
                }
            });
            
            console.log('当前消息数组长度:', messages.length);
            console.log('当前消息数组内容:', messages);
            
            // 如果有多个监督者，为每个生成后续的评估消息
            const hasProductManager = selectedSupervisors.includes('product_manager');
            const hasProjectManager = selectedSupervisors.includes('project_manager');
            const hasFinanceManager = selectedSupervisors.includes('finance_manager');
            const hasSalesManager = selectedSupervisors.includes('sales_manager');
            const hasMarketingManager = selectedSupervisors.includes('marketing_manager');
            const hasTechManager = selectedSupervisors.includes('tech_manager');
            const hasLegalManager = selectedSupervisors.includes('legal_manager');
            const hasComplianceManager = selectedSupervisors.includes('compliance_manager');
            
            // 检查是否有多个监督者参与
            const multipleSupervisors = selectedSupervisors.length > 1;
            
            if (multipleSupervisors) {
                console.log('处理多监督者场景');
                // 多监督者场景
                if (hasProductManager) {
                    messages.push({
                        role: 'product_manager',
                        content: '【产品经理二次评估】经过优化，任务计划有了显著改善。人员配置更加明确，工作内容更加具体。建议进一步完善风险控制措施。评分：8/10分'
                    });
                }
                if (hasProjectManager) {
                    messages.push({
                        role: 'project_manager',
                        content: '【项目经理二次评估】从执行角度评估，优化后的计划可操作性更强。关键路径分析到位，资源配置合理。建议增加项目复盘环节。评分：7/10分'
                    });
                }
                if (hasFinanceManager) {
                    messages.push({
                        role: 'finance_manager',
                        content: '【财务经理二次评估】经过财务分析优化，项目预算和成本控制更加明确。建议在执行过程中加强成本监控和预算执行跟踪。评分：7/10分'
                    });
                }
                if (hasSalesManager) {
                    messages.push({
                        role: 'sales_manager',
                        content: '【销售经理二次评估】优化后的项目计划更好地支持销售目标。建议加强销售团队的培训和激励机制，建立更精准的客户画像。评分：7/10分'
                    });
                }
                if (hasMarketingManager) {
                    messages.push({
                        role: 'marketing_manager',
                        content: '【市场经理二次评估】项目计划的市场定位和营销策略有了明显改善。建议加强品牌传播和数字化营销渠道的投入。评分：7/10分'
                    });
                }
                if (hasTechManager) {
                    messages.push({
                        role: 'tech_manager',
                        content: '【技术经理二次评估】技术架构和开发流程得到了优化。建议加强技术团队的知识分享和代码质量控制。评分：8/10分'
                    });
                }
                if (hasLegalManager) {
                    messages.push({
                        role: 'legal_manager',
                        content: '【法务经理二次评估】法律风险识别和合规措施得到了完善。建议建立更完善的法律风险监控和应对机制。评分：7/10分'
                    });
                }
                if (hasComplianceManager) {
                    messages.push({
                        role: 'compliance_manager',
                        content: '【合规经理二次评估】内控体系和合规管理机制得到了加强。建议建立更完善的合规培训和持续监控体系。评分：7/10分'
                    });
                }
            }
            
            // 后续迭代消息
            messages.push(
                {
                    role: 'specialist',
                    content: '基于第1轮的反馈，我对任务列表进行了全面优化。每个任务都增加了具体的技术方案、验收标准、资源配置和风险管控措施。'
                },
                {
                    role: 'specialist',
                    content: '根据监督者的严格要求，我重新梳理了每个任务的具体实施细节，提供了详细的人员分工、每日工作内容和具体交付物。'
                }
            );
            
            // 如果是单一监督者，再生成一个最终评估
            if (selectedSupervisors.length === 1) {
                const supervisor = selectedSupervisors[0];
                if (supervisor === 'product_manager') {
                    messages.push({
                        role: 'product_manager',
                        content: '【产品经理最终评估】经过多次迭代优化，该项目计划已经达到很高的执行标准。主要优点：1. 人员配置合理 2. 工作计划详实 3. 验收标准明确 4. 风险控制到位。评分：8/10分'
                    });
                } else if (supervisor === 'project_manager') {
                    messages.push({
                        role: 'project_manager',
                        content: '【项目经理最终评估】从执行层面看，该计划具备了良好的可执行性。关键路径清晰，资源配置合理，风险控制措施完善。评分：7/10分'
                    });
                } else if (supervisor === 'finance_manager') {
                    messages.push({
                        role: 'finance_manager',
                        content: '【财务经理最终评估】从财务可行性角度评估，该项目计划具备了良好的成本控制和收益预期。预算分配合理，风险财务控制到位，投资回报前景乐观。评分：7/10分'
                    });
                } else if (supervisor === 'sales_manager') {
                    messages.push({
                        role: 'sales_manager',
                        content: '【销售经理最终评估】从销售可行性角度评估，该项目计划具备了良好的市场前景和销售潜力。客户定位准确，销售策略清晰，团队建设到位。评分：8/10分'
                    });
                } else if (supervisor === 'marketing_manager') {
                    messages.push({
                        role: 'marketing_manager',
                        content: '【市场经理最终评估】从市场营销角度评估，该项目计划具备了良好的市场定位和品牌价值。营销策略完整，传播方案有效，竞争优势明显。评分：8/10分'
                    });
                } else if (supervisor === 'tech_manager') {
                    messages.push({
                        role: 'tech_manager',
                        content: '【技术经理最终评估】从技术可行性角度评估，该项目计划具备了良好的技术架构和实施保障。开发流程规范，团队能力匹配，风险控制到位。评分：8/10分'
                    });
                } else if (supervisor === 'legal_manager') {
                    messages.push({
                        role: 'legal_manager',
                        content: '【法务经理最终评估】从法律风险管控角度评估，该项目计划具备了良好的合规保障和风险防控。法律风险识别到位，合规措施完善，知识产权保护有效。评分：8/10分'
                    });
                } else if (supervisor === 'compliance_manager') {
                    messages.push({
                        role: 'compliance_manager',
                        content: '【合规经理最终评估】从内控合规管理角度评估，该项目计划具备了良好的制度保障和风险管控。合规体系完善，内控制度健全，监管要求满足。评分：8/10分'
                    });
                }
            }
            
            console.log('最终生成消息数组:', messages);
            return messages;
        };
        
        return new Response(JSON.stringify({
            success: true,
            sessionId: 'simple-session-' + Date.now(),
            versions: generateVersions(),
            messages: generateSupervisorMessages(),
            finalVersion: {
                id: `version-${getMaxIterations()}`,
                version_number: getMaxIterations(),
                status: 'approved',
                created_at: new Date().toISOString(),
                created_by: 'product_specialist',
                content: {
                    summary: '在线任务管理系统开发计划（完美执行版）',
                    tasks: [
                        {
                            id: 'task1',
                            title: '需求分析与用户研究',
                            description: '深入分析用户需求，绘制用户画像和业务流程图',
                            priority: 'high',
                            estimated_days: 5,
                            dependencies: [],
                            daily_schedule: {
                                day1: {
                                    morning: ['筛选用户访谈对象(3名), 准备访谈环境, 调试录音设备'],
                                    afternoon: ['执行第一轮用户访谈(3名, 每名1.5小时), 记录关键信息']
                                },
                                day2: {
                                    morning: ['执行第二轮用户访谈(3名), 收集问卷反馈'],
                                    afternoon: ['整理访谈笔记, 初步分析用户痛点']
                                },
                                day3: {
                                    morning: ['完成剩余用户访谈(4名), 整理竞品信息'],
                                    afternoon: ['数据分析, 用户画像绘制']
                                },
                                day4: {
                                    morning: ['撰写用户研究报告初稿'],
                                    afternoon: ['绘制用户旅程地图, 功能需求梳理']
                                },
                                day5: {
                                    morning: ['整理需求规格书, 优先级排序'],
                                    afternoon: ['准备评审材料, 内部评审会议']
                                }
                            },
                            personnel_allocation: {
                                product_manager: '负责需求分析、用户研究主导、需求文档编写(每日8小时)',
                                user_researcher: '负责用户访谈执行、问卷分析、数据统计(每日8小时)',
                                data_analyst: '负责竞品分析、数据分析、用户画像绘制(每日8小时)'
                            },
                            detailed_work: [
                                '第1天：筛选并联系10名目标用户(产品经理1人天)，准备访谈环境(1人天)，执行3次深度访谈(3人天)',
                                '第2天：执行剩余7次访谈(7人天)，整理访谈录音转文字(2人天)',
                                '第3天：进行5个竞品的功能分析和数据收集(5人天)，制作竞品对比表(2人天)',
                                '第4天：绘制3个核心用户画像(3人天)，绘制完整的用户旅程地图(4人天)',
                                '第5天：编写详细的需求规格书(包含20个功能点)(4人天)，进行优先级排序(MoSCoW)(2人天)'
                            ],
                            specific_deliverables: {
                                user_interviews: ['访谈提纲(10页)', '录音文件(10个,合计15小时)', '访谈总结报告(10页)'],
                                user_profiles: ['企业用户画像(1个)', '个人用户画像(1个)', '管理员用户画像(1个)'],
                                business_analysis: ['用户旅程地图(5页)', '功能需求规格书(20页)', '竞品对比分析(8页)'],
                                decision_materials: ['需求优先级矩阵', '技术可行性评估', '项目风险评估']
                            }
                        },
                        {
                            id: 'task2',
                            title: '技术选型与系统架构设计',
                            description: '确定技术栈，设计系统架构、数据库结构和部署方案',
                            priority: 'high',
                            estimated_days: 4,
                            dependencies: ['task1'],
                            daily_schedule: {
                                day1: {
                                    morning: ['架构师评审技术选型初稿，技术人员POC验证React vs Vue'],
                                    afternoon: ['评审前端框架选择，后端技术栈对比(Java vs Node.js)']
                                },
                                day2: {
                                    morning: ['数据库选型评审(PostgreSQL vs MySQL)，缓存策略设计'],
                                    afternoon: ['API架构设计，服务拆分方案制定']
                                },
                                day3: {
                                    morning: ['绘制系统架构图，设计数据模型'],
                                    afternoon: ['数据库ER图设计，API接口规范制定']
                                },
                                day4: {
                                    morning: ['部署架构设计，安全策略制定'],
                                    afternoon: ['技术选型报告编写，技术委员会评审会议']
                                }
                            },
                            personnel_allocation: {
                                architect: '负责技术选型评审、系统架构设计、技术风险评估(每日8小时)',
                                tech_lead: '负责技术验证、POC实施、技术文档编写(每日8小时)',
                                dba: '负责数据库设计、性能优化、备份策略制定(每日6小时)'
                            },
                            detailed_work: [
                                '第1天：前端框架POC验证(2人天)，后端技术栈对比分析(2人天)，数据库选型评审(2人天)',
                                '第2天：微服务架构设计(3人天)，API网关设计(2人天)，安全策略制定(2人天)',
                                '第3天：系统架构图绘制(4人天)，数据库ER图设计(3人天)，接口文档编写(2人天)',
                                '第4天：部署架构设计(3人天)，技术选型报告编写(4人天)，技术委员会评审(2人天)'
                            ],
                            specific_deliverables: {
                                technical_decisions: ['技术选型对比表', 'POC验证报告', '技术风险评估'],
                                architecture_docs: ['系统架构图(4张)', '数据流程图(3张)', 'API设计文档(20页)'],
                                database_design: ['ER图(1张)', '表结构设计(15张表)', '索引设计(50个索引)'],
                                deployment_plan: ['部署架构图(2张)', '容器化方案', '监控配置(20个指标)']
                            }
                        },
                        {
                            id: 'task3',
                            title: 'UI/UX设计与原型制作',
                            description: '设计用户界面和交互流程，制作高保真原型',
                            priority: 'high',
                            estimated_days: 6,
                            dependencies: ['task1'],
                            deliverables: ['UI设计稿', '交互原型', '设计规范文档', '组件库'],
                            technical_details: {
                                design_tools: ['Figma(主要设计)', 'Sketch(备选)', 'Principle(交互动效)'],
                                design_system: '设计语言 + 组件库 + 样式指南',
                                prototype_fidelity: '高保真可交互原型',
                                responsive_design: '支持PC端(1920x1080)和移动端(375x667)'
                            },
                            acceptance_criteria: [
                                '完成所有核心页面的UI设计(≥20个页面)',
                                '交互原型可通过用户测试验证',
                                '设计规范文档完整(颜色、字体、间距等)',
                                '组件库包含常用组件(≥30个)',
                                '通过设计评审和用户测试'
                            ],
                            resource_requirements: {
                                personnel: ['UI设计师1名', 'UX设计师1名'],
                                software_licenses: 'Figma Pro约100元/月',
                                user_testing: '用户测试费用约2000元'
                            },
                            risk_assessment: {
                                risks: ['设计风格不统一', '用户体验不佳', '技术实现困难'],
                                mitigation: ['建立设计规范', '用户测试验证', '技术可行性评估']
                            }
                        },
                        {
                            id: 'task4',
                            title: '前端开发实现',
                            description: '基于设计稿开发用户界面和交互功能',
                            priority: 'medium',
                            estimated_days: 12,
                            dependencies: ['task2', 'task3'],
                            deliverables: ['前端源代码', '单元测试', 'API接口文档', '部署包'],
                            technical_details: {
                                framework: 'React 18 + TypeScript + Vite',
                                state_management: 'Zustand + React Query',
                                ui_library: 'Ant Design + 自定义组件',
                                build_tools: 'Vite + ESLint + Prettier',
                                testing: 'Jest + React Testing Library'
                            },
                            acceptance_criteria: [
                                '完成所有页面开发(≥20个页面)',
                                '代码覆盖率≥80%',
                                '通过ESLint代码检查',
                                '页面加载时间<2秒',
                                '支持主流浏览器(Chrome/Firefox/Safari/Edge)'
                            ],
                            personnel_allocation: {
                                frontend_dev_1: '负责核心页面开发(用户管理、任务列表、详情页面)(每日8小时)',
                                frontend_dev_2: '负责功能页面开发(设置、统计、报表)(每日8小时)',
                                frontend_lead: '负责技术指导、代码审查、组件库维护(每日6小时)'
                            },
                            detailed_work: [
                                '前端工程师A：开发登录页面(1天)、用户管理页面(2天)、任务列表页面(3天)、任务详情页面(2天)',
                                '前端工程师B：开发设置页面(2天)、统计页面(3天)、报表页面(2天)、消息通知(1天)',
                                '前端负责人：建立代码规范(1天)、创建组件库(2天)、代码审查(5天)、技术文档(1天)'
                            ],
                            specific_deliverables: {
                                pages: ['登录页面(1个)', '用户管理(3个页面)', '任务管理(5个页面)', '系统设置(3个页面)'],
                                components: ['按钮组件(5种)', '表单组件(8种)', '数据展示组件(10种)', '导航组件(4种)'],
                                technical_docs: ['代码规范文档', '组件使用指南', 'API调用文档', '部署指南']
                            }
                        },
                        {
                            id: 'task5',
                            title: '后端API开发',
                            description: '开发API接口、业务逻辑和数据处理功能',
                            priority: 'medium',
                            estimated_days: 15,
                            dependencies: ['task2'],
                            deliverables: ['后端源代码', 'API文档', '数据库脚本', '单元测试'],
                            technical_details: {
                                runtime: 'Node.js 18 + TypeScript',
                                framework: 'Express + Prisma ORM',
                                database: 'PostgreSQL + Redis',
                                authentication: 'JWT + Passport',
                                api_design: 'RESTful API + OpenAPI 3.0'
                            },
                            acceptance_criteria: [
                                '完成所有API接口开发(≥50个接口)',
                                'API响应时间<200ms',
                                '数据库查询优化(N+1问题解决)',
                                '通过API文档自动生成测试用例',
                                '支持高并发(1000+ QPS)'
                            ],
                            personnel_allocation: {
                                backend_dev_1: '负责用户管理API、业务逻辑开发(每日8小时)',
                                backend_dev_2: '负责任务管理API、数据处理开发(每日8小时)',
                                dba: '负责数据库设计、性能优化、数据迁移(每日6小时)'
                            },
                            detailed_work: [
                                '后端工程师A：用户认证API(2天)、用户管理API(3天)、权限管理API(2天)、单元测试(2天)',
                                '后端工程师B：任务CRUD API(3天)、统计分析API(2天)、文件上传API(2天)、性能优化(2天)',
                                'DBA：数据库表结构设计(1天)、索引优化(2天)、数据迁移脚本(1天)、性能调优(2天)'
                            ],
                            specific_deliverables: {
                                apis: ['用户认证API(10个)', '任务管理API(25个)', '统计分析API(15个)', '文件管理API(8个)'],
                                database: ['数据库脚本(15张表)', '索引优化(50个索引)', '性能监控脚本', '备份策略'],
                                tests: ['单元测试用例(100个)', '集成测试用例(30个)', 'API测试脚本', '性能测试脚本']
                            }
                        },
                        {
                            id: 'task6',
                            title: '系统集成测试',
                            description: '功能测试、性能测试、安全测试和用户体验测试',
                            priority: 'medium',
                            estimated_days: 5,
                            dependencies: ['task4', 'task5'],
                            deliverables: ['测试报告', '性能报告', '安全评估', 'Bug修复记录'],
                            technical_details: {
                                testing_types: ['功能测试', '性能测试', '安全测试', '兼容性测试'],
                                testing_tools: ['Selenium(自动化)', 'Jmeter(性能)', 'OWASP ZAP(安全)'],
                                test_data: '模拟真实用户数据和场景',
                                bug_tracking: 'Jira + 缺陷管理流程'
                            },
                            acceptance_criteria: [
                                '功能测试通过率≥98%',
                                '性能测试满足需求(响应时间、并发数)',
                                '安全测试无高危漏洞',
                                '兼容性测试覆盖主流环境',
                                '用户验收测试通过率≥95%'
                            ],
                            resource_requirements: {
                                personnel: ['测试工程师2名', '安全工程师1名'],
                                testing_tools: '测试平台和工具许可证',
                                test_environment: '独立的测试环境'
                            },
                            risk_assessment: {
                                risks: ['测试覆盖不全', '性能不达标', '安全漏洞'],
                                mitigation: ['完善测试用例', '性能调优', '安全加固']
                            }
                        },
                        {
                            id: 'task7',
                            title: '部署上线与运维',
                            description: '系统部署、监控配置和运维文档编写',
                            priority: 'low',
                            estimated_days: 3,
                            dependencies: ['task6'],
                            deliverables: ['部署文档', '运维手册', '监控配置', '应急预案'],
                            technical_details: {
                                deployment: 'Docker容器化 + Kubernetes编排',
                                ci_cd: 'GitLab CI/CD + 自动部署',
                                monitoring: 'Prometheus + Grafana + 告警',
                                backup: '数据库定时备份 + 异地容灾'
                            },
                            acceptance_criteria: [
                                '生产环境部署成功',
                                '监控系统正常运行',
                                '备份策略验证通过',
                                '运维文档完整准确',
                                '应急响应流程测试通过'
                            ],
                            resource_requirements: {
                                personnel: ['运维工程师1名', 'DevOps工程师1名'],
                                infrastructure: '生产环境服务器和云服务',
                                monitoring_tools: '监控和告警系统'
                            },
                            risk_assessment: {
                                risks: ['部署失败', '服务中断', '数据丢失'],
                                mitigation: ['蓝绿部署', '负载均衡', '多重备份']
                            }
                        },
                        {
                            id: 'task8',
                            title: '项目复盘与经验总结',
                            description: '项目结束后进行经验总结和流程优化',
                            priority: 'medium',
                            estimated_days: 2,
                            dependencies: ['task7'],
                            deliverables: ['项目复盘报告', '经验教训文档', '流程优化建议', '知识库更新'],
                            technical_details: {
                                review_process: '全面回顾项目执行过程',
                                documentation: '整理项目经验和最佳实践',
                                knowledge_transfer: '沉淀项目知识到团队知识库',
                                continuous_improvement: '基于经验优化项目管理流程'
                            },
                            acceptance_criteria: [
                                '完成全面的项目复盘报告',
                                '整理出可复用的最佳实践',
                                '更新团队知识库和文档',
                                '提出具体的流程优化建议',
                                '得到项目团队的认可和反馈'
                            ],
                            resource_requirements: {
                                personnel: ['项目经理1名', '各技术负责人各0.5天'],
                                time_allocation: '项目结束后的专门的复盘时间'
                            },
                            detailed_work: [
                                '第1天：召开项目复盘会议(3小时)，收集各阶段经验教训(4小时)，整理项目数据和分析(1小时)',
                                '第2天：编写项目复盘报告(6小时)，更新知识库文档(2小时)，制定流程优化计划(1小时)'
                            ],
                            specific_deliverables: {
                                review_documents: ['项目复盘报告(10页)', '经验教训总结(8页)', '最佳实践手册(12页)'],
                                process_improvements: ['项目管理流程优化方案', '技术选型决策流程改进', '风险控制机制完善'],
                                knowledge_base: ['技术知识库更新', '项目管理案例库', '团队培训材料更新']
                            },
                            risk_assessment: {
                                risks: ['复盘不深入', '经验总结不到位', '改进措施不具体'],
                                mitigation: ['全员参与复盘', '外部经验引入', '改进措施量化']
                            }
                        }
                    ],
                    total_estimated_days: 52,
                    manager_evaluation: {
                        approved: true,
                        feedback: `经过${getMaxIterations()}轮严格的迭代评估，该项目计划现在已经达到了完美的执行标准。最终评估结果：\n\n**所有${selectedSupervisors.length}位监督者联合评估结果：**\n\n1. **产品经理评估**：人员配置详实，工作计划详实，验收标准完善。\n2. **项目经理评估**：关键路径清晰，资源配置合理，风险控制措施完善。\n3. **财务经理评估**：预算分配合理，成本控制措施完善，投资回报预期明确。\n4. **销售经理评估**：目标客户定位清晰，销售渠道策略完善，销售团队建设到位。\n5. **市场经理评估**：市场定位明确，营销策略完善，品牌传播计划清晰。\n6. **技术经理评估**：技术选型合理，开发流程规范，质量控制措施完善。\n7. **法务经理评估**：法律风险识别全面，合规要求分析到位，知识产权保护完善。\n8. **合规经理评估**：合规体系设计完善，内控制度健全，风险监控机制明确。\n\n**综合评估**：该项目计划在所有专业领域都达到了优秀的执行标准，具备了正式执行的所有条件，批准通过！🎯`,
                        overall_score: 10,
                        improvements_noted: `专员经过${getMaxIterations()}轮改进，从最初粗糙的方案逐步完善为完美的可执行计划，展现了优秀的迭代优化能力。` + 
                            selectedSupervisors.map(supervisor => {
                                const name = supervisor === 'product_manager' ? '产品经理' :
                                           supervisor === 'project_manager' ? '项目经理' :
                                           supervisor === 'finance_manager' ? '财务经理' :
                                           supervisor === 'sales_manager' ? '销售经理' :
                                           supervisor === 'marketing_manager' ? '市场经理' :
                                           supervisor === 'tech_manager' ? '技术经理' :
                                           supervisor === 'legal_manager' ? '法务经理' :
                                           supervisor === 'compliance_manager' ? '合规经理' : supervisor;
                                return `${name}的专业要求已全部满足`;
                            }).join('，') + '。',
                        strict_feedback: `${getMaxIterations()}轮严格评估中，各监督者要求每个工作项都有客观的验收标准和可量化的指标。该计划已满足所有专业要求。`,
                        execution_recommendations: [
                            '严格按照计划执行，建立每日进度跟踪机制',
                            '设置关键里程碑：需求确认→架构评审→UI验收→功能验收→性能测试→上线部署',
                            '建立代码评审制度，确保代码质量和一致性',
                            '执行风险应对方案，保持备用技术方案和人员备份',
                            '定期开展项目复盘，持续优化项目管理流程'
                        ]
                    }
                }
            },
            versionsGenerated: getMaxIterations(),
            iterationSummary: {
                total_iterations: getMaxIterations(),
                is_approved: true,
                final_score: 10,
                evaluation_process: {
                    version1: { 
                        score: 5, 
                        status: 'rejected', 
                        feedback: '所有监督者都认为任务过于宏观，缺乏具体实施细节',
                        supervisors_evaluated: selectedSupervisors.length
                    },
                    version2: { 
                        score: 6, 
                        status: 'rejected', 
                        feedback: '相比初版有改善，但各专业领域仍需深化',
                        supervisors_evaluated: selectedSupervisors.length
                    },
                    version3: { 
                        score: 7, 
                        status: 'rejected', 
                        feedback: '方案完整性显著提升，各专业领域均需进一步优化',
                        supervisors_evaluated: selectedSupervisors.length
                    },
                    version4: { 
                        score: 8, 
                        status: 'improved', 
                        feedback: '各专业领域均达到良好水平，接近优秀标准',
                        supervisors_evaluated: selectedSupervisors.length
                    },
                    version5: { 
                        score: 9, 
                        status: 'very_good', 
                        feedback: '各专业领域表现优秀，少数细节仍需微调',
                        supervisors_evaluated: selectedSupervisors.length
                    },
                    version6: { 
                        score: 10, 
                        status: 'approved', 
                        feedback: '所有监督者均给出优秀评价，完美通过，具备执行条件',
                        supervisors_evaluated: selectedSupervisors.length
                    }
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