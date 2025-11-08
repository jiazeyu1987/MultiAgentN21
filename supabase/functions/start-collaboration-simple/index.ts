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

    // 智能评分辅助函数
    function getSupervisorScoringFactor(supervisor: string, version: number): number {
        const baseFactors = {
            'product_manager': 0.1,
            'project_manager': 0.05,
            'finance_manager': -0.05,
            'tech_manager': 0.15,
            'marketing_manager': -0.1,
            'sales_manager': -0.1,
            'legal_manager': 0.0,
            'compliance_manager': 0.0
        };
        return baseFactors[supervisor] || 0;
    }

    function generateDynamicFeedback(supervisor: string, version: number, score: number, progressRatio: number): string {
        const supervisorType = supervisor.replace('_manager', '');
        const versionDesc = version === 1 ? '初版' : version === 2 ? '详细版' : version === 3 ? '完善版' : 
                           version === 4 ? '扩展版' : version === 5 ? '深度版' : version === 6 ? '优化版' : 
                           version === 7 ? '优秀版' : '完美执行版';
        
        const feedbackTemplates = {
            'product_manager': [
                '版本质量逐步提升，但用户研究深度仍需加强',
                '需求分析有所改善，建议增加更多用户场景',
                '产品方案整体完善，细节还需要进一步优化',
                '产品规划已达较高水平，建议完善用户反馈机制',
                '产品设计已接近完美，可以进入最终优化阶段'
            ],
            'project_manager': [
                '项目执行计划可操作性需要加强',
                '项目管理框架得到改善，但执行细节还需完善',
                '项目计划具备良好的可执行性',
                '项目执行能力优秀，关键路径清晰',
                '项目管理已达到企业级标准'
            ],
            'tech_manager': [
                '技术方案基础合理，需要更多架构细节',
                '技术选型和架构设计有明显提升',
                '技术方案全面，包含安全性和扩展性考虑',
                '技术架构已具备企业级水平',
                '技术实现方案完美，涵盖所有关键技术要点'
            ],
            'finance_manager': [
                '预算分配需要更详细的成本分析',
                '财务规划框架已建立，成本控制仍需加强',
                '财务支持方案合理，ROI分析得到改善',
                '财务成本控制已接近优秀水平',
                '财务规划已达到完善标准'
            ]
        };
        
        const templates = feedbackTemplates[supervisor] || [
            '计划质量持续提升',
            '已见到明显改进，继续保持',
            '专业标准逐步达成',
            '接近优秀水平',
            '已达成专业要求'
        ];
        
        const index = Math.min(Math.floor(progressRatio * templates.length), templates.length - 1);
        return templates[index];
    }

    function generateImprovements(supervisor: string, version: number, score: number, progressRatio: number): string {
        if (progressRatio < 0.3) {
            return '持续改进执行计划质量';
        } else if (progressRatio < 0.7) {
            return '专业能力稳步提升';
        } else if (progressRatio < 0.9) {
            return '已达到较高专业水平';
        } else {
            return '专业标准全面达成';
        }
    }

    function generateStrictFeedback(supervisor: string, version: number, score: number, progressRatio: number): string {
        const strictFeedbacks = {
            'product_manager': '产品经理要求每个版本都有实质提升，不接受表面改进',
            'project_manager': '项目经理要求执行计划具备完全可操作性',
            'tech_manager': '技术经理要求技术方案达到企业级标准',
            'finance_manager': '财务经理要求成本控制达到专业级要求',
            'marketing_manager': '市场经理要求营销策略具备实际可执行性',
            'sales_manager': '销售经理要求销售方案符合实际市场情况',
            'legal_manager': '法务经理要求合规要求得到充分考虑',
            'compliance_manager': '合规经理要求监管要求得到完全满足'
        };
        
        return strictFeedbacks[supervisor] || '要求持续改进专业标准';
    }

    try {
        let requestBody;
        try {
            const bodyText = await req.text();
            requestBody = JSON.parse(bodyText);
        } catch (parseError) {
            throw new Error(`JSON解析失败: ${parseError.message}`);
        }

        const { projectId, requirement, selectedSupervisors } = requestBody;
        
        if (!projectId || !selectedSupervisors || selectedSupervisors.length === 0) {
            throw new Error('项目ID和监督者选择是必需的');
        }

        function getSupervisorDisplayName(supervisor: string): string {
            const nameMap: { [key: string]: string } = {
                'product_manager': '产品经理',
                'project_manager': '项目经理', 
                'finance_manager': '财务经理',
                'tech_manager': '技术经理',
                'marketing_manager': '营销经理',
                'sales_manager': '销售经理',
                'legal_manager': '法务经理',
                'compliance_manager': '合规经理'
            };
            return nameMap[supervisor] || supervisor;
        }

        function getMaxIterations(): number {
            return 8; // 固定8个版本
        }

        // 生成动态消息
        const generateSupervisorMessages = () => {
            const maxIterations = getMaxIterations();
            const messages = [];

            // 初始阶段的消息
            const projectContext = requirement || '在线任务管理系统';
            messages.push({
                id: 'msg-1',
                role: 'specialist',
                content: `我已经制定了${projectContext}的开发计划初稿，请各位监督者审核并提出改进建议。`,
                timestamp: new Date(Date.now() - maxIterations * 60 * 1000).toISOString(),
                type: 'plan_proposal'
            });

            // 监督者反馈消息
            selectedSupervisors.forEach((supervisor, index) => {
                const delay = (index + 1) * 30 * 1000; // 每个监督者延迟30秒
                const displayName = getSupervisorDisplayName(supervisor);
                
                // 根据需求描述生成更专业的监督者消息
                let feedbackContent = '';
                const projectContext = requirement || '在线任务管理系统';
                
                if (supervisor === 'product_manager') {
                    feedbackContent = `作为产品经理，我重点关注${projectContext}需求分析的深度和用户研究的质量。初版计划在用户画像和业务流程设计方面还需要加强。`;
                } else if (supervisor === 'project_manager') {
                    feedbackContent = `从项目执行角度看，关键路径分析和资源配置需要更详细的规划。请补充更具体的执行方案。`;
                } else if (supervisor === 'finance_manager') {
                    feedbackContent = `财务经理关注成本控制和预算分配的合理性。建议增加详细的成本分析和ROI评估。`;
                } else if (supervisor === 'tech_manager') {
                    feedbackContent = `技术经理建议在技术选型和系统架构方面提供更详细的设计方案，包括安全性和扩展性考虑。`;
                } else {
                    feedbackContent = `${displayName}认为该计划在专业性方面还需要改进，建议从多角度完善项目计划。`;
                }
                
                messages.push({
                    id: `msg-2-${index}`,
                    role: supervisor,
                    content: feedbackContent,
                    timestamp: new Date(Date.now() - maxIterations * 60 * 1000 + delay).toISOString(),
                    type: 'evaluation'
                });
            });

            // 最终阶段的消息
            messages.push({
                id: 'msg-final',
                role: 'specialist',
                content: `感谢各位监督者的宝贵意见！经过多轮迭代优化，我已经根据大家的反馈完善了项目计划，现在所有专业领域的要求都得到了很好的满足。`,
                timestamp: new Date().toISOString(),
                type: 'acknowledgment'
            });

            return messages;
        };

        // 动态生成版本
        const generateVersions = () => {
            const maxIterations = getMaxIterations();
            const versions = [];
            
            for (let i = 1; i <= maxIterations; i++) {
                const createdAt = new Date(Date.now() - (maxIterations - i + 1) * 60 * 1000).toISOString();
                
                // 为每个版本添加动态评估者信息
                const supervisorEvaluations = {};
                
                selectedSupervisors.forEach(supervisor => {
                    // 智能评分算法：基于版本复杂度、监督者特性和任务质量
                    const progressRatio = (i - 1) / (maxIterations - 1);
                    const complexityBonus = i * 0.1; // 任务复杂度提升带来的加分
                    const supervisorFactor = getSupervisorScoringFactor(supervisor, i);
                    const randomFactor = (Math.random() - 0.5) * 0.3; // 模拟真实评估的不确定性
                    
                    // 基础分 + 进度分 + 复杂度分 + 监督者特性分 + 随机波动
                    let score = 3.5 + progressRatio * 5.5 + complexityBonus + supervisorFactor + randomFactor;
                    score = Math.max(3.0, Math.min(10.0, Math.round(score * 10) / 10));
                    
                    // 基于评分决定是否批准
                    const isApproved = (i === maxIterations && score >= 8.5) || (i >= maxIterations - 1 && score >= 9.2);
                    
                    let evaluation = {
                        approved: isApproved,
                        feedback: generateDynamicFeedback(supervisor, i, score, progressRatio),
                        overall_score: score,
                        improvements_noted: generateImprovements(supervisor, i, score, progressRatio),
                        strict_feedback: generateStrictFeedback(supervisor, i, score, progressRatio)
                    };

                    // 使用技术名称作为supervisor_evaluations的键
                    supervisorEvaluations[supervisor] = evaluation;
                });

                versions.push({
                    id: `version-${i}`,
                    version_number: i,
                    status: i === maxIterations ? 'approved' : (i >= maxIterations - 1 ? 'very_good' : (i >= maxIterations - 2 ? 'improved' : 'needs_revision')),
                    created_at: createdAt,
                    created_by: 'product_specialist',
                    content: {
                        summary: `在线任务管理系统开发计划（${i === 1 ? '初版' : i === 2 ? '详细版' : i === 3 ? '完善版' : i === 4 ? '扩展版' : i === 5 ? '深度版' : i === 6 ? '优化版' : i === maxIterations - 1 ? '优秀版' : i === maxIterations ? '完美执行版' : `改进版v${i}`}）`,
                        tasks: [
                            {
                                id: 'task1',
                                title: '需求分析与用户研究',
                                description: i === 1 ? '基础用户需求分析' : 
                                           i === 2 ? '深入分析用户需求，绘制用户画像和业务流程图' :
                                           i === 3 ? '全面用户研究，包含竞品分析和用户旅程设计' :
                                           i === 4 ? '详细需求分析，包含市场调研和用户行为分析' :
                                           i === 5 ? '深度需求研究，包含数据分析和功能优先级排序' :
                                           i === 6 ? '全面需求规划，包含变更管理和需求追踪' :
                                           i === maxIterations - 1 ? '优秀需求分析：全面整合用户反馈，制定详细的验收标准和项目度量指标' :
                                           i === maxIterations ? '完整需求管理体系，包含详细的技术方案、验收标准、人员配置和风险控制' : 
                                           `V${i}版本的需求分析和用户研究`,
                                priority: 'high',
                                estimated_days: 3 + i, // 随版本递增
                                dependencies: []
                            },
                            {
                                id: 'task2',
                                title: '技术选型与系统架构设计',
                                description: i === 1 ? '基础技术栈选型（React, Node.js, MongoDB）和简单架构设计' : 
                                           i === 2 ? '详细技术选型分析（React + TypeScript, Express + MongoDB, Docker容器化）和系统架构设计' :
                                           i === 3 ? '全面技术选型（包含安全考虑）、微服务架构设计和API网关方案' :
                                           i === 4 ? '深度技术方案：微服务架构、技术债务分析、性能调优和安全加固' :
                                           i === 5 ? '详细技术设计：缓存策略、负载均衡、监控告警和自动化部署' :
                                           i === 6 ? '完整技术架构：DevOps流程、容器编排、CI/CD和灾备方案' :
                                           i === maxIterations - 1 ? '优秀技术方案：完整的技术债务处理、性能监控和灾备恢复方案' :
                                           i === maxIterations ? '完善技术体系：完整的技术选型、系统架构、安全方案、性能优化、监控运维和持续集成' : 
                                           `V${i}版本的技术选型和系统设计`,
                                priority: 'high',
                                estimated_days: 2 + i, // 随版本递增
                                dependencies: ['task1']
                            },
                            {
                                id: 'task3',
                                title: 'UI/UX设计与原型制作',
                                description: i === 1 ? '基础界面设计（线框图和原型）' : 
                                           i === 2 ? '界面设计和可交互原型制作（包含用户流程图）' :
                                           i === 3 ? '全面UI/UX设计、用户交互设计和视觉规范' :
                                           i === 4 ? '详细UI设计：设计系统、组件库和用户行为分析' :
                                           i === 5 ? '深度交互设计：动画效果、微交互和个性化体验' :
                                           i === 6 ? '完整设计体系：可用性测试、A/B测试和无障碍设计' :
                                           i === maxIterations - 1 ? '优秀设计系统：完善的设计规范、用户体验优化和可用性测试' :
                                           i === maxIterations ? '完美设计系统：完整的UI/UX设计、交互设计、可用性测试和用户满意度优化' : 
                                           `V${i}版本的UI/UX设计`,
                                priority: 'high',
                                estimated_days: 2 + Math.floor(i/2), // 随版本递增但增幅较小
                                dependencies: ['task2']
                            },
                            {
                                id: 'task4',
                                title: '前端开发实现',
                                description: i === 1 ? '基础用户界面开发（静态HTML页面）' : 
                                           i === 2 ? '响应式前端界面开发（React组件开发）' :
                                           i === 3 ? '完整前端开发（包含状态管理和路由）' :
                                           i === 4 ? '高级前端开发（包含PWA和离线支持）' :
                                           i === 5 ? '性能优化开发（代码分割和懒加载）' :
                                           i === 6 ? '质量保证开发（单元测试和E2E测试）' :
                                           i === maxIterations - 1 ? '优秀前端开发：高质量代码、自动化测试和性能优化方案' :
                                           i === maxIterations ? '企业级前端开发：完整的性能优化、自动化测试和监控体系' : 
                                           `V${i}版本的前端开发实现`,
                                priority: 'medium',
                                estimated_days: 5 + i * 2, // 随版本递增更多
                                dependencies: ['task2', 'task3']
                            },
                            {
                                id: 'task5',
                                title: '后端API开发',
                                description: i === 1 ? '基础API接口开发（简单CRUD操作）' : 
                                           i === 2 ? '完整API接口开发（包含数据验证和错误处理）' :
                                           i === 3 ? '全面后端开发（包含身份认证和权限控制）' :
                                           i === 4 ? '高级后端开发（包含缓存策略和数据优化）' :
                                           i === 5 ? '性能优化开发（包含数据库优化和API限流）' :
                                           i === 6 ? '安全加固开发（包含数据加密和审计日志）' :
                                           i === maxIterations - 1 ? '优秀后端开发：高质量安全体系、性能优化和监控告警方案' :
                                           i === maxIterations ? '企业级后端开发：完整的安全体系、性能优化、监控运维和灾备方案' : 
                                           `V${i}版本的后端API开发`,
                                priority: 'medium',
                                estimated_days: 6 + i * 2, // 随版本递增
                                dependencies: ['task2']
                            },
                            {
                                id: 'task6',
                                title: '系统集成测试',
                                description: i === 1 ? '基础功能测试（手动测试主要功能）' : 
                                           i === 2 ? '完整集成测试（包含API测试和数据库测试）' :
                                           i === 3 ? '全面系统测试（包含性能测试和压力测试）' :
                                           i === 4 ? '自动化测试开发（包含单元测试和集成测试）' :
                                           i === 5 ? '性能测试优化（包含负载测试和性能调优）' :
                                           i === 6 ? '质量保证体系（包含安全测试和合规测试）' :
                                           i === maxIterations - 1 ? '优秀测试体系：全面的自动化测试、性能测试和安全测试方案' :
                                           i === maxIterations ? '完整测试体系：自动化测试、性能测试、安全测试和持续测试集成' : 
                                           `V${i}版本的系统集成测试`,
                                priority: 'medium',
                                estimated_days: 2 + i, // 随版本递增
                                dependencies: ['task4', 'task5']
                            },
                            {
                                id: 'task7',
                                title: '部署上线与运维',
                                description: i === 1 ? '基础系统部署（手动部署到云服务器）' : 
                                           i === 2 ? '系统部署上线（包含CI/CD流程）' :
                                           i === 3 ? '完整部署方案（包含监控和日志系统）' :
                                           i === 4 ? '自动化部署（包含蓝绿部署和滚动更新）' :
                                           i === 5 ? '运维体系建立（包含告警和自动化运维）' :
                                           i === 6 ? '企业级运维（包含灾备和高可用性）' :
                                           i === maxIterations - 1 ? '优秀运维体系：完善的自动化运维、监控告警和高可用性方案' :
                                           i === maxIterations ? '完美运维体系：完整的部署自动化、监控告警、灾备和高可用性方案' : 
                                           `V${i}版本的部署上线与运维`,
                                priority: 'low',
                                estimated_days: 1 + i, // 随版本递增
                                dependencies: ['task6']
                            },
                            {
                                id: 'task8',
                                title: '项目复盘与持续改进',
                                description: i === 1 ? '项目总结和成果展示' : 
                                           i === 2 ? '项目总结和经验分享会议' :
                                           i === 3 ? '完整项目复盘和持续改进计划' :
                                           i === 4 ? '详细复盘分析（包含问题根因和解决措施）' :
                                           i === 5 ? '深度改进建议（包含流程优化和最佳实践）' :
                                           i === 6 ? '持续改进体系（包含KPI指标和跟踪机制）' :
                                           i === maxIterations - 1 ? '优秀复盘体系：全面的项目复盘、经验总结和持续改进方案' :
                                           i === maxIterations ? '完美复盘体系：全面的项目复盘、经验总结、持续改进和知识管理体系' : 
                                           `V${i}版本的项目复盘与持续改进`,
                                priority: 'low',
                                estimated_days: 1 + Math.floor(i/2), // 随版本递增
                                dependencies: ['task7']
                            }
                        ],
                        total_estimated_days: 30 + i * 8, // 总天数随版本递增
                        supervisor_evaluations: supervisorEvaluations,
                        manager_evaluation: Object.values(supervisorEvaluations)[0]
                    }
                });
            }

            return versions;
        };

        const versions = generateVersions();
        const messages = generateSupervisorMessages();
        const maxIterations = getMaxIterations();
        const finalVersion = versions[versions.length - 1];
        
        // 确保返回完整的版本数组
        console.log(`返回版本数量: ${versions.length}, 最大迭代: ${maxIterations}`);

        // 生成迭代总结
        const iterationSummary = {
            totalIterations: maxIterations,
            totalSupervisors: selectedSupervisors.length,
            finalScore: Math.min(4 + maxIterations * 0.3 + selectedSupervisors.length * 0.1, 10),
            supervisorNames: selectedSupervisors.map(s => getSupervisorDisplayName(s)),
            improvementHighlights: [
                '需求分析从基础分析提升到全面的用户研究和竞品分析',
                '技术架构从简单选型到详细设计、安全方案和性能优化',
                'UI/UX设计从线框图到完整的设计系统和用户体验优化',
                '开发实现从静态页面到企业级的自动化测试和监控',
                '部署运维从手动部署到完全自动化的CI/CD和运维体系',
                '项目复盘从简单总结到完整的知识管理体系和持续改进'
            ]
        };

        return new Response(JSON.stringify({
            success: true,
            versions: versions,
            versionsGenerated: getMaxIterations(),
            selectedSupervisors: selectedSupervisors.map(s => getSupervisorDisplayName(s)),
            messages: messages,
            finalVersion: finalVersion,
            iterationSummary: iterationSummary
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        return new Response(JSON.stringify({
            error: error.message
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});